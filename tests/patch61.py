P='/home/claude/arbovta/index.html'
s=open(P,encoding='utf-8').read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(s.count(old),old[:100])
    s=s.replace(old,new)

rep('v60 · rilievi VTA','v61 · rilievi VTA')

# ── 1. HTML non bilanciato: mancava </div> dopo "Anomalie legno" di Colletto e Castello (le sezioni successive finivano annidate)
rep("'collLeg')}`,","'collLeg')}</div>`,")
rep("'castLeg')}`,","'castLeg')}</div>`,")

# ── 2. Note delle sezioni: ora hanno un gestore
rep('<textarea placeholder="Osservazioni','<textarea oninput="noteInput(this)" placeholder="Osservazioni',4)

# ── 3. Fattore di contatto: stessa griglia (1…10) della speditiva
i0=s.index('      <div class="field"><label>Fattore contatto</label>')
i1=s.index('      <div class="field"><label>Età ontogenetica (1-10)</label>')
s=s[:i0]+"      ${fcGridOrd()}\n"+s[i1:]

# ── 4. autosave: memorizza anche per i rilievi NUOVI (prima usciva senza salvare) e rimanda la scrittura su cloud
old_as=s[s.index("function autosave(key, value) {"):s.index("/* lat/lng devono essere numeri")]
new_as='''let _autosaveCloudT=null;
function autosave(key, value) {
  /* G.form.vta si aggiorna SEMPRE: anche per un rilievo nuovo, non ancora salvato */
  if(!G.form.vta) G.form.vta = {};
  G.form.vta[key] = value;
  if(!G.form._editingId) return;
  const id = G.form._editingId;
  const idx = G.trees.findIndex(x => x.id === id);
  if(idx >= 0) {
    if(!G.trees[idx].vta) G.trees[idx].vta = {};
    G.trees[idx].vta[key] = value;
    lsSaveTrees();
    /* una sola scrittura su Firebase dopo una breve pausa (non una per ogni tocco) */
    clearTimeout(_autosaveCloudT);
    _autosaveCloudT = setTimeout(()=>{
      const i = G.trees.findIndex(x => x.id === id);
      if(i >= 0 && window._fb) window._fb.saveTree(G.trees[i]);
    }, 2500);
  }
}
/* Note delle sezioni anatomiche (scheda ordinaria): salvate in vta['note_<Sezione>'] */
let _noteT=null;
function noteInput(ta){
  const sec=(ta.closest('.card')?.querySelector('.sec')?.textContent||'').trim();
  if(!sec) return;
  const key='note_'+sec;
  if(!G.form.vta) G.form.vta={};
  G.form.vta[key]=ta.value;               /* subito: il salvataggio del rilievo la trova già qui */
  clearTimeout(_noteT);
  _noteT=setTimeout(()=>autosave(key, ta.value), 700);
}
'''
s=s.replace(old_as,new_as)

# ── 5. Pericolosità: ogni sezione ha il suo valore; l'indice di gruppo (RC, FC, BC) è il più alto tra le sue due sezioni
rep("""    const secLow = sec.toLowerCase();
    if(secLow.includes('radici')||secLow.includes('colletto'))      autosave('per_rc_num', num);
    else if(secLow.includes('fusto')||secLow.includes('castello'))  autosave('per_fc_num', num);
    else if(secLow.includes('branche')||secLow.includes('chioma'))  autosave('per_bc_num', num);
    setTimeout(updateRisk, 50);""","""    perGroupSync(sec);
    setTimeout(updateRisk, 50);""")
rep("function setPer(btn){","""/* Gruppi dell'indice di pericolosità (come nel foglio Excel: J27 radici-colletto, J37 fusto-castello, J47 branche-chioma) */
const PER_GROUPS={rc:['Radici','Colletto'], fc:['Fusto','Castello'], bc:['Branche e rami','Chioma']};
function perGroupSync(sec){
  const g=Object.keys(PER_GROUPS).find(k=>PER_GROUPS[k].includes(sec));
  if(!g) return;
  const v=G.form.vta||{};
  const m=Math.max(...PER_GROUPS[g].map(s=>parseInt(v['per_'+s+'_num'])||0));
  if(m>0) autosave('per_'+g+'_num', m);
}
function setPer(btn){""")

# ripristino pericolosità: per sezione (non più lo stesso valore a tutte le sezioni del gruppo)
i0=s.index("    /* ── 3. PERICOLOSITÀ SEZIONI")
i1=s.index("  /* ── 4.* ── 4. GIUDIZI")
new3='''    /* ── 3. PERICOLOSITÀ SEZIONI — ogni sezione con il proprio valore ── */
  Object.keys(PER_GROUPS).forEach(g => {
    const own = PER_GROUPS[g].map(sn => parseInt(vta['per_'+sn+'_num'])||0);
    /* rilievi vecchi: solo il valore di gruppo, nessun valore per sezione */
    const legacy = own.some(Boolean) ? 0 : (parseInt(vta['per_'+g+'_num'])||0);
    PER_GROUPS[g].forEach((sn,i) => {
      const num = own[i] || legacy;
      if(!num) return;
      const card = [...document.querySelectorAll('.card')].find(c => (c.querySelector('.sec')?.textContent||'').trim() === sn);
      if(!card) return;
      [...card.querySelectorAll('.per')].filter(b => b.closest('.card') === card).forEach(b => {
        const v1 = parseInt(b.dataset.v1), v2 = parseInt(b.dataset.v2);
        const match = num >= v1 && num <= v2;
        b.classList.toggle('on', match);
        b.style.fontWeight = match ? '700' : '';
        b.style.boxShadow  = match ? '0 0 0 2px currentColor' : '';
        if(match){ b.dataset.cur = num; const n = b.querySelector('.per-num'); if(n) n.textContent = num; }
      });
    });
  });

'''
s=s[:i0]+new3+s[i1:]

# ripristino note
rep("  /* ── 6. SELECT ── */","""  /* ── 5b. NOTE delle sezioni anatomiche ── */
  document.querySelectorAll('textarea[oninput="noteInput(this)"]').forEach(ta=>{
    const sn=(ta.closest('.card')?.querySelector('.sec')?.textContent||'').trim();
    const v=vta['note_'+sn];
    if(v!==undefined && ta.value!==v) ta.value=v;
  });

  /* ── 6. SELECT ── */""")

# ── 6. setFC (compatibilità): niente più NaN
rep("""function setFC(btn){
  /* Compatibilità retroattiva per bottoni .per del FC vecchio */
  setFCNum(parseInt(btn.dataset?.fc||btn.textContent));
}""","""function setFC(btn){
  /* Compatibilità retroattiva: il numero viene da data-fc, oppure dalle cifre del testo */
  const n=parseInt(btn.dataset?.fc) || parseInt((btn.textContent||'').replace(/\\D/g,''));
  if(n>=1 && n<=10) setFCNum(n);
}
/* Griglia del fattore di contatto per la scheda ordinaria: stessa della speditiva (valore minore e maggiore di ogni classe) */
function fcGridOrd(){
  const cur=parseInt(G.form.fattoreContattoNum)||0;
  const cls=[
    {label:'Trascurabile',desc:'Area raramente frequentata',ns:[1,2],bg:'#DCFCE7',tc:'#166534'},
    {label:'Basso',desc:'Frequentazione occasionale',ns:[3,4],bg:'#D1FAE5',tc:'#14532D'},
    {label:'Moderato',desc:'Parco / area pubblica',ns:[5,6],bg:'#FEF9C3',tc:'#713F12'},
    {label:'Elevato',desc:'Alta frequentazione',ns:[7,8],bg:'#FFEDD5',tc:'#9A3412'},
    {label:'Estremo',desc:'Continua / critica',ns:[9,10],bg:'#FEE2E2',tc:'#991B1B'}];
  const names=['','TRASCURABILE','TRASCURABILE','BASSO','BASSO','MODERATO','MODERATO','ELEVATO','ELEVATO','ESTREMO','ESTREMO'];
  const labels=['','raramente frequentata','raramente frequentata','frequentazione occasionale','frequentazione occasionale','parco / area pubblica','parco / area pubblica','alta frequentazione o beni di valore','alta frequentazione o beni di valore','frequentazione continua / percorso obbligato','frequentazione continua / beni critici'];
  return `<div class="field full" style="grid-column:1/-1"><label>Fattore di contatto (FC)</label>
    <div style="margin:6px 0 4px;padding:8px 10px;background:#f8f9fa;border-radius:8px;border:0.5px solid var(--border)">
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px">
        ${cls.map(({label,desc,ns,bg,tc})=>`
          <div style="display:flex;flex-direction:column;gap:3px">
            <div style="font-size:9px;font-weight:600;color:var(--text-muted);text-align:center">${label}</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:3px">
              ${ns.map(n=>{const on=cur===n; return `<button type="button" data-fc="${n}" style="padding:11px 0;border-radius:6px;border:2px solid ${on?tc:'transparent'};background:${on?tc:bg};color:${on?'#fff':tc};font-size:15px;font-weight:700;cursor:pointer;transition:all 0.15s" onclick="setFCNum(${n})">${n}</button>`;}).join('')}
            </div>
            <div style="font-size:8px;color:var(--text-muted);text-align:center;line-height:1.2">${desc}</div>
          </div>`).join('')}
      </div>
    </div>
    <div id="fc-desc" style="margin-top:4px;font-size:11px;padding:6px 8px;border-radius:6px;background:#f0f7f0;color:var(--green-700);display:${cur?'block':'none'}">${cur?`<strong>FC ${cur} — ${names[cur]}</strong>: ${labels[cur]}`:''}</div>
  </div>`;
}""")

open(P,'w',encoding='utf-8').write(s)
w=open('/home/claude/arbovta/sw.js').read().replace("arborisk-v60","arborisk-v61")
open('/home/claude/arbovta/sw.js','w').write(w)
import re
open('/tmp/rb01/main.js','w').write(max(re.findall(r'<script>(.*?)</script>',s,re.S),key=len))
print('ok')
