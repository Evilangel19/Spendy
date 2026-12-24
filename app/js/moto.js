'use strict';
/* ==================== Movimento ====================
   Le animazioni mostrano cosa è cambiato: numeri e barre passano dal valore vecchio a quello nuovo,
   le righe scorrono al loro posto, la moneta porta la spesa nella voce giusta.
   La pagina si ridisegna sempre per intero: prima si ricorda com'era, dopo si anima la differenza.
   Si spengono da Impostazioni, oppure da sole se il dispositivo chiede meno movimento. */
const CURVA='cubic-bezier(.2,.8,.2,1)',tutti=(s,r=document)=>[...r.querySelectorAll(s)];
let ritardo=0,verso=1,daDove=null; // attesa prima di muovere i numeri, direzione dello scorrimento, quadratino da cui parte un giorno del calendario
const blocchi=()=>[...$('#foglio')?.children||[]].filter(e=>!e.matches('.avviso')),nellaPagina=e=>e.getBoundingClientRect().top+scrollY; // le parti della pagina, avvisi esclusi, e a che altezza stanno
const comeCella=e=>[...e.classList].filter(c=>c!=='sel'&&c!=='oggi').join(' ')+'|'+e.textContent;
function ricorda(){
  const M={page:$('#main').dataset.p||'',anno:$('#main').dataset.y,tit:$('h1')?.textContent,per:$('.per b')?.textContent,blocchi:blocchi().map(nellaPagina),sez:$('.corpo')?.dataset.k,torta:$('.torta')?.dataset.k,num:new Map(),bar:new Map(),pos:new Map(),cel:new Map()};
  if(!M.page||!anima())return M;
  for(const e of tutti('[data-num]'))M.num.set(e.dataset.num,+(e.dataset.ora??e.dataset.v));
  for(const e of tutti('[data-bar]')){const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),v=e.dataset.alta!=null;M.bar.set(e.dataset.bar,v?r.height:r.width/(p.width||1)*100)}
  for(const e of tutti('[data-f]')){const r=e.getBoundingClientRect();if(r.bottom>-300&&r.top<innerHeight+300)M.pos.set(e.dataset.f,r)}
  for(const e of tutti('.cal .d'))M.cel.set(e.dataset.d,comeCella(e));
  return M}
function muovi(M){
  const att=ritardo,dir=verso,da0=daDove;ritardo=0;verso=1;daDove=null;
  if(!anima())return;
  const nuovo=M.page!==page,giu=innerHeight+80,vede=r=>r.bottom>0&&r.top<giu;
  // un avviso è comparso o sparito: il resto della pagina scivola al suo posto
  if(!nuovo&&M.blocchi.length)blocchi().forEach((e,i)=>{const dy=M.blocchi[i]-nellaPagina(e);if(Math.abs(dy)>2&&Math.abs(dy)<400)e.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:340,easing:CURVA})});
  // foglio nuovo: entra di lato. Stesso foglio, altro periodo: scorrono il titolo e il nome del periodo
  if(nuovo&&M.page)$('#foglio').animate([{opacity:0,transform:`translateX(${dir*36}px)`},{opacity:1,transform:'none'}],{duration:300,easing:CURVA});
  else if(!nuovo&&(M.tit!==$('h1')?.textContent||M.per!==$('.per b')?.textContent)){for(const[e,era]of[[$('h1'),M.tit],[$('.per b'),M.per]])if(e&&e.textContent!==era)e.animate([{opacity:0,transform:`translateX(${dir*20}px)`},{opacity:1,transform:'none'}],{duration:260,easing:CURVA})}
  else if(!nuovo&&page==='imp'&&M.sez!==$('.corpo')?.dataset.k)$('.corpo').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:260,easing:CURVA});
  // numeri
  for(const e of tutti('[data-num]')){const a=+e.dataset.v,da=nuovo?(e.dataset.z!=null?0:a):M.num.get(e.dataset.num)??0;if(da!==a)conta(e,da,a,att)}
  // barre: su un foglio nuovo crescono una dopo l'altra
  let i=0;
  for(const e of tutti('[data-bar]')){const v=e.dataset.alta!=null,r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),a=v?r.height:r.width/(p.width||1)*100,da=nuovo?0:M.bar.get(e.dataset.bar)??0;
    if(Math.abs(a-da)<.05||!vede(r))continue;
    const u=v?'px':'%',k=v?'height':'width';e.animate([{[k]:da+u},{[k]:a+u}],{duration:nuovo?700:520,delay:att+(nuovo?Math.min(i++*22,420):0),easing:CURVA,fill:'backwards'})}
  // posizioni: chi si è spostato scorre, chi è nuovo compare. Nei fogli in basso vale sempre
  for(const e of tutti('[data-f]')){
    if(nuovo&&!e.closest('#fogli'))continue;
    const r=e.getBoundingClientRect(),p=M.pos.get(e.dataset.f);if(!vede(r))continue;
    if(p){const dx=p.left-r.left,dy=p.top-r.top,s=e.dataset.fw!=null&&r.width?p.width/r.width:1;if(Math.abs(dx)>1||Math.abs(dy)>1||Math.abs(s-1)>.02)e.animate([{transform:`translate(${dx}px,${dy}px) scaleX(${s})`},{transform:'none'}],{duration:340,easing:CURVA})}
    else if(e.dataset.fn!=null&&M.pos.size)e.animate([{opacity:0,transform:'translateY(-10px)'},{opacity:1,transform:'none'}],{duration:300,easing:CURVA})}
  // contatori dei pulsanti rapidi
  for(const e of tutti('[data-pop]')){const k='pop:'+e.dataset.pop;if(!nuovo&&pop.get(k)!==e.textContent)e.animate([{transform:'scale(0)'},{transform:'scale(1.35)',offset:.6},{transform:'none'}],{duration:380,easing:CURVA});pop.set(k,e.textContent)}
  const t=$('.torta');if(t&&(nuovo||M.torta!==t.dataset.k))spazza(t);
  if(page==='cal'&&!nuovo){
    if(M.anno!==$('#main').dataset.y)$('.cal').animate([{opacity:0,transform:`translateX(${dir*46}px)`},{opacity:1,transform:'none'}],{duration:320,easing:CURVA});
    else{let n=0;const L=tutti('.cal .d').filter(e=>M.cel.has(e.dataset.d)&&M.cel.get(e.dataset.d)!==comeCella(e));
      // un giorno solo: il quadratino scelto va al suo posto. Più giorni: compaiono uno dopo l'altro
      if(da0&&L.length===1)vola(da0,L[0]);
      else for(const e of L)e.animate([{transform:'scale(.35)',opacity:0},{transform:'scale(1.16)',opacity:1,offset:.6},{transform:'none',opacity:1}],{duration:360,delay:Math.min(n++*26,620),easing:CURVA,fill:'backwards'})}}}
const pop=new Map();
// Il quadratino scelto va al suo giorno. Viaggia sopra la pagina: dentro il calendario il bordo lo taglierebbe
function vola(da,c){
  const r=c.getBoundingClientRect(),s=getComputedStyle(c),e=document.createElement('div'),via=()=>e.remove();
  e.className='vola';e.textContent=c.textContent;
  Object.assign(e.style,{width:r.width+'px',height:r.height+'px',backgroundColor:s.backgroundColor,color:s.color,fontWeight:s.fontWeight});
  document.body.append(e);c.animate([{opacity:0},{opacity:0}],{duration:280});
  e.animate([{transform:`translate(${da.left}px,${da.top}px)`},{transform:`translate(${r.left}px,${r.top}px)`}],{duration:280,easing:CURVA,fill:'both'}).finished.then(via,via)}
// Fa scorrere un numero dal valore vecchio al nuovo
function conta(e,da,a,att){
  const f=FMT[e.dataset.t],t0=performance.now()+att,D=620;e.textContent=f(da);e.dataset.ora=da;
  const passo=()=>{if(!e.isConnected)return;const p=Math.min(1,Math.max(0,(performance.now()-t0)/D)),v=Math.round(da+(a-da)*(1-(1-p)**4));e.textContent=f(v);e.dataset.ora=v;if(p<1)requestAnimationFrame(passo);else delete e.dataset.ora};
  requestAnimationFrame(passo)}
// La torta si disegna in senso orario; le etichette compaiono quando la loro fetta è pronta
function spazza(t){
  const c=t.querySelector('mask circle'),g=t.querySelector('.fette'),L=2*Math.PI*c.getAttribute('r'),D=820;
  g.setAttribute('mask','url(#velo)');
  c.animate([{strokeDashoffset:L+'px'},{strokeDashoffset:'0px'}],{duration:D,easing:'cubic-bezier(.45,.05,.2,1)',fill:'backwards'}).finished.then(()=>g.removeAttribute('mask'),()=>g.removeAttribute('mask'));
  for(const e of tutti('[data-q]',t))e.animate([{opacity:0},{opacity:1}],{duration:280,delay:140+e.dataset.q*D*.62,fill:'backwards'})}
// Dove starà un elemento a movimento finito: si tolgono gli spostamenti ancora in corso
function fermo(e){
  if(!e)return null;
  const r=e.getBoundingClientRect();let x=r.left,y=r.top;
  for(let a=e;a&&a.id!=='main';a=a.parentElement){const t=getComputedStyle(a).transform;if(t!=='none'){const m=new DOMMatrixReadOnly(t);x-=m.m41;y-=m.m42}}
  return{left:x,top:y,width:r.width,height:r.height,bottom:y+r.height}}
// Una moneta parte dal pulsante premuto e atterra dove è finito il movimento x: la voce, la riga dell'elenco, il conto.
// Se la voce non è in vista va sul totale. att: attesa, per lasciare chiudere la finestra
const atterra=x=>x.k==='S'||page==='budget'||U.vista==='mov'; // c'è un posto dove farla arrivare?
function moneta(da,x,att=0){
  const dove=s=>{const r=fermo($(s));return r&&r.top>88&&r.bottom<innerHeight-46?r:null},r=page==='budget'?dove(`.kv tr[data-id="${CSS.escape(x.acc)}"] td`):(U.vista==='voce'?dove(`.voci tr[data-v="${CSS.escape(x.v||'')}"] .n`):dove(`.mov tr[data-id="${CSS.escape(x.id)}"] .n`))||(x.k==='S'?fermo($('.tab tfoot .tot')):null);
  if(!r)return;
  const x0=da.left+da.width/2,y0=da.top+da.height/2,x1=r.left+r.width/2,y1=r.top+r.height/2,a=document.createElement('div'),b=document.createElement('span');
  a.className='moneta';b.textContent=eur(x.amt);a.append(b);document.body.append(a);
  a.animate([{transform:`translateX(${x0}px)`},{transform:`translateX(${x1}px)`}],{duration:480,delay:att,easing:'cubic-bezier(.35,0,.6,1)',fill:'both'});
  b.animate([{transform:`translate(-50%,-50%) translateY(${y0}px) scale(.6)`,opacity:0},{transform:`translate(-50%,-50%) translateY(${Math.min(y0,y1)-34}px) scale(1.08)`,opacity:1,offset:.38},{transform:`translate(-50%,-50%) translateY(${y1}px) scale(.55)`,opacity:.85}],{duration:480,delay:att,easing:'cubic-bezier(.4,0,.6,1)',fill:'both'}).finished.then(()=>a.remove(),()=>a.remove())}
// Una finestra che cambia contenuto passa dall'altezza di prima (h0) a quella nuova
function adatta(e,h0,sfuma){
  const h1=e.offsetHeight;if(!anima()||!h0||Math.abs(h1-h0)<2&&!sfuma)return;
  const o=sfuma?[{opacity:0},{opacity:1}]:[{},{}];e.animate([{height:h0+'px',overflow:'clip',...o[0]},{height:h1+'px',overflow:'clip',...o[1]}],{duration:260,easing:CURVA})}
// Chiude con un movimento la voce aperta, poi esegue il resto
function richiudi(poi){
  const d=$('.cassetto .in');if(!d||!anima())return poi();
  d.style.overflow='hidden';d.animate([{height:d.offsetHeight+'px',opacity:1},{height:'0px',opacity:0}],{duration:210,easing:CURVA,fill:'forwards'}).finished.then(poi,poi)}
// Cambio di tema: un cerchio che si allarga dal pulsante
function cambiaTema(b,fn){
  if(!anima()||!document.startViewTransition)return fn();
  const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,R=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  const v=document.startViewTransition(fn);
  v.ready.then(()=>document.documentElement.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${R}px at ${x}px ${y}px)`]},{duration:560,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});v.finished.catch(()=>{})}
