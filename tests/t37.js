/* v61 — scheda ORDINARIA: primo salvataggio, riapertura, FC, note, pericolosità per sezione, IR.
   + scheda SPEDITIVA: stesso percorso, per verificare che il comportamento NON cambi.
   Uso: node t37.js [file-uscita.json] */
const {chromium}=require('playwright');
const fs=require('fs');
(async()=>{
const b=await chromium.launch();
const pg=await (await b.newContext({viewport:{width:1280,height:2400}})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push('PE '+e.message));pg.on('dialog',d=>d.accept());
await pg.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await pg.goto('file://'+(process.env.ARBO_HTML||'/home/claude/arbovta/index.html'));await pg.waitForTimeout(600);
const o={};
o.ver=await pg.evaluate(()=>document.getElementById('app-ver').textContent);
const card=n=>pg.locator('.card',{has:pg.locator('.sec',{hasText:new RegExp('^'+n+'$')})}).first();
const setup=async(code)=>{
  await pg.evaluate(()=>{ G.trees=[]; G_projects=[{id:'c1',nome:'Cliente prova',progetti:[{id:'p1',nome:'Progetto prova',rilievi:[]}]}]; G_nav.clienteId='c1'; G_nav.progettoId='p1'; newRilievo(); });
  await pg.waitForTimeout(300);
  await pg.fill('input[oninput*="autosaveField(\'codice\'"]',code);
  await pg.fill('#fld-specie','Pinus pinea');
  await pg.fill('#fh','15'); await pg.fill('#fdbh','65'); await pg.fill('#fcw','9'); await pg.fill('#fcd','8');
};

/* ══ ORDINARIA ══ */
await setup('ORD1');
await pg.locator('.chip[data-g="radApp"]',{hasText:'superficiale'}).click();
await pg.locator('.chip[data-g="radDif"]',{hasText:'affioranti'}).click();
await card('Radici').locator('.sev-m').first().click();
await card('Radici').locator('.per',{hasText:'BASSO'}).first().click();            /* 3 */
await card('Radici').locator('textarea').first().fill('radici: nota di prova');
await card('Colletto').locator('.per',{hasText:'ELEVATO'}).first().click();         /* 7 */
await card('Colletto').locator('.gj',{hasText:'MEDIOCRE'}).first().click();
await card('Fusto').locator('.per',{hasText:'MODERATO'}).first().click();           /* 5 */
await card('Fusto').locator('textarea').first().fill('fusto: inclinato');
await card('Castello').locator('.gj',{hasText:'BUONO'}).first().click();
await card('Chioma').locator('.per',{hasText:'ELEVATO'}).first().click();           /* 7 */
await card('Chioma').locator('textarea').first().fill('chioma: rada');
/* fattore di contatto: nuova griglia (data-fc) oppure vecchi pulsanti .per */
const fcBtn = (await pg.locator('[data-fc="7"]').count()) ? pg.locator('[data-fc="7"]').first() : card('Dati dimora').locator('.per',{hasText:'ELEVATO'}).first();
await fcBtn.click();
await pg.selectOption('select[onchange*="giudFisio"]','MEDIOCRE');
await pg.selectOption('select[onchange*="giudBiomec"]','GRAVE');
await pg.selectOption('select[onchange*="giudVeg"]','MEDIOCRE');
await pg.fill('textarea[oninput*="prescrizioni"]','abbattimento');
o.ord_beforeSave=await pg.evaluate(()=>({vtaKeys:Object.keys(G.form.vta||{}).length,fc:G.form.fattoreContattoNum,ir:G.form.indiceRischio}));
await pg.evaluate(()=>saveRilievo());
await pg.waitForTimeout(300);
o.ord_saved=await pg.evaluate(()=>{const t=G.trees.find(x=>x.id==='ORD1');return t?{ir:t.indiceRischio,cpc:t.cpc,fc:t.fattoreContattoNum,peric:t.pericolosita,vtaKeys:Object.keys(t.vta||{}).length,per_rc:t.vta&&t.vta.per_rc_num,per_fc:t.vta&&t.vta.per_fc_num,per_bc:t.vta&&t.vta.per_bc_num}:null;});
await pg.evaluate(()=>openTree('ORD1'));
await pg.waitForTimeout(700);
o.ord_reopen=await pg.evaluate(()=>{
  const R={};
  R._maxCardDepth=Math.max(...[...document.querySelectorAll('.card')].map(c=>{let d=0,e=c;while(e=e.parentElement&&e.parentElement.closest('.card'))d++;return d;}));
  [...document.querySelectorAll('.card')].forEach(c=>{
    const n=(c.querySelector('.sec')?.textContent||'').trim();
    if(!['Radici','Colletto','Fusto','Castello','Branche e rami','Chioma'].includes(n)) return;
    const own=sel=>[...c.querySelectorAll(sel)].filter(e=>e.closest('.card')===c);
    R[n]={chips:own('.chip.on').map(b=>b.textContent),
          sev:own('.sev-b.on').map(b=>b.textContent),
          per:own('.per.on').map(b=>b.textContent.trim()),
          gj:own('.gj.on').map(b=>b.textContent),
          note:(own('textarea')[0]||{}).value||''};
  });
  const fcOn=[...document.querySelectorAll('[data-fc]')].filter(b=>b.style.color==='rgb(255, 255, 255)'||b.style.color==='#fff').map(b=>b.dataset.fc);
  const fcOld=[...document.querySelectorAll('.card .per.on')].filter(b=>b.getAttribute('onclick')==='setFC(this)').map(b=>b.textContent.trim());
  R._fc={form:G.form.fattoreContattoNum,gridOn:fcOn,oldOn:fcOld};
  R._risk={ir:document.getElementById('risk-v')?.textContent,fd:document.getElementById('fd-num-v')?.textContent,cpc:G.form.cpc,peric:document.getElementById('peric-v')?.textContent};
  R._diag={fisio:document.querySelector('select[onchange*="giudFisio"]')?.value,bio:document.querySelector('select[onchange*="giudBiomec"]')?.value,veg:document.querySelector('select[onchange*="giudVeg"]')?.value,presc:document.querySelector('textarea[oninput*="prescrizioni"]')?.value};
  return R;
});

/* ══ SPEDITIVA ══ */
await setup('SPD1');
await pg.evaluate(()=>toggleSchedaMode());
await pg.waitForTimeout(400);
await pg.fill('input[oninput*="autosaveField(\'codice\'"]','SPD1').catch(()=>{});
await pg.selectOption('select[onchange*="setPericClasse"]','MODERATO');
await pg.locator('button',{hasText:'maggiore'}).first().click();           /* 6 */
await pg.locator('[data-fc="6"]').first().click();
await pg.evaluate(()=>{ autosaveField('giudFisio','MEDIOCRE'); autosaveField('giudVeg','BUONO'); });
await pg.evaluate(()=>saveRilievo());
await pg.waitForTimeout(300);
o.spd_saved=await pg.evaluate(()=>{const t=G.trees.find(x=>x.id==='SPD1');return t?{mode:t.schedaMode,ir:t.indiceRischio,cpc:t.cpc,fc:t.fattoreContattoNum,pnum:t.pericolosita_num,peric:t.pericolosita,fisio:t.giudFisio,veg:t.giudVeg,vtaKeys:Object.keys(t.vta||{}).length}:null;});
await pg.evaluate(()=>openTree('SPD1'));
await pg.waitForTimeout(700);
o.spd_reopen=await pg.evaluate(()=>({mode:G.form.schedaMode,fcForm:G.form.fattoreContattoNum,fcOn:[...document.querySelectorAll('[data-fc]')].filter(b=>b.style.color==='rgb(255, 255, 255)').map(b=>b.dataset.fc),pairOn:[...document.querySelectorAll('#peric-pair button')].map(b=>b.style.background.includes('rgb')?b.textContent.trim():'').filter(Boolean),ir:document.getElementById('ir-v-sp')?.textContent,cpc:G.form.cpc}));

o.errs=errs;
const out=JSON.stringify(o,null,1);
if(process.argv[2]) fs.writeFileSync(process.argv[2],out);
console.log(out);
await b.close();})();
