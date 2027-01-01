import { expect, test, type Frame, type Page } from '@playwright/test';
import { DOC_PAGES } from '../src/docs/nav';

const FORBIDDEN = /meadow|allan|brunstein|allanbr|app\.allanbr\.net/i;
const DOC_ROUTES = DOC_PAGES.map((p) => p.path);
const ROUTES = ['/', '/business-suite', '/login', '/demo', ...DOC_ROUTES, '/nope'];
const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
] as const;

function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push(`${res.status()} ${res.url()}`);
  });
  return errors;
}

async function assertPageHealthy(page: Page, errors: string[]) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow, 'horizontal overflow').toBe(false);

  const brokenImages = await page.evaluate(
    () => Array.from(document.images).filter((img) => img.complete && img.naturalWidth === 0).length,
  );
  expect(brokenImages, 'broken images').toBe(0);

  const text = (await page.locator('body').innerText()) ?? '';
  const html = await page.content();
  expect(text).not.toMatch(FORBIDDEN);
  expect(html).not.toMatch(FORBIDDEN);
  expect(errors).toEqual([]);
}

async function assertInteractiveNames(page: Page) {
  const unnamed = await page.evaluate(() => {
    const accName = (el: Element): string => {
      const labelledby = el.getAttribute('aria-labelledby');
      if (labelledby) {
        return labelledby
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
          .join(' ')
          .trim();
      }
      const aria = el.getAttribute('aria-label')?.trim();
      if (aria) return aria;
      const title = el.getAttribute('title')?.trim();
      if (title) return title;
      if (el instanceof HTMLInputElement && el.type === 'image') {
        return el.alt.trim();
      }
      return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
    };
    const bad: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('a, button')) {
      if (el.closest('[hidden]')) continue;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (!accName(el)) bad.push(el.outerHTML.slice(0, 120));
    }
    return bad;
  });
  expect(unnamed, 'links/buttons without accessible names').toEqual([]);
}

async function assertHeadOnHome(page: Page) {
  await expect(page).toHaveTitle(/.+/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://flutics.com/');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /.+/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /.+/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
}

async function expectSection(page: Page, url: string) {
  await expect.poll(() => page.evaluate(() => location.pathname + location.hash)).toBe(url);
  await expect(page.locator(url.slice(url.indexOf('#')))).toBeInViewport();
}

async function assertOneH1(page: Page) {
  await expect(page.locator('h1')).toHaveCount(1);
}

async function assertImagesHaveAlt(page: Page) {
  const missing = await page.evaluate(() =>
    [...document.images].filter((img) => !(img.getAttribute('alt') ?? '').trim()).map((img) => img.src),
  );
  expect(missing, 'images missing alt').toEqual([]);
}

async function demoFrame(page: Page): Promise<Frame> {
  await page.locator('iframe').waitFor({ state: 'attached' });
  await expect.poll(() => page.frames().find((f) => /\/apps\/[^/]+\/\?/.test(f.url()))?.url() ?? '').not.toBe('');
  const frame = page.frames().find((f) => /\/apps\/[^/]+\/\?/.test(f.url()));
  if (!frame) throw new Error('demo app frame did not load');
  await frame.locator('body').waitFor();
  return frame;
}

const FROZEN_APPS = /\b(legal|marketing|people|roadmap)\b/i;

async function assertDemoFrame(frame: Frame) {
  await expect.poll(() => frame.evaluate(() => document.body.innerText.trim().length)).toBeGreaterThan(0);
  const overflow = await frame.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow, 'demo app horizontal overflow').toBe(false);
  const text = await frame.locator('body').innerText();
  expect(text).not.toMatch(FORBIDDEN);
  expect(text).not.toMatch(FROZEN_APPS);
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
    test.use({ reducedMotion: 'reduce' });
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize(viewport);
    });

    for (const route of ROUTES) {
      test(`loads ${route}`, async ({ page }) => {
        const errors = trackErrors(page);
        await page.goto(route);
        if (route === '/nope') await expect(page).toHaveURL('/');
        await assertPageHealthy(page, errors);
      });
    }

    test('home document head, landmarks, and internal-apps copy', async ({ page }) => {
      await page.goto('/');
      await assertHeadOnHome(page);
      await assertOneH1(page);
      await expect(page.locator('h1')).toContainText(/Internal business apps/i);
      await assertImagesHaveAlt(page);
      await assertInteractiveNames(page);
      await expect(page.locator('#templates')).toContainText(/Start from a working app/);
      await expect(page.locator('#templates')).toContainText(/flutics init my-app --template approvals/);
      await expect(page.locator('#suite')).toContainText(/Pilot/i);
      const bodyText = await page.locator('body').innerText();
      expect(bodyText).not.toMatch(FROZEN_APPS);
      expect(bodyText).not.toMatch(/\bdigital hub\b/i);
      expect(bodyText).not.toMatch(/\bsafely\b/i);
      await expect(page.locator('#resources a[href="/docs/dolibarr-migration"]')).toBeVisible();
      await expect(page.locator('#resources a[href="/docs/build-an-app"]')).toBeVisible();
      await expect(page.locator('#hero-demo-note')).toHaveCount(0);
      await expect(page.locator('#resources a[href="/docs/admin/self-hosting"]')).toBeVisible();
      await expect(page.locator('#resources a[href="/docs/admin/mcp"]')).toBeVisible();
      await expect(page.locator('#resources a[href="/docs/admin/self-hosting"] em')).toHaveText('Read guide');
      await expect(page.locator('#resources a[href="/docs/admin/mcp"] em')).toHaveText('Read guide');
    });

    test('business suite page modules and Dolibarr pitch', async ({ page }) => {
      await page.goto('/business-suite');
      await assertOneH1(page);
      await expect(page.locator('#apps')).toContainText(/Dolibarr/i);
      await expect(page.locator('#apps')).toContainText(/3-way/i);
      await expect(page.locator('#apps')).toContainText(/OFX/i);
      await expect(page.locator('#dolibarr a[href="/docs/dolibarr-migration"]')).toBeVisible();
    });

    test('header and footer links scroll to real sections', async ({ page }) => {
      for (const start of ['/', '/business-suite']) {
        await page.goto(start);
        const hrefs = await page
          .locator('header a[href*="#"], footer a[href*="#"]')
          .evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute('href')!))]);
        expect(hrefs.length).toBeGreaterThan(4);
        for (const href of hrefs) {
          await page.goto(start);
          // Dispatched, so links inside the closed phone menu are covered too.
          await page.locator(`a[href="${href}"]`).first().dispatchEvent('click');
          await expectSection(page, href);
        }
      }
    });

    test('/login document head and noindex', async ({ page }) => {
      await page.goto('/login');
      await expect(page).toHaveTitle(/Flutics/);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await assertOneH1(page);
      await assertImagesHaveAlt(page);
      await assertInteractiveNames(page);
    });

    test('landing paths use the demo, login, docs and contact URLs', async ({ page }) => {
      await page.goto('/');
      const expectLink = async (name: string | RegExp, href: string) => {
        const link = page.getByRole('link', { name }).first();
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('href', href);
      };
      await expectLink(/Live demo/i, '/demo');
      await expectLink(/Start your workspace/i, 'https://login.flutics.com');
      await expectLink(/Read the docs/i, '/docs');
      await expectLink(/Contact us/i, '#contact');
    });

    test('old section links still land on their content', async ({ page }) => {
      const moved = {
        '/#apps': '/business-suite#apps',
        '/#ai': '/#permissions',
        '/#platform': '/#hosting',
        '/#marketplace': '/#hosting',
        '/#problems': '/#top',
        '/#resources': '/#resources',
        '/#contact': '/#contact',
      };
      for (const [from, to] of Object.entries(moved)) {
        await page.goto('about:blank');
        await page.goto(from);
        await expectSection(page, to);
      }
    });

    test('live demo opens approvals in English with suite links in the bar', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/demo');
      await expect(page).toHaveURL(/\/w\/lumina\/apps\/approvals/);
      await expect(page.getByRole('link', { name: 'Business Suite' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Approvals' })).toBeVisible();
      const frame = await demoFrame(page);
      await expect(frame.getByRole('heading', { name: 'Approvals' })).toBeVisible();
      await expect(frame.locator('body')).toContainText('Conference ticket');
      await expect(frame.locator('body')).toContainText('Pending');
      await page.getByRole('link', { name: 'Business Suite' }).click();
      await expect(page).toHaveURL(/\/w\/lumina\/home/);
      await page.getByRole('link', { name: 'Approvals' }).click();
      await expect(page).toHaveURL(/\/w\/lumina\/apps\/approvals/);
      await assertPageHealthy(page, errors);
    });

    test('demo home shows KPI strip and Lumina folders', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/home');
      await expect(page.locator('.kpi .panel').filter({ hasText: 'Folders' })).toContainText('3');
      await expect(page.locator('body')).toContainText('Pedido a cobrança');
      await expect(page.locator('body')).toContainText('Operações');
      await assertPageHealthy(page, errors);
    });

    test('reset demo restores approvals after an approval', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/apps/approvals');
      const frame = await demoFrame(page);
      await frame.getByText('monitor', { exact: false }).click();
      await frame.getByRole('button', { name: 'Approve' }).click();
      await expect(frame.locator('body')).toContainText('Approved');
      await page.getByRole('button', { name: 'Reset demo' }).click();
      await expect(page).toHaveURL(/\/w\/lumina\/apps\/approvals/);
      const resetFrame = await demoFrame(page);
      await expect(resetFrame.getByRole('heading', { name: 'Approvals' })).toBeVisible();
      await expect(resetFrame.locator('body')).toContainText('27" monitor for the office');
      await assertPageHealthy(page, errors);
    });

    test('demo workspace lists the Business Suite apps', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/home');
      for (const name of ['Centro de comando', 'Vendas', 'Faturamento', 'Estoque', 'Importação', 'Inbox']) {
        await expect(page.locator('body')).toContainText(name);
      }
      const body = await page.locator('body').innerText();
      expect(body).not.toMatch(FROZEN_APPS);
      await assertPageHealthy(page, errors);
    });

    test('demo command center shows onboarding checklist', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/apps/command-center');
      const frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText('Primeiros passos');
      await expect(frame.locator('body')).toContainText('Pedidos');
      await assertDemoFrame(frame);
      await assertPageHealthy(page, errors);
    });

    test('demo sales quotes and billing pages load sample rows', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/apps/sales/orcamentos');
      let frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText('OR-26-0091');
      await assertDemoFrame(frame);

      await page.goto('/w/lumina/apps/billing/creditos');
      frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText(/Notas de crédito|crédito/i);
      await assertDemoFrame(frame);
      await assertPageHealthy(page, errors);
    });

    test('demo inventory stock and import mapping labels', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/apps/inventory');
      let frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText(/Estoque|Saldo|SKU/i);
      await assertDemoFrame(frame);

      await page.goto('/w/lumina/apps/import');
      frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText(/Clientes|Produtos|Fornecedores/i);
      await assertDemoFrame(frame);
      await assertPageHealthy(page, errors);
    });

    test('approvals create and reload keeps the new request', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/apps/approvals');
      const frame = await demoFrame(page);
      await frame.getByRole('button', { name: 'New request' }).click();
      await frame.getByRole('dialog').getByLabel('Title').fill('Playwright expense');
      await frame.getByRole('button', { name: 'Submit' }).click();
      await expect(frame.locator('body')).toContainText('Playwright expense');
      await page.reload();
      const again = await demoFrame(page);
      await expect(again.locator('body')).toContainText('Playwright expense');
      await assertPageHealthy(page, errors);
    });

    test('in-page # anchors on / resolve to ids', async ({ page }) => {
      await page.goto('/');
      const missing = await page.evaluate(() => {
        const bad: string[] = [];
        for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
          const href = a.getAttribute('href') ?? '';
          if (href === '#' || href.length < 2) continue;
          const id = href.slice(1);
          if (!document.getElementById(id)) bad.push(href);
        }
        return bad;
      });
      expect(missing).toEqual([]);
    });

    for (const route of DOC_ROUTES) {
      test(`docs ${route} structure and code blocks`, async ({ page }) => {
        const errors = trackErrors(page);
        await page.goto(route);
        await assertOneH1(page);
        await expect(page.locator('nav[aria-label="Documentation"]')).toBeVisible();
        await assertPageHealthy(page, errors);
        const copies = page.locator('.code-block .code-copy');
        const n = await copies.count();
        for (let i = 0; i < n; i++) {
          await expect(copies.nth(i)).toHaveAttribute('aria-label', /.+/);
        }
        const sidebarHrefs = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Documentation"] a[href^="/docs"]')].map(
            (a) => a.getAttribute('href'),
          ),
        );
        for (const href of sidebarHrefs) {
          if (!href) continue;
          const res = await page.request.get(href);
          expect(res.status(), href).toBeLessThan(400);
        }
        if (route === '/docs/skills') {
          const body = page.locator('body');
          for (const name of [
            'flutics-app-builder',
            'flutics-testing-and-review',
            'flutics-mcp-operator',
            'flutics-dolibarr-migration',
          ]) {
            await expect(body).toContainText(name);
          }
        }
      });
    }

    test('docs index and sidebar link to the two guides', async ({ page }) => {
      await page.goto('/docs');
      const buildLink = page.getByRole('link', { name: 'Build your first app', exact: true });
      await expect(buildLink).toBeVisible();
      await buildLink.click();
      await expect(page).toHaveURL('/docs/build-an-app');
      await expect(page.locator('h1')).toHaveText('Build your first app');

      await page.goto('/docs');
      await expect(
        page.getByRole('link', { name: 'Migrating from Dolibarr', exact: true }),
      ).toBeVisible();
      const sidebar =
        viewport.width === 390 ? page.locator('.docs-sidebar-mobile') : page.locator('.docs-side-desktop');
      if (viewport.width === 390) await sidebar.locator('summary').click();
      await sidebar.locator('a[href="/docs/dolibarr-migration"]').click();
      await expect(page).toHaveURL('/docs/dolibarr-migration');
      await expect(page.locator('h1')).toHaveText('Migrating from Dolibarr');
    });

    if (viewport.width === 390) {
      test('mobile menu closes on Escape and returns focus', async ({ page }) => {
        await page.goto('/');
        const menu = page.locator('.menu-btn');
        await menu.click();
        await expect(page.locator('header.lnav')).toHaveClass(/open/);
        await page.keyboard.press('Escape');
        await expect(page.locator('header.lnav')).not.toHaveClass(/open/);
        await expect(menu).toBeFocused();
      });

      test('docs mobile menu closes on Escape', async ({ page }) => {
        await page.goto('/docs');
        const menu = page.locator('.menu-btn');
        await menu.click();
        await expect(page.locator('header.lnav')).toHaveClass(/open/);
        await page.keyboard.press('Escape');
        await expect(page.locator('header.lnav')).not.toHaveClass(/open/);
        await expect(menu).toBeFocused();
      });

      test('/#contact scrolls #contact into view', async ({ page }) => {
        await page.goto('/#contact');
        // Settles below the 72px sticky header (scroll-padding-top is 80px).
        await expect
          .poll(() => page.evaluate(() => document.getElementById('contact')!.getBoundingClientRect().top))
          .toBeGreaterThanOrEqual(72);
        expect(await page.evaluate(() => document.getElementById('contact')!.getBoundingClientRect().top)).toBeLessThanOrEqual(120);
      });
    }
  });
}

test('static robots.txt and sitemap.xml', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(robots.headers()['content-type'] ?? '').toMatch(/text\/plain/);
  const robotsBody = await robots.text();
  expect(robotsBody).toContain('Allow: /');
  expect(robotsBody).toContain('Sitemap: https://flutics.com/sitemap.xml');
  expect(robotsBody).not.toMatch(/<!doctype html/i);

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type'] ?? '').toMatch(/xml/);
  const sitemapBody = await sitemap.text();
  expect(sitemapBody).toContain('<loc>https://flutics.com/</loc>');
  expect(sitemapBody).toContain('<loc>https://flutics.com/demo</loc>');
  expect(sitemapBody).toContain('<loc>https://flutics.com/business-suite</loc>');
  expect(sitemapBody).toContain('<loc>https://flutics.com/docs</loc>');
  expect(sitemapBody).toContain('<loc>https://flutics.com/docs/build-an-app</loc>');
  for (const { path } of DOC_PAGES) expect(sitemapBody).toContain(`<loc>https://flutics.com${path}</loc>`);
  expect(sitemapBody).not.toMatch(/<!doctype html/i);
});

test('internal path links on / respond', async ({ page, request }) => {
  await page.goto('/');
  await page.locator('a[href^="/"]').first().waitFor({ state: 'attached' });
  const hrefs = await page.evaluate(() => {
    const paths = new Set<string>();
    for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')) {
      const href = a.getAttribute('href') ?? '';
      if (href.startsWith('/#') || href === '/') continue;
      const path = href.split('#')[0];
      if (path) paths.add(path);
    }
    return [...paths];
  });
  expect(hrefs).toContain('/demo');
  expect(hrefs).toContain('/docs');
  expect(hrefs).toContain('/business-suite');
  for (const path of hrefs) {
    const res = await request.get(path);
    expect(res.status(), path).toBeLessThan(400);
  }
});