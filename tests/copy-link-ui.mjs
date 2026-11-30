import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {trustedDraft} from '../lib/trusted-intake.mjs';
import defaults from '../lib/site-content-defaults.json' with {type:'json'};
const {chromium}=createRequire(import.meta.url)('playwright');
const base=(await trustedDraft({text:'Cho thuê mặt bằng Thanh Xuân\nDiện tích 80m2\nMặt tiền 7m\nGiá thuê 14tr/tháng'})).public_data;
const posts=[{...base,id:1800000000000,slug:'live-1800000000000',href:'/tin?slug=live-1800000000000',transactionType:'both',salePrice:3000,price:14}];let mediaRequests=0;
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
try{const page=await browser.newPage(),errors=[];await page.addInitScript(()=>{window.copiedLinks=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{if(window.blockClipboard)throw Error('blocked');window.copiedLinks.push(value);}}});});page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',async route=>{
 const u=new URL(route.request().url());if(u.origin!=='https://concise.test')return route.abort();
 if(u.pathname==='/listings-data.js')return route.fulfill({body:'window.RENTAL_LISTINGS=[];',contentType:'application/javascript'});
 if(u.pathname.startsWith('/api/')){
  if(u.pathname==='/api/files'&&u.searchParams.get('action')==='public-media')mediaRequests++;
  if(u.pathname==='/api/catalog'&&!u.search)return route.fulfill({json:{posts:posts,inventory:{},hot:{},hotSelected:{}}});
  if(u.searchParams.get('view')==='site-content')return route.fulfill({json:{content:defaults,logo:{url:'/logo.png'}}});
  return route.fulfill({json:{items:[],posts:[],authenticated:false,canViewTotal:false}});
 }
 const file=u.pathname==='/'?'index.html':u.pathname==='/tin'?'tin.html':u.pathname.slice(1);try{return route.fulfill({body:await readFile(file==='tin.html'?'lib/property-shell.html':'public/'+file),contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':file.endsWith('.html')?'text/html':file.endsWith('.json')?'application/json':undefined});}catch{return route.fulfill({status:404,body:''});}
 });
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});
  for(const mode of ['rent','sale'])for(const path of ['/?transaction='+mode,'/tin?slug=live-1800000000000&transaction='+mode]){
   await page.goto('https://concise.test'+path,{waitUntil:'networkidle'});const button=page.locator('[data-share-action="copy-link"]').first();await button.waitFor();const before=mediaRequests;await button.hover();await button.click();await page.waitForFunction(()=>window.copiedLinks.length>0);
   const expected='https://nguonchothue.vn/tin?slug=live-1800000000000'+(mode==='sale'?'&transaction=sale':'')+'&share=2-initial';assert.equal(await page.evaluate(()=>window.copiedLinks.at(-1)),expected);assert.equal(mediaRequests,before,'Copying a link must not fetch private/photo bundles');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  }
 }
 await page.evaluate(()=>{window.blockClipboard=true;document.execCommand=()=>false;});await page.locator('[data-share-action="copy-link"]').first().click();const input=page.locator('.share-link-fallback input');await input.waitFor();assert((await input.inputValue()).includes('transaction=sale'));assert.equal(await input.getAttribute('readonly'),'');
 assert.deepEqual(errors,[]);console.log('PASS copy link on cards/details, rent/sale, phone/desktop, no image preparation, visible fallback when clipboard blocked.');
}finally{await browser.close();}
