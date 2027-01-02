import { readFileSync } from 'node:fs';
import { expect, test, type Frame, type Page } from '@playwright/test';
import { DOC_PAGES } from '../src/docs/nav';

const DEMO_APP_SLUGS = Object.keys(
  JSON.parse(readFileSync(new URL('../demo-app/apps/SOURCE.json', import.meta.url), 'utf8')).apps,
);
const DEMO_APP_VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
] as const;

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

function liveAppFrame(page: Page): Frame | undefined {
  return page.frames().find((f) => !f.isDetached() && /\/apps\/[^/]+\/\?/.test(f.url()));
}

async function demoFrame(page: Page): Promise<Frame> {
  await page.locator('iframe').waitFor({ state: 'attached' });
  await expect.poll(() => liveAppFrame(page)?.url() ?? '').not.toBe('');
  const frame = liveAppFrame(page);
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

async function assertDemoBar(page: Page) {
  const bar = page.locator('.demo-bar');
  await expect(bar).toBeVisible();
  const barBox = await bar.boundingBox();
  expect(barBox).not.toBeNull();
  for (const loc of [
    bar.getByRole('link', { name: 'Business Suite' }),
    bar.getByRole('link', { name: 'Approvals', exact: true }),
    bar.getByRole('button', { name: 'Reset demo' }),
  ]) {
    await expect(loc).toBeVisible();
    const box = await loc.boundingBox();
    expect(box, 'demo bar control should have a box').not.toBeNull();
    expect(box!.y, 'control clipped above demo bar').toBeGreaterThanOrEqual(barBox!.y - 1);
    expect(box!.y + box!.height, 'control clipped below demo bar').toBeLessThanOrEqual(barBox!.y + barBox!.height + 1);
  }
}

async function approvalsFrame(page: Page) {
  return demoFrame(page);
}

async function pickOption(frame: Frame, label: string) {
  await frame.locator('.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option').filter({ hasText: new RegExp(`^${label}$`) }).click();
}

async function pickApprovalsFilter(frame: Frame, label: 'Pending' | 'Approved' | 'Rejected') {
  const wrap = frame.locator('.ant-select[aria-label="Status"]');
  // On phones the open request replaces the list.
  const back = frame.getByRole('button', { name: 'Back' });
  await expect(wrap.or(back).first()).toBeVisible();
  if (await back.isVisible()) await back.click();
  await expect(wrap).toBeVisible();
  const cur = (await wrap.locator('.ant-select-selection-item').textContent())?.trim();
  if (cur === label) return;
  await wrap.click();
  await pickOption(frame, label);
  await expect(wrap.locator('.ant-select-selection-item')).toHaveText(label);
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
      await assertDemoBar(page);
      await expect(page.locator('.demo-bar').getByRole('link', { name: 'Approvals', exact: true })).toHaveAttribute('aria-current', 'page');
      const frame = await demoFrame(page);
      await expect(frame.getByRole('heading', { name: 'Approvals' })).toBeVisible();
      await expect(frame.locator('body')).toContainText('Penetration test retainer');
      await expect(frame.locator('body')).toContainText('Pending');
      await page.locator('.demo-bar').getByRole('link', { name: 'Business Suite' }).click();
      await expect(page).toHaveURL(/\/w\/lumina\/home/);
      await expect(page.locator('.demo-bar').getByRole('link', { name: 'Business Suite' })).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('body')).toContainText('Sales');
      await expect(page.locator('body')).toContainText('Order to cash');
      await assertDemoBar(page);
      await page.locator('.demo-bar').getByRole('link', { name: 'Approvals', exact: true }).click();
      await expect(page).toHaveURL(/\/w\/lumina\/apps\/approvals/);
      await assertPageHealthy(page, errors);
    });

    test('demo home shows KPI strip and Lumina folders', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/home');
      await expect(page.locator('.kpi .panel').filter({ hasText: 'Folders' })).toContainText('3');
      await expect(page.locator('body')).toContainText('Order to cash');
      await expect(page.locator('body')).toContainText('Operations');
      await assertPageHealthy(page, errors);
    });

    test('approvals approve persists and reset restores pending', async ({ page }) => {
      const errors = trackErrors(page);
      const monitor = '27" monitor for prototyping lab';
      await page.goto('/w/lumina/apps/approvals');
      const frame = await approvalsFrame(page);
      await pickApprovalsFilter(frame, 'Pending');
      await expect(frame.locator('body')).toContainText(monitor);
      await frame.getByText('monitor', { exact: false }).first().click();
      await frame.getByRole('button', { name: 'Approve' }).click();
      await pickApprovalsFilter(frame, 'Pending');
      await expect(frame.locator('body')).not.toContainText(monitor);
      await pickApprovalsFilter(frame, 'Approved');
      await expect(frame.locator('body')).toContainText(monitor);
      await page.reload();
      const reloaded = await approvalsFrame(page);
      await pickApprovalsFilter(reloaded, 'Approved');
      await expect(reloaded.locator('body')).toContainText(monitor);
      await pickApprovalsFilter(reloaded, 'Pending');
      await expect(reloaded.locator('body')).not.toContainText(monitor);
      const loaded = page.waitForEvent('load');
      await page.getByRole('button', { name: 'Reset demo' }).click();
      await loaded;
      await expect(page).toHaveURL(/\/w\/lumina\/apps\/approvals/);
      const resetFrame = await approvalsFrame(page);
      await pickApprovalsFilter(resetFrame, 'Approved');
      await expect(resetFrame.locator('body')).not.toContainText(monitor);
      await pickApprovalsFilter(resetFrame, 'Pending');
      await expect(resetFrame.locator('body')).toContainText(monitor);
      await assertPageHealthy(page, errors);
    });

    test('approvals reject requires a reason', async ({ page }) => {
      const errors = trackErrors(page);
      const title = 'Annual CAD license';
      await page.goto('/w/lumina/apps/approvals');
      const frame = await approvalsFrame(page);
      await pickApprovalsFilter(frame, 'Pending');
      await frame.getByText(title, { exact: false }).first().click();
      await frame.getByRole('button', { name: 'Reject' }).click();
      await expect(frame.getByText('A reason is required to reject')).toBeVisible();
      await pickApprovalsFilter(frame, 'Pending');
      await expect(frame.locator('body')).toContainText(title);
      await frame.getByText(title, { exact: false }).first().click();
      await frame.getByLabel('Decision reason').fill('Not in this quarter budget');
      await frame.getByRole('button', { name: 'Reject' }).click();
      await pickApprovalsFilter(frame, 'Pending');
      await expect(frame.locator('body')).not.toContainText(title);
      await pickApprovalsFilter(frame, 'Rejected');
      await expect(frame.locator('body')).toContainText(title);
      await assertPageHealthy(page, errors);
    });

    test('demo workspace lists the Business Suite apps', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/home');
      for (const name of ['Command Center', 'Sales', 'Billing', 'Inventory', 'Import', 'Inbox']) {
        await expect(page.locator('body')).toContainText(name);
      }
      const body = await page.locator('body').innerText();
      expect(body).not.toMatch(FROZEN_APPS);
      expect(body).not.toMatch(/Iluminação Ltda/);
      await assertPageHealthy(page, errors);
    });

    test('demo command center shows onboarding checklist', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/apps/command-center');
      const frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText(/Getting started|First steps/i);
      await expect(frame.getByRole('link', { name: 'Import from Dolibarr' })).toBeVisible();
      await assertDemoFrame(frame);
      await assertPageHealthy(page, errors);
    });

    test('demo sales billing inventory import samples and navigation', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/apps/sales/orcamentos');
      let frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText('OR-26-0091');
      await expect(frame.locator('body')).toContainText('Hotel Serra Azul');
      await frame.getByRole('link', { name: 'Pipeline' }).click();
      await expect(frame.locator('body')).toContainText(/Negotiation|Proposal|Pipeline/i);
      await assertDemoFrame(frame);

      await page.goto('/w/lumina/apps/billing/creditos');
      frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText('NC-26-0001');
      await expect(frame.locator('body')).toContainText('Hotel Serra Azul');
      await assertDemoFrame(frame);

      await page.goto('/w/lumina/apps/inventory');
      frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText('DV-LIS');
      await frame.getByPlaceholder('Search SKU or name').fill('DV-LIS');
      await expect(frame.locator('body')).toContainText('Difusor vidro opalino Lis');
      await assertDemoFrame(frame);

      await page.goto('/w/lumina/apps/import');
      frame = await demoFrame(page);
      await expect(frame.locator('body')).toContainText('Customers');
      await expect(frame.locator('body')).toContainText('Products');
      await expect(frame.locator('body')).toContainText('Supplier bills');
      await assertDemoFrame(frame);
      await assertPageHealthy(page, errors);
    });

    test('approvals create and reload keeps the new request', async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto('/w/lumina/apps/approvals');
      const frame = await demoFrame(page);
      await frame.getByRole('button', { name: 'New request' }).click();
      const dialog = frame.getByRole('dialog');
      await dialog.getByLabel('Title').fill('Playwright expense');
      await dialog.getByLabel('Amount').fill('42');
      await dialog.getByLabel('Category').click();
      await pickOption(frame, 'Other');
      await dialog.getByLabel('Cost center').fill('TST-99');
      await dialog.getByLabel('Needed by').fill('2027-12-01');
      await dialog.getByRole('button', { name: 'Submit' }).click();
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

      test('demo bar shows reset failure message when storage write fails', async ({ page }) => {
        await page.addInitScript(() => {
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: unknown[]) {
            if ((window as unknown as { __failDemoReset?: boolean }).__failDemoReset) {
              throw new Error('demo reset blocked');
            }
            return origPut.apply(this, args);
          };
        });
        await page.goto('/w/lumina/apps/approvals');
        await page.evaluate(() => {
          (window as unknown as { __failDemoReset: boolean }).__failDemoReset = true;
        });
        await page.locator('.demo-bar').getByRole('button', { name: 'Reset demo' }).click();
        await expect(page.locator('.demo-bar')).toContainText('Reset failed');
        const box = await page.locator('#demo-note').boundingBox();
        expect(box?.height ?? 0).toBeGreaterThan(0);
      });
    }
  });
}

for (const viewport of DEMO_APP_VIEWPORTS) {
  test(`every demo app renders at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    test.setTimeout(120_000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.setViewportSize(viewport);

    const assertSlug = async (slug: string) => {
      errors.length = 0;
      await page.goto(`/w/lumina/apps/${slug}`);
      const frame = await demoFrame(page);
      await expect.poll(() => frame.evaluate(() => document.body.innerText.trim().length), { message: slug, timeout: 20_000 }).toBeGreaterThan(40);
      const text = await frame.locator('body').innerText();
      expect(text, slug).not.toMatch(/This app crashed|\bundefined\b|\bNaN\b|Invalid Date/);
      expect(errors, slug).toEqual([]);
    };

    for (const slug of DEMO_APP_SLUGS) await assertSlug(slug);

    await page.goto('/w/lumina/apps/production');
    const production = await demoFrame(page);
    await expect(production.locator('body')).toContainText('Dobra');

    await page.goto('/w/lumina/apps/sales/pedidos');
    const sales = await demoFrame(page);
    await expect(sales.locator('body')).toContainText('Awaiting payment');

    await page.goto('/w/lumina/apps/shipping');
    const shipping = await demoFrame(page);
    await expect(shipping.locator('body')).toContainText(/4 volumes|4 vol\./);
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