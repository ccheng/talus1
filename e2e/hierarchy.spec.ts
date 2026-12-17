import {test,expect} from '@playwright/test';
import {fixture,importAssessment} from './fixtures';

test('A: assessment, section and question own the centre, inspector follows context',async({page})=>{
 await page.goto('./');
 const nav=page.locator('.sidebar');
 await expect(page.getByRole('tab')).toHaveText(['Versions','Bulk Shuffle']);
 await expect(page.locator('main .test-title')).toBeVisible();
 await expect(page.locator('.question-properties input').first()).toBeDisabled();
 await page.getByRole('tab',{name:'Bulk Shuffle'}).click();
 await expect(page.getByLabel('Apply to').locator('option')).toHaveCount(1);
 await nav.locator('.section-row').first().click();
 await page.getByLabel('Section name').fill('Alpha');
 await expect(page.getByLabel('Apply to').locator('option')).toHaveCount(2);
 await nav.getByTitle('Add section').click();
 await expect(page.getByLabel('Section name')).toBeVisible();
 await expect(nav.locator('.question-rows')).toHaveCount(2);
 page.on('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Delete section'}).click();
 await expect(page.getByLabel('Section name')).toHaveValue('Alpha');
 await nav.locator('.question-row').first().click();
 await expect(page.getByRole('textbox',{name:'Question stem'})).toBeVisible();
});

test('B: new group, membership, preview and safe ungroup',async({page})=>{
 await page.goto('./');
 await page.getByRole('button',{name:'+ Group',exact:true}).first().click();
 await page.getByRole('textbox',{name:'Shared group material',exact:true}).fill('Shared text');
 await page.getByRole('button',{name:'Add member'}).click();
 await page.getByLabel('Move question 3 up').click();
 await page.locator('.group-nav .question-row').first().click();
 await expect(page.locator('.stimulus')).toContainText('Shared text');
 await page.getByRole('button',{name:'Edit group',exact:true}).click();
 await expect(page.getByRole('button',{name:'Ungroup questions'})).toBeDisabled();
 await page.getByLabel('Keep shared material in').selectOption('section');
 await page.getByRole('button',{name:'Ungroup questions'}).click();
 await expect(page.locator('.group-nav')).toHaveCount(0);
 await expect(page.getByRole('textbox',{name:'Section instructions',exact:true})).toContainText('Shared text');
});

test('C: reverse Shift selection and group boundary',async({page})=>{
 await page.goto('./');
 await importAssessment(page,fixture());
 const rows=page.locator('.question-row');
 await rows.nth(2).click();
 await rows.nth(1).click({modifiers:['Shift']});
 await expect(page.locator('.question-row.selected')).toHaveCount(2);
 await rows.nth(1).click({button:'right'});
 await page.getByRole('menuitem',{name:'Group questions'}).click();
 await expect(page.locator('.group-nav .question-row')).toHaveCount(2);
 await rows.first().click();
 await rows.nth(2).click({modifiers:['Shift']});
 await expect(page.locator('.question-row.selected')).toHaveCount(1);
});

test('C: narrow-screen picker groups backwards and stops at existing groups',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('./');
 await importAssessment(page,fixture());
 const rows=page.locator('.question-row');
 await rows.nth(1).click();
 const picker=page.getByLabel('Group through question');
 await expect(picker.locator('option')).toHaveText(['Choose last question…','Question 1','Question 3']);
 await picker.selectOption({label:'Question 1'});
 await page.getByRole('button',{name:'Group questions',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Question group 1–2'})).toBeVisible();
 await rows.nth(2).click();
 await expect(picker).toHaveCount(0);
});
