import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const QUOTE = 'blockquote.quote-text';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.locator(QUOTE)).toBeVisible();
});

test('opens directly into a quotation, advances without repeats and remembers it', async ({ page }) => {
  const first = await page.locator(QUOTE).innerText();
  expect(first.length).toBeGreaterThan(10);

  await page.getByRole('button', { name: /Next wisdom/i }).click();
  await page.waitForFunction(
    (oldText) => document.querySelector('blockquote.quote-text')?.textContent !== oldText,
    first
  );
  const second = await page.locator(QUOTE).innerText();
  expect(second).not.toBe(first);

  await page.reload();
  await expect(page.locator(QUOTE)).toHaveText(second);
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
});

test('saves a quotation, finds it in Favorites and removes it', async ({ page }) => {
  const quote = await page.locator(QUOTE).innerText();
  const save = page.getByRole('button', { name: /^Save$/ });
  await save.click();
  await expect(page.getByRole('button', { name: /^Saved$/ })).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  await expect(page.getByRole('button', { name: /^Saved$/ })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('link', { name: 'Favorites' }).click();
  await expect(page.getByRole('heading', { name: 'Saved wisdom' })).toBeVisible();
  await expect(page.locator('.saved-list')).toContainText(quote.slice(0, 30));

  await page.getByRole('button', { name: /Remove the quotation/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Nothing kept yet' })).toBeVisible();
});

test('reading preferences persist across a reload', async ({ page }) => {
  await page.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('radio', { name: 'Dark' }).check();
  await page.getByRole('radio', { name: 'Large' }).check();
  await page.getByLabel('Image-free reading').check();
  await page.getByLabel('Reduce motion').check();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large');
  await expect(page.locator('html')).toHaveAttribute('data-images', 'off');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-text-size', 'large');
  await expect(page.locator('html')).toHaveAttribute('data-images', 'off');
});

test('remembers translation language and caches the translated quotation', async ({ page }) => {
  await page.route('https://api.mymemory.translated.net/get**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        responseData: { translatedText: 'Una traducción de prueba', match: 0.9 },
        responseStatus: 200,
        quotaFinished: false
      })
    });
  });

  await page.getByRole('button', { name: 'Translate this quotation' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Language to translate into')).toBeVisible();
  await expect(dialog.getByLabel('Language to translate into')).toContainText('Other language…');
  await dialog.getByLabel('Language to translate into').selectOption('es');
  await dialog.getByRole('button', { name: 'Translate' }).click();

  await expect(page.locator('.translation-text')).toHaveText('Una traducción de prueba');
  await expect(page.locator('.translation-label')).toContainText('Spanish');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Show translation' })).toBeVisible();
  await page.getByRole('button', { name: 'Show translation' }).click();
  await expect(page.locator('.translation-text')).toHaveText('Una traducción de prueba');

  await page.getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByLabel('Default translation language')).toContainText('Spanish');
});

test('the collection eventually reaches a graceful exhausted state', async ({ page }) => {
  for (let i = 0; i < 45; i += 1) {
    if (await page.getByText('You have explored every available thought').isVisible()) break;
    const before = await page.locator(QUOTE).innerText();
    await page.getByRole('button', { name: /Next wisdom/i }).click();
    await page.waitForFunction(
      (oldText) =>
        document.querySelector('blockquote.quote-text')?.textContent !== oldText ||
        Boolean(document.querySelector('.exhausted')),
      before
    );
  }
  await expect(page.getByText('You have explored every available thought')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Visit Favorites' })).toBeVisible();
});

test('shows only the four reading actions in the requested order', async ({ page }) => {
  const labels = await page
    .locator('.actions')
    .first()
    .locator('button')
    .evaluateAll((buttons) =>
      buttons.map((button) => button.getAttribute('aria-label') || button.textContent?.trim() || '')
    );
  expect(labels.slice(0, 4)).toEqual(['Translate this quotation', 'Copy', 'Share', 'Save']);

  await expect(page.getByRole('button', { name: /Download image/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /What do you need today/i })).toHaveCount(0);
  await expect(page.getByText(/Swipe left or press/i)).toHaveCount(0);
  await expect(page.getByRole('contentinfo')).toHaveCount(0);
});

test('holds together at narrow mobile widths', async ({ page }) => {
  for (const width of [320, 375, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await page.goto('/');
    await expect(page.locator(QUOTE)).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }

  for (const size of [{ width: 812, height: 375 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(size);
    await page.goto('/');
    await expect(page.locator(QUOTE)).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }
});

test('key reading pages have no serious accessibility violations', async ({ page }) => {
  for (const path of ['/', '/favorites', '/settings']) {
    await page.goto(path);
    await page.waitForTimeout(450);
    const results = await new AxeBuilder({ page }).analyze();
    const serious = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical'
    );
    expect(serious, `${path}: ${serious.map((v) => v.id).join(', ')}`).toEqual([]);
  }
});

test('editorial dashboard unlocks and reports collection health', async ({ page }) => {
  await page.goto('/admin');
  await page.getByLabel('Editorial key').fill('timeless-wisdom-quotes-local-editor');
  await page.getByRole('button', { name: /Unlock editorial tools/ }).click();
  await expect(page.getByRole('heading', { name: 'Editorial dashboard' })).toBeVisible();
  await expect(page.getByText('Published', { exact: true })).toBeVisible();
  await expect(page.getByText('Regional representation')).toBeVisible();
});
