import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, stat } from 'node:fs/promises';

const origin='http://127.0.0.1:5173';
const server=spawn('npm',['run','dev','--workspace','apps/client','--','--host','127.0.0.1'],{stdio:'ignore'});
let browser;
const errors=[];
async function wait(){const end=Date.now()+30000;while(Date.now()<end){try{if((await fetch(origin)).ok)return;}catch{}await new Promise(r=>setTimeout(r,300));}throw Error('Vite dev server timeout');}
async function device(viewport,name){
 const page=await browser.newPage({viewport,deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(name+': '+e.message));
 await page.route('https://bridge.playgama.com/**',r=>r.abort());
 await page.goto(origin+'/?e2e=1',{waitUntil:'domcontentloaded'});
 const canvas=page.locator('canvas').first();await canvas.waitFor({timeout:20000});await page.waitForFunction(()=>Boolean(document.getElementById('game')?.hasAttribute('data-mutants-ui-audit')),undefined,{timeout:15000});await page.waitForTimeout(150);
 const click=async(x,y)=>{const b=await canvas.boundingBox();assert.ok(b);await page.mouse.click(b.x+x*b.width/480,b.y+y*b.height/900);await page.waitForTimeout(220);};
 await mkdir('artifacts/screenshots',{recursive:true});
 const audit=async(screen)=>{
  const data=await page.evaluate(()=>{
   const c=document.querySelector('canvas');if(!c)throw Error('Game canvas missing');
   const off=document.createElement('canvas');off.width=c.width;off.height=c.height;const ctx=off.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('2D audit context unavailable');
   ctx.drawImage(c,0,0);const pixels=ctx.getImageData(0,0,off.width,off.height).data;let total=0,n=0;
   for(let i=0;i<pixels.length;i+=4){total+=(.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]);n++;}
   return {meanLuma:total/n,audit:JSON.parse(document.getElementById('game')?.getAttribute('data-mutants-ui-audit')||'null')};
  });
  assert.ok(data.audit,screen+': UI audit metadata missing');
  assert.equal(data.audit.screen,screen,screen+': wrong screen in audit');
  assert.ok(data.meanLuma<90,screen+': mean canvas luma '+data.meanLuma.toFixed(2)+' must be < 90/255');
  const buttons=data.audit.buttons.filter(b=>b.variant!=='disabled');
  const primary=data.audit.buttons.filter(b=>b.primary);
  assert.equal(primary.length,1,screen+': expected exactly one primary intent, got '+primary.length);
  for(let i=0;i<buttons.length;i++)for(let j=i+1;j<buttons.length;j++){
   const a=buttons[i],b=buttons[j],overlapX=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x),overlapY=Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y);
   assert.ok(!(overlapX>0&&overlapY>0),screen+': interactive overlap '+JSON.stringify({a,b}));
  }
 };
 const shot=async screen=>{await audit(screen);await page.screenshot({path:`artifacts/screenshots/${name}-${screen}.png`});};
 await shot('battle');
 await click(420,150);
 await click(340,30);await shot('onboarding');
 await click(240,764);await click(48,862);await shot('merge');
 await click(390,231);await shot('lab');
 await click(142,862);await shot('collection');
 await click(390,260);await shot('squad');
 await click(236,862);await shot('arena');
 await click(330,862);await shot('clan');
 await click(380,198);await shot('clanBoss');
 await click(424,862);await shot('quests');
 await page.close();
}
try{
 await wait();browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 await device({width:390,height:844},'mobile');await device({width:1440,height:1000},'desktop');
 assert.deepEqual(errors,[],'Uncaught browser errors');
 for(const d of ['mobile','desktop'])for(const s of ['battle','onboarding','merge','lab','collection','squad','arena','clan','clanBoss','quests'])assert.ok((await stat(`artifacts/screenshots/${d}-${s}.png`)).size>1000,`missing ${d}-${s}`);
 console.log('TZ10a-2: mean luma < 90; interactive overlap = 0; exactly one primary intent; 10 screens x mobile/desktop screenshots.');
}finally{await browser?.close();server.kill('SIGTERM');}
