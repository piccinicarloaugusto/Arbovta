/* v58 — misura diametro: foto con riferimento + sensori con serie/gate di stabilità + pulsante a destra */
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1280,height:900},hasTouch:false})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push('PE '+e.message));pg.on('dialog',d=>d.accept());
await pg.route('**/*',r=>{const u=r.request().url();
 if(u.startsWith('file:'))return r.continue();
 if(u.includes('leaflet.js'))return r.fulfill({path:'node_modules/leaflet/dist/leaflet.js',contentType:'text/javascript'});
 if(u.includes('leaflet.css'))return r.fulfill({path:'node_modules/leaflet/dist/leaflet.css',contentType:'text/css'});
 r.abort();});
await pg.addInitScript(()=>{
  /* scena sintetica 1920x1080, 10 px/cm: tronco 40 cm (400 px), riferimento 30 cm (300 px) */
  const cv=document.createElement('canvas');cv.width=1920;cv.height=1080;const g=cv.getContext('2d');
  g.fillStyle='#8aa';g.fillRect(0,0,1920,1080);g.fillStyle='#5a3a1a';g.fillRect(760,0,400,1080);
  g.fillStyle='#ffd23c';g.fillRect(1160,520,300,12);
  try{DeviceOrientationEvent.requestPermission=async()=>'granted';}catch(e){}
  let k=0;setInterval(()=>{g.fillStyle=(k++%2)?'#8ab':'#8aa';g.fillRect(0,0,20,20);},50);
  navigator.mediaDevices.getUserMedia=async(c)=>{window._lastC=JSON.stringify(c);return cv.captureStream(15);};
});
await pg.goto('file://'+(process.env.ARBO_HTML||'/home/claude/arbovta/index.html'));await pg.waitForTimeout(600);
const o={};
o.ver=await pg.evaluate(()=>document.getElementById('app-ver').textContent);
const fire=async(alpha,beta,jit,ms)=>{await pg.evaluate(async([alpha,beta,jit,ms])=>{
  const t0=Date.now();while(Date.now()-t0<ms){
   window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha:alpha+(Math.random()-.5)*2*jit,beta:beta+(Math.random()-.5)*2*jit,gamma:0,absolute:false}));
   await new Promise(r=>setTimeout(r,16));}
 },[alpha,beta,jit,ms]);};
await pg.evaluate(()=>{go('misure',document.querySelectorAll('.nav-tab')[2]);G.clino.param='dbh';render('misure');});
await pg.waitForTimeout(200);
o.hasCalUI=await pg.evaluate(()=>!!document.getElementById('calh-d')&&!!document.getElementById('cal-in'));

/* pulsante rialzato e sul bordo destro (clinometro) */
await pg.evaluate(()=>startClinoCamera('dbh_l'));await pg.waitForTimeout(500);
o.btn=await pg.evaluate(()=>{const r=document.querySelector('#cam-fs-overlay .cam-snap-hi').getBoundingClientRect();return {rightGap:Math.round(innerWidth-r.right),bottomGap:Math.round(innerHeight-r.bottom)};});
o.constraintsLandscape=await pg.evaluate(()=>window._lastC);
await pg.evaluate(()=>closeClinoFullscreen());

/* calibrazione altezza tablet: distanza nota 3 m, base a -30° → h = 3·tan30° = 1.73 */
await pg.evaluate(()=>{document.getElementById('calh-d').value='3';G.clino.calHDist=3;calibrateH();});await pg.waitForTimeout(500);
await fire(100,60,0.05,1300);
await pg.evaluate(()=>captureFromOverlay());await pg.waitForTimeout(300);
o.calH=await pg.evaluate(()=>({h:G.clino.phoneH,stored:localStorage.getItem('arborisk-phoneh'),inField:document.getElementById('phone-h-in')&&document.getElementById('phone-h-in').value,overlayGone:!document.getElementById('cam-fs-overlay')}));

/* taratura: misura grezza 40 cm (Δ per Ø40 a 3 m), calibro 50 → k=1.25 */
await pg.evaluate(()=>{resetClino();G.clino.distDBH=3;G.clino.dbhSrc='sens';G.clino.dbhRuns=[7.166,7.166,7.166];recalcAll();G.clino.param='dbh';render('misure');});
o.raw=await pg.evaluate(()=>({raw:Math.round(G.clino.dbhRaw*10)/10,meas:G.clino.meas.dbh}));
await pg.evaluate(()=>{document.getElementById('cal-in').value='50';addDbhCal();});
o.afterCal1=await pg.evaluate(()=>({k:+dbhK().toFixed(3),meas:G.clino.meas.dbh,info:document.getElementById('cal-info').textContent.slice(0,80)}));
/* seconda coppia: grezzo 20 → calibro 25 (stesso k) */
await pg.evaluate(()=>{G.clino.dbhRuns=[3.65];G.clino.dbhSrc='sens';recalcAll();document.getElementById('cal-in')&&0;});
await pg.evaluate(()=>{render('misure');document.getElementById('cal-in').value='25';addDbhCal();});
o.afterCal2=await pg.evaluate(()=>({k:+dbhK().toFixed(3),pairs:dbhCalPairs().length,note:dbhNote().replace(/<[^>]+>/g,'')}));
await pg.evaluate(()=>resetDbhCal());
o.afterReset=await pg.evaluate(()=>dbhK());

/* ritratto: i vincoli camera si scambiano */
await pg.setViewportSize({width:800,height:1280});await pg.waitForTimeout(200);
await pg.evaluate(()=>startClinoCamera('base'));await pg.waitForTimeout(500);
o.constraintsPortrait=await pg.evaluate(()=>window._lastC);
o.btnP=await pg.evaluate(()=>{const r=document.querySelector('#cam-fs-overlay .cam-snap-hi').getBoundingClientRect();return {rightGap:Math.round(innerWidth-r.right),bottomGap:Math.round(innerHeight-r.bottom)};});
await pg.evaluate(()=>closeClinoFullscreen());
/* foto con riferimento: pulsante */
await pg.evaluate(()=>startDbhRef());await pg.waitForTimeout(500);
o.btnRef=await pg.evaluate(()=>{const r=document.querySelector('#cam-ref-overlay .cam-snap-hi').getBoundingClientRect();return {rightGap:Math.round(innerWidth-r.right),bottomGap:Math.round(innerHeight-r.bottom)};});
o.errs=errs;
console.log(JSON.stringify(o,null,1));
await b.close();})();
