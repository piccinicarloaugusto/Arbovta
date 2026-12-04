const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();
const pg=await (await b.newContext({viewport:{width:1280,height:2400},acceptDownloads:true})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push('PE '+e.message));pg.on('dialog',d=>d.accept());
await pg.route('**/*',r=>{const u=r.request().url();if(u.includes('jspdf.umd'))return r.fulfill({path:'node_modules/jspdf/dist/jspdf.umd.min.js',contentType:'text/javascript'});return u.startsWith('file:')?r.continue():r.abort();});
await pg.goto('file:///home/claude/arbovta/index.html');await pg.waitForTimeout(800);
const vta={'gjd_Giudizio radici':'BUONO','gjd_Giudizio colletto':'GRAVE','gjd_Giudizio radici-colletto':'PESSIMO','gjdman_rc':'1','gjd_Giudizio fusto':'DISCRETO','gjd_Giudizio castello':'DISCRETO','gjd_Giudizio fusto-castello':'DISCRETO','gjd_Giudizio branche e rami':'GRAVE','gjd_Giudizio chioma':'PESSIMO','gjd_Giudizio branche-chioma':'PESSIMO','per_Radici':'BASSO','sev_Radici':'lieve'};
const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:30000}),pg.evaluate(async(vta)=>{const t={id:'PDF1',specie:'Pinus pinea',vta,fotos:[],photos:[]};G.trees=[t];await generatePDFSingle(t,{});},vta)]);
await dl.saveAs('/tmp/rb01/g.pdf');console.log('errs',errs);await b.close();})();
