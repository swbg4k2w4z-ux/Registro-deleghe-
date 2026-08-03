'use strict';
/* ================= icons ================= */
const IC={
  home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  folder:'<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  users:'<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>',
  mega:'<path d="M3 11l14-6v14L3 13z"/><path d="M17 8a3 3 0 010 8"/>',
  chart:'<path d="M4 4v16h16"/><path d="M7 14l3-3 3 2 4-6"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/>',
  doc:'<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/>',
  check:'<path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  warn:'<path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  bell:'<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/>',
  user:'<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  filePlus:'<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M12 18v-6"/><path d="M9 15h6"/>',
  download:'<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
  logout:'<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  chevron:'<path d="M9 18l6-6-6-6"/>',
  rank:'<path d="M6 3l6 6 6-6"/><path d="M6 9l6 6 6-6"/><path d="M6 15l6 6 6-6"/>'
};
function ic(n){ return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[n]||''}</svg>`; }

/* ================= api ================= */
async function api(path, opts){ opts=opts||{};
  const r=await fetch(path,{ credentials:'same-origin', method:opts.method||'GET',
    headers:{'Content-Type':'application/json'}, body:opts.body?JSON.stringify(opts.body):undefined });
  let data=null; try{ data=await r.json(); }catch(e){}
  if(!r.ok) throw new Error((data&&data.error)||('Errore '+r.status));
  return data||{};
}

/* ================= state ================= */
let users=[],pratiche=[],messages=[],sent=[],invites=[],reparto='',me=null;
let section='',openMil=null,del=null,editingId=null,filterMil=null,showAssign=false,lastInviteLink='';
const OVERDUE=28;
const MESI=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
const $=id=>document.getElementById(id);
const fmt=d=>d?new Date(d+'T00:00').toLocaleDateString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric'}):'\u2014';
const fmtTs=t=>new Date(t).toLocaleString('it-IT',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
const days=(a,b)=>Math.round((new Date(b)-new Date(a))/86400000);
const esc=s=>(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isEvasa=p=>!!p.evasione;
const today=()=>new Date().toISOString().slice(0,10);
const militari=()=>users.filter(u=>u.role==='militare');
const uname=id=>{const u=users.find(x=>x.id===id);return u?u.nome:'\u2014';};
const unread=()=>messages.filter(m=>!m.read).length;
const ageOpen=p=>p.assegnazione?days(p.assegnazione,today()):0;
const isScaduta=p=>!isEvasa(p)&&p.assegnazione&&ageOpen(p)>OVERDUE;
function classify(P){ const ev=P.filter(isEvasa).length, sc=P.filter(isScaduta).length; return {tot:P.length,evase:ev,scadute:sc,corso:P.length-ev-sc}; }
const pc=(x,t)=>t?(x/t*100).toFixed(1)+'%':'0%';

/* ================= boot ================= */
async function init(){
  $('hamb').innerHTML=ic('menu');
  const invite=new URLSearchParams(location.search).get('invite');
  if(invite){ return gateRegister(invite); }
  try{ await api('/api/me'); await loadApp(); }
  catch(e){ let b={needsSetup:false}; try{ b=await api('/api/bootstrap'); }catch(_){}
    b.needsSetup?gateSetup():gateLogin(); }
}
function showGate(html){ $('gate').innerHTML=html; $('gate').classList.remove('hidden'); $('app').classList.add('hidden'); }
async function loadApp(){
  const st=await api('/api/state');
  me=st.me; users=st.users||[]; pratiche=st.pratiche||[]; messages=st.messages||[]; sent=st.sent||[]; invites=st.invites||[]; reparto=st.reparto||'';
  $('gate').classList.add('hidden'); $('app').classList.remove('hidden');
  history.replaceState({},'',location.pathname);
  if(!section) section='dashboard'; render();
}
async function refresh(){ const st=await api('/api/state');
  users=st.users||[]; pratiche=st.pratiche||[]; messages=st.messages||[]; sent=st.sent||[]; invites=st.invites||[]; reparto=st.reparto||reparto; render(); }

/* ================= gate screens ================= */
function cardShell(inner){ return `<div class="auth-card"><div class="auth-logo"><img src="/logo.png" alt="Arma dei Carabinieri"></div>
  <div class="auth-sub">Registro Pratiche</div><div class="redline"></div><div class="auth-body">${inner}</div></div>`; }
function gateLogin(){ showGate(cardShell(`
  <h2>Accesso</h2><p class="lead">Accedi con le tue credenziali.</p>
  <div class="field"><label>E-mail</label><input id="g-email" type="email" placeholder="nome@esempio.it"></div>
  <div class="field"><label>Password</label><input id="g-pass" type="password" placeholder="Password"></div>
  <div class="msg" id="g-msg"></div>
  <button class="btn-blue" onclick="doLogin()">Accedi</button>`));
  const p=$('g-pass'); if(p) p.addEventListener('keydown',e=>{ if(e.key==='Enter') doLogin(); });
}
function gateSetup(){ showGate(cardShell(`
  <h2>Primo accesso — Comandante</h2><p class="lead">Crea il profilo del comandante. Potrai poi invitare i militari via e-mail.</p>
  <div class="field"><label>Nome e grado</label><input id="s-nome" placeholder="es. Magg. Rossi"></div>
  <div class="field"><label>E-mail</label><input id="s-email" type="email" placeholder="nome@esempio.it"></div>
  <div class="field"><label>Password (min. 8 caratteri)</label><input id="s-pass" type="password"></div>
  <div class="msg" id="g-msg"></div>
  <button class="btn-blue" onclick="doSetup()">Crea profilo comandante</button>`)); }
async function gateRegister(token){
  showGate(cardShell(`<p class="lead">Verifica dell'invito in corso\u2026</p>`));
  try{ const inv=await api('/api/invite/'+encodeURIComponent(token));
    showGate(cardShell(`
      <h2>Conferma e registrazione</h2>
      <p class="lead">Indirizzo confermato: <b>${esc(inv.email)}</b>. Imposta la tua password per completare.</p>
      <div class="field"><label>Nome e grado</label><input id="r-nome" value="${esc(inv.nome||'')}" placeholder="es. App. Bianchi"></div>
      <div class="field"><label>E-mail</label><input class="readonly" value="${esc(inv.email)}" readonly></div>
      <div class="field"><label>Password (min. 8 caratteri)</label><input id="r-pass" type="password"></div>
      <div class="msg" id="g-msg"></div>
      <button class="btn-blue" onclick="doRegister('${esc(token)}')">Completa registrazione</button>`));
  }catch(e){
    showGate(cardShell(`<h2>Invito non valido</h2><p class="lead">${esc(e.message)}</p>
      <button class="btn-blue" onclick="location.href='/'">Vai all'accesso</button>`));
  }
}
function gmsg(t){ const m=$('g-msg'); if(m){ m.textContent=t; m.className='msg err'; } }
async function doLogin(){ try{ await api('/api/login',{method:'POST',body:{email:$('g-email').value.trim(),password:$('g-pass').value}}); await loadApp(); }catch(e){ gmsg(e.message); } }
async function doSetup(){ try{ await api('/api/setup',{method:'POST',body:{nome:$('s-nome').value.trim(),email:$('s-email').value.trim(),password:$('s-pass').value}}); await loadApp(); }catch(e){ gmsg(e.message); } }
async function doRegister(token){ try{ await api('/api/register',{method:'POST',body:{token,nome:$('r-nome').value.trim(),password:$('r-pass').value}}); await loadApp(); }catch(e){ gmsg(e.message); } }

/* ================= chrome ================= */
function navItems(){ return me.role==='comandante'
  ? [['dashboard','Dashboard','home'],['pratiche','Pratiche','folder'],['militari','Militari','users'],['avvisi','Avvisi','mega'],['report','Report','chart'],['impostazioni','Impostazioni','gear']]
  : [['dashboard','Dashboard','home'],['pratiche','Pratiche','folder'],['avvisi','Avvisi','mega']]; }
function buildChrome(){
  $('reparto-sub').textContent=reparto; $('avatar').innerHTML=ic('user');
  const bc=me.role==='comandante'?classify(pratiche).scadute:unread();
  const bb=$('bell-badge'); if(bc){ bb.textContent=bc; bb.classList.remove('hidden'); } else bb.classList.add('hidden');
  const u=unread();
  $('sidebar').innerHTML=navItems().map(([id,label,icn])=>{
    const tag=(id==='avvisi'&&me.role==='militare'&&u)?`<span class="tagc" style="margin-left:auto">${u}</span>`:'';
    return `<button class="nav-i ${section===id?'on':''}" onclick="navTo('${id}')">${ic(icn)}<span>${label}</span>${tag}</button>`; }).join('')+
    `<div class="side-user"><div class="av"><img src="/logo.png"></div><div><b>${esc(me.nome)}</b><span>${me.role==='comandante'?'Comandante':'Militare'}</span></div></div>
     <button class="side-logout" onclick="doLogout()">${ic('logout')}<span>Esci</span></button>`;
  $('acct').innerHTML=`<div class="ah"><b>${esc(me.nome)}</b><span>${me.role==='comandante'?'Comandante':'Militare'}</span></div><button onclick="doLogout()">${ic('logout')} Esci dal profilo</button>`;
  buildActions();
}
function buildActions(){ const b=$('actionbar');
  if(me.role==='comandante') b.innerHTML=
    `<button class="act" onclick="section='pratiche';showAssign=true;render()">${ic('filePlus')}<span>Nuova pratica</span></button>
     <button class="act" onclick="navTo('avvisi')">${ic('mega')}<span>Invia avviso</span></button>
     <button class="act" onclick="exportCSV()">${ic('download')}<span>Esporta report</span></button>`;
  else b.innerHTML=
    `<button class="act" onclick="navTo('pratiche')">${ic('filePlus')}<span>Nuova pratica</span></button>
     <button class="act" onclick="exportCSV()">${ic('download')}<span>Esporta</span></button>`;
}
function toggleSidebar(e){ e&&e.stopPropagation(); const s=$('sidebar'),o=$('overlay'); const open=s.classList.toggle('open'); o.style.display=open?'block':'none'; }
function closeSidebar(){ $('sidebar').classList.remove('open'); $('overlay').style.display='none'; }
function toggleAcct(e){ e.stopPropagation(); $('acct').classList.toggle('hidden'); }
function closeAcct(){ $('acct').classList.add('hidden'); }
document.addEventListener('click',e=>{ if(!e.target.closest('.tb-right')) closeAcct(); });
function bellClick(){ if(me.role==='comandante'){ section='dashboard'; render(); } else navTo('avvisi'); }
function navTo(s){ section=s; if(s!=='pratiche') showAssign=false; closeSidebar(); render(); }
async function doLogout(){ try{ await api('/api/logout',{method:'POST'}); }catch(e){} me=null; section=''; filterMil=null; $('app').classList.add('hidden'); gateLogin(); }

/* ================= router ================= */
function render(){ buildChrome();
  if(me.role==='comandante'){
    if(section==='pratiche') renderCmdPratiche();
    else if(section==='militari') renderMilitari();
    else if(section==='avvisi') renderAvvisoCmd();
    else if(section==='report') renderReport();
    else if(section==='impostazioni') renderImpostazioni();
    else renderDashboardCmd();
  }else{
    if(section==='pratiche') renderMilPratiche();
    else if(section==='avvisi') renderAvvisi();
    else renderDashboardMil();
  }
}
function dateChip(){ const d=new Date(); return `<div class="date-chip">${ic('calendar')} ${d.getDate()} ${MESI[d.getMonth()].replace(/^./,c=>c.toUpperCase())} ${d.getFullYear()}</div>`; }

/* ================= shared panels ================= */
function statCards(P){ const c=classify(P); return `<div class="stats">
  <div class="stat"><div class="sic blue">${ic('doc')}</div><div><div class="lbl">Pratiche totali</div><div class="num">${c.tot}</div><div class="pc">Totali</div></div></div>
  <div class="stat"><div class="sic green">${ic('check')}</div><div><div class="lbl">Evase</div><div class="num">${c.evase}</div><div class="pc">${pc(c.evase,c.tot)}</div></div></div>
  <div class="stat"><div class="sic orange">${ic('clock')}</div><div><div class="lbl">Non evase</div><div class="num">${c.corso}</div><div class="pc">${pc(c.corso,c.tot)}</div></div></div>
  <div class="stat"><div class="sic red">${ic('warn')}</div><div><div class="lbl">Scadute</div><div class="num">${c.scadute}</div><div class="pc">${pc(c.scadute,c.tot)}</div></div></div>
</div>`; }
function overduePanel(P,scope){ const list=P.filter(isScaduta).sort((a,b)=>ageOpen(b)-ageOpen(a));
  return `<div class="panel"><div class="panel-h"><h3>Pratiche da oltre 4 settimane</h3>${list.length?`<span class="cnt">${list.length}</span>`:''}
    <button class="link" onclick="navTo('pratiche')">Vedi tutte ${ic('chevron')}</button></div>`+
    (list.length?list.slice(0,5).map(p=>`<div class="li">${ic('rank')}
      <div><div class="prot">${esc(p.protocollo)||'\u2014'}</div><div class="ogg">${esc(p.oggetto)||'senza oggetto'}</div>
      ${scope!=='mil'?`<div class="ass">Assegnata a: ${esc(uname(p.ownerId))}</div>`:''}</div>
      <div class="gg">${ic('calendar')} ${ageOpen(p)} giorni</div></div>`).join('')
    :`<div class="empty" style="border:none;background:none;padding:20px">Nessuna pratica scaduta.</div>`)+`</div>`; }
function alertsPanel(){ const list=sent.slice(0,3);
  return `<div class="panel"><div class="panel-h"><h3>Ultimi avvisi</h3><button class="link" onclick="navTo('avvisi')">Vedi tutti ${ic('chevron')}</button></div>`+
    (list.length?list.map(s=>`<div class="al ${s.urgente?'urg':''}"><div class="aic">${ic('mega')}</div>
      <div><div class="tp">${s.urgente?'URGENTE':'AVVISO'}</div><div class="tx">${esc(s.text).slice(0,60)}</div><div class="rc">A: ${esc(s.target)}</div></div>
      <div class="rt">${new Date(s.ts).toLocaleDateString('it-IT')}<br><span class="dot"></span></div></div>`).join('')
    :`<div class="empty" style="border:none;background:none;padding:20px">Nessun avviso inviato.</div>`)+`</div>`; }
function militariPanel(full){
  const mil=militari().map(u=>{ const mp=pratiche.filter(p=>p.ownerId===u.id); const c=classify(mp);
    const pct=c.tot?Math.round(c.evase/c.tot*100):0; return {u,c,pct}; }).sort((a,b)=>a.pct-b.pct);
  const cls=p=>p>=75?'g':p>=50?'o':'r';
  const rows=(full?mil:mil.slice(0,5)).map(m=>`<div class="mrow">${ic('rank')}
    <div class="mn"><b>${esc(m.u.nome)}</b><div class="prog ${cls(m.pct)}"><i style="width:${m.pct}%"></i></div></div>
    <div class="cnt"><b>${m.c.evase} / ${m.c.tot}</b><div class="p">${m.pct}%</div></div>
    <button class="btn-iso" onclick="isola('${m.u.id}')">Isola pratiche</button></div>`).join('');
  return `<div class="panel"><div class="panel-h"><h3>Militari in servizio</h3><span class="cnt" style="background:var(--blue)">${mil.length}</span>
    ${full?'':`<button class="link" onclick="navTo('militari')">Vedi tutti ${ic('chevron')}</button>`}</div>
    ${mil.length?rows:'<div class="empty" style="border:none;background:none">Nessun militare collegato.</div>'}</div>`; }
function chartPanel(P){ return `<div class="panel"><div class="panel-h"><h3>Andamento pratiche</h3><span style="color:var(--muted);font-size:.8rem">(ultimi 30 giorni)</span></div>
    <div class="legend"><span><i style="background:#3b82f6"></i>Assegnate</span><span><i style="background:#22a565"></i>Evase</span><span><i style="background:#d9484b"></i>Scadute</span></div>${andamentoSVG(P)}</div>`; }
function andamentoSVG(P){ const N=30,W=680,H=200,pl=30,pb=24,pt=10,pr=8;
  const end=new Date(today()); const dates=[]; for(let i=N-1;i>=0;i--){const d=new Date(end);d.setDate(d.getDate()-i);dates.push(d.toISOString().slice(0,10));}
  const ass=[],eva=[],sca=[];
  dates.forEach(day=>{ let a=0,e=0,s=0; P.forEach(p=>{ if(p.assegnazione&&p.assegnazione<=day)a++; if(p.evasione&&p.evasione<=day)e++;
    const open=p.assegnazione&&p.assegnazione<=day&&(!p.evasione||p.evasione>day); if(open&&days(p.assegnazione,day)>OVERDUE)s++; }); ass.push(a);eva.push(e);sca.push(s); });
  const max=Math.max(1,...ass,...eva,...sca);
  const x=i=>pl+i*(W-pl-pr)/(N-1), y=v=>pt+(1-v/max)*(H-pt-pb);
  const poly=(arr,c)=>`<polyline fill="none" stroke="${c}" stroke-width="2.5" points="${arr.map((v,i)=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')}"/>`;
  let grid=''; for(let k=0;k<=2;k++){ const v=Math.round(max*k/2); const yy=y(v); grid+=`<line x1="${pl}" y1="${yy}" x2="${W-pr}" y2="${yy}" stroke="#1e365a" stroke-width="1"/><text x="4" y="${yy+4}" fill="#6f87a8" font-size="11">${v}</text>`; }
  let xl=''; [0,7,14,21,29].forEach(i=>{ const d=new Date(dates[i]); xl+=`<text x="${x(i)}" y="${H-6}" fill="#6f87a8" font-size="11" text-anchor="middle">${d.getDate()}/${d.getMonth()+1}</text>`; });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${grid}${xl}${poly(ass,'#3b82f6')}${poly(eva,'#22a565')}${poly(sca,'#d9484b')}</svg>`; }
function isola(id){ filterMil=id; section='dashboard'; render(); window.scrollTo({top:0,behavior:'smooth'}); }
function setFilter(v){ filterMil=v||null; render(); }

/* ================= comandante: dashboard ================= */
function renderDashboardCmd(){
  const P=filterMil?pratiche.filter(p=>p.ownerId===filterMil):pratiche;
  const sel=`<div class="filterbar"><label>Filtra per militare</label>
    <select onchange="setFilter(this.value)"><option value="">Tutti i militari (reparto)</option>${militari().map(u=>`<option value="${u.id}" ${filterMil===u.id?'selected':''}>${esc(u.nome)}</option>`).join('')}</select>
    <button class="btn-rep" onclick="setFilter('')">${ic('users')} Vista reparto</button></div>`;
  $('view').innerHTML=`<div class="page-h"><div><h1>Dashboard</h1><p>Panoramica generale ${filterMil?'\u00b7 '+esc(uname(filterMil)):'del reparto'}</p></div>${dateChip()}</div>
    ${statCards(P)}${sel}
    <div class="cols"><div>${overduePanel(P)}</div><div>${alertsPanel()}</div></div>
    <div class="cols"><div>${militariPanel(false)}</div><div>${chartPanel(P)}</div></div>`;
}

/* ================= comandante: pratiche ================= */
function renderCmdPratiche(){ const mil=militari();
  const assign=showAssign&&mil.length?`<div class="card"><h3>Nuova pratica — assegnazione</h3><div class="grid">
      <div class="field full"><label>Militare destinatario</label><select id="as-mil">${mil.map(u=>`<option value="${u.id}">${esc(u.nome)} \u2014 ${esc(u.email)}</option>`).join('')}</select></div>
      <div class="field"><label>Numero protocollo</label><input id="as-prot" placeholder="es. 2026/0428"></div>
      <div class="field"><label>Tipologia</label><input id="as-tipo" placeholder="es. Verbale, Istanza"></div>
      <div class="field full"><label>Oggetto</label><input id="as-ogg" placeholder="Descrizione"></div>
      <div class="field"><label>Data assegnazione</label><input id="as-ass" type="date"></div>
      <div class="field"><label>Data evasione (se conclusa)</label><input id="as-eva" type="date"></div>
      <label class="check" id="as-urgbox" onclick="tg('as-urg','as-urgbox')"><input type="checkbox" id="as-urg"> Urgente</label>
      <label class="check on" id="as-notbox" onclick="tgn()"><input type="checkbox" id="as-notify" checked> Notifica il militare</label></div>
      <div class="msg" id="as-msg"></div><div class="row-actions"><button class="btn-primary" onclick="doAssegna()">Assegna pratica</button><button class="btn-ghost" onclick="showAssign=false;render()">Chiudi</button></div></div>`
    :`<div class="row-actions" style="margin:0 0 14px"><button class="btn-primary" onclick="showAssign=true;render()">${ic('filePlus')} Nuova pratica</button></div>`;
  $('view').innerHTML=`<div class="page-h"><div><h1>Pratiche</h1><p>Tutte le pratiche del reparto</p></div></div>${assign}
    <div class="toolbar"><input class="search" id="q" placeholder="Cerca protocollo o oggetto\u2026" oninput="cmdList()">
      <select id="fm" onchange="cmdList()"><option value="">Tutti i militari</option>${mil.map(u=>`<option value="${u.id}">${esc(u.nome)}</option>`).join('')}</select>
      <select id="fs" onchange="cmdList()"><option value="">Tutti gli stati</option><option value="corso">In corso</option><option value="scad">Scadute</option><option value="evasa">Evase</option></select>
      <select id="so" onchange="cmdList()"><option value="urg">Urgenti/scadute prima</option><option value="ass">Assegnazione \u2193</option></select></div>
    <p class="count" id="count"></p><div id="list"></div>`;
  if(showAssign&&mil.length) $('as-ass').value=today(); cmdList();
}
function cmdList(){ const q=($('q')?$('q').value:'').toLowerCase().trim(), fm=$('fm')?$('fm').value:'', fs=$('fs')?$('fs').value:'', so=$('so')?$('so').value:'urg';
  let list=pratiche.filter(p=>{ if(fm&&p.ownerId!==fm)return false;
    if(fs==='evasa'&&!isEvasa(p))return false; if(fs==='corso'&&(isEvasa(p)||isScaduta(p)))return false; if(fs==='scad'&&!isScaduta(p))return false;
    if(q&&!((p.protocollo||'').toLowerCase().includes(q)||(p.oggetto||'').toLowerCase().includes(q)))return false; return true; });
  list.sort(so==='ass'?(a,b)=>(b.assegnazione||'').localeCompare(a.assegnazione||''):(a,b)=>((isScaduta(b)-isScaduta(a))||(b.urgente-a.urgente)||(b.assegnazione||'').localeCompare(a.assegnazione||'')));
  $('count').textContent=`${list.length} pratiche`;
  $('list').innerHTML=list.length?list.map(p=>praticaCard(p,{owner:true,cmd:true})).join(''):`<div class="empty">Nessuna pratica.</div>`;
}

/* ================= comandante: militari ================= */
function renderMilitari(){
  $('view').innerHTML=`<div class="page-h"><div><h1>Militari</h1><p>Militari in servizio e avanzamento</p></div></div>
    <div class="card"><h3>Invita un militare</h3><div class="grid">
      <div class="field"><label>E-mail</label><input id="inv-email" type="email" placeholder="nome@esempio.it"></div>
      <div class="field"><label>Nome e grado (opzionale)</label><input id="inv-nome" placeholder="es. App. Bianchi"></div></div>
      <div class="msg" id="inv-msg"></div>
      <div class="row-actions"><button class="btn-primary" onclick="doInvite()">Invia invito via e-mail</button></div></div>
    ${militariPanel(true)}
    ${invites.length?`<div class="head" style="font-size:1.05rem">Inviti</div>`+invites.map(i=>{const st=i.status==='registered'?'Registrato':i.status==='validated'?'E-mail confermata':'In attesa';const okc=i.status==='registered'?'ok':'wait';
      return `<div class="inv-item"><div><b>${esc(i.email)}</b>${i.nome?`<div style="font-size:.76rem;color:var(--muted)">${esc(i.nome)}</div>`:''}</div><span class="inv-status ${okc}">${st}</span></div>`;}).join(''):''}`;
}

/* ================= comandante: report / impostazioni / avvisi ================= */
function renderReport(){ $('view').innerHTML=`<div class="page-h"><div><h1>Report</h1><p>Andamento e riepilogo del reparto</p></div>${dateChip()}</div>
    ${statCards(pratiche)}${chartPanel(pratiche)}
    <div class="row-actions"><button class="btn-primary" onclick="exportCSV()">${ic('download')} Esporta report (CSV)</button></div>`; }
function renderImpostazioni(){ $('view').innerHTML=`<div class="page-h"><div><h1>Impostazioni</h1><p>Configurazione del reparto</p></div></div>
    <div class="card"><h3>Denominazione reparto</h3>
      <div class="field"><label>Testo mostrato nell'intestazione</label><input id="rep-name" value="${esc(reparto)}"></div>
      <div class="msg" id="rep-msg"></div><div class="row-actions"><button class="btn-primary" onclick="saveReparto()">Salva</button></div></div>`; }
async function saveReparto(){ const v=$('rep-name').value.trim(); const m=$('rep-msg'); if(!v)return;
  try{ const r=await api('/api/settings/reparto',{method:'POST',body:{reparto:v}}); reparto=r.reparto; $('reparto-sub').textContent=reparto; m.textContent='Denominazione aggiornata.'; m.className='msg ok'; }catch(e){ m.textContent=e.message; m.className='msg err'; } }
function renderAvvisoCmd(){ const mil=militari(); const recent=sent.slice(0,8);
  $('view').innerHTML=`<div class="page-h"><div><h1>Avvisi</h1><p>Invia comunicazioni ai militari</p></div></div>
    ${mil.length?`<div class="card"><h3>Nuovo avviso</h3><div class="grid">
      <div class="field full"><label>Destinatario</label><select id="av-to"><option value="all">Tutti i militari</option>${mil.map(u=>`<option value="${u.id}">${esc(u.nome)}</option>`).join('')}</select></div>
      <div class="field full"><label>Messaggio</label><textarea id="av-text" placeholder="Testo dell'avviso\u2026"></textarea></div>
      <label class="check" id="av-urgbox" onclick="tg('av-urg','av-urgbox')"><input type="checkbox" id="av-urg"> Contrassegna come URGENTE</label></div>
      <div class="msg" id="av-msg"></div><div class="row-actions"><button class="btn-alert" onclick="doAvviso()">Invia avviso</button></div></div>`
    :`<div class="empty">Nessun militare a cui inviare avvisi. Invitane uno dalla sezione Militari.</div>`}
    ${recent.length?`<div class="head" style="font-size:1.05rem">Ultimi avvisi inviati</div>`+recent.map(s=>`<div class="al ${s.urgente?'urg':''}"><div class="aic">${ic('mega')}</div>
      <div><div class="tp">${s.urgente?'URGENTE':'AVVISO'}</div><div class="tx">${esc(s.text)}</div><div class="rc">A: ${esc(s.target)}</div></div>
      <div class="rt">${fmtTs(s.ts)}<br><span class="dot"></span></div></div>`).join(''):''}`;
}

/* ================= militare: dashboard / avvisi / pratiche ================= */
function renderDashboardMil(){ const P=pratiche;
  $('view').innerHTML=`<div class="page-h"><div><h1>Dashboard</h1><p>Le tue pratiche in sintesi</p></div>${dateChip()}</div>
    ${statCards(P)}<div class="cols"><div>${overduePanel(P,'mil')}</div><div>${militAvvisiPanel()}</div></div>${chartPanel(P)}`; }
function militAvvisiPanel(){ const mine=messages.slice(0,3);
  return `<div class="panel"><div class="panel-h"><h3>Ultimi avvisi</h3><button class="link" onclick="navTo('avvisi')">Vedi tutti ${ic('chevron')}</button></div>`+
    (mine.length?mine.map(m=>`<div class="al ${m.urgente?'urg':''}"><div class="aic">${ic('mega')}</div>
      <div><div class="tp">${m.urgente?'URGENTE':'AVVISO'}${m.read?'':' \u00b7 NUOVO'}</div><div class="tx">${esc(m.text).slice(0,70)}</div><div class="rc">Da: ${esc(m.fromName)}</div></div>
      <div class="rt">${new Date(m.ts).toLocaleDateString('it-IT')}<br><span class="dot"></span></div></div>`).join('')
    :`<div class="empty" style="border:none;background:none;padding:20px">Nessun avviso ricevuto.</div>`)+`</div>`; }
function renderMilPratiche(){
  $('view').innerHTML=`<div class="page-h"><div><h1>Le mie pratiche</h1><p>Registra e gestisci le tue pratiche</p></div></div>
    <div class="card"><h3 id="ft">Nuova pratica</h3><div class="grid">
        <div class="field"><label>Numero protocollo</label><input id="f-prot" placeholder="es. 2026/0428"></div>
        <div class="field"><label>Tipologia</label><input id="f-tipo" list="tipi" placeholder="es. Verbale, Istanza"><datalist id="tipi"></datalist></div>
        <div class="field full"><label>Oggetto</label><input id="f-ogg" placeholder="Descrizione della pratica"></div>
        <div class="field"><label>Data assegnazione</label><input id="f-ass" type="date"></div>
        <div class="field"><label>Data evasione (se conclusa)</label><input id="f-eva" type="date"></div>
        <label class="check full" id="urg-box" onclick="tg('f-urg','urg-box')"><input type="checkbox" id="f-urg"> Contrassegna come URGENTE</label></div>
      <div class="row-actions"><button class="btn-primary" onclick="savePratica()" id="save-btn">Salva pratica</button><button class="btn-ghost hidden" id="cancel-btn" onclick="resetForm()">Annulla</button></div></div>
    <div class="toolbar"><input class="search" id="q" placeholder="Cerca\u2026" oninput="milList()">
      <select id="fs" onchange="milList()"><option value="">Tutti gli stati</option><option value="corso">In corso</option><option value="scad">Scadute</option><option value="evasa">Evase</option></select>
      <select id="fu" onchange="milList()"><option value="">Urgenti e non</option><option value="1">Solo urgenti</option></select></div>
    <p class="count" id="count"></p><div id="list"></div>`;
  $('f-ass').value=today(); editingId=null; milList();
}
function milList(){ const q=($('q')?$('q').value:'').toLowerCase().trim(), fs=$('fs')?$('fs').value:'', fu=$('fu')?$('fu').value:'';
  const P=pratiche;
  let list=P.filter(p=>{ if(fs==='evasa'&&!isEvasa(p))return false; if(fs==='corso'&&(isEvasa(p)||isScaduta(p)))return false; if(fs==='scad'&&!isScaduta(p))return false;
    if(fu==='1'&&!p.urgente)return false; if(q&&!((p.protocollo||'').toLowerCase().includes(q)||(p.oggetto||'').toLowerCase().includes(q)))return false; return true; });
  list.sort((a,b)=>((isScaduta(b)-isScaduta(a))||(b.urgente-a.urgente)||(b.assegnazione||'').localeCompare(a.assegnazione||'')));
  $('count').textContent=`${list.length} pratiche`;
  const tipi=[...new Set(pratiche.map(p=>p.tipologia).filter(Boolean))].sort(); const dl=$('tipi'); if(dl) dl.innerHTML=tipi.map(t=>`<option value="${esc(t)}">`).join('');
  $('list').innerHTML=P.length?(list.length?list.map(p=>praticaCard(p,{actions:true})).join(''):`<div class="empty">Nessuna pratica corrisponde ai filtri.</div>`):`<div class="empty">Nessuna pratica registrata. Compila il modulo per iniziare.</div>`;
}
function tg(inp,box){ setTimeout(()=>$(box).classList.toggle('on',$(inp).checked),0); }
function tgn(){ setTimeout(()=>$('as-notbox').classList.toggle('on',$('as-notify').checked),0); }
async function savePratica(){ const prot=$('f-prot').value.trim(), ogg=$('f-ogg').value.trim(); if(!prot&&!ogg){ $('f-prot').focus(); return; }
  const body={ id:editingId||undefined, protocollo:prot, oggetto:ogg, tipologia:$('f-tipo').value.trim(), assegnazione:$('f-ass').value, evasione:$('f-eva').value, urgente:$('f-urg').checked };
  try{ await api('/api/pratiche',{method:'POST',body}); resetForm(); await refresh(); }catch(e){ alert(e.message); } }
function resetForm(){ editingId=null; ['f-prot','f-ogg','f-tipo','f-eva'].forEach(id=>{const el=$(id); if(el)el.value='';}); const a=$('f-ass'); if(a)a.value=today();
  const u=$('f-urg'); if(u)u.checked=false; const ub=$('urg-box'); if(ub)ub.classList.remove('on'); const ft=$('ft'); if(ft)ft.textContent='Nuova pratica'; const sb=$('save-btn'); if(sb)sb.textContent='Salva pratica'; const cb=$('cancel-btn'); if(cb)cb.classList.add('hidden'); }
function editP(id){ const p=pratiche.find(x=>x.id===id); if(!p)return; editingId=id;
  $('f-prot').value=p.protocollo; $('f-ogg').value=p.oggetto; $('f-tipo').value=p.tipologia; $('f-ass').value=p.assegnazione; $('f-eva').value=p.evasione;
  $('f-urg').checked=!!p.urgente; $('urg-box').classList.toggle('on',!!p.urgente); $('ft').textContent='Modifica pratica'; $('save-btn').textContent='Aggiorna'; $('cancel-btn').classList.remove('hidden'); window.scrollTo({top:0,behavior:'smooth'}); }
async function doneP(id){ try{ await api('/api/pratiche/'+id,{method:'PATCH',body:{markEvasa:true}}); await refresh(); }catch(e){ alert(e.message); } }
async function delP(id){ if(del!==id){ del=id; render(); setTimeout(()=>{del=null;},4000); return; } del=null;
  try{ await api('/api/pratiche/'+id,{method:'DELETE'}); if(editingId===id) editingId=null; await refresh(); }catch(e){ alert(e.message); } }
function praticaCard(p,o){ o=o||{}; const ev=isEvasa(p), sc=isScaduta(p);
  let g=ev&&p.assegnazione?`Evasa in <b>${days(p.assegnazione,p.evasione)} gg</b>`:p.assegnazione?`Aperta da <b>${ageOpen(p)} gg</b>`:''; const acts=(o.actions||o.cmd);
  return `<div class="pratica${p.urgente?' urg':sc?' scad':''}">
    <div class="p-top"><div><div class="prot">${esc(p.protocollo)||'\u2014'}</div>
      ${o.owner?`<div class="assg">Militare: ${esc(uname(p.ownerId))}</div>`:p.assegnataDa?`<div class="assg">\u25b8 Assegnata dal Comandante</div>`:''}
      <div class="oggetto">${esc(p.oggetto)||'<span style="color:var(--muted)">senza oggetto</span>'}</div></div>
      <div class="badges">${p.urgente?'<span class="pill urg"><span class="dot"></span>Urgente</span>':''}
      <span class="pill ${ev?'evasa':sc?'scad':'corso'}"><span class="dot"></span>${ev?'Evasa':sc?'Scaduta':'In corso'}</span></div></div>
    <div class="meta">${p.tipologia?`<span class="tipo">${esc(p.tipologia)}</span>`:''}<span>Assegnata: <b>${fmt(p.assegnazione)}</b></span><span>Evasa: <b>${fmt(p.evasione)}</b></span>${g?`<span>${g}</span>`:''}</div>
    ${acts?`<div class="p-actions">${!ev?`<button class="mini done" onclick="doneP('${p.id}')">\u2713 Segna evasa</button>`:''}
      ${o.actions?`<button class="mini" onclick="editP('${p.id}')">Modifica</button>`:''}
      <button class="mini del" onclick="delP('${p.id}')">${del===p.id?'Confermi?':'Elimina'}</button></div>`:''}
  </div>`; }
async function renderAvvisi(){ const mine=messages.slice(); const newIds=new Set(mine.filter(m=>!m.read).map(m=>m.id));
  $('view').innerHTML=`<div class="page-h"><div><h1>Avvisi ricevuti</h1><p>Comunicazioni dal comandante</p></div></div>`+
    (mine.length?mine.map(m=>`<div class="al ${m.urgente?'urg':''}" style="border-bottom:1px solid var(--line)"><div class="aic">${ic('mega')}</div>
      <div><div class="tp">${m.urgente?'URGENTE':'AVVISO'}${newIds.has(m.id)?' \u00b7 NUOVO':''}</div><div class="tx">${esc(m.text)}</div><div class="rc">Da: ${esc(m.fromName)}</div></div>
      <div class="rt">${fmtTs(m.ts)}<br><span class="dot"></span></div></div>`).join(''):`<div class="empty">Nessun avviso ricevuto.</div>`);
  if(newIds.size){ try{ await api('/api/messages/read',{method:'POST'}); messages=messages.map(m=>newIds.has(m.id)?{...m,read:true}:m); buildChrome(); }catch(e){} }
}

/* ================= actions ================= */
async function doAssegna(){ const m=$('as-msg');
  const body={ ownerId:$('as-mil').value, protocollo:$('as-prot').value.trim(), oggetto:$('as-ogg').value.trim(), tipologia:$('as-tipo').value.trim(),
    assegnazione:$('as-ass').value, evasione:$('as-eva').value, urgente:$('as-urg').checked, notify:$('as-notify').checked };
  try{ const r=await api('/api/pratiche/assign',{method:'POST',body}); m.textContent=`Pratica assegnata a ${r.target}.`; m.className='msg ok';
    ['as-prot','as-ogg','as-tipo','as-eva'].forEach(x=>$(x).value=''); $('as-urg').checked=false; $('as-urgbox').classList.remove('on');
    const st=await api('/api/state'); pratiche=st.pratiche||pratiche; users=st.users||users; }catch(e){ m.textContent=e.message; m.className='msg err'; } }
async function doInvite(){ const email=$('inv-email').value.trim().toLowerCase(), nome=$('inv-nome').value.trim(), m=$('inv-msg');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ m.textContent='Inserisci un indirizzo e-mail valido.'; m.className='msg err'; return; }
  try{ const r=await api('/api/invites',{method:'POST',body:{email,nome}});
    if(r.sent){ m.textContent=`Invito inviato a ${email}.`; m.className='msg ok'; }
    else{ lastInviteLink=r.link||''; m.className='msg ok'; m.innerHTML=`E-mail non configurata sul server: invia tu questo link a <b>${esc(email)}</b>.<br><span style="word-break:break-all">${esc(lastInviteLink)}</span><br><button class="btn-ghost" style="margin-top:8px" onclick="copyInviteLink()">Copia link</button>`; }
    $('inv-email').value=''; $('inv-nome').value=''; await refresh();
  }catch(e){ m.textContent=e.message; m.className='msg err'; } }
async function copyInviteLink(){ try{ await navigator.clipboard.writeText(lastInviteLink); }catch(e){} }
async function doAvviso(){ const m=$('av-msg'); const body={ to:$('av-to').value, text:$('av-text').value.trim(), urgente:$('av-urg').checked };
  if(!body.text){ m.textContent='Scrivi il testo dell\u2019avviso.'; m.className='msg err'; return; }
  try{ const r=await api('/api/avvisi',{method:'POST',body}); m.textContent=`Avviso inviato a ${r.target}.`; m.className='msg ok';
    $('av-text').value=''; $('av-urg').checked=false; $('av-urgbox').classList.remove('on'); await refresh(); }catch(e){ m.textContent=e.message; m.className='msg err'; } }
function exportCSV(){ const P=pratiche; if(!P.length) return;
  const head=['Protocollo','Oggetto','Tipologia','Militare','Assegnazione','Evasione','Stato','Urgente','Giorni'];
  const rows=P.map(p=>{ const st=isEvasa(p)?'Evasa':isScaduta(p)?'Scaduta':'In corso'; const g=p.assegnazione?days(p.assegnazione,p.evasione||today()):'';
    return [p.protocollo,p.oggetto,p.tipologia,uname(p.ownerId),p.assegnazione,p.evasione,st,p.urgente?'S\u00ec':'No',g].map(v=>`"${(v==null?'':v).toString().replace(/"/g,'""')}"`).join(';'); });
  const csv='\uFEFF'+[head.join(';'),...rows].join('\r\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); a.download='report-pratiche.csv'; a.click();
}

init();
