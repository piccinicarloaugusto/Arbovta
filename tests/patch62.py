import re
p='index.html'
s=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt,(s.count(a),a[:80]); s=s.replace(a,b)

# 1. helper JS (prima di renderSezioneAnat)
helpers = r"""/* ── Giudizi per sezione + giudizio di gruppo (media modificabile) ── */
const GJD_VALS=['PESSIMO','GRAVE','MEDIOCRE','DISCRETO','BUONO'];
const GJD_STYLE={PESSIMO:['#FCEBEB','#A32D2D'],GRAVE:['#FAECE7','#993C1D'],MEDIOCRE:['#FAEEDA','#BA7517'],DISCRETO:['#EAF3DE','#3B6D11'],BUONO:['#C0DD97','#27500A']};
const GJD_GROUPS={
  rc:{secs:['Radici','Colletto'],lbl:'Giudizio radici-colletto',short:'RC',nome:'radici e colletto'},
  fc:{secs:['Fusto','Castello'],lbl:'Giudizio fusto-castello',short:'FC',nome:'fusto e castello'},
  bc:{secs:['Branche e rami','Chioma'],lbl:'Giudizio branche-chioma',short:'BC',nome:'branche e chioma'}};
const gjdSecLbl=n=>'Giudizio '+n.toLowerCase();
function gjdBtns(){return `<div class="gjd">${GJD_VALS.map(v=>`<button type="button" class="gj" style="background:${GJD_STYLE[v][0]};color:${GJD_STYLE[v][1]};border-color:${GJD_STYLE[v][1]}" onclick="setGjd(this)">${v}</button>`).join('')}</div>`;}
function gjdSecField(nome){return `<div class="field" style="margin-top:7px"><label>${gjdSecLbl(nome)}</label>${gjdBtns()}</div>`;}
function gjdGroupField(g){const o=GJD_GROUPS[g];
  return `<div class="field gjd-grp" data-g="${g}" style="margin-top:10px;padding:8px;border:1px dashed #999;border-radius:8px"><label>${o.lbl}</label>${gjdBtns()}<div class="gjd-info" style="font-size:11px;margin-top:5px;color:#666"></div></div>`;}
function gjdAvg(g){
  const v=(G.form.vta||{});
  const sc=GJD_GROUPS[g].secs.map(n=>GJD_VALS.indexOf(String(v[gjdSecLbl(n)&&'gjd_'+gjdSecLbl(n)]||'').toUpperCase().trim())+1).filter(x=>x>0);
  if(!sc.length) return '';
  const m=sc.reduce((a,b)=>a+b,0)/sc.length;
  return GJD_VALS[Math.max(1,Math.min(5,Math.ceil(m-0.5)))-1];   /* media; sul .5 prevale il giudizio peggiore */
}
function gjdUI(label,val){
  document.querySelectorAll('.field').forEach(f=>{
    if((f.querySelector(':scope > label')?.textContent||'').trim()!==label) return;
    f.querySelectorAll('.gj').forEach(b=>{const on=b.textContent.trim()===val;b.classList.toggle('on',on);b.style.fontWeight=on?'700':'';b.style.boxShadow=on?'0 0 0 2px currentColor':'';});
  });
}
function gjdInfoUI(g){
  const f=document.querySelector(`.gjd-grp[data-g="${g}"]`); if(!f) return;
  const man=!!(G.form.vta||{})['gjdman_'+g], o=GJD_GROUPS[g];
  const el=f.querySelector('.gjd-info');
  el.innerHTML = man ? `Valore forzato manualmente · <a href="#" onclick="gjdResetAvg('${g}');return false" style="color:#185FA5">ripristina la media</a>`
                     : `Media automatica dei giudizi di ${o.nome} (modificabile toccando un valore)`;
}
function gjdAfterSet(lbl){
  const g=Object.keys(GJD_GROUPS).find(k=>GJD_GROUPS[k].lbl===lbl);
  if(g){ autosave('gjdman_'+g,'1'); gjdInfoUI(g); return; }          /* forzatura manuale del gruppo */
  const g2=Object.keys(GJD_GROUPS).find(k=>GJD_GROUPS[k].secs.some(n=>gjdSecLbl(n)===lbl));
  if(!g2) return;
  if((G.form.vta||{})['gjdman_'+g2]) return;                          /* gruppo forzato: non lo tocco */
  const a=gjdAvg(g2); if(a){ autosave('gjd_'+GJD_GROUPS[g2].lbl,a); gjdUI(GJD_GROUPS[g2].lbl,a); }
  gjdInfoUI(g2);
}
function gjdResetAvg(g){
  autosave('gjdman_'+g,'');
  const a=gjdAvg(g); if(a){ autosave('gjd_'+GJD_GROUPS[g].lbl,a); gjdUI(GJD_GROUPS[g].lbl,a); }
  gjdInfoUI(g);
}
function renderSezioneAnat("""
rep("function renderSezioneAnat(",helpers)

# 2. card Anat
rep("""    ${gjdHTML&&gjdLabel?`<div class="field" style="margin-top:7px"><label>${gjdLabel}</label>${gjdHTML}</div>`:''}""",
"""    ${gjdSecField(nome)}
    ${(()=>{const g=Object.keys(GJD_GROUPS).find(k=>GJD_GROUPS[k].lbl===gjdLabel);return g?gjdGroupField(g):'';})()}""")
rep("sev(), peric(), '', '')}","sev(), peric(), '', '')}")  # Radici invariato

# 3. Fusto / Branche / Chioma
rep("""<textarea oninput="noteInput(this)" placeholder="Osservazioni sul fusto..."></textarea></div>""",
    """<textarea oninput="noteInput(this)" placeholder="Osservazioni sul fusto..."></textarea></div>""")
rep("""    <div class="field" style="margin-top:7px"><label>Note</label><textarea oninput="noteInput(this)" placeholder="Osservazioni sul fusto...""",
    """    ${gjdSecField('Fusto')}
    <div class="field" style="margin-top:7px"><label>Note</label><textarea oninput="noteInput(this)" placeholder="Osservazioni sul fusto...""")
rep("""    <div class="field" style="margin-top:7px"><label>Note</label><textarea oninput="noteInput(this)" placeholder="Osservazioni su branche e rami...""",
    """    ${gjdSecField('Branche e rami')}
    <div class="field" style="margin-top:7px"><label>Note</label><textarea oninput="noteInput(this)" placeholder="Osservazioni su branche e rami...""")
rep("""    <div class="field" style="margin-top:7px"><label>Giudizio branche-chioma</label>${gjd()}</div>""",
    """    ${gjdSecField('Chioma')}
    ${gjdGroupField('bc')}""")

# 4. setGjd
rep("else { autosave('gjd_'+lbl, val); } /* ordinaria VTA */","else { autosave('gjd_'+lbl, val); gjdAfterSet(lbl); } /* ordinaria VTA */")

# 5. restore: info testo dopo ripristino bottoni (prima del blocco 5. TEXTAREA)
rep("  /* ── 5. TEXTAREA ── */","  Object.keys(GJD_GROUPS).forEach(gjdInfoUI);\n\n  /* ── 5. TEXTAREA ── */")

# 6. PDF
i=s.index("    const gjd  = s.gjdLbl  ? vtaGjd(s.gjdLbl)  : null;")
j=s.index("  });",i)
new="""    const note = vtaNote(s.nome);
    drawRow4([['Gravità',sev],['Pericolosità',per],['Giudizio '+s.nome.toLowerCase(),vtaGjd(gjdSecLbl(s.nome))],['Note',note]]);
    const gk=Object.keys(GJD_GROUPS).find(k=>GJD_GROUPS[k].secs[1]===s.nome);
    if(gk){ const o=GJD_GROUPS[gk]; drawRow4([['Giudizio '+o.short+(vta['gjdman_'+gk]?' (forzato)':' (media)'),vtaGjd(o.lbl)],['',''],['',''],['','']]); }
"""
s=s[:i]+new+s[j:]
# 7. versione
rep("v61 · rilievi VTA","v62 · rilievi VTA")
open(p,'w',encoding='utf-8').write(s)
w=open('sw.js').read().replace('arborisk-v61','arborisk-v62'); open('sw.js','w').write(w)
open('/tmp/rb01/main.js','w').write(max(re.findall(r'<script>(.*?)</script>',s,re.S),key=len))
