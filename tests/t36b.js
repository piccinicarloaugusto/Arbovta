/* v60 — rotazione mappa: plugin, pulsanti, bussola, marcatori dritti */
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:1280,height:900}})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push('PE '+e.message));pg.on('dialog',d=>d.dismiss());
await pg.addInitScript(()=>{try{DeviceOrientationEvent.requestPermission=async()=>'granted';}catch(e){}});
await pg.route('**/*',r=>{const u=r.request().url();
 if(u.startsWith('file:'))return r.continue();
 if(u.includes('leaflet-rotate'))return r.abort();
 if(u.includes('leaflet.js'))return r.fulfill({path:'node_modules/leaflet/dist/leaflet.js',contentType:'text/javascript'});
 if(u.includes('leaflet.css'))return r.fulfill({path:'node_modules/leaflet/dist/leaflet.css',contentType:'text/css'});
 r.abort();});
await pg.goto('file://'+(process.env.ARBO_HTML||'/home/claude/arbovta/index.html'));await pg.waitForTimeout(600);
const o={};
o.ver=await pg.evaluate(()=>document.getElementById('app-ver').textContent);
await pg.evaluate(()=>{
 G.trees=[{id:'CLQ1',specie:'Pinus pinea',cpc:'C',lat:44.0320,lng:10.0688,photos:[]},{id:'CLQ12',specie:'Quercus ilex',cpc:'B',lat:44.0325,lng:10.0690,photos:[]},{id:'CLQ13',specie:'Acer',cpc:'A',lat:44.0322,lng:10.0693,photos:[]}];
 go('mappa',document.querySelectorAll('.nav-tab')[4]);});
await pg.waitForTimeout(1500);
o.rotSupported=await pg.evaluate(()=>typeof L.Map.prototype.setBearing==='function');
o.barVisible=await pg.evaluate(()=>getComputedStyle(document.getElementById('map-rot-bar')).display);
o.markers=await pg.evaluate(()=>document.querySelectorAll('.leaflet-marker-icon').length);o.errs=errs;console.log(JSON.stringify(o));await b.close();})();