'use strict';
/* ==================== Esportazione in PDF ====================
   Anche il PDF si scrive direttamente, con i caratteri standard (Times per i titoli, Helvetica per il testo). */
function Pdf(oriz){
  const W=oriz?841.89:595.28,H=oriz?595.28:841.89,pag=[],D={W,H,pag};let c;
  const ric=s=>Array.from({length:224},(_,i)=>parseInt(s.substr(i*2,2),36)),FN={n:['Helvetica',ric(PW.H)],b:['Helvetica-Bold',ric(PW.HB)],i:['Helvetica-Oblique',ric(PW.H)],s:['Times-Roman',ric(PW.T)],sb:['Times-Bold',ric(PW.TB)]},FK=Object.keys(FN);
  const SP={'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159,'−':45,'\u202f':32,'\u2009':32};
  // Testo → codici del PDF. I segni che questi caratteri non hanno (per esempio le faccine) si saltano
  const cod=s=>{const o=[];for(const ch of String(s).normalize('NFC')){const n=ch.codePointAt(0);
    if(n>=32&&n<127||n>=160&&n<256)o.push(n);else if(SP[ch])o.push(SP[ch]);else if(n<32)o.push(32);
    else{const b=ch.normalize('NFD').charCodeAt(0);if(b>32&&b<127)o.push(b);else if(n<0x2000)o.push(63)}}return o};
  const col=h=>[1,3,5].map(i=>+(parseInt(h.slice(i,i+2),16)/255).toFixed(3)).join(' '),f2=n=>+n.toFixed(2);
  D.lar=(s,f='n',z=9)=>cod(s).reduce((t,b)=>t+FN[f][1][b-32],0)*z/1000;
  D.taglia=(s,f,z,max)=>{s=String(s);if(D.lar(s,f,z)<=max)return s;while(s&&D.lar(s+'…',f,z)>max)s=s.slice(0,-1);return s.trimEnd()+'…'};
  // Manda a capo entro la larghezza data
  D.acapo=(s,f,z,max,righe=9)=>{const r=[];for(const par of String(s).split('\n')){let u='';for(let w of par.split(/\s+/).filter(w=>cod(w).length)){while(D.lar(w,f,z)>max){let i=w.length;while(i>1&&D.lar(w.slice(0,i),f,z)>max)i--;if(u){r.push(u);u=''}r.push(w.slice(0,i));w=w.slice(i)}const t=u?u+' '+w:w;if(D.lar(t,f,z)>max){r.push(u);u=w}else u=t}if(u)r.push(u)}
    if(r.length>righe){r.length=righe;r[righe-1]=D.taglia(r[righe-1]+' …',f,z,max)}return r};
  D.nuova=()=>{c=[];pag.push(c);return D};
  D.t=(x,y,s,o={})=>{const{f='n',z=9,c:k='#2f2b20',a='l',max}=o;s=String(s);if(max)s=D.taglia(s,f,z,max);const q=cod(s);if(!q.length)return;const w=q.reduce((t,b)=>t+FN[f][1][b-32],0)*z/1000,X=a==='r'?x-w:a==='c'?x-w/2:x;
    c.push(`BT /F${FK.indexOf(f)+1} ${z} Tf ${col(k)} rg 1 0 0 1 ${f2(X)} ${f2(H-y)} Tm (${q.map(b=>b===40||b===41||b===92?'\\'+String.fromCharCode(b):String.fromCharCode(b)).join('')}) Tj ET`)};
  D.l=(x1,y1,x2,y2,k='#bfbfbf',w=.6)=>c.push(`${col(k)} RG ${w} w ${f2(x1)} ${f2(H-y1)} m ${f2(x2)} ${f2(H-y2)} l S`);
  D.r=(x,y,w,h,k,b)=>c.push((k?`${col(k)} rg `:'')+(b?`${col(b)} RG .5 w `:'')+`${f2(x)} ${f2(H-y-h)} ${f2(w)} ${f2(h)} re ${k&&b?'B':k?'f':'S'}`);
  // Riquadro con barre oblique
  D.barre=(x,y,w,h,bg,k,b)=>{D.r(x,y,w,h,bg);let s='';for(let t=-h;t<w;t+=5)s+=`${f2(x+t)} ${f2(H-y-h)} m ${f2(x+t+h)} ${f2(H-y)} l `;c.push(`q ${f2(x)} ${f2(H-y-h)} ${f2(w)} ${f2(h)} re W n ${col(k)} RG .8 w ${s}S Q`);D.r(x,y,w,h,null,b)};
  D.fetta=(cx,cy,r,a0,a1,k)=>{const n=Math.max(1,Math.ceil((a1-a0)/(Math.PI/2)-1e-9)),d=(a1-a0)/n,q=4/3*Math.tan(d/4),P=(x,y)=>f2(cx+r*x)+' '+f2(H-cy-r*y),tutta=a1-a0>2*Math.PI-1e-6;let s=(tutta?'':`${f2(cx)} ${f2(H-cy)} m `)+P(Math.cos(a0),Math.sin(a0))+(tutta?' m ':' l ');
    for(let i=0;i<n;i++){const u=a0+d*i,v=u+d;s+=`${P(Math.cos(u)-q*Math.sin(u),Math.sin(u)+q*Math.cos(u))} ${P(Math.cos(v)+q*Math.sin(v),Math.sin(v)-q*Math.cos(v))} ${P(Math.cos(v),Math.sin(v))} c `}
    c.push(`${col(k)} rg 1 1 1 RG 1.2 w 1 j ${s}h B`)};
  D.pie=t=>pag.forEach((p,i)=>{c=p;D.t(40,H-22,t,{z:8,c:'#6b6457'});D.t(W-40,H-22,'Pagina '+(i+1)+' di '+pag.length,{z:8,c:'#6b6457',a:'r'})});
  return D}
// Più documenti (verticali e orizzontali) in un solo file
function filePdf(doc,titolo){
  const pag=doc.flatMap(D=>D.pag.map(c=>[D.W,D.H,c.join('\n')])),u16=s=>'\xfe\xff'+[...s].map(x=>String.fromCharCode(x.charCodeAt(0)>>8,x.charCodeAt(0)&255)).join('').replace(/[\\()]/g,'\\$&'),F=['Helvetica','Helvetica-Bold','Helvetica-Oblique','Times-Roman','Times-Bold'],ob=[];
  const D=new Date(),ora=''+D.getFullYear()+[D.getMonth()+1,D.getDate(),D.getHours(),D.getMinutes(),D.getSeconds()].map(pad).join('');
  ob.push('<< /Type /Catalog /Pages 2 0 R /Lang (it-IT) /ViewerPreferences << /DisplayDocTitle true >> >>',`<< /Type /Pages /Count ${pag.length} /Kids [${pag.map((_,i)=>9+i*2+' 0 R').join(' ')}] >>`,`<< /Title (${u16(titolo)}) /Producer (Sp\\240ndy) /CreationDate (D:${ora}) >>`);
  F.forEach(n=>ob.push(`<< /Type /Font /Subtype /Type1 /BaseFont /${n} /Encoding /WinAnsiEncoding >>`));
  pag.forEach(([w,h,s],i)=>{ob.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /Font << ${F.map((_,j)=>`/F${j+1} ${4+j} 0 R`).join(' ')} >> >> /Contents ${10+i*2} 0 R >>`,`<< /Length ${s.length} >>\nstream\n${s}\nendstream`)});
  let s='%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';const pos=ob.map((o,i)=>{const p=s.length;s+=`${i+1} 0 obj\n${o}\nendobj\n`;return p}),x=s.length;
  s+=`xref\n0 ${ob.length+1}\n0000000000 65535 f \n${pos.map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size ${ob.length+1} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  const b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return b}

const PC={O:'#87955a',o:'#66733c',B:'#1276c4',R:'#bd3f3f',T:'#60594e',M:'#6b6457',Z:'#ebeee2',L:'#bfbfbf',V:'#9dab6d'};
function pdfRendiconto(P){
  const D=Pdf(false),Q=quadro(P),X0=40,X1=D.W-40,XM=(X0+X1)/2,FY=D.H-46;let y=62;
  const soldi=(xe_,xn,yy,v,o)=>{D.t(xe_,yy,'€',o);D.t(xn,yy,v?(v<0?'-':'')+n2(v):'-',{...o,a:'r'})};
  D.nuova();D.t(X0+8,y,P.tit,{f:'s',z:26,c:PC.T,max:X1-X0-16});y+=16;D.l(X0,y,X1,y);
  y+=25;D.t(X0+8,y,'Saldo'+(Q.al?' al '+itd(Q.al):''),{f:'sb',z:16,c:PC.O});
  const cs=Q.saldo<0?PC.R:PC.B;y+=21;D.t(X0+8,y,'SALDO EFFETTIVO',{f:'b',z:9.5,c:cs});D.t(X0+150,y,'(effettivo meno spese)',{z:9.5});D.t(X1-8,y,eur(Q.saldo),{f:'b',z:12,c:cs,a:'r'});
  y+=16;const y0=y;D.l(X0,y,X1,y);y+=23;D.t(X0+8,y,'Conti',{f:'sb',z:16,c:PC.O});D.t(XM+12,y,P.k==='m'?'Spese mensili':'Spese',{f:'sb',z:16,c:PC.O});
  const sx=[...Q.spesa.map(o=>[o.a.name,o.v,o.v<0?PC.R:PC.o]),...(Q.risp.length?[['Risparmi',Q.risparmi,Q.risparmi<0?PC.R:PC.B]]:[]),...Q.risp.map((o,i)=>[o.a.name,o.v,o.v<0?PC.R:PC.o,!i]),['Totale',Q.saldo+Q.risparmi,'#2f2b20',true]],
    dx=[['Budget',Q.saldo+Q.tot,PC.o],['EFFETTIVE',Q.tot,PC.R],...(Q.entrate?[['Entrate',Q.entrate,PC.o,true],...(P.st?[]:[['Entrate meno spese',Q.entrate-Q.tot,Q.entrate<Q.tot?PC.R:PC.B]])]:[]),...(Q.uscite.length?[['Usciti dai conti',null],...Q.uscite.map(o=>[o.a.name,o.usc,PC.R])]:[])];
  y+=20;const col=(l,xa,xe_,xn)=>l.forEach(([t,v,c,ln],i)=>{const yy=y+i*15.5;if(ln)D.l(xa,yy-10.8,xn,yy-10.8);D.t(xa,yy,t,{f:c?'b':'i',z:9.5,c:c||PC.M,max:xe_-xa-6});if(c)soldi(xe_,xn,yy,v,{f:'b',z:9.5,c})});
  col(sx,X0+8,XM-100,XM-14);col(dx,XM+12,X1-94,X1-8);y+=Math.max(sx.length,dx.length)*15.5-4;D.l(XM,y0,XM,y);D.l(X0,y,X1,y);
  if(Q.tot){const h=214,f=fette(Q.R),g=geoTorta(f,X1-X0,h,78,20,12),yy=y+6;
    for(const s of f)D.l(X0+g.cx+g.r*Math.cos(s.m),yy+g.cy+g.r*Math.sin(s.m),X0+s.x-s.lato*3,yy+s.y,PC.L,.5);
    for(const s of f)D.fetta(X0+g.cx,yy+g.cy,g.r,s.a0,s.a1,s.c);
    for(const s of f)s.rg.forEach((t,i)=>D.t(X0+s.x,yy+s.y-s.h/2+12*i+9.3,t,{z:9.5,a:s.lato>0?'l':'r'}));y+=h+10}
  const pagina=()=>{D.nuova();y=52},spazio=h=>{if(y+h>FY){pagina();return true}return false};
  if(P.k==='a'){const a=P.from.slice(0,4),M=MESI.map((_,i)=>spent(a+'-'+pad(i+1))),mx=Math.max(...M);
    if(mx){spazio(150);y+=22;D.t(X0+8,y,'Spese per mese',{f:'sb',z:16,c:PC.O});const w=(X1-X0-16)/12,b=y+104;M.forEach((v,i)=>{const h=v/mx*78,x=X0+8+w*i;if(v){D.r(x+w/2-8,b-h,16,h,PC.V);D.t(x+w/2,b-h-3,num(Math.round(v/100)),{z:7.5,c:PC.M,a:'c'})}D.t(x+w/2,b+11,MESI[i].slice(0,3),{z:8,c:PC.M,a:'c'})});D.l(X0+8,b,X1-8,b);y=b+18}}
  // Riepilogo per categoria
  const testa=()=>{D.t(X0+8,y,'Categoria',{f:'s',z:10.5});D.t(X1-134,y,'%',{f:'s',z:10.5,a:'r'});D.t(X1-8,y,'Costo effettivo',{f:'s',z:10.5,a:'r'});y+=6;D.l(X0,y,X1,y)};
  const R=Q.R.filter(o=>o.tot);
  if(R.length){spazio(60+Math.min(300,15.5*(1+R[0].voci.length)));y+=28;D.t(X0+8,y,'Riepilogo budget',{f:'s',z:20,c:PC.T});y+=22;testa();let i=0;
    const riga=(t,v,pc,o,q)=>{if(spazio(15.5)){y+=12;testa()}if(i++%2===0)D.r(X0,y,X1-X0,15.5,PC.Z);if(q)D.r(X0+8,y+4,7.5,7.5,q,'#a7a493');D.t(X0+(q?21:33),y+11,t,{z:9.5,...o,max:300});if(pc)D.t(X1-134,y+11,pc,{z:9.5,a:'r',...o});soldi(X1-94,X1-8,y+11,v,{z:9.5,...o});y+=15.5};
    for(const o of R){const h=15.5*(1+o.voci.length);if(y+(h<300?h:31)>FY){pagina();y+=12;testa()}riga(o.c.name,o.tot,(o.tot/Q.tot*100).toLocaleString('it-IT',{minimumFractionDigits:1,maximumFractionDigits:1})+'%',{f:'b'},o.c.color);for(const x of o.voci)riga(x.s.name,x.amt,'',{})}
    spazio(20);D.l(X0,y,X1,y,PC.V,.9);D.t(X0+8,y+13,'Totale complessivo',{f:'b',z:9.5,c:PC.o});soldi(X1-94,X1-8,y+13,Q.tot,{f:'b',z:9.5,c:PC.o});y+=19;D.l(X0,y,X1,y,PC.V,.9);
    if(P.st){y+=14;spazio(10);D.t(X0+8,y,'Comprende i '+senzaData()+', che non hanno una data.',{f:'i',z:8.5,c:PC.M})}}
  // Elenco dei movimenti
  const L=S.tx.filter(x=>nel(x,P)).sort((a,b)=>a.d.localeCompare(b.d)||(a.at||0)-(b.at||0)),vecchi=P.st?S.storico.items.reduce((t,i)=>t+i.amt,0):0;
  if(L.length){const C=[X0+8,X0+66,X0+252,X0+352,X1-72,X1-8],tm=()=>{['Data','Descrizione','Categoria','Conto'].forEach((t,i)=>D.t(C[i],y,t,{f:'s',z:10.5}));D.t(C[5],y,'Importo',{f:'s',z:10.5,a:'r'});y+=6;D.l(X0,y,X1,y)};
    if(y+150>FY)pagina();else y+=6;y+=28;D.t(X0+8,y,'Movimenti',{f:'s',z:20,c:PC.T});y+=22;tm();
    L.forEach((x,i)=>{const o=x.k==='S'?voce(x.v):null,nd=o?o.v.name:x.k==='E'?'Entrata':'Trasferimento',d1=D.acapo(x.desc||nd,'n',9,176,3),ds=d1.length?d1:[nd],nt=x.note?D.acapo(x.note,'i',8,176,6):[],ct=D.acapo(acc(x.acc)+(x.k==='T'?' › '+acc(x.to):''),'n',9,80,3),h=Math.max(ds.length*11+nt.length*10,ct.length*11)+5;
      if(spazio(h)){y+=12;tm()}
      if(i%2===0)D.r(X0,y,X1-X0,h,PC.Z);
      if(o)D.r(C[2]-5,y,96,h,o.c.color);
      D.t(C[0],y+11,itd(x.d),{});ds.forEach((t,j)=>D.t(C[1],y+11+j*11,t,{}));nt.forEach((t,j)=>D.t(C[1],y+11+ds.length*11+j*10-.5,t,{f:'i',z:8,c:PC.M}));
      D.t(C[2],y+11,o?o.c.name:x.k==='E'?'Entrata':'Trasferimento',{c:o?suCol(o.c.color):PC.M,max:88});ct.forEach((t,j)=>D.t(C[3],y+11+j*11,t,{c:PC.M}));
      soldi(C[4],C[5],y+11,x.amt,{c:x.k==='E'?PC.o:x.k==='T'?PC.M:'#2f2b20'});y+=h});
    if(vecchi){if(spazio(16)){y+=12;tm()}D.t(C[1],y+11,'Dai '+senzaData()+', senza data',{f:'i',c:PC.M});soldi(C[4],C[5],y+11,vecchi,{});y+=16}
    D.l(X0,y,X1,y)}
  D.pie(P.tit+', esportato il '+itd(today()));return D}

function pdfPresenze(y){
  const D=Pdf(true),X0=40,X1=D.W-40,H=hol(y),col=k=>k==='L'&&!S.cal.col.L?null:tinta(k),su=k=>S.cal.col[k]?{c:suCol(tinta(k))}:{},EX=['Ore','Busta','Diff.','Ferie','Perm.','Mal.'],we=34,w0=62,wd=(X1-X0-w0-we*6)/31,h=20.5,ty=54;
  D.nuova();D.t(X0+8,ty,'Presenze '+y,{f:'s',z:26,c:PC.T});D.l(X0,ty+15,X1,ty+15);let yy=ty+30;
  const cel_=(x,Y,w,t,bg,o={})=>{D.r(x,Y,w,h,bg||null,PC.L);if(t!==''&&t!=null)D.t(x+w/2,Y+h/2+3,typeof t==='number'?num(t):t,{z:8.5,a:'c',...o})},xd=d=>X0+w0+wd*(d-1),xx=i=>X0+w0+wd*31+we*i;
  for(let d=1;d<=31;d++)cel_(xd(d),yy,wd,d,d<11?'#c5d9f1':d<21?'#b5ebc7':'#ffc9c9');EX.forEach((t,i)=>cel_(xx(i),yy,we,t,null,{f:'s',z:9.5}));yy+=h;
  for(let m=0;m<12;m++){const mk=y+'-'+pad(m+1),n=giorni(mk),s=sumDays(k=>k.startsWith(mk)),p=S.pay[mk],df=p?.ore!=null?Math.round((s.w-p.ore)*100)/100:null;
    cel_(X0,yy,w0,MESI[m],'#ffc5c5');for(let d=1;d<=n;d++){const x=cella(mk+'-'+pad(d));cel_(xd(d),yy,wd,x.v,col(x.c||'L'),su(x.c||'L'));if(x.n)D.r(xd(d)+wd-3,yy+.4,2.6,2.6,PC.R)}if(n<31)D.barre(xd(n+1),yy,wd*(31-n),h,'#fbfaf6','#cfcabb',PC.L);
    [s.w,p?.ore??'',df===null?'':(df>0?'+':'')+num(df),s.dF||'',s.P||'',s.dM||''].forEach((v,i)=>cel_(xx(i),yy,we,v,null,i===0?{f:'b'}:i===2&&df?{c:PC.R}:{}));yy+=h}
  const a=sumDays(k=>k.startsWith(y+'-')),P=Object.keys(S.pay).filter(k=>k.startsWith(y+'-')).sort(),sp=k=>P.reduce((t,m)=>t+(S.pay[m][k]||0),0);
  D.l(X0,yy+1.5,X1,yy+1.5,PC.V,.8);D.t(X0+8,yy+14,'Totale '+y,{f:'b',z:9.5,c:PC.o});[a.w,sp('ore')||'','',a.dF||'',a.P||'',a.dM||''].forEach((v,i)=>v!==''&&D.t(xx(i)+we/2,yy+14,num(v),{f:'b',z:9,c:PC.o,a:'c'}));yy+=34;
  let x=X0+8;for(const[k,t]of[['F','ferie'],['P','permesso'],['M','malattia'],['X','straordinario'],...(S.cal.riposo.length?[['do','riposo']]:[]),...(S.cal.fest?[['H','festivo']]:[])]){D.r(x,yy-10,16,13,col(k),PC.L);if('FPM'.includes(k))D.t(x+8,yy,k,{z:8.5,a:'c',...su(k)});D.t(x+21,yy,t,{z:9});x+=34+D.lar(t,'n',9)}
  D.t(X1,yy,'Ferie e malattia in giorni, permessi in ore.'+(a.X?' Straordinari: '+num(a.X)+' ore.':''),{z:8.5,c:PC.M,a:'r'});
  const FY=D.H-44,note=Object.keys(S.days).filter(k=>k.startsWith(y+'-')&&S.days[k].n).sort().map(k=>[itd(k),S.days[k].n]).concat(P.filter(m=>S.pay[m].n).map(m=>[m.endsWith('-13')?'Tredicesima':'Busta '+MESI[m.slice(5)-1].toLowerCase(),S.pay[m].n]));
  // Seconda pagina: buste paga e note
  if(P.length||note.length){const XM=P.length?X0+350:X0;D.nuova();D.t(X0+8,ty,(P.length?'Buste paga':'Note')+' '+y,{f:'s',z:26,c:PC.T});D.l(X0,ty+15,X1,ty+15);
    if(P.length){let q=ty+40;const C=[X0+8,X0+170,X0+250,X0+326];['Mese','Netto','Lordo','TFR'].forEach((t,i)=>D.t(C[i],q,t,{f:'s',z:10.5,a:i?'r':'l'}));q+=6;D.l(X0,q,X0+334,q);
      P.forEach((m,i)=>{if(i%2===0)D.r(X0,q,334,17,PC.Z);D.t(C[0],q+12,m.endsWith('-13')?'Tredicesima':MESI[m.slice(5)-1],{z:9.5});['netto','lordo','tfr'].forEach((k,j)=>S.pay[m][k]!=null&&D.t(C[j+1],q+12,n2(S.pay[m][k]),{z:9.5,a:'r'}));q+=17});
      D.l(X0,q+1,X0+334,q+1,PC.V,.9);D.t(C[0],q+15,'Totale',{f:'b',z:9.5,c:PC.o});['netto','lordo','tfr'].forEach((k,j)=>D.t(C[j+1],q+15,n2(sp(k)),{f:'b',z:9.5,c:PC.o,a:'r'}))}
    if(note.length){let q=ty+40;if(P.length){D.t(XM+8,q,'Note',{f:'sb',z:16,c:PC.O});q+=20}
      for(const[d,t]of note){const r=D.acapo(t,'n',9,X1-XM-110,6);if(q+r.length*12>FY){D.nuova();q=60}D.t(XM+8,q,d,{c:PC.M});r.forEach((s,i)=>D.t(XM+100,q+i*12,s,{}));q+=r.length*12+4}}}
  D.pie('Presenze '+y+', esportato il '+itd(today()));return D}

/* ==================== Esporta: sceglie contenuto, periodo e formato ==================== */
// Restituisce il nome del file, oppure null se chi usa il programma ha rinunciato a salvarlo
async function esporta(tipo,cosa,per){
  const P=cosa==='p'?null:cosa==='t'||per==='t'?periodo('t'):per[0]==='a'?periodo('a',per.slice(2)+'-01'):periodo('m',per.slice(2)),
    Y=cosa==='r'?[]:cosa==='t'||per==='tutti'?(anni().length?anni():[year]).reverse():[+per],
    nome=cosa==='t'?'Rendiconto completo '+today():cosa==='p'?'Presenze '+(Y.length>1?Y.at(-1)+'-'+Y[0]:Y[0]):'Rendiconto '+(P.k==='m'?mname(per.slice(2)).toLowerCase():P.k==='a'?per.slice(2):P.nome.toLowerCase());
  if(tipo==='xlsx'){const C=Cartella();if(P)xlsRendiconto(C,P);Y.forEach(y=>xlsPresenze(C,y));return scarica(nome+'.xlsx',C.file(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
  return scarica(nome+'.pdf',filePdf([...(P?[pdfRendiconto(P)]:[]),...Y.map(pdfPresenze)],nome),'application/pdf')}
