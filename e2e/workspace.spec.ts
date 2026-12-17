import { test, expect } from '@playwright/test';
import { fixture, importAssessment } from './fixtures';

test('outline follows sections and inspector tracks edits without moving the question', async ({page}) => {
  await page.goto('./');
  await importAssessment(page,fixture('Workspace'));
  const outline = page.locator('.sidebar');
  await expect(page.locator('.workspace-status')).toContainText('3 sections · 8 questions');
  await outline.getByRole('button',{name:/Applications/}).click();
  await expect(page.getByLabel('Section name')).toHaveValue('Applications');
  await outline.getByRole('group',{name:'Applications'}).getByRole('button',{name:/^Question 2 /}).click();
  await expect(page.locator('.editor-area h2').first()).toHaveText('Question 2');
  await outline.getByRole('button',{name:/Applications/}).click();
  await page.getByLabel('Section name').fill('Renamed');
  await expect(outline.getByText('Renamed',{exact:false})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Section settings'})).toBeInViewport();
  await page.getByRole('tab',{name:'Versions'}).click();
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

test('inspector tabs isolate settings, retain edits and scroll, and keep validation available',async({page})=>{
  await page.setViewportSize({width:1100,height:540});
  await page.goto('./');
  const tabs=page.getByRole('tab');
  await expect(tabs).toHaveText(['Versions','Bulk Shuffle']);
  const panel=page.getByRole('tabpanel');
  await panel.evaluate(el=>el.scrollTop=120);
  const offset=await panel.evaluate(el=>el.scrollTop);
  expect(offset).toBeGreaterThan(0);
  await tabs.first().press('ArrowRight');
  await expect(tabs.nth(1)).toBeFocused();
  await expect(panel).toHaveCount(1);
  await expect(page.getByLabel('Reproducibility seed')).toBeHidden();
  const title=page.locator('.test-title');
  await title.fill('Keep this draft');
  await tabs.nth(1).press('End');
  await expect(panel).toHaveAccessibleName('Bulk Shuffle');
  await expect(page.getByRole('button',{name:'Generate',exact:true})).toBeInViewport();
  await expect(page.locator('.rightbar .validation').first()).toBeInViewport();
  await tabs.last().press('Home');
  expect(await panel.evaluate(el=>el.scrollTop)).toBe(offset);
  await tabs.nth(1).click();
  await expect(title).toHaveValue('Keep this draft');
});
