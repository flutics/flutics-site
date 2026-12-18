import { expect, test, type Page } from '@playwright/test';

const FORBIDDEN = /meadow|allan|brunstein|allanbr|app\.allanbr\.net/i;
const ROUTES = ['/', '/login', '/demo', '/nope'] as const;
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
    () => Array.from(document.images).filter((img) => img.loading !== 'lazy' && (!img.complete || img.naturalWidth === 0)).length,
  );
  expect(brokenImages, 'broken images').toBe(0);

  const text = (await page.locator('body').innerText()) ?? '';
  const html = await page.content();
  expect(text).not.toMatch(FORBIDDEN);
  expect(html).not.toMatch(FORBIDDEN);
  expect(errors).toEqual([]);
}

for (const viewport of VIEWPORTS) {
  test.describe(`${viewport.width}x${viewport.height}`, () => {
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

    test('in-page # anchors on / resolve to ids', async ({ page }) => {
      await page.goto('/');
      const missing = await page.evaluate(() => {
        const bad: string[] = [];
        for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
          const href = a.getAttribute('href') ?? '';
          if (href === '#' || href.length < 2) continue;
          const id = decodeURIComponent(href.slice(1));
          if (!document.getElementById(id)) bad.push(href);
        }
        return bad;
      });
      expect(missing).toEqual([]);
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

      test('/#contact scrolls #contact into view', async ({ page }) => {
        await page.goto('/#contact');
        // The page scrolls smoothly, so poll until it settles under the sticky header.
        await expect
          .poll(() => page.evaluate(() => document.getElementById('contact')!.getBoundingClientRect().top))
          .toBeGreaterThanOrEqual(0);
        await expect
          .poll(() => page.evaluate(() => document.getElementById('contact')!.getBoundingClientRect().top))
          .toBeLessThanOrEqual(120);
      });
    }
  });
}