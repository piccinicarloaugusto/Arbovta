/* v61 — scheda ORDINARIA su rilievo già salvato: modifica, FC minore/maggiore, scritture cloud, rilievi vecchi */
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();
const pg=await (await b.newContext({viewport:{width:1280,height:2400}})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push('PE '+e.message));pg.on('dialog',d=>d.accept());
await pg.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await pg.addInitScript(()=>{ window._fbCalls=0; window._fb={saveTree:async()=>{window._fbCalls++;return true;},deleteTree:async()=>true}; });
await pg.goto('file://'+(process.env.ARBO_HTML||'/home/claude/arbovta/index.html'));await pg.waitForTimeout(600);
const o={};
const card=n=>pg.locator('.card',{has:pg.locator('.sec',{hasText:new RegExp('^'+n+'$')})}).first();
/* rilievo esistente + uno "vecchio" con il solo valore di gruppo (come salvato dalle versioni precedenti) */
await pg.evaluate(()=>{
  G_projects=[{id:'c1',nome:'C',progetti:[{id:'p1',nome:'P',rilievi:['E1','OLD1']}]}];G_nav.clienteId='c1';G_nav.progettoId='p1';
  G.trees=[
   {id:'E1',specie:'Quercus ilex',h:12,dbh:50,cw:8,cd:7,cpc:'A',schedaMode:'ordinaria',fattoreContattoNum:0,vta:{},photos:[],data:'2026-12-01'},
   {id:'OLD1',specie:'Acer',h:10,dbh:40,cw:6,cd:6,cpc:'B',schedaMode:'ordinaria',fattoreContattoNum:5,vta:{per_rc_num:4,per_fc_num:6,per_bc_num:2,'sev_Radici':'lieve'},photos:[],data:'2026-11-01'}];
  openTree('E1');});
await pg.waitForTimeout(500);
o.depth=await pg.evaluate(()=>Math.max(...[...document.querySelectorAll('.card')].map(c=>{let d=0,e=c;while(e=e.parentElement&&e.parentElement.closest('.card'))d++;return d;})));
/* 8 azioni in rapida successione: le scritture su Firebase devono essere poche (rimandate), non una per tocco */
await pg.locator('.chip[data-g="radApp"]',{hasText:'ridotto'}).click();
await pg.locator('.chip[data-g="radDif"]',{hasText:'scoperte'}).click();
await card('Radici').locator('.sev-e').first().click();
await card('Radici').locator('.per',{hasText:'ESTREMO'}).first().click();   /* 9 */
await card('Radici').locator('.per',{hasText:'ESTREMO'}).first().click();   /* secondo tocco: 10 (maggiore) */
await card('Castello').locator('.per',{hasText:'BASSO'}).first().click();   /* 3 */
await card('Radici').locator('textarea').first().fill('radici scoperte');
await pg.locator('[data-fc="7"]').first().click();
await pg.locator('[data-fc="8"]').first().click();                          /* maggiore della stessa classe */
o.fcSecond=await pg.evaluate(()=>G.form.fattoreContattoNum);
o.cloudCallsImmediately=await pg.evaluate(()=>window._fbCalls);
await pg.waitForTimeout(3300);
o.cloudCallsAfterPause=await pg.evaluate(()=>window._fbCalls);
o.vta=await pg.evaluate(()=>{const v=G.form.vta;return {rad:v.per_Radici_num,cast:v.per_Castello_num,rc:v.per_rc_num,fcg:v.per_fc_num,note:v['note_Radici']};});
await pg.evaluate(()=>saveRilievo()); await pg.waitForTimeout(300);
o.saved=await pg.evaluate(()=>{const t=G.trees.find(x=>x.id==='E1');return {ir:t.indiceRischio,cpc:t.cpc,fc:t.fattoreContattoNum,note:t.vta['note_Radici'],rc:t.vta.per_rc_num,fcgrp:t.vta.per_fc_num};});
await pg.evaluate(()=>openTree('E1')); await pg.waitForTimeout(700);
const read=()=>pg.evaluate(()=>{const R={};[...document.querySelectorAll('.card')].forEach(c=>{const n=(c.querySelector('.sec')?.textContent||'').trim();if(!['Radici','Colletto','Fusto','Castello','Branche e rami','Chioma'].includes(n))return;const own=s=>[...c.querySelectorAll(s)].filter(e=>e.closest('.card')===c);R[n]={per:own('.per.on').map(b=>b.textContent.trim()),sev:own('.sev-b.on').map(b=>b.textContent),chips:own('.chip.on').map(b=>b.textContent),note:(own('textarea')[0]||{}).value||''};});R.fcOn=[...document.querySelectorAll('[data-fc]')].filter(b=>b.style.color==='rgb(255, 255, 255)').map(b=>b.dataset.fc);return R;});
o.reopenE1=await read();
/* rilievo vecchio: valore di gruppo mostrato su entrambe le sezioni del gruppo (comportamento storico), poi diventa per-sezione */
await pg.evaluate(()=>openTree('OLD1')); await pg.waitForTimeout(700);
o.reopenOLD=await read();
await card('Colletto').locator('.per',{hasText:'ESTREMO'}).first().click();  /* 9 solo su Colletto */
await pg.evaluate(()=>saveRilievo()); await pg.waitForTimeout(300);
await pg.evaluate(()=>openTree('OLD1')); await pg.waitForTimeout(700);
o.OLD_afterEdit=await read();
o.OLD_rc=await pg.evaluate(()=>G.trees.find(x=>x.id==='OLD1').vta.per_rc_num);
o.errs=errs;
console.log(JSON.stringify(o,null,1));
await b.close();})();
