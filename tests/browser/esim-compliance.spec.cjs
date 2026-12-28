const {test, expect} = require('@playwright/test');
const root = '/courses/esim-compliance-essentials';
const modules = ['ecosystem','standards','assurance','trust','simphone','capstone'];
for(const theme of ['light','dark']) {
 test('eSIM public learning routes and formative feedback in '+theme,async({page,context})=>{
  await context.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:4173'?route.continue():route.abort('blockedbyclient'));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const [i,name] of ['',...modules].entries()){
   await page.emulateMedia({colorScheme:theme});
   await page.goto(i?root+'/module-'+String(i).padStart(2,'0')+'-'+name:root);
   await page.waitForLoadState('networkidle');
   await page.evaluate(t=>document.documentElement.setAttribute('data-theme',t),theme);
   await expect(page.locator('.esim-course h1')).toBeVisible();
   await expect(page.locator('.esim-status')).toContainText('Independent subject review is pending');
   await expect(page.locator('.esim-course a[href*="course-registration/?course=SWA-ESIM-COMP-101"]').first()).toBeVisible();
   await expect(page.locator('.esim-course .ghp-course-navigation').first()).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
   if(i>0) {
    const checks=page.locator('.esim-check');
    await expect(checks).toHaveCount(2);
    for(const check of await checks.all()){
     await check.locator('summary').focus();
     await page.keyboard.press('Enter');
     await expect(check).toHaveAttribute('open','');
     await expect(check.locator('p')).toContainText('Feedback:');
    }
   } else {
    const href=await page.getByRole('link',{name:'Download the course pack (ZIP)'}).getAttribute('href');
    const response=await page.request.get(href);
    expect(response.ok()).toBe(true);
    expect((await response.body()).subarray(0,2).toString()).toBe('PK');
   }
  }
  expect(errors).toEqual([]);
 });
}
