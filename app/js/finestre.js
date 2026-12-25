'use strict';
/* ==================== Finestre ==================== */
let onOk,onDel;
function modal(t,body,ok,del,azioni){
  const h0=$('#dlg').open?$('#fd')?.offsetHeight:0;
  onOk=ok;onDel=del;document.body.append($('#toast'));
  $('#dlg').innerHTML=`<form method="dialog" id="fd"><h2>${esc(t)}</h2><div class="form">${body}</div><div class="act">${azioni||`${del?btn('Elimina','del','type="button"','el'):''}${btn('Chiudi','close','type="button"','v')}<button class="btn">Salva</button>`}</div></form>`;
  if(!$('#dlg').open)$('#dlg').showModal();daRifare=true;
  const q=$('#fd [data-fuoco]');if(q){q.focus({preventScroll:true});q.select()}
  else $('#fd .form').querySelector('input:not([type=date]):not([type=color]):not([type=checkbox]),select')?.focus({preventScroll:true});
  adatta($('#fd'),h0)}
// Il messaggio esce dalla finestra prima che si chiuda
const chiudi=()=>{document.body.append($('#toast'));$('#dlg').close()};
$('#dlg').addEventListener('close',()=>{document.body.append($('#toast'));if(daRifare)render()});
// Esc mentre c'è una domanda sopra un modulo: si torna al modulo, senza perdere quello che si era scritto
$('#dlg').addEventListener('cancel',e=>{if($('#chiedi')&&$('#fd')){e.preventDefault();A.no()}});

/* Una domanda prima di proseguire. Se c'è già una finestra aperta ne prende il posto e, con "No", la restituisce com'era */
let poiSi;
function chiedi(t,testo,si,poi){
  const D=$('#dlg'),f=D.open&&$('#fd'),a=document.createElement('div');
  poiSi=poi;document.body.append($('#toast'));a.id='chiedi';
  a.innerHTML=`<h2>${esc(t)}</h2><p>${esc(testo)}</p><div class="act">${btn('No','no','type="button"','v')}${btn(esc(si),'si','type="button"')}</div>`;
  const h0=f?f.offsetHeight:0;if(f)f.hidden=true;else D.innerHTML='';
  D.append(a);if(!D.open)D.showModal();daRifare=true;adatta(a,h0,true);a.querySelector('[data-a=si]').focus({preventScroll:true})}
// Scrivere in un anno diverso da quello in corso richiede una conferma, che vale finché si resta su quella pagina.
// Restituisce true se sta aspettando la risposta
const sbloccati=new Set();
function conAnno(date,fn){
  const L=[...new Set(date.filter(Boolean).map(d=>d.slice(0,4)))].filter(y=>y!==annoOra()&&!sbloccati.has(y)).sort(),y=L.join(' e il ');
  if(!L.length){fn();return false}
  chiedi(L.length>1?'Altri anni':'Anno '+y,`Stai per modificare il ${y}, ma l’anno in corso è il ${annoOra()}. Vuoi continuare?`,'Sì, modifica il '+y,()=>{L.forEach(x=>sbloccati.add(x));fn()});
  return true}

const inp=(l,n,v,c='',x='')=>`<label class="${c}">${l}<input name="${n}" autocomplete="off" value="${esc(v)}" ${x}></label>`;
const impo=(l,n,v,c='',x='')=>`<label class="${c}">${l}${campoEuro(n,v,x)}</label>`; // come inp, ma con il simbolo dell'euro
const opz=(l,ora)=>l.map(o=>`<option value="${o[0]}"${String(o[0])===String(ora)?' selected':''}>${o[1]}</option>`).join('');

let partenza=null; // posizione del pulsante che ha salvato la finestra: da lì parte la moneta
function mTx(x,k){
  const y={...x,k:k||x.k||'S'};if(!y.acc)y.acc=pred();if(!y.d)y.d=giornoPer();
  modal(x.id?'Modifica movimento':x.q?x.desc:{E:'Nuova entrata',T:'Nuovo trasferimento'}[y.k]||(x.v?voce(x.v).v.name:'Nuova spesa'),campiSpesa(y),f=>{
    const n=leggiSpesa(f,y.k);if(!n)return true;
    return conAnno([n.d,x.d0],()=>{
      const id=x.id||uid(),t={id,at:x.at||Date.now(),...(x.q?{q:x.q}:{}),...n},vola=!x.id&&partenza&&anima()&&atterra(t);
      flash=page==='budget'?'c:'+n.acc:U.vista==='voce'?n.v||'':id;if(!x.id&&U.per!=='t')ym=n.d.slice(0,7);if(vola)ritardo=570;
      change(()=>{if(x.id)S.tx[S.tx.findIndex(o=>o.id===id)]=t;else S.tx.push(t)},x.id?'Movimento salvato':n.k==='E'?(n.desc||'Entrata')+', '+eur(n.amt)+' su '+acc(n.acc):'Salvato');
      if(vola)moneta(partenza,t,170)})
  },x.id&&(()=>conAnno([x.d0],()=>change(()=>S.tx=S.tx.filter(t=>t.id!==x.id),'Movimento eliminato'))));
  mTx.x=x}

/* Pulsanti rapidi: ognuno registra una o più operazioni. "q" è quello che si sta scrivendo, con gli importi come testo */
const campiOp=(o,i,n)=>`<fieldset class="op w">${n>1?`<legend>Operazione ${i+1}</legend>`:''}<label>Tipo<select name="k">${opz(TIPI,o.k)}</select></label><label>Importo (vuoto: lo chiede)${campoEuro('amt',o.amt)}</label>${o.k==='S'?`<label>Categoria<select name="v">${optV(o.v)}</select></label>`:''}<label class="${o.k==='E'?'w':''}">${o.k==='S'?'Pagato da':o.k==='E'?'Entra in':'Da'}<select name="acc">${optA(o.acc)}</select></label>${o.k==='T'?`<label>A<select name="to">${optA(o.to&&o.to!==o.acc?o.to:S.accounts.find(a=>a.id!==o.acc)?.id)}</select></label>`:''}${n>1?`<button type="button" class="togli" data-a="opera" data-k="${i}" title="Togli questa operazione" aria-label="Togli l’operazione ${i+1}">×</button>`:''}</fieldset>`;
const leggiPulsante=f=>({name:f.elements.name.value,note:f.elements.note.value,ops:tutti('.op',f).map(o=>{const g=n=>o.querySelector(`[name=${n}]`)?.value;return{k:g('k'),amt:g('amt'),v:g('v')||S.cats[0]?.subs[0]?.id,acc:g('acc'),to:g('to')}})});
function mPulsante(b,q,fuoco,nuova){
  const n=!b,y=q?$('#dlg').scrollTop:0;
  q=q||{name:b?.name||'',note:b?.note||'',ops:(b?.ops||[op('S',null,pred(),S.cats[0]?.subs[0]?.id)]).map(o=>({...o,amt:o.amt!=null?dec(o.amt):''}))};
  modal(n?'Nuovo pulsante rapido':'Modifica pulsante',inp('Nome','name',q.name,'w','required maxlength="40"')+q.ops.map((o,i)=>campiOp(o,i,q.ops.length)).join('')
   +`<p class="w">${btn('Aggiungi un’altra operazione','opera','type="button" data-k="+"','v pic')}</p>`+inp('Nota da aggiungere ogni volta','note',q.note,'w'),f=>{
    const q=leggiPulsante(f),name=q.name.trim(),ops=[];
    if(!name){toast('Manca il nome');return true}
    for(const o of q.ops){const t=o.amt.trim(),a=t?cents(t):null;
      if(t&&!(a>0)){toast('Controlla gli importi');return true}
      if(o.k==='T'&&o.acc===o.to){toast('Per il trasferimento scegli due conti diversi');return true}
      ops.push(op(o.k,a,o.acc,o.k==='S'?o.v:o.to))}
    change(()=>{const o={id:b?.id||uid(),name,note:q.note.trim(),ops};if(n)S.quick.push(o);else S.quick[S.quick.findIndex(x=>x.id===b.id)]=o},'Pulsante salvato')
  },!n&&(()=>change(()=>S.quick=S.quick.filter(q=>q.id!==b.id),'Pulsante eliminato')));
  mPulsante.b=b;if(fuoco!=null){$('#dlg').scrollTop=y;const o=tutti('#fd .op')[fuoco];o?.querySelector('select').focus({preventScroll:true});o?.scrollIntoView({block:'nearest'});
    if(nuova&&anima())o.animate([{opacity:0,transform:'translateY(-16px)'},{opacity:1,transform:'none'}],{duration:300,easing:CURVA})}}

// Che cosa cambia su ogni conto, mentre si scrivono gli importi
function effetto(b,imp){
  const c={};b.ops.forEach((o,i)=>{const a=imp[i]||0;c[o.acc]=(c[o.acc]||0)+(o.k==='E'?a:-a);if(o.k==='T')c[o.to]=(c[o.to]||0)+a});
  return Object.keys(c).map(id=>`<tr><th scope="row">${esc(acc(id))}</th><td class="${c[id]<0?'r':'o'}">${c[id]>0?'+':''}${eur(c[id])}</td></tr>`).join('')}
const importi=(b,f)=>b.ops.map((o,i)=>o.amt!=null?o.amt:cents(f.elements['a'+i].value));
// Pulsante con più operazioni: chiede gli importi che mancano, poi le registra tutte insieme
function mMacro(b,g){
  const nome=o=>o.k==='S'?'Spesa in '+voce(o.v).v.name+', da '+acc(o.acc):o.k==='E'?'Entrata su '+acc(o.acc):'Da '+acc(o.acc)+' a '+acc(o.to);
  modal(b.name,b.ops.map((o,i)=>o.amt==null?impo(esc(nome(o)),'a'+i,'','w','required'):`<p class="w fissa"><span>${esc(nome(o))}</span><b>${eur(o.amt)}</b></p>`).join('')+inp('Data','d',g,'','type="date" required')+inp('Nota','note',b.note)+`<table class="kv w effetto" id="effetto" aria-label="Effetto sui conti">${effetto(b,b.ops.map(o=>o.amt))}</table>`,f=>{
    const imp=importi(b,f),d=f.elements.d.value;
    if(imp.some(a=>!(a>0))){toast('Controlla gli importi: devono essere maggiori di zero');return true}
    if(!d){toast('Manca la data');return true}
    return conAnno([d],()=>esegui(b,d,imp,f.elements.note.value.trim(),partenza,170))});
  mMacro.b=b}
// Registra tutte le operazioni di un pulsante. da: posizione da cui parte la moneta, att: attesa se c'è una finestra da chiudere
function esegui(b,d,imp,nota,da,att=0){
  const at=Date.now(),L=b.ops.map((o,i)=>({id:uid()+i,at:at+i,...op(o.k,imp[i],o.acc,o.k==='S'?o.v:o.to),d,desc:b.name,note:nota,q:b.id})),s=L.find(atterra),vola=da&&s&&anima();
  flash=U.vista==='voce'?s?.v||'':L[0].id;if(U.per!=='t')ym=d.slice(0,7);if(vola)ritardo=400+att; // i numeri aspettano che la moneta arrivi
  change(()=>S.tx.push(...L),b.name+(L.length>1?': '+L.map((x,i)=>dire(b.ops[i],x.amt)).join('; '):', '+eur(imp[0])+' registrato')+(d===today()?'':', il '+itd(d)));
  if(vola)moneta(da,s,att)}

function mRicorrente(r){
  const n=!r;r=r||{name:'',amt:null,v:S.cats[0]?.subs[0]?.id,acc:pred(),day:1,every:1,on:true,start:'',done:[]};
  modal(n?'Nuova spesa ricorrente':'Spesa ricorrente',inp('Nome','name',r.name,'','required')+impo('Importo','amt',r.amt!=null?dec(r.amt):'','','required')+`<label class="w">Categoria<select name="v">${optV(r.v)}</select></label><label>Pagato da<select name="acc">${optA(r.acc)}</select></label>`+inp('Giorno del mese','day',r.day,'','type="number" min="1" max="31" required')+`<label>Ogni<select name="every">${opz([[1,'mese'],[2,'2 mesi'],[3,'3 mesi'],[6,'6 mesi'],[12,'anno']],r.every)}</select></label>`+inp('A partire dal mese','start',r.start||today().slice(0,7),'','type="month" required placeholder="2027-01"')+`<label class="ck w"><input type="checkbox" name="on"${r.on?' checked':''}>Attiva</label>`,f=>{
    const e=f.elements,a=cents(e.amt.value);
    if(!e.name.value.trim()||!(a>0)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(e.start.value)){toast('Controlla nome, importo e mese di partenza');return true}
    change(()=>{const o={...r,name:e.name.value.trim(),amt:a,v:e.v.value,acc:e.acc.value,day:Math.min(31,Math.max(1,+e.day.value||1)),every:+e.every.value,start:e.start.value,on:e.on.checked};if(n)S.rec.push({...o,id:uid()});else S.rec[S.rec.findIndex(q=>q.id===r.id)]=o},'Spesa ricorrente salvata')
  },!n&&(()=>change(()=>S.rec=S.rec.filter(q=>q.id!==r.id),'Spesa ricorrente eliminata')))}

function mConto(a){
  const n=!a;a=a||{name:'',open:0,sav:true};
  modal(n?'Nuovo conto':'Modifica conto',inp('Nome','name',a.name,'','required')+impo(n?'Saldo di partenza':'Saldo attuale','bal',dec(n?0:bal(a.id)),'','required'+(n?'':' data-fuoco'))+`<label class="ck w"><input type="checkbox" name="sav"${a.sav?' checked':''}>Conta tra i risparmi</label><p class="w mut">I conti che non sono risparmi formano il Saldo effettivo, cioè quello che resta per le spese.${n?'':' Se correggi il saldo attuale, l’app sistema quello di partenza.'}</p>`,f=>{
    const b=cents(f.elements.bal.value),nm=f.elements.name.value.trim(),sav=f.elements.sav.checked;
    if(b===null||!nm){toast('Controlla nome e saldo');return true}
    change(()=>{if(n)S.accounts.push({id:uid(),name:nm,open:b,sav});else{const o=S.accounts.find(x=>x.id===a.id);o.open+=b-bal(a.id);o.name=nm;o.sav=sav}},'Conto salvato')
  },!n&&(()=>{if(S.accounts.length<2||[...S.tx,...S.quick.flatMap(q=>q.ops),...S.rec].some(x=>x.acc===a.id||x.to===a.id))return toast('Questo conto è usato da movimenti, pulsanti o ricorrenti: non si può eliminare');change(()=>S.accounts=S.accounts.filter(x=>x.id!==a.id),'Conto eliminato')}))}

const COLORI=['#fee8e8','#fdd3d3','#f5d499','#f8fab4','#c0f4ae','#b6f4e5','#c5f8fb','#60cbce','#afd1fb','#c3d8f9','#e3d4f7','#efeee6','#d9d9d9'];
const nuovaVoce='<input name="add" autocomplete="off" placeholder="Nuova voce" aria-label="Nuova voce">';
// qui: la voce della riga da cui si arriva. Si può rinominare e spostare in un'altra categoria
function mCategoria(c,qui){
  const n=!c;c=c||{name:'',budget:0,subs:[],color:PAL[S.cats.length%PAL.length]};
  const usata=id=>[...S.tx,...S.quick.flatMap(q=>q.ops),...S.rec,...(S.storico?.items||[])].some(x=>x.v===id),v=c.subs.find(x=>x.id===qui),altre=S.cats.filter(x=>x.id!==c.id);
  modal(n?'Nuova categoria':'Modifica categoria',inp('Nome','name',c.name,'','required data-fuoco')+impo('Tetto mensile','bud',c.budget?dec(c.budget):'')
   +`<div class="w"><span>Colore</span><div class="colori">${COLORI.map((k,i)=>`<button type="button" data-a="colore" data-k="${k}" style="--c:${k}" aria-pressed="${k===c.color}" aria-label="Colore ${i+1}"></button>`).join('')}<input type="color" name="color" value="${c.color}" title="Scegli un altro colore" aria-label="Altro colore"></div></div>`
   +`<div class="w"><span>Voci${n?'':' (per toglierne una svuota il campo)'}</span><div class="vociform">${c.subs.map((x,i)=>`<input name="s${i}" autocomplete="off" value="${esc(x.name)}" aria-label="Voce ${i+1}"${x===v?' class="qui"':''}>`).join('')}${nuovaVoce}</div></div>`
   +(v&&altre.length?`<label class="w">Sposta “${esc(v.name)}” in un’altra categoria<select name="dest"><option value="">No, resta in ${esc(c.name)}</option>${altre.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>`:''),f=>{
    const e=f.elements,nome=e.name.value.trim(),b=e.bud.value.trim()?cents(e.bud.value):0;
    if(!nome||b===null||b<0){toast('Controlla nome e tetto');return true}
    if(altre.some(x=>x.name.toLowerCase()===nome.toLowerCase())){toast('Esiste già una categoria con questo nome');return true}
    let subs=[];
    for(let i=0;i<c.subs.length;i++){const t=e['s'+i].value.trim();if(t)subs.push({...c.subs[i],name:t});else if(usata(c.subs[i].id)){toast('“'+c.subs[i].name+'” è già usata: puoi rinominarla, non toglierla');return true}}
    tutti('[name=add]',f).map(x=>x.value.trim()).filter(Boolean).forEach(t=>subs.push({id:uid(),name:t}));
    if(new Set(subs.map(x=>x.name.toLowerCase())).size<subs.length){toast('Due voci hanno lo stesso nome');return true}
    // voce da spostare: se la categoria resta senza voci sparisce
    const dove=altre.find(x=>x.id===e.dest?.value),via=dove&&subs.find(x=>x.id===qui);
    if(via){
      if(dove.subs.some(x=>x.name.toLowerCase()===via.name.toLowerCase())){toast('In '+dove.name+' c’è già “'+via.name+'”: cambiale nome prima di spostarla');return true}
      subs=subs.filter(x=>x!==via)}
    else if(!subs.length){toast('Serve almeno una voce');return true}
    change(()=>{
      const o={...c,name:nome,budget:b,color:e.color.value,subs},i=S.cats.findIndex(x=>x.id===c.id);
      if(via)S.cats.find(x=>x.id===dove.id).subs.push(via);
      if(n)S.cats.push({...o,id:uid()});else if(subs.length)S.cats[i]=o;else S.cats.splice(i,1)
    },via?'“'+via.name+'” spostata in '+dove.name:'Categoria salvata')
  },!n&&(()=>{if(S.cats.length<2||c.subs.some(x=>usata(x.id)))return toast('Questa categoria è già usata: non si può eliminare');change(()=>S.cats=S.cats.filter(x=>x.id!==c.id),'Categoria eliminata')}))}

function mLavoro(){
  const w=S.work,F=(l,n)=>inp(l,n,num(w[n]).replace(/\./g,''),'','required');
  modal('Ore, ferie e permessi',F('Ore al giorno','std')+inp('Residui dalla busta di','from',w.from,'','type="month" placeholder="2026-11"')+F('Ferie residue (ore)','f')+F('Permessi residui (ore)','p')+F('ROL residui (ore)','r')+F('Ferie maturate al mese','mf')+F('Permessi maturati al mese','mp')+F('ROL maturati al mese','mr')+'<p class="w mut">Le ore che maturano ogni mese dipendono dal contratto: le trovi sulla busta paga.</p>',f=>{
    const o={from:f.elements.from.value};
    if(o.from&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.from)){toast('Scrivi il mese della busta come 2026-11');return true}
    for(const k of['std','f','p','r','mf','mp','mr']){o[k]=parse(f.elements[k].value);if(o[k]===null||k==='std'&&!(o[k]>0)){toast('Controlla i numeri inseriti');return true}}
    change(()=>S.work=o,'Salvato')})}

const range=()=>{const o=[];if(!sel)return o;const[a,b]=anc<sel?[anc,sel]:[sel,anc];for(let d=dt(a);iso(d)<=b;d.setDate(d.getDate()+1))o.push(iso(d));return o};
function setDays(v){
  const R=range(),T=R.length>1?R.filter(k=>!off(k)):R;if(!T.length)return toast('Tra i giorni scelti non ce n’è nessuno feriale');
  return conAnno(R,()=>change(()=>{for(const k of T){const n=S.days[k]?.n;if(v)S.days[k]={...v,...(n?{n}:{})};else if(n)S.days[k]={n};else delete S.days[k]}},R.length>1?(T.length===1?'1 giorno feriale aggiornato':T.length+' giorni feriali aggiornati'):'','giorno '+itd(R[0])))}
function mGiorno(){
  const R=range();if(!R.length)return;
  const o=S.days[R[0]]||{},t=o.t||(o.n?'':'L');
  modal(R.length>1?R.length+' giorni selezionati':dt(R[0]).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase()),`<label>Tipo<select name="t">${opz([['L','Lavoro'],['F','Ferie'],['P','Permesso, giornata intera'],['M','Malattia'],['','Vuoto']],t)}</select></label>`+inp('Ore lavorate','h',num(o.h??S.work.std))+inp('Fino al giorno','al',R[R.length-1],'w',`type="date" min="${R[0]}" required`)+`<label class="w">Se mancano ore, contale come<select name="r">${opz([['','Permesso'],['F','Ferie'],['N','Non contarle']],o.r||'')}</select></label><label class="w">Nota<textarea name="n" rows="3" maxlength="1000">${esc(o.n)}</textarea></label><p class="w mut">Se scegli più giorni, i giorni di riposo restano come sono.</p>`,f=>{
    const e=f.elements,h=parse(e.h.value),n=e.n.value.trim(),al=e.al.value;
    if(!al||al<R[0]||dt(al)-dt(R[0])>366*864e5){toast('Controlla “Fino al giorno”');return true}
    if(e.t.value==='L'&&(h===null||h<0||h>24)){toast('Le ore vanno da 0 a 24');return true}
    const G=[];for(let d=dt(R[0]);iso(d)<=al;d.setDate(d.getDate()+1))G.push(iso(d));
    return conAnno(G,()=>change(()=>{for(const k of G.length>1?G.filter(k=>!off(k)):G){const x={};if(e.t.value)x.t=e.t.value;if(x.t==='L'){x.h=h;if(e.r.value)x.r=e.r.value}if(n)x.n=n;if(x.t||x.n)S.days[k]=x;else delete S.days[k]}},'Salvato'))})}
function mRiempi(){
  const m=(sel||today()).slice(5,7);
  modal('Riempi un mese con '+num(S.work.std)+' ore',`<label class="w">Mese del ${year}<select name="m">${opz(MESI.map((n,i)=>[pad(i+1),n]),m)}</select></label><p class="w mut">Riempie solo i giorni feriali vuoti. Quello che hai già segnato non cambia.</p>`,f=>{
    const k=year+'-'+f.elements.m.value,n=giorni(k);let c=0;
    return conAnno([k],()=>{change(()=>{for(let d=1;d<=n;d++){const q=k+'-'+pad(d);if(!off(q)&&!S.days[q]?.t){S.days[q]={...S.days[q],t:'L',h:S.work.std};c++}}},'','ore di '+mname(k).toLowerCase());
    toast(c===1?'1 giorno riempito':c+' giorni riempiti',true)})})}
function mBusta(m){
  const p=S.pay[m]||{},e=c=>c!=null?dec(c):'',t13=m.endsWith('-13'),conto=S.accounts.find(a=>a.id==='conto')||S.accounts[0];
  modal(t13?'Tredicesima '+m.slice(0,4):'Busta paga, '+mname(m).toLowerCase(),(t13?'':inp('Ore in busta','ore',p.ore!=null?num(p.ore):''))+impo('Netto','netto',e(p.netto))+impo('Lordo','lordo',e(p.lordo))+impo('TFR','tfr',e(p.tfr))+`<label class="w">Nota<textarea name="n" rows="2">${esc(p.n)}</textarea></label><label class="ck w"><input type="checkbox" name="inc">Registra il netto anche tra le entrate</label><label>Accreditato su<select name="acc">${optA(conto.id)}</select></label>`+inp('In data','d',today(),'','type="date"'),f=>{
    const g=n=>f.elements[n]?.value.trim()||'',o={};
    for(const k of['netto','lordo','tfr'])if(g(k)){o[k]=cents(g(k));if(o[k]===null){toast('Controlla gli importi');return true}}
    if(g('ore')){o.ore=parse(g('ore'));if(o.ore===null){toast('Controlla le ore');return true}}
    if(g('n'))o.n=g('n');
    const inc=f.elements.inc.checked;
    if(inc&&(!(o.netto>0)||!g('d'))){toast('Per registrare l’entrata servono netto e data');return true}
    return conAnno([m,inc?g('d'):''],()=>change(()=>{if(Object.keys(o).length)S.pay[m]=o;else delete S.pay[m];if(inc)S.tx.push({id:uid(),at:Date.now(),k:'E',amt:o.netto,d:g('d'),acc:g('acc'),desc:t13?'Tredicesima '+m.slice(0,4):'Stipendio '+mname(m).toLowerCase(),note:''})},'Busta salvata'))
  },S.pay[m]&&(()=>conAnno([m],()=>change(()=>delete S.pay[m],'Busta eliminata'))))}

/* Esportazione: cosa, quale periodo, Excel o PDF */
function periodiEsporta(cosa){
  if(cosa==='p')return opz([...new Set([...anni(),year])].sort((a,b)=>b-a).map(y=>[y,y]).concat([['tutti','Tutti gli anni']]),year);
  if(cosa==='t')return'';
  const M=new Set([ym,today().slice(0,7),...S.tx.map(x=>x.d.slice(0,7))]),Y=new Set([...M].map(m=>m.slice(0,4)));if(S.storico?.from)Y.add(S.storico.from.slice(0,4));
  const ora=U.per==='t'?'t':U.per==='a'?'a:'+ym.slice(0,4):'m:'+ym,g=(n,l)=>`<optgroup label="${n}">${opz(l,ora)}</optgroup>`,giu=s=>[...s].sort().reverse();
  return opz([['t',periodo('t').nome+', tutto']],ora)+g('Anno',giu(Y).map(y=>['a:'+y,'Anno '+y]))+g('Mese',giu(M).map(m=>['m:'+m,mname(m)]))}
function mEsporta(){
  const c=page==='cal'?'p':'r';
  modal('Esporta',`<label class="w">Contenuto<select name="cosa" id="ecosa">${opz([['r','Rendiconto delle spese'],['p','Calendario presenze'],['t','Tutto: spese, movimenti e presenze']],c)}</select></label><label class="w" id="eper">Periodo<select name="per">${periodiEsporta(c)}</select></label><p class="w mut">Excel crea un file con formule e grafico, da modificare. Il PDF è pronto da stampare o inviare.</p>`,()=>true,null,
   btn('Chiudi','close','type="button"','v')+btn('Excel','esci','type="button" data-k="xlsx"')+btn('PDF','esci','type="button" data-k="pdf"'))}

/* ==================== File ==================== */
// Nel browser il file va tra i download; nel programma si sceglie dove metterlo. Restituisce il nome del file, null se si rinuncia
async function scarica(nome,dati,tipo){
  if(PROG){
    const scelto=await chiama('scegli',{nome});if(!scelto)return null;
    await chiama('scrivi',typeof dati==='string'?new TextEncoder().encode(dati):dati);return scelto}
  const a=document.createElement('a'),u=URL.createObjectURL(new Blob([dati],{type:tipo}));a.href=u;a.download=nome;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);
  return nome}
const nonCreato=x=>{console.error(x);toast('Non sono riuscito a creare il file. I tuoi dati non sono cambiati.')};
$('#file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{const o=JSON.parse(await f.text()),D=/^\d{4}-\d\d-\d\d$/;
    if(!['spendy','rendiconto'].includes(o.app)||!Array.isArray(o.accounts)||!o.accounts.length||!Array.isArray(o.cats)||!o.cats.every(c=>Array.isArray(c.subs))||!Array.isArray(o.tx)||typeof o.days!=='object'||!o.tx.every(x=>D.test(x.d)&&Number.isFinite(x.amt))||!Object.keys(o.days).every(k=>D.test(k)))throw 0;
    const n=norm(o);change(()=>S=n,'Dati caricati')
  }catch(x){toast('Questo file non è una copia di Sp€ndy. I tuoi dati non sono cambiati.')}};

/* ==================== Scelta rapida nel calendario ====================
   Accanto al giorno compaiono gli stessi quadratini che finiranno nel calendario: ore, ferie, permesso, malattia */
const tav=()=>$('.tav:not([data-via])');
function chiudiTav(){
  const t=tav();if(!t)return false;
  if(anima()){t.dataset.via='';t.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.82)'}],{duration:130,easing:'ease-in',fill:'forwards'}).finished.then(()=>t.remove(),()=>t.remove())}else t.remove();
  return true}
const segnaSel=()=>{for(const e of tutti('.cal .d'))e.classList.toggle('sel',!!inSel(e.dataset.d))};
function scegliGiorno(k,maiusc){
  const t=tav(),da=t?.getBoundingClientRect();
  if(!maiusc&&t?.dataset.k===k)return chiudiTav(); // secondo clic sullo stesso giorno: si chiude
  t?.remove();
  conAnno([k],()=>{if(maiusc&&sel)sel=k;else sel=anc=k;buf='';segnaSel();apriTav(da);$('#cw').focus({preventScroll:true})})}
// da: posizione della scelta aperta sul giorno di prima, se c'era
function apriTav(da){
  const R=range(),c=$(`.cal td[data-d="${sel}"]`),w=$('.cwb');if(!c)return;
  const r=c.getBoundingClientRect(),W=w.getBoundingClientRect(),e=document.createElement('div'),n=R.filter(k=>!off(k)).length,H=hol(year)[sel],ora=R.length===1?S.days[sel]:null,
    b=(k,t,nome,x='')=>`<button class="${k}" data-a="segna" data-k="${k==='L'||k==='F'||k==='P'||k==='M'?k:''}" title="${nome}" aria-label="${nome}" ${x}>${t}</button>`,su=k=>ora?.t===k&&(k!=='L'||ora.h===S.work.std)?'aria-pressed="true"':'';
  e.className='tav';e.setAttribute('role','toolbar');e.setAttribute('aria-label','Che cosa segnare');e.dataset.k=sel;e.dataset.x=$('#cw').scrollLeft;
  e.innerHTML=`<p>${R.length>1?`${R.length} giorni, ${n===1?'1 feriale':n+' feriali'}`:dt(sel).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})+(H?', '+H:'')}</p><div>${b('L',num(S.work.std),num(S.work.std)+' ore di lavoro',su('L'))}${b('F','F','Ferie',su('F'))}${b('P','P','Permesso, giornata intera',su('P'))}${b('M','M','Malattia',su('M'))}${b('vuota','×','Svuota')}<button class="piu" data-a="day" title="Ore diverse, note o più giorni" aria-label="Ore diverse, note o più giorni">…</button></div>`;
  e.style.setProperty('--l',(dito()?46:Math.max(34,Math.round(r.width)))+'px');w.append(e);
  const x=Math.max(2,Math.min(W.width-e.offsetWidth-2,r.left+r.width/2-W.left-e.offsetWidth/2)),sopra=r.bottom+e.offsetHeight+14>innerHeight&&r.top-e.offsetHeight-14>50;
  e.classList.toggle('sopra',sopra);e.style.left=x+'px';e.style.top=(sopra?r.top-W.top-e.offsetHeight-10:r.bottom-W.top+10)+'px';e.style.setProperty('--x',(r.left+r.width/2-W.left-x)+'px');
  if(da&&anima()){e.style.animation='none';const m=e.getBoundingClientRect();e.animate([{transform:`translate(${da.left-m.left}px,${da.top-m.top}px)`},{transform:'none'}],{duration:240,easing:CURVA})}}
// Con il mouse si trascina per scegliere più giorni
let tira='',saltaClic=false;
document.addEventListener('pointerdown',e=>{saltaClic=false;const c=e.target.closest?.('.cal td[data-d]');tira=c&&e.button===0&&e.pointerType!=='touch'&&!e.shiftKey?c.dataset.d:''});
document.addEventListener('pointermove',e=>{
  if(!tira||!(e.buttons&1))return;
  const k=document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.cal td[data-d]')?.dataset.d;
  if(!k||k===sel&&saltaClic||k===tira&&!saltaClic)return;
  saltaClic=true;chiudiTav();anc=tira;sel=k;segnaSel()});
document.addEventListener('pointerup',()=>{if(tira&&saltaClic){buf='';conAnno([sel],()=>{segnaSel();apriTav();$('#cw')?.focus({preventScroll:true})});setTimeout(()=>saltaClic=false,80)}tira=''});
document.addEventListener('scroll',e=>{const t=tav();if(t&&e.target.id==='cw'&&Math.abs(e.target.scrollLeft-t.dataset.x)>4)t.remove()},true);
addEventListener('resize',chiudiTav);

/* ==================== Azioni dei pulsanti ==================== */
// Conto proposto per un'entrata: l'ultimo usato per la stessa descrizione, altrimenti il conto corrente
const contoEntrate=t=>S.tx.reduce((a,x)=>x.k==='E'&&(!t||x.desc===t)&&(x.at||0)>=(a?.at||0)?x:a,null)?.acc||S.accounts.find(a=>a.id==='conto')?.id||pred();
const A={undo,
  page:d=>{if(d.p===page)return;sbloccati.clear();const i=k=>FOGLI.findIndex(f=>f[0]===k);verso=i(d.p)<i(page)?-1:1;page=d.p;render();scrollTo(0,0)},
  riposo:d=>{const g=+d.k,R=S.cal.riposo,n=R.includes(g)?R.filter(x=>x!==g):[...R,g].sort();if(n.length>6)return toast('Lascia almeno un giorno di lavoro');change(()=>S.cal.riposo=n,'','giorni di riposo')},
  fest:d=>{if((d.k==='si')!==S.cal.fest)change(()=>S.cal.fest=d.k==='si','','festività')},
  extra:d=>{if((d.k==='si')!==S.cal.extra)change(()=>S.cal.extra=d.k==='si','','ore nei giorni di riposo')},
  tinte0:()=>change(()=>S.cal.col={},'Colori predefiniti'),
  tema:(d,b)=>{if(d.k===U.tema)return;cambiaTema(b,()=>{U.tema=d.k;saveUI();applicaTema();render()})},
  anim:d=>{U.anim=d.k;saveUI();applicaTema();render()},
  per:d=>{sbloccati.clear();U.per=d.k;lim=200;saveUI();render()},
  'p-':()=>{sbloccati.clear();verso=-1;ym=shift(ym,U.per==='a'?-12:-1);lim=200;render()},'p+':()=>{sbloccati.clear();ym=shift(ym,U.per==='a'?12:1);lim=200;render()},
  // di nuovo al mese e all'anno in corso
  oggi:()=>{sbloccati.clear();verso=(page==='cal'?year+'':ym)<today()?1:-1;ym=today().slice(0,7);year=+annoOra();sel=null;render()},
  si:(d,b)=>{const p=poiSi,f=$('#fd');if(f)partenza=b.getBoundingClientRect();$('#chiedi').remove();if(f)f.hidden=false;else{chiudi();render()}p()},
  no:()=>{const f=$('#fd');if(!f)return chiudi();const h0=$('#chiedi').offsetHeight;$('#chiedi').remove();f.hidden=false;adatta(f,h0,true);f.querySelector('.act .btn:last-child').focus()},
  vista:d=>{U.vista=d.k;if(d.k==='voce'&&(fcat==='E'||fcat==='T'))fcat='';saveUI();render()},altri:()=>{lim+=200;render()},
  filtra:d=>{filt.has(d.id)?filt.delete(d.id):filt.add(d.id);render()},filtri0:()=>{filt.clear();render()},
  sez:d=>{if(d.k===sez)return;sez=d.k;render();const y=$('.corpo').getBoundingClientRect().top;if(y<0||y>innerHeight-160)scrollTo(0,0)},
  scrivi:d=>scrivi(d.v),
  colore:(d,b)=>{b.closest('form').elements.color.value=d.k;segnaColore(b.closest('form'))},
  apri:d=>{chiuse.has(d.id)?chiuse.delete(d.id):chiuse.add(d.id);render()},
  // dal riepilogo alla voce, aperta nella tabella
  vedi:d=>{fcat='';find='';U.vista='voce';saveUI();aperta=d.v;bozza={};page='spese';render();$('.cassetto')?.scrollIntoView({block:'center'})},
  vedimov:d=>{fcat='v:'+d.v;find='';U.vista='mov';saveUI();render();scrollTo({top:0,behavior:anima()?'smooth':'auto'})},
  apriv:d=>{
    if(aperta===d.v)return richiudi(()=>{aperta='';bozza={};render()});
    aperta=d.v;bozza={};render();$('#fv [name=amt]')?.focus({preventScroll:true});
    const r=$('.cassetto'),sotto=r?r.getBoundingClientRect().top+r.querySelector('.in>div').scrollHeight-innerHeight+62:0;if(sotto>0)scrollBy({top:sotto,behavior:anima()?'smooth':'auto'})},
  dett:()=>{const f=$('#fv'),v=aperta;mTx({k:'S',v,...leggi(f)})},
  nuovo:()=>mTx({k:'S',v:aperta||S.quick.find(q=>q.ops[0].k==='S')?.ops[0].v}),
  'y-':()=>{sbloccati.clear();verso=-1;year--;sel=null;render()},'y+':()=>{sbloccati.clear();year++;sel=null;render()},
  // entrate, dalla prima pagina
  entra:d=>mTx({k:'E',acc:d.id||contoEntrate(),solo:1,fisso:!!d.id}),
  entrate:()=>{fcat='E';find='';U.vista='mov';saveUI();A.page({p:'spese'})},
  descr:(d,b)=>{const e=b.closest('form').elements;e.desc.value=d.k;if(!mTx.x.fisso&&!mTx.x.id)e.acc.value=contoEntrate(d.k);for(const x of tutti('.pronte button'))x.setAttribute('aria-pressed',x===b);if(!e.amt.value)e.amt.focus()},
  tipo:(d,b)=>mTx({...mTx.x,...leggi(b.closest('form'))},d.k),
  tx:d=>{const x=S.tx.find(x=>x.id===d.id);mTx({...x,d0:x.d})}, // d0: la data che aveva
  // un pulsante rapido registra subito, oppure chiede prima gli importi che non conosce
  q:(d,el)=>{
    const b=S.quick.find(x=>x.id===d.id),g=qdate||today(),o=b.ops[0],da=el.getBoundingClientRect();
    if(b.ops.every(o=>o.amt!=null))conAnno([g],()=>esegui(b,g,b.ops.map(o=>o.amt),b.note||'',da));
    else if(b.ops.length===1)mTx({...o,amt:'',d:g,desc:b.name,note:b.note||'',q:b.id});
    else mMacro(b,g)},
  qedit:d=>mPulsante(S.quick.find(x=>x.id===d.id)),redit:d=>mRicorrente(S.rec.find(x=>x.id===d.id)),aedit:d=>mConto(S.accounts.find(x=>x.id===d.id)),cedit:d=>mCategoria(S.cats.find(x=>x.id===d.id),d.v),
  // operazioni di un pulsante: ne aggiunge una o la toglie
  opera:d=>{const q=leggiPulsante($('#fd'));if(d.k==='+'){q.ops.push({k:'S',amt:'',v:S.cats[0]?.subs[0]?.id,acc:q.ops.at(-1).acc});mPulsante(mPulsante.b,q,q.ops.length-1,true)}else{q.ops.splice(+d.k,1);mPulsante(mPulsante.b,q,0)}},
  // scelta rapida nel calendario
  segna:(d,b)=>{daDove=b.getBoundingClientRect();setDays(d.k==='L'?{t:'L',h:S.work.std}:d.k?{t:d.k}:null);daDove=null;$('#cw')?.focus({preventScroll:true})},
  work:mLavoro,day:()=>{chiudiTav();mGiorno()},fill:mRiempi,pay:d=>mBusta(d.m),esporta:mEsporta,
  due:(d,b)=>{const e=due().find(x=>x.r.id===d.id&&x.m===d.m),da=b.getBoundingClientRect();if(e)conAnno([e.d],()=>{
    const x={id:uid(),at:Date.now(),k:'S',amt:e.r.amt,d:e.d,acc:e.r.acc,v:e.r.v,desc:e.r.name,note:''},vola=anima();
    flash=U.vista==='voce'?x.v:x.id;if(vola)ritardo=400;change(()=>{e.r.done.push(e.m);S.tx.push(x)},x.desc+' registrato');if(vola)moneta(da,x)})},
  skip:d=>change(()=>S.rec.find(x=>x.id===d.id).done.push(d.m),'Saltata per questa volta'),
  close:chiudi,del:()=>{if(onDel()!==true&&$('#dlg').open)chiudi()},
  imp:()=>$('#file').click(),backup:async()=>{
    try{const n=await scarica('Spendy copia '+today()+'.json',JSON.stringify(S),'application/json');if(!n)return;U.copia=today();saveUI();render();toast(PROG?'Copia salvata: '+n:'Copia salvata nella cartella dei download')}
    catch(x){nonCreato(x)}},
  // solo nel programma
  cartella:()=>chiama('apri',{cosa:'cartella'}).catch(()=>toast('Non riesco ad aprire la cartella')),
  apriFile:()=>chiama('apri',{cosa:'ultimo'}).catch(()=>toast('Nessun programma per aprire questo file')),
  capito:()=>{ripresa=null;render()},
  esci:async d=>{
    const e=$('#fd').elements,cosa=e.cosa.value,per=e.per?.value||'t';
    try{const n=await esporta(d.k,cosa,per);if(!n)return;if($('#dlg').open)chiudi();toast('Creato: '+n,PROG&&'apriFile')}
    catch(x){nonCreato(x)}}};

// I pulsanti dei moduli si gestiscono qui (e non con "submit") perché alcune anteprime bloccano l'invio dei moduli
function invia(f){
  if(!f.reportValidity())return;
  if(f.id==='fd'){if(!onOk(f)&&$('#dlg').open)chiudi();return}
  // importo scritto nella voce aperta della tabella
  const x=leggiSpesa(f,'S');if(!x)return;
  conAnno([x.d],()=>{
    x.v=aperta;flash=aperta;bozza=x.d!==giornoPer()?{d:x.d}:{};if(U.per!=='t')ym=x.d.slice(0,7);
    aggiungi(x);
    $('#fv [name=amt]')?.focus({preventScroll:true})})}
const segnaColore=f=>{for(const b of tutti('.colori button',f))b.setAttribute('aria-pressed',b.dataset.k===f.elements.color.value)};
// Registra una spesa nuova; la data compare nel messaggio solo se non è oggi
function aggiungi(x){change(()=>S.tx.push({id:uid(),at:Date.now(),...x}),voce(x.v).v.name+', '+eur(x.amt)+' aggiunto'+(x.d===today()?'':' il '+itd(x.d)))}

/* ==================== Scrittura diretta nella colonna "Costo effettivo" ====================
   Come in un foglio di calcolo: si clicca la cella e si scrive. Invio conferma e passa alla cella sotto, Esc lascia tutto com'era,
   un clic altrove conferma. L'importo si aggiunge al totale della voce, con il conto predefinito */
let giu=false; // mouse o dito ancora premuto
const celle=()=>tutti('.voci td[data-a=scrivi]');
function scrivi(v,t=''){
  const c=celle().find(e=>e.dataset.v===v);if(!c||scr?.v===v)return;
  const gia=perVoce(periodo())[v]||0,e=document.createElement('label');e.className='scr';
  e.innerHTML=`<span>€</span>${gia?`<span class="gia">${FMT.n(gia)} +</span>`:''}<input inputmode="decimal" enterkeyhint="done" autocomplete="off" maxlength="60" aria-label="Importo da aggiungere a ${esc(voce(v).v.name)}">`;
  c.append(e);scr={v,e,i:e.querySelector('input')};scr.i.value=t;scr.i.focus({preventScroll:true})}
// Chiude la cella. salva: registra l'importo scritto. passo: quale cella selezionare dopo (1 sotto, -1 sopra, 0 la stessa).
// Restituisce true se prima di registrare serve una conferma
function posa(salva,passo){
  const s=scr;if(!s)return;
  const t=s.i.value.trim(),c=salva&&t?cents(t):0;
  if(c===null||c<0||salva&&t&&!c){
    toast(c===null?'“'+t+'” non è un importo':'Scrivi un importo maggiore di zero. Per correggere una spesa apri la sua voce');
    if(passo!=null){s.i.select();if(anima())s.e.animate([0,-5,5,-3,3,0].map(x=>({transform:`translateX(${x}px)`})),{duration:260});return}}
  scr=null;s.e.remove();
  if(c>0){const x={k:'S',amt:c,d:giornoPer(),acc:pred(),v:s.v,desc:'',note:''};if(conAnno([x.d],()=>{flash=x.v;aggiungi(x)}))return true}
  if(passo!=null&&!dito())vaiCella(s.v,passo)}
function vaiCella(v,passo){const l=celle(),i=l.findIndex(e=>e.dataset.v===v),b=(l[i+passo]||l[i])?.firstElementChild;b?.focus({preventScroll:true});b?.scrollIntoView({block:'nearest'})}
// Se il cursore lascia la cella senza un clic (per esempio con "Fine" sul telefono) l'importo si registra lo stesso
const lasciata=()=>{if(scr&&!giu&&document.hasFocus()&&document.activeElement!==scr.i)posa(true)};
document.addEventListener('focusout',e=>{if(scr&&e.target===scr.i)setTimeout(lasciata,0)});
addEventListener('pointerdown',()=>giu=true,true);
for(const t of['pointerup','pointercancel'])addEventListener(t,()=>{giu=false;setTimeout(lasciata,60)},true);

document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('click',e=>{
  if(saltaClic){saltaClic=false;return} // fine di una selezione con il mouse nel calendario
  let t=e.target;
  if(scr){if(scr.e.contains(t))return;
    const a=t.closest('[data-a]'),k=a&&chiave(a);if(posa(true))return;if(k&&!t.isConnected)t=$(k)||t} // la pagina si è ridisegnata: si riprende lo stesso pulsante
  const s=t.closest('form button:not([type=button])');if(s){e.preventDefault();partenza=s.getBoundingClientRect();return invia(s.form)}
  const b=t.closest('[data-a]');if(b)return A[b.dataset.a](b.dataset,b);
  const c=t.closest('[data-d]');if(c)scegliGiorno(c.dataset.d,e.shiftKey);else if(!t.closest('.tav'))chiudiTav()});
document.addEventListener('dblclick',e=>{if(e.target.closest('td[data-d]')&&!$('#dlg').open)A.day()});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='qd'){qdate=!t.value||t.value===today()?'':t.value;if(qdate&&U.per!=='t')ym=qdate.slice(0,7);delete bozza.d;render()}
  if(t.dataset.tinta){const k=t.dataset.tinta,c=t.value.toLowerCase();if(c!==tinta(k))change(()=>{if(c===TINTE[k][1])delete S.cal.col[k];else S.cal.col[k]=c},'','colore '+TINTE[k][0].toLowerCase())}
  if(t.id==='pred')change(()=>S.pred=t.value,'Le nuove spese useranno '+acc(t.value));
  if(t.id==='fcat'){fcat=t.value;lim=200;if(fcat==='E'||fcat==='T'){U.vista='mov';saveUI()}render()}
  if(t.name==='k'&&t.closest('.op'))mPulsante(mPulsante.b,leggiPulsante(t.form),tutti('.op').indexOf(t.closest('.op')));
  if(t.id==='ecosa'){$('#eper').hidden=t.value==='t';$('#eper select').innerHTML=periodiEsporta(t.value)}});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.closest('#fv'))bozza=leggi(t.form);
  if(t.name==='add'&&t.value&&!t.nextElementSibling)t.insertAdjacentHTML('afterend',nuovaVoce);
  if(t.name==='color')segnaColore(t.form);
  if($('#effetto')&&t.closest('#fd'))$('#effetto').innerHTML=effetto(mMacro.b,importi(mMacro.b,t.form));
  if(t.id==='find'){find=t.value;lim=200;const p=t.selectionStart;render();try{$('#find').setSelectionRange(p,p)}catch(x){}}});

/* Tastiera: il calendario si compila anche scrivendo, come un foglio di calcolo */
let buf='',bt;
document.addEventListener('keydown',e=>{
  if($('#dlg').open)return;
  if(scr&&e.target===scr.i){
    const k=e.key,su=k==='ArrowUp'||e.shiftKey&&k!=='ArrowDown';
    if(['Enter','Tab','ArrowDown','ArrowUp'].includes(k)){e.preventDefault();posa(true,su?-1:1)}
    else if(k==='Escape'){e.preventDefault();posa(false,0)}
    return}
  // cella selezionata: le frecce si spostano, scrivere un numero la apre
  const cl=e.target.closest?.('td[data-a=scrivi]');
  if(cl&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();return vaiCella(cl.dataset.v,e.key==='ArrowUp'?-1:1)}
    if(/^[0-9.,+=]$/.test(e.key)||e.key==='F2'){e.preventDefault();return scrivi(cl.dataset.v,/^[0-9.,]$/.test(e.key)?e.key:'')}}
  if(e.key==='Escape'&&page==='spese'&&aperta){e.preventDefault();return A.apriv({v:aperta})}
  if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();return undo()}
  if(page!=='cal'||e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.key.toUpperCase(),mv={ARROWLEFT:[0,-1],ARROWRIGHT:[0,1],ARROWUP:[-1,0],ARROWDOWN:[1,0]}[k];
  if(!sel){if(mv&&e.target.id==='cw'){e.preventDefault();sel=anc=annoOra()==year?today():year+'-01-01';segnaSel()}return}
  if(mv){e.preventDefault();buf='';let d=dt(sel);if(mv[1])d.setDate(d.getDate()+mv[1]);else{const m=new Date(d.getFullYear(),d.getMonth()+mv[0],1);d=new Date(m.getFullYear(),m.getMonth(),Math.min(d.getDate(),giorni(iso(m).slice(0,7))))}if(d.getFullYear()!==year)return;sel=iso(d);if(!e.shiftKey)anc=sel;chiudiTav();segnaSel()}
  else if(k.length===1&&'FPM'.includes(k)){e.preventDefault();buf='';setDays({t:k})}
  else if(k==='DELETE'||k==='BACKSPACE'){e.preventDefault();buf='';setDays(null)}
  else if(k==='ENTER'){if(e.target.closest('button'))return;e.preventDefault();A.day()}
  else if(k==='ESCAPE'){if(!chiudiTav()){sel=null;segnaSel()}}
  else if(/^[0-9.,]$/.test(k)){e.preventDefault();clearTimeout(bt);bt=setTimeout(()=>buf='',1500);buf+=k.replace(',','.');const n=+buf;if(n>=0&&n<=24){if(buf.length>1&&hist.length)S=JSON.parse(hist.pop().s);setDays({t:'L',h:n})}else buf=''}});

/* Etichetta accanto al mouse nei grafici */
document.addEventListener('pointermove',e=>{
  const t=e.target.closest?.('[data-tip]'),p=$('#tip');if(!t){p.hidden=true;return}
  const[a,...b]=t.dataset.tip.split('\n');p.textContent='';const s=document.createElement('b');s.textContent=a;p.append(s,b.join('\n'));p.hidden=false;
  p.style.left=Math.min(e.clientX+14,innerWidth-p.offsetWidth-8)+'px';p.style.top=Math.max(8,e.clientY-p.offsetHeight-12)+'px'});
let largo=0;const fascia=()=>innerWidth<560?0:innerWidth<700?1:innerWidth<860?2:3;largo=fascia();
addEventListener('resize',()=>{const f=fascia();if(f!==largo){largo=f;render()}});

/* ==================== Solo nel programma ==================== */
if(PROG){
  // Niente menu del browser con il tasto destro, tranne dove si scrive
  document.addEventListener('contextmenu',e=>{if(!e.target.closest('input,textarea'))e.preventDefault()});
  // La finestra sta per chiudersi: si registra l'importo rimasto a metà in una cella e si aspetta la fine delle scritture
  window.__TAURI__.event.listen('chiudi',async()=>{
    try{posa(true);await deposito.lavoro}finally{chiama('fine')}})}
render();
