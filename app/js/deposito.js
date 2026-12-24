'use strict';
/* ==================== Deposito: dove stanno i dati ====================
   Nel programma stanno in un file accanto a Spendy.exe, e alla scrittura pensa src-tauri/src/main.rs.
   Nel browser stanno nell'archivio del browser. Il resto dell'app non sa in quale dei due casi si trova.
   I depositi sono due: "dati" (spese, conti, presenze) e "aspetto" (tono, animazioni, periodo) */
const PROG=window.PROGRAMMA||null; // quello che il programma ha letto all'avvio. Nel browser non c'è
const chiama=(comando,x)=>window.__TAURI__.core.invoke(comando,x);
const VERSIONE=PROG?.versione||document.documentElement.dataset.versione||'';
const deposito=PROG?{
  leggi:k=>PROG[k],
  attesa:new Map(),lavoro:null,
  // Una scrittura alla volta. Se intanto ne arrivano altre conta solo l'ultima, che contiene già tutto. fatto(riuscita)
  scrivi(k,testo,fatto){
    this.attesa.set(k,[testo,fatto]);
    this.lavoro??=(async()=>{
      while(this.attesa.size){
        const[k,[testo,fatto]]=this.attesa.entries().next().value;this.attesa.delete(k);
        let ok=true;try{await chiama('salva',{quale:k,testo,giorno:today()})}catch(e){ok=false;console.error(e)}
        fatto?.(ok)}
      this.lavoro=null})()}
}:{
  leggi:k=>localStorage.getItem(k==='dati'?'spendy':'spendy-aspetto'),
  scrivi(k,testo,fatto){let ok=true;try{localStorage.setItem(k==='dati'?'spendy':'spendy-aspetto',testo)}catch(e){ok=false}fatto?.(ok)}};
