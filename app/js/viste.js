'use strict';
/* ==================== Pezzi comuni delle pagine ==================== */
const dito=()=>matchMedia('(pointer:coarse)').matches,clic=()=>dito()?'Tocca':'Clicca';
const optV=s=>S.cats.map(c=>`<optgroup label="${esc(c.name)}">${c.subs.map(v=>`<option value="${esc(v.id)}"${v.id===s?' selected':''}>${esc(v.name)}</option>`).join('')}</optgroup>`).join('');
const optA=s=>S.accounts.map(a=>`<option value="${esc(a.id)}"${a.id===s?' selected':''}>${esc(a.name)}</option>`).join('');
const titolo=(t,b='',accanto='')=>`<div class="tt"><div class="ti"><h1>${esc(t)}</h1>${accanto}</div>${b?`<div class="bt">${b}</div>`:''}</div>`;
const btn=(t,a,x='',c='')=>`<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`;
const seg=(a,voci,ora,nome,k=a)=>`<div class="seg" role="group" aria-label="${nome}">${voci.map(o=>`<button type="button" data-a="${a}" data-k="${o[0]}" aria-pressed="${ora===o[0]}">${ora===o[0]?`<i class="th" data-f="seg:${k}" data-fw></i>`:''}<span>${o[1]}</span></button>`).join('')}</div>`;
function scegliPeriodo(nome){const P=periodo(),q=P.k==='m'?'Mese':'Anno';return`<div class="per">${seg('per',[['m','Mese'],['a','Anno'],['t','Tutto']],P.k,'Periodo')}${P.k==='t'?'':`<button class="btn v fr" data-a="p-" aria-label="${q} precedente">‹</button><button class="btn v fr" data-a="p+" aria-label="${q} successivo">›</button>`}${nome?`<b>${P.nome}</b>`:''}${P.k==='t'||nel({d:today()},P)?'':`<button class="lnk" data-a="oggi">Torna a oggi</button>`}</div>`}

/* ==================== Foglio: Budget mensile ==================== */
const mq_=s=>((s.m+Math.PI/2)/(2*Math.PI)).toFixed(3); // a che punto del giro si trova la fetta
function torta(R){
  const st=innerWidth<700,W=st?390:620,H=st?300:330,f=fette(R),g=geoTorta(f,W,H,st?80:112,st?13:20,18),p=(a,r)=>(g.cx+r*Math.cos(a)).toFixed(1)+' '+(g.cy+r*Math.sin(a)).toFixed(1);
  return`<svg class="torta" viewBox="0 0 ${W} ${H}" data-k="${f.map(s=>s.amt).join()}" role="img" aria-label="Grafico a torta. ${esc(f.map(s=>s.n+' '+s.pct).join(', '))}">
<mask id="velo" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><circle cx="${g.cx}" cy="${g.cy}" r="${(g.r+8)/2}" fill="none" stroke="#fff" stroke-width="${g.r+8}" stroke-dasharray="${(Math.PI*(g.r+8)).toFixed(2)}" transform="rotate(-90 ${g.cx} ${g.cy})"/></mask>${f.map(s=>`<line data-q="${mq_(s)}" x1="${p(s.m,g.r).replace(' ','" y1="')}" x2="${(s.x-s.lato*3).toFixed(1)}" y2="${s.y.toFixed(1)}"/>`).join('')}<g class="fette">${f.map(s=>`<path fill="${s.c}" style="--dx:${(Math.cos(s.m)*7).toFixed(1)}px;--dy:${(Math.sin(s.m)*7).toFixed(1)}px" data-tip="${esc(s.n+'\n'+eur(s.amt)+', '+s.pct+' del totale'+(s.det?'\n'+s.det:''))}" d="${s.q>.9999?`M${g.cx-g.r} ${g.cy}a${g.r} ${g.r} 0 1 1 ${2*g.r} 0a${g.r} ${g.r} 0 1 1 ${-2*g.r} 0`:`M${g.cx} ${g.cy}L${p(s.a0,g.r)}A${g.r} ${g.r} 0 ${s.q>.5?1:0} 1 ${p(s.a1,g.r)}Z`}"/>`).join('')}</g>${f.map(s=>`<text data-q="${mq_(s)}" text-anchor="${s.lato>0?'start':'end'}">${s.rg.map((t,i)=>`<tspan x="${s.x.toFixed(1)}" y="${(s.y-s.h/2+18*i+13.5).toFixed(1)}">${esc(t)}</tspan>`).join('')}</text>`).join('')}</svg>`}
function graficoMesi(y){
  const M=MESI.map((_,i)=>spent(y+'-'+pad(i+1))),mx=Math.max(...M);if(M.filter(v=>v).length<2)return'';
  return`<figure><h2>Spese per mese nel ${y}</h2><div class="mesi">${M.map((v,i)=>`<div class="${U.per==='m'&&+ym.slice(5)===i+1?'q1':''}" data-tip="${MESI[i]} ${y}\n${eur(v)}">${v?num(Math.round(v/100)):''}<i data-bar="mese${i}" data-alta style="height:${(v/mx*145).toFixed(1)}px"></i></div>`).join('')}</div><div class="mesin" aria-hidden="true">${MESI.map(m=>`<span>${m.slice(0,innerWidth<560?1:3)}</span>`).join('')}</div></figure>`}
function vBudget(){
  const P=periodo(),Q=quadro(P),{R,tot}=Q,r=(l,v,c,k,n,x='')=>`<tr class="${k}" data-f="k:${n}" data-fn ${x}><th scope="row" class="${c}">${l}</th><td class="${c}">${eu(v,'',n)}</td></tr>`,cs=Q.saldo<0?'r':'b';
  const conto=(o,k='')=>`<tr class="mod ${k}${flash==='c:'+o.a.id?` flash" style="--att:${ritardo}ms`:''}" data-f="k:c:${esc(o.a.id)}" data-fn data-a="aedit" data-id="${esc(o.a.id)}" title="Modifica ${esc(o.a.name)}"><th scope="row" class="${o.v<0?'r':'o'}"><button class="cella">${esc(o.a.name)}<i class="mat"></i></button><button class="agg1" data-a="entra" data-id="${esc(o.a.id)}" title="Aggiungi un’entrata su ${esc(o.a.name)}" aria-label="Aggiungi un’entrata su ${esc(o.a.name)}">+</button></th><td class="${o.v<0?'r':'o'}">${eu(o.v,'','c:'+o.a.id)}</td></tr>`;
  const prima=P.k==='t'?null:periodo(P.k,P.k==='m'?shift(ym,-1):shift(ym,-12)),v0=prima&&perVoce(prima),vp=v0&&Object.keys(v0).length?v0:null; // il confronto appare solo se c'è
  const V=R.filter(o=>!filt.size||filt.has(o.c.id)),pc=c=>(c.subs||[]).reduce((t,s)=>t+(vp[s.id]||0),0);
  let z=0;const zb=()=>z++%2?'':'z ';
  const righe=V.map(o=>{const su=!chiuse.has(o.c.id),b=P.k==='m'&&o.c.budget;
    return`<tr data-f="g:${esc(o.c.id)}" class="${zb()}${o.tot?'':'zero'}"><td>${o.voci.length?`<button class="cella ap" data-a="apri" data-id="${esc(o.c.id)}" aria-expanded="${su}"><i></i><u ${stileCat(o.c)}></u>${esc(o.c.name)}</button>`:`<span class="ap" style="padding-left:22px"><u ${stileCat(o.c)}></u>${esc(o.c.name)}</span>`}</td><td class="n">${eu(o.tot,b&&o.tot>b?'r':'','g:'+o.c.id)}</td>${vp?`<td class="n mut">${eu(pc(o.c))}</td>`:''}</tr>`
     +(b?`<tr class="${zb()}tetto"><td colspan="${vp?3:2}" class="${o.tot>b?'r':''}">Tetto ${eur(b)}: ${o.tot>b?'superato di '+eur(o.tot-b):'restano '+eur(b-o.tot)}</td></tr>`:'')
     +(su?o.voci.map(x=>`<tr class="${zb()}voce" data-f="gv:${esc(x.s.id)}" data-fn data-a="vedi" data-v="${esc(x.s.id)}"><td><button class="cella">${esc(x.s.name)}</button></td><td class="n">${eu(x.amt,'','gv:'+x.s.id)}</td>${vp?`<td class="n mut">${eu(vp[x.s.id]||0)}</td>`:''}</tr>`).join(''):'')}).join('');
  return`<div class="pagine"><section class="pg">${titolo(P.tit,btn('Immettere le spese','page','data-p="spese"'))}
 <div class="barra">${scegliPeriodo()}</div>
 <h2>Saldo${Q.al?' al '+itd(Q.al):''}</h2>
 <div class="salvo"><b class="${cs}">SALDO EFFETTIVO</b><span>(effettivo meno spese)</span><b class="${cs}">${nv('saldo',Q.saldo,'e',1)}</b></div>
 <div class="mezzi"><div><div class="hb"><h2>Conti</h2>${btn('Aggiungi entrata','entra','','pic')}</div><table class="kv">${Q.spesa.map(o=>conto(o)).join('')}${Q.risp.length?r('Risparmi',Q.risparmi,Q.risparmi<0?'r':'b','pre','risp')+Q.risp.map((o,i)=>conto(o,i?'':'ln')).join(''):''}${r('Totale',Q.saldo+Q.risparmi,'','ln','ct')}</table></div>
 <div><div class="hb"><h2>${P.k==='m'?'Spese mensili':'Spese'}</h2></div><table class="kv">${r('Budget',Q.saldo+tot,'o','','bud')}${r('EFFETTIVE',tot,'r','pre','spe')}${Q.entrate?r('<button class="cella">Entrate</button>',Q.entrate,'o','ln mod','ent','data-a="entrate" title="Vedi le entrate"')+(P.st?'':r('Entrate meno spese',Q.entrate-tot,Q.entrate<tot?'r':'b','','dif')):''}${Q.uscite.length?`<tr class="cap" data-f="k:cap" data-fn><th colspan="2">Usciti dai conti</th></tr>`+Q.uscite.map(o=>r(esc(o.a.name),o.usc,'r','','u:'+o.a.id)).join(''):''}</table></div></div>
 ${tot?`<figure data-f="torta">${torta(R)}</figure>`:''}${graficoMesi(P.k==='t'?today().slice(0,4):P.from.slice(0,4))}</section>
 <section class="pg">${titolo('Riepilogo budget',btn('Esporta','esporta'))}
 ${R.length>1?`<div class="fil" role="group" aria-label="Filtra per categoria">${R.map(o=>`<button data-a="filtra" data-id="${esc(o.c.id)}" aria-pressed="${!filt.size||filt.has(o.c.id)}">${esc(o.c.name)}</button>`).join('')}</div><p class="hint">${clic()} una o più categorie per vedere solo quelle.${filt.size?' <button class="lnk" data-a="filtri0">Mostra tutte</button>':''}</p>`:''}
 <table class="tab piv"><thead><tr><th>Categoria</th><th class="n">Costo effettivo</th>${vp?`<th class="n">${P.k==='m'?mname(shift(ym,-1)):'Anno '+(P.from.slice(0,4)-1)}</th>`:''}</tr></thead><tbody>${righe}</tbody><tfoot><tr><td>${filt.size?'Totale selezionato':'Totale complessivo'}</td><td>${eu(somma(V),'','gt',1)}</td>${vp?`<td>${eu(V.reduce((t,o)=>t+pc(o.c),0))}</td>`:''}</tr></tfoot></table>${tot?'':'<p class="hint">Nessuna spesa in questo periodo.</p>'}${P.st?`<p class="hint">Comprende i ${esc(senzaData())}, che non hanno una data.</p>`:''}</section></div>`}

/* ==================== Foglio: Spese mensili ==================== */
// Pulsanti rapidi: colore della categoria se iniziano con una spesa, altrimenti quello dei pulsanti
const stileQ=q=>q.ops[0].k==='S'?stileCat(voce(q.ops[0].v).c):'style="--c:#d8ddc5;--ci:#2f2b20"',prezzo=q=>'€\u00a0'+q.ops.map(o=>o.amt!=null?n2(o.amt):'?').join(' + ');
// Una operazione a parole: "€ 1,00 in Spese bancarie, da Conto corrente"
const dire=(o,amt=o.amt)=>(amt!=null?eur(amt):'€\u00a0?')+(o.k==='S'?' in '+voce(o.v).v.name+', da '+acc(o.acc):o.k==='E'?' su '+acc(o.acc):' da '+acc(o.acc)+' a '+acc(o.to));
// Campo per un importo: il simbolo dell'euro sta fermo a sinistra, come nelle celle della tabella
const campoEuro=(n,v,x='')=>`<span class="euro"><input name="${n}" inputmode="text" autocomplete="off" value="${esc(v)}" ${x}></span>`;
const TIPI=[['S','Spesa'],['E','Entrata'],['T','Trasferimento']];
// Campi della finestra. x contiene i valori da mostrare; amt può essere già un testo ("1,30+2,70"); solo: il tipo è già deciso
function campiSpesa(x){const k=x.k||'S',a=typeof x.amt==='number'?dec(x.amt):x.amt||'';return`${x.solo?'':`<div class="w">${seg('tipo',TIPI,k,'Tipo')}</div>`}
<label>Importo${campoEuro('amt',a,'required')}</label><label>Data<input type="date" name="d" value="${esc(x.d)}" required></label>
${k==='S'?`<label class="w">Categoria<select name="v">${optV(x.v)}</select></label>`:''}<label class="${k==='T'?'':'w'}">${k==='S'?'Pagato da':k==='E'?'Entra in':'Da'}<select name="acc">${optA(x.acc)}</select></label>${k==='T'?`<label>A<select name="to">${optA(x.to||S.accounts.find(a=>a.id!==x.acc)?.id)}</select></label>`:''}
<div class="w">${k==='E'?`<div class="pronte">${['Stipendio','Regalo','Rimborso','Vendita'].map(t=>`<button type="button" data-a="descr" data-k="${t}" aria-pressed="${x.desc===t}">${t}</button>`).join('')}</div>`:''}<label>Descrizione<input name="desc" ${k==='E'?'':'list="dl"'} maxlength="120" autocomplete="off" value="${esc(x.desc)}"></label></div><label class="w">Nota<textarea name="note" rows="2" maxlength="1000">${esc(x.note)}</textarea></label>`}
const leggi=f=>Object.fromEntries(['amt','d','v','acc','to','desc','note'].filter(n=>f.elements[n]).map(n=>[n,f.elements[n].value]));
function leggiSpesa(f,k){
  const g=leggi(f),amt=cents(g.amt);
  if(!amt||amt<0){toast('Controlla l’importo: deve essere un numero maggiore di zero');f.elements.amt.focus();return}
  if(!g.d){toast('Manca la data');return}
  const x={k,amt,d:g.d,acc:g.acc,desc:(g.desc||'').trim(),note:(g.note||'').trim()};
  if(k==='S')x.v=g.v;
  if(k==='T'){x.to=g.to;if(x.to===x.acc){toast('Scegli due conti diversi');return}}
  return x}
const dataRiga=d=>innerWidth<860?+d.slice(8)+'/'+ +d.slice(5,7):itd(d);
// La voce aperta, sotto la sua riga: un importo da aggiungere e i movimenti che formano il totale
let vista0=''; // voce già aperta nel disegno precedente, per animare solo l'apertura
function cassetto(o,P){
  const L=S.tx.filter(x=>x.k==='S'&&x.v===o.s.id&&nel(x,P)).sort((a,b)=>b.d.localeCompare(a.d)||(b.at||0)-(a.at||0)),vecchi=P.st?S.storico.items.reduce((t,i)=>t+(i.v===o.s.id?i.amt:0),0):0,b=bozza;
  return`<tr class="cassetto"><td colspan="4"><div class="in${vista0===o.s.id?'':' nuovo'}" ${stileCat(o.c)}><div><form id="fv" class="agg"><label>Importo${campoEuro('amt',b.amt||'','required')}</label><label class="g">Descrizione<input name="desc" list="dl" maxlength="120" autocomplete="off" value="${esc(b.desc)}"></label><label>Data<input type="date" name="d" value="${esc(b.d||giornoPer(P))}" required></label><label>Pagato da<select name="acc">${optA(b.acc||pred())}</select></label><button class="btn">Aggiungi</button></form>
  <ul class="mini">${L.slice(0,6).map(x=>`<li data-f="m:${esc(x.id)}" data-fn><button data-a="tx" data-id="${esc(x.id)}"><span>${dataRiga(x.d)}</span><span>${esc(x.desc||o.s.name)}${x.note?` <small>${esc(x.note.length>90?x.note.slice(0,90)+'…':x.note)}</small>`:''}</span><small class="ct">${esc(acc(x.acc))}</small>${eu(x.amt)}</button></li>`).join('')}${vecchi?`<li><span><span></span><span class="mut">Dai ${esc(senzaData())}, senza data</span><small class="ct"></small>${eu(vecchi)}</span></li>`:''}${!L.length&&!vecchi?'<li><span class="mut" style="display:block">Ancora nessuna spesa in questo periodo. Scrivi un importo e premi Invio.</span></li>':''}</ul><p class="pie"><button class="lnk" data-a="dett">Aggiungi con una nota</button>${L.length>6?`<button class="lnk" data-a="vedimov" data-v="${esc(o.s.id)}">Vedi tutti i ${L.length} movimenti</button>`:''}</p></div></div></td></tr>`}
function tabVoci(P){
  const v=perVoce(P),q=find.trim().toLowerCase(),tutte=S.cats.flatMap(c=>c.subs.map(s=>({c,s,amt:v[s.id]||0}))),L=tutte.filter(o=>(!fcat||fcat===o.c.id||fcat==='v:'+o.s.id)&&(!q||(o.s.name+' '+o.c.name).toLowerCase().includes(q))),mx=Math.max(1,...tutte.map(o=>o.amt));
  if(!L.length)return'<p style="padding-top:8px">Nessuna voce trovata.</p>';
  return`<p class="hint">Scrivi in Costo effettivo e premi Invio per aggiungere una spesa. ${clic()} la descrizione per i movimenti, la categoria per modificarla.</p><table class="tab voci"><thead><tr><th>Descrizione</th><th>Categoria</th><th class="n">Costo effettivo</th><th class="pan">Panoramica costo effettivo</th></tr></thead><tbody>${L.map((o,i)=>{const su=aperta===o.s.id;
    return`<tr data-a="apriv" data-v="${esc(o.s.id)}" data-f="v:${esc(o.s.id)}" class="${i%2?'':'z '}${su?'su ':''}${flash===o.s.id?'flash':''}" style="--att:${ritardo}ms"><td class="ds"><button class="cella" aria-expanded="${su}">${esc(o.s.name)}<i aria-hidden="true">+</i></button></td><td class="cat mod" ${stileCat(o.c)} data-a="cedit" data-id="${esc(o.c.id)}" data-v="${esc(o.s.id)}" title="Modifica ${esc(o.c.name)}"><button class="cella" tabindex="-1">${esc(o.c.name)}<i class="mat"></i></button></td><td class="n" data-a="scrivi" data-v="${esc(o.s.id)}"><button class="costo" aria-label="${esc(o.s.name)}, ${eur(o.amt)}: aggiungi un importo">${o.amt?eu(o.amt,'','v:'+o.s.id):''}</button></td><td class="pan"><div>${o.amt?`<i class="db" data-bar="${esc(o.s.id)}" style="width:${(o.amt/mx*100).toFixed(2)}%"></i>`:''}</div></td></tr>${su?cassetto(o,P):''}`}).join('')}</tbody><tfoot><tr><td colspan="2">Totale</td><td class="tot">${eu(L.reduce((t,o)=>t+o.amt,0),'','tot',1)}</td><td class="pan"></td></tr></tfoot></table>`}
function tabMovimenti(P){
  const q=find.trim().toLowerCase(),soloK=fcat==='E'||fcat==='T'?fcat:'',L=S.tx.filter(x=>{if(!q&&!nel(x,P))return false;const o=x.k==='S'?voce(x.v):null;if(soloK?x.k!==soloK:fcat&&(!o||fcat!==o.c.id&&fcat!=='v:'+x.v))return false;return!q||[x.desc,x.note,o?o.v.name+' '+o.c.name:'',acc(x.acc),x.to?acc(x.to):''].join(' ').toLowerCase().includes(q)}).sort((a,b)=>b.d.localeCompare(a.d)||(b.at||0)-(a.at||0));
  const vecchi=P.st&&!q&&!soloK?S.storico.items.reduce((t,i)=>t+(!fcat||fcat==='v:'+i.v||fcat===voce(i.v).c.id?i.amt:0),0):0,tot=L.reduce((t,x)=>x.k===(soloK||'S')?t+x.amt:t,vecchi);
  if(!L.length&&!vecchi)return`<p style="padding-top:8px">${q||fcat?'Nessun movimento trovato.':'Nessun movimento in questo periodo. Prova con una spesa rapida.'}</p>`;
  return`${q?'<p class="hint">Risultati in tutte le date.</p>':''}<table class="tab mov"><thead><tr><th>Data</th><th>Descrizione</th><th>Categoria</th><th class="ct">Conto</th><th class="n">Importo</th></tr></thead><tbody>${L.slice(0,lim).map((x,i)=>{const o=x.k==='S'?voce(x.v):null;
    return`<tr data-a="tx" data-id="${esc(x.id)}" data-f="t:${esc(x.id)}" data-fn class="${i%2?'':'z '}${flash===x.id?'flash':''}"><td class="dt">${dataRiga(x.d)}</td><td><button class="cella">${esc(x.desc||(o?o.v.name:x.k==='E'?'Entrata':'Trasferimento'))}${x.note?`<small>${esc(x.note)}</small>`:''}</button></td>${o?`<td class="cat" ${stileCat(o.c)}>${esc(o.c.name)}</td>`:`<td class="mut tp">${x.k==='E'?'Entrata':innerWidth<860?'Trasf.':'Trasferimento'}</td>`}<td class="ct">${esc(acc(x.acc))}${x.k==='T'?' › '+esc(acc(x.to)):''}</td><td class="n ${x.k==='E'?'o':x.k==='T'?'mut':''}">${eu(x.amt)}</td></tr>`}).join('')}${vecchi&&L.length<=lim?`<tr><td></td><td class="mut" colspan="2">${esc(senzaData()).replace(/^./,c=>c.toUpperCase())}, senza data</td><td class="ct"></td><td class="n">${eu(vecchi)}</td></tr>`:''}</tbody><tfoot><tr><td colspan="3">Totale ${{E:'entrate',T:'trasferimenti'}[soloK]||'spese'}</td><td class="ct"></td><td class="tot">${eu(tot,'','tot',1)}</td></tr></tfoot></table>${L.length>lim?`<p style="padding-top:12px">${btn('Mostra altri '+Math.min(200,L.length-lim)+' movimenti','altri','','v')}</p>`:''}`}
function vSpese(){
  const P=periodo(),D=due(),qd=qdate||today(),fv=fcat.startsWith('v:')?voce(fcat.slice(2)):null;
  const h=`${titolo('Spese mensili',btn('Nuovo movimento','nuovo')+btn('Esporta','esporta'),btn('Budget','page','data-p="budget"'))}
 ${D.length?`<div class="avviso"><h2>Spese ricorrenti da confermare</h2>${D.map(e=>`<div class="rg"><span>${esc(e.r.name)}, ${eur(e.r.amt)}, ${itd(e.d)}</span>${btn('Registra','due',`data-id="${esc(e.r.id)}" data-m="${e.m}"`)}${btn('Salta','skip',`data-id="${esc(e.r.id)}" data-m="${e.m}"`,'v')}</div>`).join('')}</div>`:''}
 <div class="foglio"><aside class="rapide" aria-label="Pulsanti rapidi"><div class="fisso"><h2>Pulsanti rapidi</h2><label class="gq"><span>nel giorno</span><input type="date" id="qd" aria-label="Giorno dei pulsanti rapidi" value="${qd}"></label>
 <div class="quick">${S.quick.map(q=>{const n=Math.ceil(S.tx.reduce((t,x)=>t+(x.q===q.id&&x.d===qd),0)/q.ops.length);return`<button class="q cat" ${stileQ(q)} data-a="q" data-id="${esc(q.id)}" title="${esc(q.ops.map(o=>dire(o)).join('\n'))}"><b>${esc(q.name)}</b><span>${prezzo(q)}</span>${n?`<em data-pop="${esc(q.id+qd)}" aria-label="${n} ${qdate?'in quel giorno':'oggi'}">${n}</em>`:''}</button>`}).join('')}<button class="q piu" data-a="qedit">Nuovo pulsante</button></div></div></aside>
 <section class="lista"><div class="barra">${scegliPeriodo(true)}<div class="barra filtri sp ${U.vista}" style="margin:0 0 0 auto">${seg('vista',[['voce','Elenco'],['mov','Movimenti']],U.vista,'Vista')}<input id="find" type="search" placeholder="Cerca" aria-label="Cerca" value="${esc(find)}" style="width:130px"><select id="fcat" aria-label="Filtra per categoria" style="width:172px"><option value="">Tutte le categorie</option>${[['E','Solo entrate'],['T','Solo trasferimenti']].map(o=>`<option value="${o[0]}"${fcat===o[0]?' selected':''}>${o[1]}</option>`).join('')}${fv?`<option value="${esc(fcat)}" selected>${esc(fv.v.name)} (${esc(fv.c.name)})</option>`:''}${S.cats.map(c=>`<option value="${esc(c.id)}"${fcat===c.id?' selected':''}>${esc(c.name)}</option>`).join('')}</select></div></div>
 ${U.vista==='mov'?tabMovimenti(P):tabVoci(P)}</section></div>
 <datalist id="dl">${[...new Set(S.tx.map(x=>x.desc).filter(Boolean))].slice(-80).map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`;
  vista0=U.vista==='voce'?aperta:'';return h}

/* ==================== Foglio: Presenze ==================== */
const inSel=k=>sel&&k>=(anc<sel?anc:sel)&&k<=(anc<sel?sel:anc);
function residui(){
  const W=S.work,T=today();if(!W.from)return null;
  let a=0;for(let m=shift(W.from,1);m<=T.slice(0,7);m=shift(m,1))a++;
  const u=sumDays(k=>k.slice(0,7)>W.from&&k<=T),fu=sumDays(k=>k>T);
  return{f:W.f+a*W.mf-u.F,p:W.p+W.r+a*(W.mp+W.mr)-u.P,dopo:fu.F+fu.P}}
function vPresenze(){
  const H=hol(year),T=today(),g=d=>d<11?'g1':d<21?'g2':'g3';let r='';
  for(let m=0;m<12;m++){const mk=year+'-'+pad(m+1),n=giorni(mk),s=sumDays(k=>k.startsWith(mk)),p=S.pay[mk];let c='';
    for(let d=1;d<=n;d++){
      const k=mk+'-'+pad(d),x=cella(k);
      c+=`<td class="d ${x.c}${x.n?' nt':''}${k===T?' oggi':''}${inSel(k)?' sel':''}" data-d="${k}" title="${GG[dt(k).getDay()]} ${d} ${MESI[m].toLowerCase()}${H[k]?', '+H[k]:''}${x.n?'\n'+esc(x.n):''}">${typeof x.v==='number'?num(x.v):x.v}</td>`}
    if(n<31)c+=`<td class="no" colspan="${31-n}" title="${MESI[m]} ha ${n} giorni"></td>`;
    const df=p?.ore!=null?Math.round((s.w-p.ore)*100)/100:null;
    r+=`<tr><th class="mm" scope="row">${MESI[m]}</th>${c}<td class="tt2">${nv('h'+m,Math.round(s.w*100),'h')}</td><td class="bp"><button data-a="pay" data-m="${mk}" aria-label="Busta paga di ${MESI[m].toLowerCase()}">${p?(p.ore!=null?num(p.ore):'vedi'):'+'}</button></td><td class="${df?'r':'mut'}">${df===null?'':(df>0?'+':'')+num(df)}</td></tr>`}
  const s=sumDays(k=>k.startsWith(year+'-')),R=residui(),P=Object.keys(S.pay).filter(k=>k.startsWith(year+'-')).sort(),kv=(l,v,c='')=>`<tr><th scope="row" class="${c}">${l}</th><td class="${c}" style="width:auto;text-align:right">${v}</td></tr>`,sp=k=>P.reduce((t,m)=>t+(S.pay[m][k]||0),0),t13=year+'-13';
  return`${titolo('Presenze '+year,btn('Esporta','esporta'),year===+annoOra()?'':btn('Torna al '+annoOra(),'oggi'))}
 <div class="barra"><button class="btn v fr" data-a="y-" aria-label="Anno precedente">‹</button><button class="btn v fr" data-a="y+" aria-label="Anno successivo">›</button>${btn('Riempi con '+num(S.work.std)+' ore','fill','','v')}<div class="leg sp"><span><i style="background:var(--F)">F</i>ferie</span><span><i style="background:var(--P)">P</i>permesso</span><span><i style="background:var(--M)">M</i>malattia</span><span><i style="background:var(--X)"></i>straordinario</span>${S.cal.riposo.length?'<span><i style="background:var(--do)"></i>riposo</span>':''}${S.cal.fest?'<span><i style="background:var(--H)"></i>festivo</span>':''}</div></div>
 <div class="cwb"><div class="cw" id="cw" tabindex="0" role="region" aria-label="Calendario ${year}"><table class="cal"><colgroup><col style="width:90px"><col span="31"><col style="width:58px"><col style="width:54px"><col style="width:50px"></colgroup><thead><tr><th class="mm" style="background:var(--bg)"></th>${Array.from({length:31},(_,i)=>`<th class="${g(i+1)}">${i+1}</th>`).join('')}<th>Ore</th><th>Busta</th><th>Diff.</th></tr></thead><tbody>${r}</tbody></table></div></div>
 <p class="hint">${dito()?'Tocca un giorno e scegli. Con i tre puntini segni ore diverse, note o più giorni di fila.':'Clicca un giorno e scegli, oppure trascina per prenderne più di uno. Dalla tastiera: un numero per le ore, F, P o M, Canc per svuotare.'}</p>
 <div class="tre"><div><h2>Totali ${year}</h2><table class="kv">${[['Ore lavorate',s.w,'o'],['Giorni di ferie',s.dF],['Ore di permesso',s.P],['Giorni di malattia',s.dM],['Ore di straordinario',s.X]].map((o,i)=>kv(o[0],nv('a'+i,Math.round(o[1]*100),'h',1),o[2])).join('')}</table></div>
 <div><h2>Ferie e permessi</h2>${R?`<table class="kv">${kv('Ferie residue',num(R.f)+' ore ('+num(R.f/S.work.std)+' giorni)',R.f<0?'r':'o')}${kv('Permessi e ROL residui',num(R.p)+' ore',R.p<0?'r':'o')}${kv('Totale residuo',num(R.f+R.p)+' ore',R.f+R.p<0?'r':'b')}${kv('Già programmate',num(R.dopo)+' ore')}</table><p class="hint" style="padding-left:12px">Stima dalla busta di ${mname(S.work.from).toLowerCase()}. Se l’azienda scala le ferie dai permessi, il dato più affidabile è il totale.</p>`:`<p style="padding-left:12px">Inserisci i residui dell’ultima busta paga: l’app li aggiorna ogni mese.</p><p style="padding-left:12px">${btn('Inserisci i residui','work')}</p>`}</div></div>
 <div style="border-top:1px solid var(--lin);padding-top:18px"><div class="st"><h2>Buste paga ${year}</h2>${S.pay[t13]?'':btn('Aggiungi tredicesima','pay',`data-m="${t13}"`,'v')}</div>${P.length?`<table class="tab" style="max-width:760px"><thead><tr><th>Mese</th><th class="n">Netto</th><th class="n">Lordo</th><th class="n">TFR</th></tr></thead><tbody>${P.map((m,i)=>`<tr class="${i%2?'':'z'}" data-a="pay" data-m="${m}"><td><button class="cella">${m===t13?'Tredicesima':MESI[m.slice(5)-1]}</button></td>${['netto','lordo','tfr'].map(k=>`<td class="n">${S.pay[m][k]!=null?eu(S.pay[m][k]):''}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><td>Totale</td><td>${eu(sp('netto'))}</td><td>${eu(sp('lordo'))}</td><td>${eu(sp('tfr'))}</td></tr></tfoot></table>`:'<p class="mut">Nessuna busta registrata. Per aggiungerne una premi + nella colonna Busta, accanto al mese.</p>'}</div>`}

/* ==================== Foglio: Impostazioni ====================
   A sinistra l'elenco delle sezioni, ognuna con un riassunto; a destra quella scelta */
let sez='conti';
const quanti=(n,uno,piu)=>n+' '+(n===1?uno:piu),capo=(t,nota,b='')=>`<div class="st"><h2>${t}</h2>${b}</div><p class="hint">${nota}</p>`;
const riga=(a,id,i,celle)=>`<tr data-a="${a}" data-id="${esc(id)}" data-f="s:${esc(id)}" data-fn class="${i%2?'':'z'}">${celle}</tr>`,primo=t=>`<td><button class="cella">${esc(t)}</button></td>`;
function sConti(){return capo('Conti',clic()+' un conto per cambiarne il nome o il saldo.',btn('Aggiungi conto','aedit'))
 +`<table class="tab"><thead><tr><th>Conto</th><th>Uso</th><th class="n">Saldo</th></tr></thead><tbody>${S.accounts.map((a,i)=>riga('aedit',a.id,i,`${primo(a.name)}<td class="mut">${a.sav?'Risparmi':'Per le spese'}</td><td class="n">${eu(bal(a.id),bal(a.id)<0?'r':'','s:'+a.id)}</td>`)).join('')}</tbody><tfoot><tr><td colspan="2">Totale</td><td>${eu(S.accounts.reduce((t,a)=>t+bal(a.id),0),'','stot')}</td></tr></tfoot></table>
 <label class="scelta"><span>Conto proposto per le nuove spese</span><select id="pred">${optA(pred())}</select></label>`}
function sCategorie(){const tetti=S.cats.some(c=>c.budget);return capo('Categorie',clic()+' una categoria per cambiarne nome, colore, voci o tetto di spesa.',btn('Aggiungi categoria','cedit'))
 +`<table class="tab larga"><thead><tr><th>Categoria</th><th>Voci</th>${tetti?'<th class="n">Tetto mensile</th>':''}</tr></thead><tbody>${S.cats.map((c,i)=>riga('cedit',c.id,i,`<td class="cat" ${stileCat(c)}><button class="cella">${esc(c.name)}</button></td><td class="lun">${esc(c.subs.map(v=>v.name).join(', '))}</td>${tetti?`<td class="n">${c.budget?eu(c.budget):''}</td>`:''}`)).join('')}</tbody></table>`}
function sRapidi(){return capo('Pulsanti rapidi','Sono quelli della pagina Spese mensili. Un pulsante può registrare anche più operazioni insieme, per esempio una ricarica e la sua commissione.',btn('Aggiungi pulsante','qedit'))
 +(S.quick.length?`<table class="tab"><thead><tr><th>Pulsante</th><th>Che cosa registra</th><th class="n">Importo</th></tr></thead><tbody>${S.quick.map((q,i)=>riga('qedit',q.id,i,`<td class="cat" ${stileQ(q)}><button class="cella">${esc(q.name)}</button></td><td class="lun">${q.ops.map(o=>esc((q.ops.length>1&&o.amt!=null?eur(o.amt)+' ':'')+(o.k==='S'?(q.ops.length>1?'in ':'')+voce(o.v).v.name+', da '+acc(o.acc):o.k==='E'?'Entrata su '+acc(o.acc):'Da '+acc(o.acc)+' a '+acc(o.to)))).join('<br>')}</td><td class="n">${q.ops.length>1?prezzo(q):q.ops[0].amt!=null?eu(q.ops[0].amt):'<span class="mut">lo chiede</span>'}</td>`)).join('')}</tbody></table>`:'<p>Nessun pulsante.</p>')}
function sRicorrenti(){const ogni={1:'mese',2:'2 mesi',3:'3 mesi',6:'6 mesi',12:'anno'};return capo('Spese ricorrenti','Alla scadenza l’app chiede conferma. '+clic()+' una spesa per modificarla o attivarla.',btn('Aggiungi spesa','redit'))
 +(S.rec.length?`<table class="tab"><thead><tr><th>Spesa</th><th>Quando</th><th class="ct">Finisce in</th><th class="n">Importo</th></tr></thead><tbody>${S.rec.map((r,i)=>{const o=voce(r.v);return riga('redit',r.id,i,`${primo(r.name)}<td class="${r.on?'':'mut'}">${r.on?'Il '+r.day+(r.every===1?' di':',')+' ogni '+(ogni[r.every]||r.every+' mesi'):'Spenta'}</td><td class="cat ct" ${stileCat(o.c)}>${esc(o.v.name)}</td><td class="n">${r.amt!=null?eu(r.amt):'<span class="mut">da inserire</span>'}</td>`)}).join('')}</tbody></table>`:'<p>Nessuna spesa ricorrente.</p>')}
function sLavoro(){const W=S.work,o=(t,l)=>`<div><h3>${t}</h3><table class="kv">${l.map(x=>`<tr><th scope="row">${x[0]}</th><td>${num(x[1])} ore</td></tr>`).join('')}</table></div>`;return capo('Orario, ferie e permessi','L’app usa questi numeri per colorare il calendario e calcolare quanto ti resta.',btn('Modifica','work'))
 +`<div class="terne">${o('Orario',[['Al giorno',W.std]])}${W.from?o('Residui, '+mname(W.from).toLowerCase(),[['Ferie',W.f],['Permessi',W.p],['ROL',W.r]]):'<div><h3>Residui</h3><p class="mut">Non ancora inseriti: li trovi sull’ultima busta paga.</p></div>'}${o('Maturano ogni mese',[['Ferie',W.mf],['Permessi',W.mp],['ROL',W.mr]])}</div>`}
const SETT=[1,2,3,4,5,6,0]; // la settimana comincia di lunedì
function sGiorni(){const C=S.cal,G=[...'DLMMGVS'],nomi='Domenica Lunedì Martedì Mercoledì Giovedì Venerdì Sabato'.split(' ');return capo('Giorni di riposo','I giorni in cui di solito non lavori. Valgono per tutto il calendario, anche per gli anni passati.')
 +`<div class="scelta"><span>Ogni settimana</span><div class="sett" role="group" aria-label="Giorni di riposo">${SETT.map(g=>`<button type="button" data-a="riposo" data-k="${g}" aria-pressed="${C.riposo.includes(g)}" aria-label="${nomi[g]}" title="${nomi[g]}">${G[g]}</button>`).join('')}</div></div>
 <div class="scelta"><span>Festività</span>${seg('fest',[['si','Di riposo'],['no','Giorni normali']],C.fest?'si':'no','Festività')}</div>
 <div class="scelta"><span>Se lavori nel riposo</span>${seg('extra',[['si','Straordinario'],['no','Ore normali']],C.extra?'si':'no','Ore nei giorni di riposo')}</div>
 <div class="st altro"><h2>Colori del calendario</h2>${Object.keys(C.col).length?btn('Colori predefiniti','tinte0','','v'):''}</div><p class="hint">${clic()} un colore per cambiarlo. Valgono anche per Excel e PDF; con il tono scuro si adattano da soli.</p>
 <div class="tinte">${Object.keys(TINTE).map(k=>`<label><input type="color" data-tinta="${k}" value="${tinta(k)}">${TINTE[k][0]}</label>`).join('')}</div>`}
function sAspetto(){return capo('Aspetto','Vale solo per questo dispositivo.')
 +`<div class="scelta"><span>Tono</span>${seg('tema',[['chiaro','Chiaro'],['scuro','Scuro'],['auto','Come il dispositivo']],U.tema,'Tono','tema2')}</div><div class="scelta"><span>Animazioni</span>${seg('anim',[['si','Attive'],['no','Spente']],anima()?'si':'no','Animazioni')}</div>`}
function sDati(){return capo('Copia di sicurezza',PROG?'I dati stanno in un file sul computer. Ogni giorno in cui usi Sp€ndy se ne salva da sola una copia, e restano le ultime 30. Ogni tanto salvane una anche altrove, per esempio su una chiavetta.':'I dati stanno solo su questo dispositivo, in questo browser. Salva una copia ogni tanto e prima di cambiare computer.')
 +(PROG?`<p class="dove">${esc(PROG.cartella)}</p>`:'')
 +`<p>${U.copia?'Ultima copia salvata da te il '+itd(U.copia)+'.':'Non hai ancora salvato una copia.'}</p><div class="bt">${btn('Salva copia','backup')}${btn('Carica una copia','imp','','v')}${PROG?btn('Apri la cartella dei dati','cartella','','v'):''}</div>
 <div class="st altro"><h2>Excel e PDF</h2></div><p class="hint">Un file da modificare, stampare o inviare, con il rendiconto, il calendario o tutto insieme.</p><div class="bt">${btn('Esporta','esporta')}</div>`}
const SEZIONI=[
 ['Spese',[
  ['conti','Conti',()=>quanti(S.accounts.length,'conto','conti'),sConti],
  ['cat','Categorie',()=>quanti(S.cats.length,'categoria','categorie')+', '+quanti(S.cats.reduce((t,c)=>t+c.subs.length,0),'voce','voci'),sCategorie],
  ['rapidi','Pulsanti rapidi',()=>quanti(S.quick.length,'pulsante','pulsanti'),sRapidi],
  ['ric','Spese ricorrenti',()=>{const n=S.rec.filter(r=>r.on).length;return n?quanti(n,'attiva','attive')+' su '+S.rec.length:'Nessuna attiva'},sRicorrenti]]],
 ['Lavoro',[['lavoro','Orario, ferie e permessi',()=>num(S.work.std)+' ore al giorno',sLavoro],
  ['giorni','Giorni e colori',()=>S.cal.riposo.length?'Riposo: '+SETT.filter(g=>S.cal.riposo.includes(g)).map(g=>GG[g]).join(', '):'Nessun giorno di riposo fisso',sGiorni]]],
 ['App',[
  ['aspetto','Aspetto',()=>({chiaro:'Tono chiaro',scuro:'Tono scuro',auto:'Tono del dispositivo'})[U.tema]+(anima()?'':', senza animazioni'),sAspetto],
  ['dati','Copie e file',()=>U.copia?'Ultima copia il '+itd(U.copia):PROG?'Copie automatiche':'Nessuna copia salvata',sDati]]]];
function vImpostazioni(){
  const L=SEZIONI.flatMap(g=>g[1]),ora=L.find(s=>s[0]===sez)||L[0];
  return`${titolo('Impostazioni')}<div class="set"><nav class="sez" aria-label="Sezioni">${SEZIONI.map(g=>`<h3>${g[0]}</h3>${g[1].map(s=>`<button data-a="sez" data-k="${s[0]}"${s===ora?' aria-current="true"':''}>${s===ora?'<i class="th" data-f="sez"></i>':''}<b>${s[1]}</b><small>${esc(s[2]())}</small></button>`).join('')}`).join('')}${VERSIONE?`<p class="ver">Sp€ndy ${VERSIONE}</p>`:''}</nav><section class="corpo" data-k="${ora[0]}">${ora[3]()}</section></div>`}

/* ==================== Disegno della pagina ==================== */
const FOGLI=[['budget','Budget<span class="k"> mensile</span>','#9dab6d',vBudget],['spese','Spese<span class="k"> mensili</span>','#d2cb6c',vSpese],['cal','Presenze','#9cbebd',vPresenze],['imp','Impostazioni','#95a39d',vImpostazioni]];
const FRECCIA='<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M5.8 2.6 2.4 6l3.4 3.4M2.9 6h6.6a3.7 3.7 0 0 1 0 7.4H6.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// Per rimettere il cursore dov'era dopo aver ridisegnato
const chiave=e=>!e||e===document.body?'':e.id?'#'+CSS.escape(e.id):e.dataset.a?`[data-a="${e.dataset.a}"]`+['id','p','m','v','k'].filter(x=>e.dataset[x]!=null).map(x=>`[data-${x}="${CSS.escape(e.dataset[x])}"]`).join(''):e.form?.id==='fv'&&e.name?`#fv [name=${e.name}]`:e.closest?.('td[data-a],tr[data-a]')?chiave(e.closest('td[data-a],tr[data-a]'))+' button':'';
function render(){
  const M=ricorda(),k=chiave(document.activeElement),sx=$('#cw')?.scrollLeft,sc=scr&&[scr.v,scr.i.value];scr=null;
  $('#fogli').innerHTML=FOGLI.map(f=>`<button class="f" data-a="page" data-p="${f[0]}" style="--t:${f[2]}"${page===f[0]?' aria-current="page"':''}>${page===f[0]?'<i class="ind" data-f="ind" data-fw></i>':''}${f[1]}</button>`).join('')+`<div class="dx"><button class="btn v ann" data-a="undo" aria-label="Annulla ultima modifica" ${hist.length?`title="${esc('Annulla'+(hist.at(-1).m?': '+hist.at(-1).m:' ultima modifica'))}"`:'title="Niente da annullare" disabled'}>${FRECCIA}<span>Annulla<span class="k"> ultima modifica</span></span></button>${seg('tema',[['chiaro','Chiaro'],['scuro','Scuro']],document.documentElement.dataset.tema,'Tema')}</div>`;
  /* Tutto il foglio sta in un contenitore nuovo a ogni disegno, ed è quello che si anima: animando sempre lo stesso
     elemento, dopo una finestra Chrome a volte lo lascia "spento" e la pagina non riceve più i clic */
  daRifare=false;applicaColori();
  $('#main').innerHTML='<div id="foglio">'+(saveOk?'':`<div class="avviso">${PROG?'Non riesco a scrivere il file dei dati: le ultime modifiche non sono salvate. Controlla che il disco non sia pieno e salva una copia da Impostazioni.':'In questa finestra i dati non vengono conservati. Scarica il file e aprilo con Chrome o Edge, oppure salva una copia da Impostazioni.'}</div>`)
   +(ripresa==null?'':`<div class="avviso"><p>${ripresa?'Il file dei dati era rovinato. Ho ripreso la copia automatica del '+itd(ripresa)+': controlla le ultime spese.':'Il file dei dati era rovinato e non c’era una copia automatica da riprendere. Se ne hai una tua, caricala da Impostazioni.'} L’originale è rimasto nella cartella dei dati.</p>${btn('Ho capito','capito')}</div>`)
   +(first&&page==='budget'?`<div class="avviso"><h2>Per iniziare</h2><p>${clic()} un conto per scrivere il suo saldo, poi registra le spese dalla pagina Spese mensili. Conti, categorie e pulsanti si cambiano da Impostazioni. Se hai già una copia salvata, caricala qui.</p>${btn('Carica una copia','imp')}</div>`:'')
   +FOGLI.find(f=>f[0]===page)[3]()+'</div>';
  flash='';$('#tip').hidden=true;$('#main').dataset.p=page;$('#main').dataset.y=year;
  if(sx&&$('#cw'))$('#cw').scrollLeft=sx;
  const sz=$('.sez [aria-current]');if(sz)sz.parentElement.scrollLeft=sz.offsetLeft-(sz.parentElement.clientWidth-sz.offsetWidth)/2; // sul telefono le sezioni scorrono di lato
  if(k&&!$('#dlg').open)$(k)?.focus({preventScroll:true});
  if(sc)scrivi(...sc); // finestra ridimensionata mentre si scriveva in una cella
  muovi(M)}
// Con una finestra aperta il messaggio va dentro la finestra, altrimenti resterebbe coperto
let tt;function toast(m,u){ // u: true aggiunge "Annulla", 'apriFile' aggiunge "Apri"
  const t=$('#toast');if($('#dlg').open)$('#dlg').append(t);t.innerHTML=esc(m)+(u===true?'<button data-a="undo">Annulla</button>':u?`<button data-a="${u}">Apri</button>`:'');t.classList.add('su');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('su'),6000)}
