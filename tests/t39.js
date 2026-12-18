/* v62 — giudizi per sezione, media di gruppo, forzatura manuale, ripristino, salvataggio/riapertura, PDF */
const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();
const pg=await (await b.newContext({viewport:{width:1280,height:2400}})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push('PE '+e.message));pg.on('dialog',d=>d.accept());
await pg.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await pg.goto('file://'+(process.env.ARBO_HTML||'/home/claude/arbovta/index.html'));await pg.waitForTimeout(600);
const card=n=>pg.locator('.card',{has:pg.locator('.sec',{hasText:new RegExp('^'+n+'$')})}).first();
await pg.evaluate(()=>{G.trees=[];G_projects=[{id:'c1',nome:'C',progetti:[{id:'p1',nome:'P',rilievi:[]}]}];G_nav.clienteId='c1';G_nav.progettoId='p1';newRilievo();});
await pg.waitForTimeout(300);
await pg.fill('input[oninput*="autosaveField(\'codice\'"]','G1');
await pg.fill('#fld-specie','Pinus pinea');await pg.fill('#fh','15');await pg.fill('#fdbh','65');await pg.fill('#fcw','9');await pg.fill('#fcd','8');
const o={};
const grp=l=>pg.locator('.gjd-grp',{has:pg.locator('label',{hasText:l})});
const on=async loc=>(await loc.locator('.gj.on').allTextContents());
o.fieldsPerCard=await pg.evaluate(()=>['Radici','Colletto','Fusto','Castello','Branche e rami','Chioma'].map(n=>{const c=[...document.querySelectorAll('.card')].find(c=>c.querySelector('.sec')?.textContent.trim()===n);return n+':'+[...c.querySelectorAll('label')].filter(l=>/^Giudizio/.test(l.textContent)).map(l=>l.textContent).join('|');}));
await card('Radici').locator('.gj',{hasText:'BUONO'}).first().click();
await card('Colletto').locator('.gj',{hasText:'MEDIOCRE'}).first().click();
o.rc_media=await on(grp('radici-colletto'));              // BUONO(5)+MEDIOCRE(3)=4 DISCRETO
await card('Colletto').locator('.gj',{hasText:'GRAVE'}).first().click();   // 5+2=3.5 -> arrotondo al peggiore (MEDIOCRE)
o.rc_media2=await on(grp('radici-colletto'));
await grp('radici-colletto').locator('.gj',{hasText:'PESSIMO'}).click();   // forzatura
await card('Colletto').locator('.gj',{hasText:'BUONO'}).first().click();   // non deve cambiare il gruppo
o.rc_forzato=await on(grp('radici-colletto'));
o.rc_info=await grp('radici-colletto').locator('.gjd-info').textContent();
await card('Fusto').locator('.gj',{hasText:'DISCRETO'}).first().click();
await card('Castello').locator('.gj',{hasText:'DISCRETO'}).first().click();
o.fc_media=await on(grp('fusto-castello'));
await card('Branche e rami').locator('.gj',{hasText:'GRAVE'}).first().click();
await card('Chioma').locator('.gj',{hasText:'PESSIMO'}).first().click();
o.bc_media=await on(grp('branche-chioma'));
await pg.evaluate(()=>saveRilievo());await pg.waitForTimeout(300);
await pg.evaluate(()=>openTree('G1'));await pg.waitForTimeout(700);
o.reopen={rc:await on(grp('radici-colletto')),rcInfo:await grp('radici-colletto').locator('.gjd-info').textContent(),fc:await on(grp('fusto-castello')),bc:await on(grp('branche-chioma')),
  secs:await pg.evaluate(()=>['Radici','Colletto','Fusto','Castello','Branche e rami','Chioma'].map(n=>{const c=[...document.querySelectorAll('.card')].find(c=>c.querySelector('.sec')?.textContent.trim()===n);return n+'='+[...c.querySelectorAll('.field')].filter(f=>f.closest('.card')===c&&!f.classList.contains('gjd-grp')&&/^Giudizio/.test(f.querySelector('label')?.textContent||'')).map(f=>[...f.querySelectorAll('.gj.on')].map(x=>x.textContent).join()).join();}))};
await grp('radici-colletto').locator('a').click();   // ripristina media
o.rc_ripristino=await on(grp('radici-colletto'));    // 5+5=5? (Radici BUONO, Colletto BUONO) -> BUONO
o.vta=await pg.evaluate(()=>Object.fromEntries(Object.entries(G.form.vta).filter(([k])=>/^gjd/.test(k))));
o.errs=errs;console.log(JSON.stringify(o,null,1));await b.close();})();
