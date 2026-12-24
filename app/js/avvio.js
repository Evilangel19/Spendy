'use strict';
/* ==================== Avvio ====================
   Nel programma i dati stanno in un file: si leggono prima di tutto il resto, poi si caricano i pezzi dell'app, in quest'ordine.
   La versione in un solo file (strumenti/unisci.mjs) li contiene già tutti e non usa questa pagina. */
const PEZZI = ['deposito', 'base', 'viste', 'moto', 'larghezze', 'excel', 'pdf', 'finestre'];
(async () => {
  try {
    if (window.__TAURI__) window.PROGRAMMA = await window.__TAURI__.core.invoke('leggi');
    for (const nome of PEZZI)
      await new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = 'js/' + nome + '.js';
        s.onload = ok;
        s.onerror = () => no('manca il file js/' + nome + '.js');
        document.body.append(s);
      });
  } catch (e) {
    // Meglio fermarsi che partire senza i dati: la prima modifica li sostituirebbe
    const p = document.createElement('p');
    p.className = 'avviso';
    p.textContent = 'Sp€ndy non riesce ad aprire i tuoi dati, quindi si è fermato senza toccarli. Chiudi la finestra e riprova. Dettagli: ' + (e.message || e);
    document.querySelector('#main').append(p);
  } finally {
    window.__TAURI__?.core.invoke('pronta'); // la finestra compare solo adesso, già disegnata
  }
})();
