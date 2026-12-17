import { test, expect } from '@playwright/test';

for (const width of [1365, 1024, 390]) {
  test(`authoring controls fit at ${width}px and show keyboard focus`, async ({page}) => {
    await page.setViewportSize({width, height: 800});
    await page.goto('./');
    await page.getByRole('button',{name:'Assessment',exact:true}).click();
    const title = page.locator('.test-title');
    await expect(title).toBeVisible();
    const header = page.locator('.app-header');
    if (width >= 1024) {
      expect(await page.locator('.nav-tabs').evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(86);
      expect(await title.evaluate(el => el.clientHeight)).toBeLessThanOrEqual(32);
    }
    await header.locator('button:enabled').first().focus();
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus-visible')).toHaveCSS('outline-style', 'solid');
    await title.fill('LongTitle'.repeat(12));
    for (const pane of ['.app-header', '.nav-tabs', '.editor-area', '.rightbar', 'body']) {
      expect(await page.locator(pane).evaluate(el => el.scrollWidth - el.clientWidth), pane).toBeLessThanOrEqual(1);
    }
  });
}

test('the first question starts in view and selection remains distinct', async ({page}) => {
  await page.setViewportSize({width: 1365, height: 900});
  await page.goto('./');
 await page.locator('.question-row').first().click();
  await expect(page.getByRole('heading', {name: 'Question 1', exact: true})).toBeInViewport();
  await page.getByTitle('Add section', {exact: true}).click();
  const selected = page.locator('.side-item.selected').first();
  const other = page.locator('.side-item:not(.selected)').first();
  await expect(other).toBeVisible();
  const background = (el: Element) => getComputedStyle(el).backgroundColor;
  expect(await selected.evaluate(background)).not.toEqual(await other.evaluate(background));
});
