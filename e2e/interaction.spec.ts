import {test,expect} from '@playwright/test';
import {fixture,importAssessment,generate} from './fixtures';

test('outline keys move focus independently, F2 edits and Escape returns',async({page})=>{
  await page.goto('./');
  await importAssessment(page,fixture());
  const rows=page.locator('.question-rows .question-row');
  await rows.first().press('ArrowDown');
  await expect(rows.nth(1)).toBeFocused();
  await expect(rows.first()).toHaveAttribute('aria-current','true');
  await page.keyboard.press('F2');
  const stem=page.getByRole('textbox',{name:'Question stem',exact:true});
  await expect(stem).toBeFocused();
  await expect(stem).toContainText('Speed calculation');
  await stem.press('Home');
  await page.keyboard.type('New ');
  await stem.press('Escape');
  await expect(rows.nth(1)).toBeFocused();
  await rows.first().press('F2');
  await stem.press('Control+z');
  await expect(stem).toContainText('Which formula represents water?');
  await rows.nth(1).click();
  await expect(stem).toContainText('New Speed calculation');
});

test('format controls have one tab stop and announce selection',async({page})=>{
  await page.goto('./');
 await page.locator('.question-row').first().click();
  const toolbar=page.locator('.editor-area .toolbar').first();
  await toolbar.getByText('Bold').press('ArrowRight');
  const italic=toolbar.getByText('Italic');
  await expect(italic).toBeFocused();
  await italic.press('Enter');
  await expect(italic).toHaveAttribute('aria-pressed','true');
  await italic.press('Tab');
  await expect(page.getByRole('textbox',{name:'Question stem',exact:true})).toBeFocused();
});

for(const width of [390,768]) test('pane shortcuts and document fit at '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  await page.goto('./');
  await importAssessment(page,fixture());
  const jump=async(name:string,target:string)=>{
    await page.getByRole('button',{name,exact:true}).click();
    await expect(page.locator(target)).toBeFocused();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  };
  await jump('Inspector','.rightbar');
  await jump('Editor','.editor-area');
  await generate(page);
  await jump('Preview','.print-page');
  await jump('Exports','#exports');
  await page.getByRole('button',{name:'Import existing test'}).click();
  await page.getByLabel('Assessment source').fill('1. Which number is even?\nA. 1\nB. 2\nAnswer: B');
  await page.getByRole('button',{name:'Detect sections and questions'}).click();
  await jump('Review','.import-review');
  await jump('Source','.import-source');
});
