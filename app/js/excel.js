'use strict';
/* ==================== Esportazione in Excel ====================
   Un file .xlsx è uno zip che contiene pagine XML: qui si scrivono direttamente, senza librerie esterne. */
const CN=c=>{let s='';while(c>0){const r=(c-1)%26;s=String.fromCharCode(65+r)+s;c=(c-1-r)/26}return s}; // 1 → A, 27 → AA
const xe=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/_x([0-9A-Fa-f]{4})_/g,'_x005F_x$1_').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',NSM='http://schemas.openxmlformats.org/spreadsheetml/2006/main',NSR='http://schemas.openxmlformats.org/officeDocument/2006/relationships',NSA='http://schemas.openxmlformats.org/drawingml/2006/main',NSC='http://schemas.openxmlformats.org/drawingml/2006/chart',NSP='http://schemas.openxmlformats.org/package/2006/';
const CRC=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function zip(file){
  const E=new TextEncoder(),out=[],dir=[],D=new Date(),ora=D.getHours()<<11|D.getMinutes()<<5|D.getSeconds()>>1,data=(D.getFullYear()-1980)<<9|(D.getMonth()+1)<<5|D.getDate();let pos=0;
  const n=(...v)=>{const a=[];for(const[x,b]of v)for(let i=0;i<b;i++)a.push(Math.floor(x/2**(8*i))%256);return Uint8Array.from(a)},add=b=>{out.push(b);pos+=b.length};
  for(const[nome,testo]of file){
    const N=E.encode(nome),B=E.encode(testo);let c=0xFFFFFFFF;for(let i=0;i<B.length;i++)c=CRC[(c^B[i])&255]^c>>>8;c=(c^0xFFFFFFFF)>>>0;
    const com=[[20,2],[0,2],[0,2],[ora,2],[data,2],[c,4],[B.length,4],[B.length,4],[N.length,2],[0,2]];
    dir.push([n([0x02014b50,4],[20,2],...com,[0,2],[0,2],[0,2],[0,4],[pos,4]),N]);
    add(n([0x04034b50,4],...com));add(N);add(B)}
  const inizio=pos;for(const[a,b]of dir){add(a);add(b)}
  add(n([0x06054b50,4],[0,2],[0,2],[dir.length,2],[dir.length,2],[pos-inizio,4],[inizio,4],[0,2]));
  const r=new Uint8Array(pos);let i=0;for(const b of out){r.set(b,i);i+=b.length}return r}

function Cartella(){
  const fonts=[],fills=['<fill><patternFill patternType="none"/></fill>','<fill><patternFill patternType="gray125"/></fill>'],bordi=[],nfs=[],xfs=[],mem={},ss=[],si=new Map(),fogli=[];let nss=0;
  const idx=(a,x)=>{const i=a.indexOf(x);return i<0?a.push(x)-1:i},lato=(n,c,s)=>c?`<${n} style="${s||'thin'}"><color rgb="FF${c}"/></${n}>`:`<${n}/>`;
  // Stile: f carattere, sz, b, i, c colore, bg sfondo, pt barre oblique di quel colore, nf formato, h/v/in/w allineamento, bt/bb/bl/br bordi
  function st(o={}){
    const k=JSON.stringify(o);if(k in mem)return mem[k];
    const f=idx(fonts,`<font>${o.b?'<b/>':''}${o.i?'<i/>':''}<sz val="${o.sz||10}"/><color rgb="FF${o.c||'2F2B20'}"/><name val="${o.f||'Franklin Gothic Book'}"/><family val="${o.f?1:2}"/></font>`),
      l=o.pt?idx(fills,`<fill><patternFill patternType="lightUp"><fgColor rgb="FF${o.pt}"/><bgColor rgb="FF${o.bg}"/></patternFill></fill>`):o.bg?idx(fills,`<fill><patternFill patternType="solid"><fgColor rgb="FF${o.bg}"/><bgColor indexed="64"/></patternFill></fill>`):0,
      b=idx(bordi,`<border>${lato('left',o.bl)}${lato('right',o.br)}${lato('top',o.bt,o.dop?'double':'')}${lato('bottom',o.bb)}<diagonal/></border>`),n=o.nf?164+idx(nfs,o.nf):0,
      al=o.h||o.v||o.in||o.w?`<alignment${o.h?` horizontal="${o.h}"`:''}${o.v?` vertical="${o.v}"`:''}${o.w?' wrapText="1"':''}${o.in?` indent="${o.in}"`:''}/>`:'';
    xfs.push(`<xf numFmtId="${n}" fontId="${f}" fillId="${l}" borderId="${b}" xfId="0"${n?' applyNumberFormat="1"':''} applyFont="1"${l?' applyFill="1"':''} applyBorder="1"${al?` applyAlignment="1">${al}</xf>`:'/>'}`);
    return mem[k]=xfs.length-1}
  st({});
  const testo=t=>{nss++;if(!si.has(t)){si.set(t,ss.length);ss.push(t)}return si.get(t)};
  const cel=(r,c,[v,s])=>{const a=`<c r="${CN(c)}${r}" s="${st(s)}"`;if(v==null||v==='')return a+'/>';if(typeof v==='object')return a+(typeof v.v==='string'?' t="str"':'')+`><f>${xe(v.f)}</f><v>${xe(v.v)}</v></c>`;return typeof v==='number'?a+`><v>${v}</v></c>`:a+` t="s"><v>${testo(v)}</v></c>`};
  // Foglio: set(riga, colonna, valore o {f:formula,v:risultato}, stile)
  function foglio(nome,o={}){const R=new Map(),F={nome,o,R,alt:{},largh:[],barre:'',pulsanti:[],torta:null,filtro:'',blocca:null,ripeti:''};F.set=(r,c,v,s)=>{if(!R.has(r))R.set(r,new Map());R.get(r).set(c,[v,s||{}])};fogli.push(F);return F}
  const X14='http://schemas.microsoft.com/office/spreadsheetml/2009/9/main';
  function xmlFoglio(F,i){
    const id=`{9E1D629C-C9E4-46EE-955B-${String(i).padStart(12,'0')}}`,b=F.blocca,A=b?CN(b[1]+1)+(b[0]+1):'',lato=b?(b[1]?'bottomRight':'bottomLeft'):'';
    const righe=[...F.R.keys(),...Object.keys(F.alt).map(Number)].filter((r,j,a)=>a.indexOf(r)===j).sort((a,b)=>a-b);
    return XH+`<worksheet xmlns="${NSM}" xmlns:r="${NSR}"><sheetPr><tabColor rgb="FF${F.o.tab||'9DAB6D'}"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0"${i===1?' tabSelected="1"':''} zoomScale="90" zoomScaleNormal="90" workbookViewId="0">${b?`<pane${b[1]?` xSplit="${b[1]}"`:''} ySplit="${b[0]}" topLeftCell="${A}" activePane="${lato}" state="frozen"/><selection pane="${lato}" activeCell="${A}" sqref="${A}"/>`:''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="${F.o.riga||16.5}" customHeight="1"/><cols>${F.largh.map((w,j)=>`<col min="${j+1}" max="${j+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${righe.map(r=>`<row r="${r}"${F.alt[r]?` ht="${F.alt[r]}" customHeight="1"`:''}>${[...(F.R.get(r)||[])].sort((a,b)=>a[0]-b[0]).map(([c,x])=>cel(r,c,x)).join('')}</row>`).join('')}</sheetData>${F.filtro?`<autoFilter ref="${F.filtro}"/>`:''}${F.barre?`<conditionalFormatting sqref="${F.barre}"><cfRule type="dataBar" priority="1"><dataBar showValue="0"><cfvo type="num" val="0"/><cfvo type="max"/><color rgb="FF9DAB6D"/></dataBar><extLst><ext xmlns:x14="${X14}" uri="{B025F937-C7B1-47D3-B67F-A62EFF666E3E}"><x14:id>${id}</x14:id></ext></extLst></cfRule></conditionalFormatting>`:''}<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${F.o.land?'landscape':'portrait'}" fitToHeight="${F.o.una?1:0}"/><headerFooter><oddFooter>&amp;L&amp;9&amp;A&amp;R&amp;9Pagina &amp;P di &amp;N</oddFooter></headerFooter>${F.pulsanti.length||F.torta?'<drawing r:id="rId1"/>':''}${F.barre?`<extLst><ext xmlns:x14="${X14}" uri="{78C0D931-6437-407d-A8EE-F0AAD7539E65}"><x14:conditionalFormattings><x14:conditionalFormatting xmlns:xm="http://schemas.microsoft.com/office/excel/2006/main"><x14:cfRule type="dataBar" id="${id}"><x14:dataBar minLength="0" maxLength="100" gradient="0"><x14:cfvo type="num"><xm:f>0</xm:f></x14:cfvo><x14:cfvo type="autoMax"/><x14:negativeFillColor rgb="FFFF0000"/><x14:axisColor rgb="FF000000"/></x14:dataBar></x14:cfRule><xm:sqref>${F.barre}</xm:sqref></x14:conditionalFormatting></x14:conditionalFormattings></ext></extLst>`:''}</worksheet>`}
  // Pulsanti che portano da un foglio all'altro e grafico a torta
  function xmlDisegno(F,g){
    const p=(n,[c,cx,r,ry])=>`<xdr:${n}><xdr:col>${c}</xdr:col><xdr:colOff>${cx}</xdr:colOff><xdr:row>${r}</xdr:row><xdr:rowOff>${ry}</xdr:rowOff></xdr:${n}>`,rel=(i,t,u)=>`<Relationship Id="rId${i}" Type="${NSR}/${t}" Target="${u}"/>`,col=c=>`<a:solidFill><a:srgbClr val="${c}"/></a:solidFill>`,X=([c,cx])=>F.largh.slice(0,c).reduce((t,w)=>t+Math.trunc(w*7+5)*9525,cx);let k=0,R='',x='';
    for(const q of F.pulsanti){k++;R+=rel(k,'hyperlink',`#'${q.va}'!A1`);x+=`<xdr:twoCellAnchor>${p('from',q.da)}${p('to',q.a)}<xdr:sp macro="" textlink=""><xdr:nvSpPr><xdr:cNvPr id="${k+1}" name="${xe(q.t)}"><a:hlinkClick xmlns:r="${NSR}" r:id="rId${k}"/></xdr:cNvPr><xdr:cNvSpPr/></xdr:nvSpPr><xdr:spPr><a:xfrm><a:off x="${X(q.da)}" y="${q.da[3]}"/><a:ext cx="${X(q.a)-X(q.da)}" cy="${q.a[3]-q.da[3]}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${col('D8DDC5')}<a:ln w="9525">${col('C4CDA7')}</a:ln><a:effectLst><a:outerShdw blurRad="12700" algn="tl" rotWithShape="0"><a:prstClr val="black"><a:alpha val="18000"/></a:prstClr></a:outerShdw></a:effectLst></xdr:spPr><xdr:txBody><a:bodyPr vertOverflow="clip" horzOverflow="clip" rtlCol="0" anchor="ctr"/><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:r><a:rPr lang="it-IT" sz="1100">${col('60594E')}<a:latin typeface="+mn-lt"/></a:rPr><a:t>${xe(q.t)}</a:t></a:r></a:p></xdr:txBody></xdr:sp><xdr:clientData fPrintsWithSheet="0"/></xdr:twoCellAnchor>`}
    if(F.torta){k++;R+=rel(k,'chart',`../charts/chart${g}.xml`);x+=`<xdr:twoCellAnchor>${p('from',F.torta.da)}${p('to',F.torta.a)}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${k+1}" name="Panoramica del budget" descr="Grafico a torta delle spese per categoria"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${NSC}"><c:chart xmlns:c="${NSC}" xmlns:r="${NSR}" r:id="rId${k}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`}
    return[XH+`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="${NSA}">${x}</xdr:wsDr>`,XH+`<Relationships xmlns="${NSP}relationships">${R}</Relationships>`]}
  function xmlTorta({cat,val,nomi,valori,colori}){
    const n=nomi.length,pt=(l)=>`<c:ptCount val="${n}"/>${l.map((v,i)=>`<c:pt idx="${i}"><c:v>${xe(v)}</c:v></c:pt>`).join('')}`;
    return XH+`<c:chartSpace xmlns:c="${NSC}" xmlns:a="${NSA}" xmlns:r="${NSR}"><c:lang val="it-IT"/><c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="1"/><c:plotArea><c:layout><c:manualLayout><c:layoutTarget val="inner"/><c:xMode val="edge"/><c:yMode val="edge"/><c:x val="0.29"/><c:y val="0.16"/><c:w val="0.42"/><c:h val="0.68"/></c:manualLayout></c:layout><c:pieChart><c:varyColors val="1"/><c:ser><c:idx val="0"/><c:order val="0"/>${colori.map((c,i)=>`<c:dPt><c:idx val="${i}"/><c:bubble3D val="0"/><c:spPr><a:solidFill><a:srgbClr val="${c}"/></a:solidFill><a:ln w="12700"><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill></a:ln></c:spPr></c:dPt>`).join('')}<c:dLbls>${valori.map((v,i)=>v/valori.reduce((a,b)=>a+b,0)<.02?`<c:dLbl><c:idx val="${i}"/><c:delete val="1"/></c:dLbl>`:'').join('')}<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr><c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1000"/></a:pPr><a:endParaRPr lang="it-IT"/></a:p></c:txPr><c:dLblPos val="outEnd"/><c:showLegendKey val="0"/><c:showVal val="0"/><c:showCatName val="1"/><c:showSerName val="0"/><c:showPercent val="1"/><c:showBubbleSize val="0"/><c:separator>\n</c:separator><c:showLeaderLines val="1"/></c:dLbls><c:cat><c:strRef><c:f>${xe(cat)}</c:f><c:strCache>${pt(nomi)}</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>${xe(val)}</c:f><c:numCache><c:formatCode>General</c:formatCode>${pt(valori)}</c:numCache></c:numRef></c:val></c:ser><c:firstSliceAng val="${n>3?295:0}"/></c:pieChart></c:plotArea><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr></c:chartSpace>`}
  // Tema con i colori e i caratteri del rendiconto: valgono anche per i grafici che aggiungerai
  const tema=()=>{const c=(n,v)=>`<a:${n}><a:srgbClr val="${v}"/></a:${n}>`,f='<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>',t=(n,v)=>`<a:${n}><a:latin typeface="${v}"/><a:ea typeface=""/><a:cs typeface=""/></a:${n}>`;return XH+`<a:theme xmlns:a="${NSA}" name="Rendiconto"><a:themeElements><a:clrScheme name="Rendiconto">${c('dk1','2F2B20')}${c('lt1','FFFFFF')}${c('dk2','60594E')}${c('lt2','F7F6E4')}${c('accent1','9DAB6D')}${c('accent2','9CBEBD')}${c('accent3','D2CB6C')}${c('accent4','95A39D')}${c('accent5','C89F5D')}${c('accent6','B1A089')}${c('hlink','D25814')}${c('folHlink','849A0A')}</a:clrScheme><a:fontScheme name="Rendiconto">${t('majorFont','Cambria')}${t('minorFont','Franklin Gothic Book')}</a:fontScheme><a:fmtScheme name="Rendiconto"><a:fillStyleLst>${f+f+f}</a:fillStyleLst><a:lnStyleLst>${[6350,12700,19050].map(w=>`<a:ln w="${w}">${f}</a:ln>`).join('')}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${f+f+f}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`};
  function file(){
    const T='application/vnd.openxmlformats-officedocument.',ov=[],out=[],rel=[],q=n=>"'"+n.replace(/'/g,"''")+"'",nomi=[];let g=0;
    const add=(p,x,t)=>{out.push([p,x]);if(t)ov.push(`<Override PartName="/${p}" ContentType="${t}"/>`)};
    fogli.forEach((F,j)=>{const i=j+1;
      add(`xl/worksheets/sheet${i}.xml`,xmlFoglio(F,i),T+'spreadsheetml.worksheet+xml');rel.push(`<Relationship Id="rId${i}" Type="${NSR}/worksheet" Target="worksheets/sheet${i}.xml"/>`);
      if(F.filtro)nomi.push(`<definedName name="_xlnm._FilterDatabase" localSheetId="${j}" hidden="1">${xe(q(F.nome))}!${F.filtro.replace(/([A-Z]+)(\d+)/g,'$$$1$$$2')}</definedName>`);
      if(F.ripeti)nomi.push(`<definedName name="_xlnm.Print_Titles" localSheetId="${j}">${xe(q(F.nome))}!${F.ripeti}</definedName>`);
      if(F.pulsanti.length||F.torta){if(F.torta)g++;const[d,r]=xmlDisegno(F,g);
        add(`xl/worksheets/_rels/sheet${i}.xml.rels`,XH+`<Relationships xmlns="${NSP}relationships"><Relationship Id="rId1" Type="${NSR}/drawing" Target="../drawings/drawing${i}.xml"/></Relationships>`);
        add(`xl/drawings/drawing${i}.xml`,d,T+'drawing+xml');add(`xl/drawings/_rels/drawing${i}.xml.rels`,r);
        if(F.torta)add(`xl/charts/chart${g}.xml`,xmlTorta(F.torta),T+'drawingml.chart+xml')}});
    const m=fogli.length,ord=nomi.sort((a,b)=>a.localeCompare(b));
    add('xl/theme/theme1.xml',tema(),T+'theme+xml');
    add('xl/styles.xml',XH+`<styleSheet xmlns="${NSM}">${nfs.length?`<numFmts count="${nfs.length}">${nfs.map((f,i)=>`<numFmt numFmtId="${164+i}" formatCode="${xe(f)}"/>`).join('')}</numFmts>`:''}<fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="${bordi.length}">${bordi.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><dxfs count="0"/><tableStyles count="0" defaultTableStyle="TableStyleMedium9" defaultPivotStyle="PivotStyleLight16"/></styleSheet>`,T+'spreadsheetml.styles+xml');
    add('xl/sharedStrings.xml',XH+`<sst xmlns="${NSM}" count="${nss}" uniqueCount="${ss.length}">${ss.map(t=>`<si><t${/^\s|\s$|\n/.test(t)?' xml:space="preserve"':''}>${xe(t)}</t></si>`).join('')}</sst>`,T+'spreadsheetml.sharedStrings+xml');
    add('xl/workbook.xml',XH+`<workbook xmlns="${NSM}" xmlns:r="${NSR}"><workbookPr defaultThemeVersion="124226"/><bookViews><workbookView xWindow="240" yWindow="15" windowWidth="24000" windowHeight="12000"/></bookViews><sheets>${fogli.map((F,i)=>`<sheet name="${xe(F.nome)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets>${ord.length?`<definedNames>${ord.join('')}</definedNames>`:''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,T+'spreadsheetml.sheet.main+xml');
    add('xl/_rels/workbook.xml.rels',XH+`<Relationships xmlns="${NSP}relationships">${rel.join('')}<Relationship Id="rId${m+1}" Type="${NSR}/theme" Target="theme/theme1.xml"/><Relationship Id="rId${m+2}" Type="${NSR}/styles" Target="styles.xml"/><Relationship Id="rId${m+3}" Type="${NSR}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`);
    const adesso=new Date().toISOString().slice(0,19)+'Z';
    add('docProps/core.xml',XH+`<cp:coreProperties xmlns:cp="${NSP}metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Rendiconto</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${adesso}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${adesso}</dcterms:modified></cp:coreProperties>`,'application/vnd.openxmlformats-package.core-properties+xml');
    add('docProps/app.xml',XH+`<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Excel</Application></Properties>`,T+'extended-properties+xml');
    add('_rels/.rels',XH+`<Relationships xmlns="${NSP}relationships"><Relationship Id="rId1" Type="${NSR}/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="${NSP}relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="${NSR}/extended-properties" Target="docProps/app.xml"/></Relationships>`);
    return zip([['[Content_Types].xml',XH+`<Types xmlns="${NSP}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${ov.join('')}</Types>`],...out])}
  return{foglio,file}}

/* ---- Contenuto dei fogli ---- */
const XC={O:'9DAB6D',B:'29A3FF',R:'E96969',L:'BFBFBF',T:'60594E',Z:'EBEEE2'};
const EUR='_-"€"\\ * #,##0.00_-;\\-"€"\\ * #,##0.00_-;_-"€"\\ * "-"??_-;_-@_-';
const seriale=d=>Math.round((Date.UTC(+d.slice(0,4),d.slice(5,7)-1,+d.slice(8))-Date.UTC(1899,11,30))/864e5);
const esa=c=>c.slice(1).toUpperCase();
const xTitolo=(F,t,da,a,in_=0)=>{for(let c=da;c<=a;c++)F.set(1,c,c===da?t:null,{f:'Cambria',sz:30,c:XC.T,h:'left',v:'center',bb:XC.L,...(in_?{in:in_}:{})})};
function xlsRendiconto(C,P){
  const Q=quadro(P),{O,B,R,L,T,Z}=XC,F=C.foglio('Budget mensile',{tab:O,land:1,una:1,riga:15}),V=C.foglio('Spese mensili',{tab:'D2CB6C',una:S.cats.flatMap(c=>c.subs).length<75}),M=C.foglio('Movimenti',{tab:'9CBEBD',land:1});
  // Movimenti: è l'elenco da cui gli altri fogli ricavano i totali
  const mv=[...(P.st?S.storico.items.map(i=>({d:'',k:'S',v:i.v,amt:i.amt,desc:'Dai '+senzaData()+', senza data'})):[]),...S.tx.filter(x=>nel(x,P)).sort((a,b)=>a.d.localeCompare(b.d)||(a.at||0)-(b.at||0))];
  M.largh=[2,12,14,24,24,15,20,20,36,44];M.alt={1:46.5,2:25.5};xTitolo(M,'Movimenti',2,10);
  ['Data','Tipo','Categoria','Voce','Importo','Conto','Verso','Descrizione','Nota'].forEach((t,i)=>M.set(2,i+2,t,{f:'Cambria',v:'center',bb:L,...(t==='Conto'?{h:'left',in:1}:{})}));
  mv.forEach((x,i)=>{const r=i+3,z={v:'center',...(i%2?{}:{bg:Z})},o=x.k==='S'?voce(x.v):null;
    M.set(r,2,x.d?seriale(x.d):null,{...z,h:'left',nf:'dd/mm/yyyy'});M.set(r,3,{S:'Spesa',E:'Entrata',T:'Trasferimento'}[x.k],z);
    M.set(r,4,o?o.c.name:null,o?{v:'center',bg:esa(o.c.color),c:esa(suCol(o.c.color))}:z);M.set(r,5,o?o.v.name:null,z);M.set(r,6,x.amt/100,{...z,nf:EUR});
    M.set(r,7,x.acc?acc(x.acc):null,{...z,h:'left',in:1});M.set(r,8,x.to?acc(x.to):null,z);M.set(r,9,x.desc||null,z);M.set(r,10,x.note||null,z)});
  M.filtro=`B2:J${Math.max(3,mv.length+2)}`;M.blocca=[2,0];M.ripeti='$1:$2';
  // Spese mensili: ogni voce somma i suoi movimenti
  const v=perVoce(P),voci=S.cats.flatMap(c=>c.subs.map(s=>({c,n:s.name,amt:v[s.id]||0}))),senza=Q.R.find(o=>!o.c.id);
  if(senza)voci.push({c:senza.c,n:senza.c.name,amt:senza.tot});
  V.largh=[2,28,25,17,44];V.alt={1:46.5,2:25.5};xTitolo(V,'Spese mensili',2,5);
  ['Descrizione','Categoria','Costo effettivo','Panoramica costo effettivo'].forEach((t,i)=>V.set(2,i+2,t,{f:'Cambria',v:'center',bb:L}));
  voci.forEach((o,i)=>{const r=i+3,z={v:'center',...(i%2?{}:{bg:Z})};V.set(r,2,o.n,z);V.set(r,3,o.c.name,{v:'center',bg:esa(o.c.color),c:esa(suCol(o.c.color))});
    V.set(r,4,{f:`SUMIFS(Movimenti!$F:$F,Movimenti!$C:$C,"Spesa",Movimenti!$D:$D,C${r},Movimenti!$E:$E,B${r})`,v:o.amt/100},{...z,nf:EUR});V.set(r,5,{f:'D'+r,v:o.amt/100},{...z,nf:EUR})});
  const vt=voci.length+3,vs={b:1,c:O,v:'center',bt:O,dop:1};V.alt[vt]=20;V.set(vt,2,'Totale',vs);V.set(vt,3,null,vs);V.set(vt,4,{f:`SUM(D3:D${vt-1})`,v:Q.tot/100},{...vs,nf:EUR});V.set(vt,5,null,vs);
  V.barre=`E3:E${vt-1}`;V.blocca=[2,0];V.ripeti='$1:$2';V.pulsanti.push({t:'Budget',va:'Budget mensile',da:[4,1450000,0,150000],a:[4,2650000,0,430000]});
  // Budget mensile: pagina sinistra
  F.largh=[2,26,17,3,26,17,3,3,34,17,9];F.alt={1:71.25,2:27.75,7:30};
  xTitolo(F,P.tit,2,6,1);xTitolo(F,'Riepilogo budget',9,11,1);
  const h={f:'Cambria',sz:18,b:1,c:O,h:'left',v:'center',in:1},sc=Q.saldo<0?R:B,n0=Q.spesa.length,nr=Q.risp.length,e=c=>({b:1,c,nf:EUR}),l=c=>({b:1,c,h:'left',in:1});
  F.set(2,2,'Saldo'+(Q.al?' al '+itd(Q.al):''),h);F.set(4,2,'SALDO EFFETTIVO',l(sc));F.set(4,5,'(effettivo meno spese)',{});F.set(4,6,{f:n0?`SUM(C8:C${7+n0})`:'0',v:Q.saldo/100},e(sc));
  F.set(7,2,'Conti',h);F.set(7,5,P.k==='m'?'Spese mensili':'Spese',h);
  const sx=[...Q.spesa.map(o=>[o.a.name,o.v/100,o.v<0?R:O]),...(nr?[['Risparmi',{f:`SUM(C${9+n0}:C${8+n0+nr})`,v:Q.risparmi/100},Q.risparmi<0?R:B]]:[]),...Q.risp.map((o,i)=>[o.a.name,o.v/100,o.v<0?R:O,!i]),['Totale',{f:nr?`F4+C${8+n0}`:'F4',v:(Q.saldo+Q.risparmi)/100},'2F2B20',true]];
  const dx=[['Budget',{f:'F4+F9',v:(Q.saldo+Q.tot)/100},O],['EFFETTIVE',{f:`'Spese mensili'!D${vt}`,v:Q.tot/100},R],...(Q.entrate?[['Entrate',{f:'SUMIFS(Movimenti!$F:$F,Movimenti!$C:$C,"Entrata")',v:Q.entrate/100},O,true],...(P.st?[]:[['Entrate meno spese',{f:'F10-F9',v:(Q.entrate-Q.tot)/100},Q.entrate<Q.tot?R:B]])]:[]),...(Q.uscite.length?[['Usciti dai conti',null,''],...Q.uscite.map(o=>[o.a.name,o.usc/100,R])]:[])];
  dx.forEach((o,i)=>{if(o[2]===R&&i>1&&typeof o[1]==='number')o[1]={f:`SUMIFS(Movimenti!$F:$F,Movimenti!$G:$G,E${8+i},Movimenti!$C:$C,"<>Entrata")`,v:o[1]}});
  const nn=Math.max(sx.length,dx.length),fine=7+nn;
  for(let i=0;i<nn;i++){const r=8+i,a=sx[i],b=dx[i];
    if(a){F.set(r,2,a[0],l(a[2]));F.set(r,3,a[1],e(a[2]))}
    if(b){F.set(r,5,b[0],b[2]?l(b[2]):{i:1,h:'left',in:1});F.set(r,6,b[1],b[2]?e(b[2]):{})}}
  // righe grigie di divisione
  const bordo=(r,c,b)=>{const x=F.R.get(r)?.get(c)||[null,{}];F.set(r,c,x[0],{...x[1],...b})};
  for(let c=2;c<=6;c++){bordo(7,c,{bt:L});bordo(fine,c,{bb:L})}
  sx.forEach((o,i)=>{if(o[3])[2,3].forEach(c=>bordo(8+i,c,{bt:L}))});dx.forEach((o,i)=>{if(o[3])[5,6].forEach(c=>bordo(8+i,c,{bt:L}))});
  // pagina destra
  F.set(4,9,P.nome+', esportato il '+itd(today()),{i:1,h:'left',in:1});
  const ht={f:'Cambria',bb:L,v:'bottom'};F.set(7,9,'Categoria',ht);F.set(7,10,'Costo effettivo',ht);F.set(7,11,'%',{...ht,h:'right'});
  const Rr=Q.R,rt=8+Rr.length,vr={b:1,c:O,bt:O,bb:O};
  Rr.forEach((o,i)=>{const r=8+i,z=i%2?{}:{bg:Z};F.set(r,9,o.c.name,z);F.set(r,10,{f:`SUMIFS('Spese mensili'!$D:$D,'Spese mensili'!$C:$C,I${r})`,v:o.tot/100},{...z,nf:EUR});F.set(r,11,{f:`IF(J$${rt}=0,0,J${r}/J$${rt})`,v:Q.tot?o.tot/Q.tot:0},{...z,nf:'0.0%;-0.0%;;@'})});
  F.set(rt,9,'Totale complessivo',vr);F.set(rt,10,{f:Rr.length?`SUM(J8:J${rt-1})`:'0',v:Q.tot/100},{...vr,nf:EUR});F.set(rt,11,null,vr);
  F.pulsanti.push({t:'Immettere le spese',va:'Spese mensili',da:[4,1371600,0,310000],a:[5,1114425,0,600000]});
  let ult=Math.max(fine,rt);
  if(Q.tot){const n=Rr.filter(o=>o.tot).length,a=[111,123,69],b=[221,227,203];
    F.torta={cat:`'Budget mensile'!$I$8:$I$${rt-1}`,val:`'Budget mensile'!$J$8:$J$${rt-1}`,nomi:Rr.map(o=>o.c.name),valori:Rr.map(o=>o.tot/100),colori:Rr.map((_,i)=>a.map((x,j)=>Math.round(x+(b[j]-x)*(n>1?Math.min(1,i/(n-1)):0)).toString(16).padStart(2,'0')).join('').toUpperCase()),da:[1,0,fine,60000],a:[6,0,fine+19,0]};ult=Math.max(ult,fine+19)}
  for(let r=1;r<=ult;r++)bordo(r,8,{bl:L});
  for(let r=7;r<=fine;r++)bordo(r,5,{bl:L})}

function xlsPresenze(C,y){
  const F=C.foglio('Presenze '+y,{tab:'95A39D',land:1,una:0}),{L,T,Z,O}=XC,H=hol(y),N=['Ore','In busta','Diff.','Ferie (gg)','Permessi (h)','Malattia (gg)','Straord. (h)','TFR','Netto','Lordo'],bd={bl:L,br:L,bt:L,bb:L,h:'center',v:'center'},E={...bd,h:undefined,nf:EUR},col=k=>k==='L'&&!S.cal.col.L?{}:{bg:tinta(k).slice(1).toUpperCase(),...(S.cal.col[k]&&suCol(tinta(k))==='#ffffff'?{c:'FFFFFF'}:{})};
  F.largh=[2,13,...Array(31).fill(4.4),8.5,9,8,10,12,13,12,13,14,14];F.alt={1:46.5,2:9,3:19};
  xTitolo(F,'Presenze '+y,2,43);
  for(let d=1;d<=31;d++)F.set(3,d+2,d,{...bd,bg:d<11?'C5D9F1':d<21?'B5EBC7':'FFC9C9'});
  N.forEach((t,i)=>F.set(3,34+i,t,{...bd,f:'Cambria'}));
  const r13=S.pay[y+'-13']?16:0,rt=r13?17:16;
  for(let m=0;m<12;m++){const r=4+m,mk=y+'-'+pad(m+1),n=giorni(mk),s=sumDays(k=>k.startsWith(mk)),p=S.pay[mk]||{},f=k=>`COUNTIF(C${r}:AG${r},"${k}")`;F.alt[r]=19;
    F.set(r,2,MESI[m],{...bd,bg:'FFC5C5'});
    for(let d=1;d<=31;d++){const x=d>n?{v:'',c:'no'}:cella(mk+'-'+pad(d));F.set(r,d+2,x.v,{...bd,...(x.c==='no'?{bg:'FBFAF6',pt:'A9A392'}:col(x.c||'L'))})}
    [{f:`SUM(C${r}:AG${r})`,v:s.w},p.ore??null,{f:`IF(AI${r}="","",AH${r}-AI${r})`,v:p.ore!=null?Math.round((s.w-p.ore)*100)/100:''},{f:f('F'),v:s.dF},s.P||null,{f:f('M'),v:s.dM},s.X||null].forEach((v,i)=>F.set(r,34+i,v,{...bd,...(i?{}:{b:1}),...(i===3||i===5?{nf:'General;-General;;@'}:{})}));
    ['tfr','netto','lordo'].forEach((k,i)=>F.set(r,41+i,p[k]!=null?p[k]/100:null,E))}
  if(r13){const p=S.pay[y+'-13'];F.alt[16]=19;F.set(16,2,'Tredicesima',{...bd,bg:'FFC5C5'});for(let c=3;c<=40;c++)F.set(16,c,null,{bt:L,...(c===40?{br:L}:{})});['tfr','netto','lordo'].forEach((k,i)=>F.set(16,41+i,p[k]!=null?p[k]/100:null,E))}
  const a=sumDays(k=>k.startsWith(y+'-')),pm=Object.keys(S.pay).filter(k=>k.startsWith(y+'-')),sp=k=>pm.reduce((t,m)=>t+(S.pay[m][k]||0),0),df=pm.reduce((t,m)=>S.pay[m].ore!=null?t+sumDays(k=>k.startsWith(m)).w-S.pay[m].ore:t,0),tot=[a.w,sp('ore'),Math.round(df*100)/100,a.dF,a.P,a.dM,a.X,sp('tfr')/100,sp('netto')/100,sp('lordo')/100],vt={b:1,c:'66733C',v:'center',bt:O,dop:1};
  F.alt[rt]=21;F.set(rt,2,'Totale',vt);for(let c=3;c<=33;c++)F.set(rt,c,null,vt);
  tot.forEach((v,i)=>F.set(rt,34+i,{f:`SUM(${CN(34+i)}4:${CN(34+i)}${rt-1})`,v},{...vt,...(i>6?{nf:EUR}:{h:'center'})}));
  let r=rt+2,c=3;F.alt[r]=19;for(const[k,t]of[['F','ferie'],['P','permesso'],['M','malattia'],['X','straordinario'],...(S.cal.riposo.length?[['do','riposo']]:[]),...(S.cal.fest?[['H','festivo']]:[])]){F.set(r,c,'FPM'.includes(k)?k:null,{...bd,...col(k)});F.set(r,c+1,t,{v:'center',in:1,h:'left'});c+=5}
  const note=Object.keys(S.days).filter(k=>k.startsWith(y+'-')&&S.days[k].n).sort().map(k=>[itd(k),S.days[k].n]).concat(pm.sort().filter(m=>S.pay[m].n).map(m=>[m.endsWith('-13')?'Tredicesima':'Busta '+MESI[m.slice(5)-1].toLowerCase().slice(0,3),S.pay[m].n]));
  if(note.length){r+=2;F.alt[r]=24;F.set(r,2,'Note',{f:'Cambria',sz:16,b:1,c:O,v:'center'});note.forEach(([d,t],i)=>{F.set(r+1+i,2,d,{h:'left'});F.set(r+1+i,3,t.replace(/\s+/g,' '),{})})}
  F.blocca=[3,2]}
