import { test, expect } from '@playwright/test';
import { fixture, importAssessment } from './fixtures';

test('outline follows sections and inspector tracks edits without moving the question', async ({page}) => {
  await page.goto('./');
  await importAssessment(page,fixture('Workspace'));
  const outline = page.locator('.sidebar');
  await expect(page.locator('.workspace-status')).toContainText('3 sections · 8 questions');
  await outline.getByRole('button',{name:/Applications/}).click();
  await expect(page.getByLabel('Section name')).toHaveValue('Applications');
  await outline.getByRole('button',{name:/^Question 2 /}).click();
  await expect(page.locator('.editor-area h2').first()).toHaveText('Question 2');
  await page.getByRole('button',{name:'Section properties'}).click();
  await page.getByLabel('Section name').fill('Renamed');
  await expect(outline.getByText('Renamed',{exact:false})).toBeVisible();
  await expect(page.locator('.editor-area h2').first()).toBeInViewport();
  await page.getByRole('button',{name:'Generation settings'}).click();
  await expect(page.getByLabel('Reproducibility seed')).toBeInViewport();
});

test('splitters support keys and dragging, then yield to narrow screens',async ({page})=>{
  await page.goto('./');
  const left=page.getByRole('separator',{name:'Outline width'});
  await expect(left).toBeVisible();
  const width=()=>page.locator('.sidebar').evaluate(e=>e.clientWidth);
  const start=await width();
  await left.press('ArrowRight');
  expect(await width()).toBeGreaterThan(start);
  await left.press("End");
  expect(await width()).toBe(Number(await left.getAttribute("aria-valuemax")));
  await left.press("Home");
  expect(await width()).toBe(Number(await left.getAttribute("aria-valuemin")));
  const right=page.getByRole('separator',{name:'Inspector width'});
  const box=(await right.boundingBox())!;
  await page.mouse.move(box.x+2,box.y+50);
  await page.mouse.down();
  await page.mouse.move(box.x-48,box.y+50);
  await page.mouse.up();
  expect((await right.boundingBox())!.x).toBeLessThan(box.x-40);
  for(const width of [1024,768,390]){
    await page.setViewportSize({width,height:768});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await expect(left).toBeHidden();
});
