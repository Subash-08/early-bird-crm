const { chromium } = require('@playwright/test');
const fs = require('node:fs/promises');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({serviceWorkers:'block'});await page.route('**/api/**',r=>r.fulfill({status:401,json:{error:'Please sign in.'}}));
 await fs.mkdir('tmp/brand-review-auth',{recursive:true});let screens=0;
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});
  for(const name of ['login','activation']){
   await page.goto('http://localhost:3100/'+(name==='login'?'':'activate'));
   await page.locator('.auth-page').waitFor();await page.evaluate(()=>document.fonts.ready);
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw new Error('Overflow: '+name+' '+width);
   await page.screenshot({path:'tmp/brand-review-auth/'+name+'-'+width+'.png',fullPage:true});screens++;
  }
 }
 console.log(JSON.stringify({authScreens:screens,overflow:[]}));
 }finally{await browser.close();}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
