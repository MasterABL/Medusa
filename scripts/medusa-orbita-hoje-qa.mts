import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import { signOwnerSessionToken, DEV_COOKIE_NAME } from '../src/lib/security/ownerSession.ts';

const base = process.env.MEDUSA_ORBITA_URL || 'http://127.0.0.1:3219';
assert.equal(new URL(base).hostname, '127.0.0.1');
const {token} = await signOwnerSessionToken(1);
const browser = await puppeteer.launch({executablePath:process.env.CHROME_PATH || '/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const today = new Date(Date.now()-3*3600000).toISOString().slice(0,10);
const event = {id:'qa-event',title:'Revisão de estudo (QA)',timeLabel:'09:30',location:null,allDay:false};
const cockpit = {
  ok:true, now:{greeting:'Bom dia',dayContextLabel:'',todayIso:today,brtHour:9,isFridayCiee:false},
  agenda:{nextEvent:event,todayEvents:[event,{...event,id:'qa-event2',title:'Caminhada (QA)',timeLabel:'14:00'}],openTasks:[
    {id:'qa1',title:'Revisar aula (QA)',due_iso:'2020-01-01T00:00:00Z',status:'needsAction'},
    {id:'qa2',title:'Organizar material de trabalho (QA)',due_iso:today+'T00:00:00Z',status:'needsAction'},
    {id:'qa3',title:'Conferir fatura (QA)',due_iso:null,status:'needsAction'}
  ]},
  money:{freeCash:null,referenceMonth:today.slice(0,7),urgentInvoices:[],recentPhoneExpenses:[]},
  energy:{hasWatchData:false,steps:0,sleepMinutes:0,activeCalories:0,avgHeartRate:null,watchUpdatedAt:null,waterMl:null,waterGoalMl:0},
  phone:{connected:false,placeLabel:null,batteryPct:null,isCharging:false,lastSeenAt:null},
  attention:{studyMission:{title:'Bloco de estudo',durationLabel:'',subtitle:''},focus:{active:false,state:'idle',reason:null,ackedAt:null},screenTime:{hasData:false,tiktokMinutes:0,instagramMinutes:0,youtubeMinutes:0,limitMinutes:0,shieldActive:false,updatedAt:null}},
  insights:[{id:'agenda-conflito',tone:'blush',urgent:true,title:'Atenção à agenda (QA)',detail:'Revisão de estudo às 09:30.'},{id:'fadiga-tela',tone:'sky',title:'Pausa (QA)',detail:'Considere uma pausa de tela.'}]
};
await mkdir('orbita-evidence',{recursive:true});
const results:object[]=[];
try {
  for (const [width,height] of [[1440,900],[1280,800],[768,1024],[390,844]]) {
    const page=await browser.newPage();
    const errors:string[]=[];
    let focusPosts=0;
    await page.setViewport({width,height});
    await page.setBypassServiceWorker(true);
    await page.setCookie({name:DEV_COOKIE_NAME,value:token,url:base,httpOnly:true});
    await page.evaluateOnNewDocument(()=>localStorage.setItem('medusa-context-panel-open','false'));
    await page.setRequestInterception(true);
    page.on('request',req=>{
      const url=new URL(req.url());
      if(url.origin!==base){void req.abort();return;}
      if(!url.pathname.startsWith('/api/')){void req.continue();return;}
      if(url.pathname==='/api/android/focus' && req.method()==='POST') focusPosts++;
      const payload=url.pathname==='/api/hoje/cockpit'?cockpit:{ok:false,error:'QA isolado'};
      void req.respond({status:200,contentType:'application/json',body:JSON.stringify(payload)});
    });
    page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(base+'/#hoje',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelectorAll('.orbita-task-list .orbita-task-row').length===3);
    await page.evaluate(()=>document.fonts.ready);
    await new Promise(r=>setTimeout(r,700));
    const layout=await page.evaluate(()=>({stageLeft:document.querySelector(".motion-stage")!.getBoundingClientRect().left,sidebarRight:innerWidth>=768?document.querySelector("#main-sidebar")!.getBoundingClientRect().right:0,scrollX:window.scrollX,pageWidth:document.documentElement.scrollWidth,columns:getComputedStyle(document.querySelector('.orbita-hoje-metrics')!).gridTemplateColumns.split(' ').length,workspace:getComputedStyle(document.querySelector('.orbita-hoje-workspace')!).gridTemplateColumns.split(' ').length}));
    assert(layout.pageWidth<=width+1);
    console.log(width,layout);
    assert(layout.stageLeft>=layout.sidebarRight-1,"sidebar overlap "+JSON.stringify(layout));
    assert.equal(layout.columns,width>=1280?4:2);
    assert.equal(layout.workspace,width>=1280?2:1);
    await page.screenshot({path:'orbita-evidence/hoje-stitch-'+width+'.png',fullPage:false});
    await page.click('.orbita-suggestions-filter button:nth-child(2)');
    await page.waitForFunction(()=>document.querySelectorAll('.orbita-alert').length===1);
    await page.click('.orbita-suggestions-filter button:nth-child(1)');
    await page.waitForFunction(()=>document.querySelectorAll('.orbita-alert').length===2);
    await page.click('.orbita-alert:last-child button[aria-label]');
    await page.waitForFunction(()=>document.querySelectorAll('.orbita-alert').length===1);
    await page.evaluate(()=>Array.from(document.querySelectorAll('main button')).find(b=>b.textContent?.includes('Restaurar sugestões'))?.click());
    await page.waitForFunction(()=>document.querySelectorAll('.orbita-alert').length===2);
    await page.click('.orbita-task-filters button:nth-child(2)');
    await page.waitForFunction(()=>document.querySelectorAll('.orbita-task-list .orbita-task-row').length===1);
    await page.click('.orbita-task-filters button:nth-child(1)');
    await page.waitForFunction(()=>document.querySelectorAll('.orbita-task-list .orbita-task-row').length===3);
    await page.$eval('.orbita-metric-money button[aria-label="Ocultar valor"]',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await page.click('.orbita-metric-money button[aria-label="Ocultar valor"]');
    await page.waitForFunction(()=>document.querySelector('.orbita-metric-money')?.textContent?.includes('R$ ••••'));
    await page.click('.orbita-metric-money button[aria-label="Mostrar valor"]');
    await page.$eval('#btn-hoje-focus-trigger',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await page.click('#btn-hoje-focus-trigger');
    await page.waitForSelector('#focus-confirm-panel');
    assert.equal(focusPosts,0);
    await page.$eval('#btn-cancel-focus-modal',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await page.click('#btn-cancel-focus-modal');
    await page.waitForSelector('#focus-confirm-panel',{hidden:true});
    await page.evaluate(()=>Array.from(document.querySelectorAll('.orbita-alert button')).find(b=>b.textContent?.includes('Ativar Foco'))?.click());
    await page.waitForSelector('#focus-confirm-panel');
    assert.equal(focusPosts,0);
    await page.$eval('#btn-cancel-focus-modal',el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    await page.click('#btn-cancel-focus-modal');
    await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    assert.equal(await page.$eval('.orbita-alert',el=>getComputedStyle(el).animationName),'none');
    assert.deepEqual(errors,[]);
    results.push({width,height,layout,focusPosts,passed:true});
    await page.close();
  }
} finally {
  await browser.close();
  await writeFile('orbita-evidence/hoje-stitch-report.json',JSON.stringify(results,null,2));
}
console.log(JSON.stringify(results,null,2));
