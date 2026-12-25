'use strict';
/* ==================== Utilità ==================== */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pad=n=>String(n).padStart(2,'0');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const MESI='Gennaio Febbraio Marzo Aprile Maggio Giugno Luglio Agosto Settembre Ottobre Novembre Dicembre'.split(' ');
const GG='dom lun mar mer gio ven sab'.split(' ');
// Le date sono testi "2026-12-24", i mesi "2026-12"
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>iso(new Date());
const dt=s=>{const[a,b,c]=s.split('-');return new Date(+a,b-1,+c)};
const itd=s=>s.split('-').reverse().join('/');
const dal=s=>s.slice(8)+' '+MESI[s.slice(5,7)-1].slice(0,3).toUpperCase()+' '+s.slice(0,4);
const mname=m=>MESI[m.slice(5,7)-1]+' '+m.slice(0,4);
const shift=(m,n)=>iso(new Date(+m.slice(0,4),m.slice(5)-1+n,1)).slice(0,7);
const giorni=m=>new Date(+m.slice(0,4),+m.slice(5),0).getDate();
// Gli importi sono in centesimi, così non si sommano errori di arrotondamento
const NF=new Intl.NumberFormat('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:'always'});
const n2=c=>NF.format(Math.abs(c)/100);
const eur=c=>(c<0?'-':'')+'€\u00a0'+n2(c);
const num=n=>(+n||0).toLocaleString('it-IT',{maximumFractionDigits:2,useGrouping:'always'});
const FMT={e:eur,n:c=>c?(c<0?'-':'')+n2(c):'-',h:c=>num(c/100)}; // e euro, n contabile (lo zero è un trattino), h ore (in centesimi)
// Numero con una chiave: quando cambia, l'animazione lo fa scorrere dal valore vecchio al nuovo. z: all'apertura parte da zero
const nv=(k,v,t='n',z)=>`<span data-num="${esc(k)}" data-v="${v}" data-t="${t}"${z?' data-z':''}>${FMT[t](v)}</span>`;
const eu=(c,cl='',k='',z)=>`<span class="eu ${cl}"><span>€</span>${k?nv(k,c,'n',z):`<span>${FMT.n(c)}</span>`}</span>`;
const dec=c=>(c/100).toFixed(2).replace('.',',');
// Accetta "1,30", "1.234,50" e anche somme come "1,30+2,70", con o senza l'uguale davanti
function parse(s){
  s=String(s).replace(/[\s€]/g,'').replace(/^=/,'');if(!s)return null;
  const p=s.match(/[+-]?[^+-]+/g);if(!p||p.join('')!==s)return null;
  let t=0;
  for(let x of p){
    if(x.includes(','))x=x.replace(/\./g,'').replace(',','.');
    else if(/^[+-]?\d{1,3}(\.\d{3})+$/.test(x))x=x.replace(/\./g,'');
    if(!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(x))return null;
    t+=+x}
  return Math.round(t*100)/100}
const cents=s=>{const n=parse(s);return n===null?null:Math.round(n*100)};
// Colore del testo leggibile sopra un colore di sfondo
const HEX=/^#[0-9a-f]{6}$/i;
const lum=h=>{const c=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const suCol=h=>lum(h)>.23?'#2f2b20':'#ffffff';
// Colori del calendario: classe della casella, nome e tinta di partenza. L sono i giorni feriali, do quelli di riposo, H le festività
const TINTE={L:['Giorni feriali','#ffffff'],do:['Giorni di riposo','#d3b9ae'],H:['Festività','#b5887a'],F:['Ferie','#f2dcdb'],P:['Permesso','#fcd5b4'],M:['Malattia','#ddd9c4'],X:['Straordinario','#d8e4bc']};
const tinta=k=>S.cal.col[k]||TINTE[k][1];
// Per la pagina: i colori non cambiati restano quelli di stile.css, gli altri si adattano da soli al tono scuro
function applicaColori(){
  const d=document.documentElement,chiaro=d.dataset.tema!=='scuro';
  for(const k in TINTE){const c=S.cal.col[k];
    if(c){d.style.setProperty('--'+k,`color-mix(in srgb,${c} var(--mix),var(--bg))`);d.style.setProperty('--t'+k,chiaro?suCol(c):'var(--ink)')}
    else{d.style.removeProperty('--'+k);d.style.removeProperty('--t'+k)}}}
const stileCat=c=>`style="--c:${c.color};--ci:${suCol(c.color)}"`;

/* ==================== Dati ==================== */
// Categorie proposte a chi inizia da zero: si cambiano tutte da Impostazioni
const LISTA=[
  ['Casa','#f8fab4','Affitto o mutuo|Elettricità|Gas|Acqua|Rifiuti|Internet|Manutenzione|Arredamento|Varie'],
  ['Cibo','#fee8e8','Supermercato|Ristoranti|Bar|Asporto'],
  ['Trasporti','#f5d499','Carburante|Mezzi pubblici|Assicurazione|Manutenzione|Parcheggi e pedaggi|Varie'],
  ['Salute e cura personale','#b6f4e5','Spese mediche|Farmacia|Abbigliamento|Parrucchiere|Varie'],
  ['Tempo libero','#c5f8fb','Abbonamenti|Cinema ed eventi|Viaggi|Sport|Libri e giochi|Varie'],
  ['Comunicazioni','#afd1fb','Cellulare|Varie'],
  ['Banca e tasse','#c0f4ae','Spese bancarie|Tasse|Varie'],
  ['Regali e donazioni','#e3d4f7','Regali|Donazioni'],
  ['Varie','#d9d9d9','Da definire']];
const sid=(...p)=>p.join(' ').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const DEF={app:'spendy',ver:3,pred:'budget', // pred: conto proposto per le nuove spese
  accounts:[{id:'budget',name:'Budget spese',open:0},{id:'conto',name:'Conto corrente',open:0}],
  cats:LISTA.map(([n,color,v])=>({id:sid(n),name:n,budget:0,color,subs:v.split('|').map(x=>({id:sid(n,x),name:x}))})),
  quick:[],rec:[],tx:[],days:{},pay:{},storico:null,
  work:{std:8,from:'',f:0,p:0,r:0,mf:0,mp:0,mr:0},
  // riposo: giorni della settimana (0 domenica, 6 sabato). fest: le festività sono di riposo. extra: le ore nel riposo sono straordinari. col: solo i colori cambiati
  cal:{riposo:[0,6],fest:true,extra:true,col:{}}};
/* Un pulsante rapido registra una o più operazioni (ops): spesa S, entrata E o trasferimento T.
   Se l'importo è null lo chiede. Così una ricarica può spostare i soldi e pagare insieme la commissione */
const op=(k,amt,acc,x)=>({k,amt,acc,...(k==='S'?{v:x}:k==='T'?{to:x}:{})});
const QDEF=[['Caffè',op('S',130,'budget','cibo-bar')],['Supermercato',op('S',null,'budget','cibo-supermercato')],['Carburante',op('S',null,'budget','trasporti-carburante')],['Ricarica budget',op('T',null,'conto','budget')]];
const RDEF=[['Affitto','casa-affitto-o-mutuo'],['Abbonamento','tempo-libero-abbonamenti'],['Assicurazione','trasporti-assicurazione']]; // l'importo lo scrive chi usa l'app
const PAL=['#fdd3d3','#c3d8f9','#e3d4f7','#c0f4ae','#f5d499','#b6f4e5','#f8fab4','#d9d9d9'];
// "Dal 1 gennaio 2026, ..." → "2026-01-01"
function dataDa(t){const m=String(t||'').match(/(\d{1,2})\s+([a-z]{3,})\s+(\d{4})/i),i=m?MESI.findIndex(x=>x.toLowerCase().startsWith(m[2].slice(0,3).toLowerCase())):-1;return i<0?'':m[3]+'-'+pad(i+1)+'-'+pad(m[1])}
// Completa i dati letti da un file o salvati da una versione precedente
function norm(o){
  const s=Object.assign(structuredClone(DEF),o);
  s.app=DEF.app;s.ver=3;
  s.work=Object.assign({},DEF.work,o.work);
  const c=o.cal||{},rip=Array.isArray(c.riposo)?[0,1,2,3,4,5,6].filter(g=>c.riposo.includes(g)):DEF.cal.riposo;
  s.cal={riposo:rip.length<7?[...rip]:[...DEF.cal.riposo],fest:c.fest!==false,extra:c.extra!==false,col:Object.fromEntries(Object.keys(TINTE).filter(k=>HEX.test(c.col?.[k])).map(k=>[k,c.col[k].toLowerCase()]))};
  s.accounts=s.accounts.map(a=>({...a,sav:a.sav??a.id!=='budget'}));
  s.cats=s.cats.map((c,i)=>({...c,color:HEX.test(c.color)?c.color:PAL[i%PAL.length]}));
  if(s.storico&&!s.storico.from)s.storico={...s.storico,from:dataDa(s.storico.label)};
  // prima i pulsanti registravano solo una spesa
  s.quick=o.quick?o.quick.map(({amt,v,acc,...q})=>q.ops?q:{...q,ops:[op('S',amt??null,acc,v)]}):[];
  const ids=new Set(s.cats.flatMap(c=>c.subs.map(v=>v.id))),conti=new Set(s.accounts.map(a=>a.id));
  if(!o.quick)s.quick=QDEF.filter(([,p])=>conti.has(p.acc)&&(p.k!=='S'||ids.has(p.v))&&(p.k!=='T'||conti.has(p.to))).map(([name,p])=>({id:uid(),name,note:'',ops:[{...p}]}));
  if(!o.rec)s.rec=RDEF.filter(r=>ids.has(r[1])).map(([name,v])=>({id:uid(),name,amt:null,v,acc:s.accounts[0].id,day:1,every:1,on:false,start:'',done:[]}));
  return s}
let S,first=false,saveOk=true,hist=[];
try{const x=deposito.leggi('dati');if(x)S=norm(JSON.parse(x));else first=true}catch(e){first=true;saveOk=false}
if(!S)S=norm({});
// Nel programma la risposta arriva dopo la scrittura del file: se qualcosa cambia, l'avviso in cima alla pagina compare o sparisce
function save(){deposito.scrivi('dati',JSON.stringify(S),ok=>{if(ok!==saveOk){saveOk=ok;if(PROG)render()}})}
// Ogni modifica passa da qui. "che" la descrive sul pulsante Annulla quando non c'è un messaggio
function change(fn,msg,che){hist.push({s:JSON.stringify(S),m:msg||che||''});if(hist.length>40)hist.shift();if($('#dlg').open)chiudi();fn();first=false;save();render();if(msg)toast(msg,true)}
function undo(){const h=hist.pop();if(!h)return toast('Niente da annullare');S=JSON.parse(h.s);save();render();toast(h.m?'Annullato: '+h.m:'Modifica annullata')}

/* Preferenze di visualizzazione: restano su questo dispositivo e non entrano nella copia dei dati */
let U={v:2,tema:'chiaro',per:'a',vista:'voce',anim:'',copia:''}; // per: all'apertura si vede l'anno in corso. anim: 'si', 'no' oppure vuoto (decide il dispositivo). copia: giorno dell'ultima copia salvata
try{const u=JSON.parse(deposito.leggi('aspetto')||'{}');
  if(['chiaro','scuro','auto'].includes(u.tema))U.tema=u.tema;
  if(u.v===2&&['m','a','t'].includes(u.per))U.per=u.per;
  if(['voce','mov'].includes(u.vista))U.vista=u.vista;
  if(['si','no'].includes(u.anim))U.anim=u.anim;
  if(/^\d{4}-\d\d-\d\d$/.test(u.copia))U.copia=u.copia}catch(e){}
function saveUI(){deposito.scrivi('aspetto',JSON.stringify(U))}
const mq=matchMedia('(prefers-color-scheme:dark)');
const poco=matchMedia('(prefers-reduced-motion:reduce)'),anima=()=>U.anim==='si'||U.anim!=='no'&&!poco.matches;
function applicaTema(){const d=document.documentElement;d.dataset.tema=U.tema==='auto'?(mq.matches?'scuro':'chiaro'):U.tema;d.toggleAttribute('data-fermo',!anima());applicaColori();if(PROG)chiama('tono',{quale:U.tema})}
applicaTema();mq.addEventListener('change',applicaTema);

/* Stato della pagina */
const annoOra=()=>today().slice(0,4);
let ripresa=PROG?.ripresa; // giorno della copia automatica usata al posto di un file rovinato ('' se non ce n'era una)
let page='budget',ym=today().slice(0,7),year=+annoOra(),qdate='',find='',fcat='',sel=null,anc=null,lim=200,flash='',aperta='';
const filt=new Set(),chiuse=new Set();
let bozza={}; // quello che si sta scrivendo nella voce aperta
let scr=null; // la cella di "Costo effettivo" in cui si sta scrivendo
let daRifare=false; // la pagina va ridisegnata alla chiusura della finestra

/* ==================== Calcoli: spese ==================== */
const voce=id=>{for(const c of S.cats)for(const v of c.subs)if(v.id===id)return{c,v};return{c:{id:'',name:'Senza categoria',color:'#d9d9d9'},v:{id:'',name:'Senza categoria'}}};
const acc=id=>S.accounts.find(a=>a.id===id)?.name||'?';
const pred=()=>(S.accounts.find(a=>a.id===S.pred)||S.accounts.find(a=>!a.sav)||S.accounts[0]).id;
// Saldo di un conto; con "al" si ferma a quella data
function bal(id,al){let t=S.accounts.find(a=>a.id===id).open;for(const x of S.tx){if(al&&x.d>al)continue;if(x.acc===id)t+=x.k==='E'?x.amt:-x.amt;if(x.k==='T'&&x.to===id)t+=x.amt}return t}
// Periodo mostrato: mese, anno oppure tutto ("dal 01 GEN 2026")
function periodo(k=U.per,m=ym){
  const y=m.slice(0,4),so=S.storico?.items?.length?S.storico:null;
  if(k==='m')return{k,from:m+'-01',to:m+'-'+pad(giorni(m)),nome:mname(m),tit:'Spese - '+mname(m),st:false};
  if(k==='a')return{k,from:y+'-01-01',to:y+'-12-31',nome:'Anno '+y,tit:'Spese - anno '+y,st:!!so&&(so.from||'').slice(0,4)===y};
  const f=S.tx.reduce((a,x)=>x.d<a?x.d:a,so?.from||today());
  return{k:'t',from:f,to:'9999-12-31',nome:'Dal '+dal(f),tit:'Spese - dal '+dal(f),st:!!so}}
const nel=(x,P)=>x.d>=P.from&&x.d<=P.to;
// Giorno in cui finisce ciò che si scrive nella tabella: oggi (o quello scelto), purché stia nel periodo mostrato
const giornoPer=(P=periodo())=>{const d=qdate||today();return P.k==='t'?d:d<P.from?P.from:d>P.to?P.to:d};
function perVoce(P){const o={};if(P.st)for(const i of S.storico.items)o[i.v]=(o[i.v]||0)+i.amt;for(const x of S.tx)if(x.k==='S'&&nel(x,P))o[x.v]=(o[x.v]||0)+x.amt;return o}
// Totali per categoria, dalla più alta, con le loro voci
function riepilogo(P){
  const v=perVoce(P),R=S.cats.map(c=>{const l=c.subs.map(s=>({s,amt:v[s.id]||0}));return{c,voci:l.filter(o=>o.amt),tot:l.reduce((t,o)=>t+o.amt,0)}});
  const noti=new Set(S.cats.flatMap(c=>c.subs.map(s=>s.id))),altro=Object.keys(v).filter(id=>!noti.has(id)).reduce((t,id)=>t+v[id],0);
  if(altro)R.push({c:voce('').c,voci:[],tot:altro});
  return R.sort((a,b)=>b.tot-a.tot)}
const somma=l=>l.reduce((t,o)=>t+o.tot,0);
const senzaData=()=>S.storico?.nome||'totali precedenti'; // importi di partenza, senza un giorno preciso
const spent=m=>S.tx.reduce((t,x)=>x.k==='S'&&x.d.startsWith(m)?t+x.amt:t,0);
// Tutti i numeri della pagina "Budget mensile": servono anche a Excel e PDF
function quadro(P){
  const R=riepilogo(P),tot=somma(R),al=P.to<today()&&S.tx.some(x=>x.d<=P.to)?P.to:'';
  const conti=S.accounts.map(a=>({a,v:bal(a.id,al),usc:S.tx.reduce((t,x)=>x.acc===a.id&&x.k!=='E'&&nel(x,P)?t+x.amt:t,0)}));
  const spesa=conti.filter(o=>!o.a.sav),risp=conti.filter(o=>o.a.sav),s=l=>l.reduce((t,o)=>t+o.v,0);
  return{P,R,tot,al,spesa,risp,saldo:s(spesa),risparmi:s(risp),entrate:S.tx.reduce((t,x)=>x.k==='E'&&nel(x,P)?t+x.amt:t,0),uscite:conti.filter(o=>o.usc)}}
// Fette della torta: tonalità dello stesso verde. Al massimo sette categorie, le altre insieme
function fette(R){
  const T=somma(R),pos=R.filter(o=>o.tot>0),grande=(o,i)=>o.tot/T>=.02&&(i<7||pos.length<=8),small=pos.filter((o,i)=>!grande(o,i)),out=(small.length>1?pos.filter(grande):pos).map(o=>({n:o.c.name,amt:o.tot}));
  if(small.length>1)out.push({n:small.length===2?small.map(o=>o.c.name).join(' e '):'Altre '+small.length+' categorie',amt:somma(small),det:small.map(o=>o.c.name+' '+eur(o.tot)).join('\n')});
  const a=[111,123,69],b=[221,227,203],n=out.length;
  return out.map((o,i)=>{const t=n>1?i/(n-1):0,q=o.amt/T;return{...o,q,pct:q<.005?'<1%':Math.round(q*100)+'%',c:'#'+a.map((x,j)=>Math.round(x+(b[j]-x)*t).toString(16).padStart(2,'0')).join('')}})}
const spezza=(s,max)=>{const r=[''];for(const w of s.split(' ')){const u=r[r.length-1];if(u&&(u+' '+w).length>max)r.push(w);else r[r.length-1]=u?u+' '+w:w}return r};
// Angoli delle fette e posto delle etichette, senza sovrapposizioni
function geoTorta(f,W,H,r,max,lh){
  const cx=W/2,cy=H/2,lati=[[],[]];let a=-Math.PI/2;
  for(const s of f){s.a0=a;s.a1=a+=2*Math.PI*s.q;const m=s.m=(s.a0+s.a1)/2;s.rg=[...spezza(s.n,max),s.pct];s.h=s.rg.length*lh;s.lato=Math.cos(m)>=0?1:-1;s.y=cy+(r+16)*Math.sin(m);lati[s.lato>0?1:0].push(s)}
  for(const l of lati){l.sort((p,q)=>p.y-q.y);let t=2;
    for(const s of l){s.y=Math.max(s.y,t+s.h/2);t=s.y+s.h/2+3}
    let b=H-2;for(const s of[...l].reverse()){s.y=Math.min(s.y,b-s.h/2);b=s.y-s.h/2-3}}
  for(const s of f)s.x=cx+s.lato*Math.max(30,Math.sqrt(Math.max(0,(r+20)**2-(s.y-cy)**2)));
  return{cx,cy,r}}
// Spese ricorrenti arrivate a scadenza
function due(){const o=[],t=today();for(const r of S.rec)if(r.on&&r.start)for(let m=r.start,i=0;m<=t.slice(0,7)&&i<120;m=shift(m,r.every),i++){const d=m+'-'+pad(Math.min(r.day,giorni(m)));if(d<=t&&!r.done.includes(m))o.push({r,m,d})}return o}

/* ==================== Calcoli: presenze ==================== */
const HC={};
function hol(y){
  if(HC[y])return HC[y];
  const a=y%19,b=y/100|0,c=y%100,d=b>>2,e=b%4,f=(b+8)/25|0,g=(b-f+1)/3|0,h=(19*a+b-d-g+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h-k)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114,p=new Date(y,(n/31|0)-1,n%31+1),q=new Date(p);q.setDate(q.getDate()+1);
  const r={[y+'-01-01']:'Capodanno',[y+'-01-06']:'Epifania',[y+'-04-25']:'Liberazione',[y+'-05-01']:'Festa del lavoro',[y+'-06-02']:'Festa della Repubblica',[y+'-08-15']:'Ferragosto',[y+'-11-01']:'Ognissanti',[y+'-12-08']:'Immacolata',[y+'-12-25']:'Natale',[y+'-12-26']:'Santo Stefano',[iso(p)]:'Pasqua',[iso(q)]:'Pasquetta'};
  if(y>=2026)r[y+'-10-04']='San Francesco';
  return HC[y]=r}
const festa=k=>S.cal.fest&&!!hol(+k.slice(0,4))[k],off=k=>S.cal.riposo.includes(dt(k).getDay())||festa(k); // giorni in cui di solito non si lavora: si scelgono da Impostazioni
function hrs(k){const o=S.days[k],z={w:0,F:0,P:0,M:0,X:0},st=S.work.std;if(!o||!o.t)return z;if(o.t==='L'){z.w=o.h;const r=off(k),e=r&&S.cal.extra?0:st;if(o.h>e)z.X=o.h-e;else if(!r&&o.h<e&&o.r!=='N')z[o.r==='F'?'F':'P']=e-o.h}else z[o.t]=st;return z}
function sumDays(f){const t={w:0,F:0,P:0,M:0,X:0,dF:0,dM:0};for(const k in S.days)if(f(k)){const h=hrs(k);for(const q in h)t[q]+=h[q];if(S.days[k].t==='F')t.dF++;if(S.days[k].t==='M')t.dM++}return t}
// Contenuto e colore di un giorno: lo usano la pagina, Excel e PDF
function cella(k){const o=S.days[k],z=hrs(k);let c=festa(k)?'H':off(k)?'do':'',v='';if(o?.t==='L'){v=o.h;if(z.X)c='X';else if(z.P)c='P';else if(z.F)c='F'}else if(o?.t){v=o.t;c=o.t}return{v,c,n:o?.n||''}}
const anni=()=>[...new Set([...Object.keys(S.days),...Object.keys(S.pay)].map(k=>+k.slice(0,4)))].sort();
