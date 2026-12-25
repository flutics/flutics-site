import { expect, test, type Page } from '@playwright/test';

const FORBIDDEN = /meadow|allan|brunstein|allanbr|app\.allanbr\.net/i;
const ROUTES = [
  '/',
  '/login',
  '/demo',
  '/docs',
  '/docs/build-an-app',
  '/docs/manifest',
  '/docs/cross-app',
  '/docs/cli',
  '/docs/dolibarr-migration',
  '/docs/skills',
  '/nope',
] as const;
const DOC_ROUTES = [
  '/docs',
  '/docs/build-an-app',
  '/docs/manifest',
  '/docs/cross-app',
  '/docs/cli',
  '/docs/dolibarr-migration',
  '/docs/skills',
] as const;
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

async function assertOneH1(page: Page) {
  await expect(page.locator('h1')).toHaveCount(1);
}

async function assertImagesHaveAlt(page: Page) {
  const missing = await page.evaluate(() =>
    [...document.images].filter((img) => !(img.getAttribute('alt') ?? '').trim()).map((img) => img.src),
  );
  expect(missing, 'images missing alt').toEqual([]);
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

    test('home document head, landmarks, and suite copy', async ({ page }) => {
      await page.goto('/');
      await assertHeadOnHome(page);
      await assertOneH1(page);
      await assertImagesHaveAlt(page);
      await assertInteractiveNames(page);
      const suite = page.locator('#apps');
      await expect(suite).toContainText(/Dolibarr/i);
      await expect(suite).toContainText(/PDF/i);
      await expect(suite).toContainText(/CSV/i);
      await expect(suite).toContainText(/3-way/i);
      await expect(suite).toContainText(/OFX/i);
      await expect(suite).not.toContainText(/Roadmap/i);
    });

    test('/login document head and noindex', async ({ page }) => {
      await page.goto('/login');
      await expect(page).toHaveTitle(/Flutics/);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
      await assertOneH1(page);
      await assertImagesHaveAlt(page);
      await assertInteractiveNames(page);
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
        expect(n).toBeGreaterThan(0);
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
  expect(sitemapBody).toContain('<loc>https://flutics.com/docs</loc>');
  expect(sitemapBody).toContain('<loc>https://flutics.com/docs/build-an-app</loc>');
  expect(sitemapBody).toContain('<loc>https://flutics.com/docs/dolibarr-migration</loc>');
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
  for (const path of hrefs) {
    const res = await request.get(path);
    expect(res.status(), path).toBeLessThan(400);
  }
});