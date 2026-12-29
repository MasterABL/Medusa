import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import {signOwnerSessionToken,DEV_COOKIE_NAME} from '../src/lib/security/ownerSession.ts';
const base=process.env.MEDUSA_ORBITA_URL || 'http://127.0.0.1:3219';
assert.equal(new URL(base).hostname,'127.0.0.1');
const {token}=await signOwnerSessionToken(1);
const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const date=new Date(Date.now()-3*3600000).toISOString().slice(0,10);
const events=[
  {id:'qa-a',title:'Revisão',startTime:'09:00',endTime:'09:05',domain:'education',categoryId:'cat-faculdade',colorId:'azul_ceu'},
  {id:'qa-b',title:'Pausa',startTime:'09:10',endTime:'09:15',domain:'body',categoryId:'cat-treino',colorId:'sage'},
  {id:'qa-c',title:'Leitura',startTime:'09:20',endTime:'09:25',domain:'personal',categoryId:'cat-pessoal',colorId:'pessego'},
  {id:'qa-d',title:'Foco de teste',startTime:'14:00',endTime:'15:00',domain:'work',categoryId:'cat-trabalho',colorId:'azul_nevoa',kind:'time_block'},
  {id:'qa-e',title:'Prazo de teste',allDay:true,domain:'finance',categoryId:'cat-financas',colorId:'terracota_suave',kind:'deadline'}
].map(e=>({date,kind:'event',status:'scheduled',source:{sourceType:'manual'},createdAt:date,updatedAt:date,...e}));
await mkdir('orbita-evidence',{recursive:true});
const results:object[]=[];
try{
  for(const [width,height] of [[1440,900],[1280,800],[768,1024],[390,844]]){
    const page=await browser.newPage();
    const errors:string[]=[];
    let writes=0;
    await page.setViewport({width,height});
    await page.setBypassServiceWorker(true);
    await page.setCookie({name:DEV_COOKIE_NAME,value:token,url:base,httpOnly:true});
    await page.evaluateOnNewDocument(items=>{localStorage.setItem('medusa-agenda-items',JSON.stringify(items));localStorage.setItem('medusa-agenda-view-mode-v3','semana');localStorage.setItem('medusa-context-panel-open','true');},events);
    await page.setRequestInterception(true);
    page.on('request',req=>{
      const url=new URL(req.url());
      if(url.origin!==base){void req.abort();return;}
      if(!url.pathname.startsWith('/api/')){void req.continue();return;}
      if(url.pathname.includes('/calendar/action') && req.method()==='POST')writes++;
      const data=url.pathname==='/api/google/sync'?{ok:true,connected:true,events:[],emails:[]}:{ok:false,error:'QA isolado'};
      void req.respond({status:200,contentType:'application/json',body:JSON.stringify(data)});
    });
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(base+'/#agenda',{waitUntil:'domcontentloaded'});
    await page.waitForSelector('#week-view-container');
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('[data-event-id="qa-a"]')).some(el=>el.getBoundingClientRect().width>0));
    await page.evaluate(()=>document.fonts.ready);
    await new Promise(r=>setTimeout(r,650));
    const measure=await page.evaluate(()=>{
      const week=document.querySelector('#week-view-container')!;
      const day=document.querySelector('.orbita-week-desktop')!;
      const visible=Array.from(document.querySelectorAll('[data-event-id]')).filter(el=>el.getBoundingClientRect().width>0);
      return {page:document.documentElement.scrollWidth,week:week.clientWidth,weekScroll:week.scrollWidth,grid:getComputedStyle(day).display!=='none',visible:visible.map(el=>el.getAttribute('data-event-id'))};
    });
    console.log(width,measure);
    assert(measure.page<=width+1 && measure.weekScroll<=measure.week+1);
    for(const id of ['qa-a','qa-b','qa-c'])assert(measure.visible.includes(id));
    await page.screenshot({path:'orbita-evidence/agenda-stitch-'+width+'.png'});
    const click=async(selector:string)=>{
      const handles=await page.$$(selector);
      for(const h of handles)if(await h.evaluate(el=>el.getBoundingClientRect().width>0 && el.getBoundingClientRect().height>0)){
        await h.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await h.click();return;
      }
      throw new Error('Not visible: '+selector);
    };
    await click('[data-event-id="qa-d"]');
    await page.waitForSelector('#agenda-detail-panel',{visible:true});
    if(width>=1024) assert.equal(await page.$eval('#agenda-detail-panel',el=>!!el.closest('#context-panel')),true);
    await page.screenshot({path:'orbita-evidence/agenda-stitch-detail-'+width+'.png'});
    await click('#btn-edit-event');
    await page.waitForSelector('#event-form-drawer',{visible:true});
    assert.equal(await page.$eval('#form-title',el=>(el as HTMLInputElement).value),'Foco de teste');
    await click('#btn-close-event-drawer');
    await page.waitForSelector('#event-form-drawer',{hidden:true});
    await click('button[aria-label="Fechar detalhes"]');
    await click('[data-filter="education"]');
    await page.waitForFunction(()=>!Array.from(document.querySelectorAll('[data-event-id="qa-b"]')).some(el=>el.getBoundingClientRect().width>0));
    await click('[data-filter="all"]');
    await click('#btn-view-mes');
    await page.waitForSelector('.orbita-month');
    await click(`[data-date="${date}"] button[aria-expanded="false"]`);
    await page.waitForFunction(()=>document.querySelector('.orbita-month')?.textContent?.includes('Foco de teste'));
    await click('#btn-view-dia');
    await page.waitForSelector('#btn-day-submode-grid');
    await click('#btn-day-submode-overview');
    await click('#btn-day-submode-grid');
    await click('#btn-view-lista');
    await page.waitForSelector('[data-agenda-view="lista"]');
    await click('#btn-view-semana');
    await page.waitForSelector('#week-view-container');
    await click('button[aria-label="Adicionar compromisso à agenda"]');
    await page.waitForSelector('#form-title',{visible:true});
    await click('#btn-close-event-drawer');
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    assert.equal(await page.$eval('[data-agenda-view]',el=>getComputedStyle(el).animationName),'none');
    assert.equal(writes,0);
    assert.deepEqual(errors,[]);
    results.push({width,height,measure,passed:true,writes});
    await page.close();
  }
}finally{await browser.close();await writeFile('orbita-evidence/agenda-stitch-report.json',JSON.stringify(results,null,2));}
console.log(JSON.stringify(results,null,2));
