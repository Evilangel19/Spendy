// Unisce l'app in un solo file da aprire nel browser, senza installare niente: dist/Spendy.html
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const testo = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const { version } = JSON.parse(testo('package.json'));
const pezzi = testo('app/js/avvio.js').match(/PEZZI = \[([^\]]+)\]/)[1].match(/\w+/g); // lo stesso ordine del programma
const js = pezzi.map((n) => testo(`app/js/${n}.js`)).join('\n');
if (js.includes('</script')) throw new Error('"</script" nel codice chiuderebbe la pagina');

let html = testo('app/index.html');
const metti = (prima, dopo) => {
  if (!html.includes(prima)) throw new Error('manca in index.html: ' + prima);
  html = html.replace(prima, () => dopo);
};
metti('<html lang="it"', `<html lang="it" data-versione="${version}"`);
metti('<link rel="icon" href="icona.svg">', `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(testo('app/icona.svg').trim())}">`);
metti('<link rel="stylesheet" href="stile.css">', `<style>\n${testo('app/stile.css')}</style>`);
metti('<script src="js/avvio.js"></script>', `<script>\n${js}</script>`);

const uscita = new URL('../dist/', import.meta.url);
mkdirSync(uscita, { recursive: true });
writeFileSync(new URL('Spendy.html', uscita), html);
console.log(`dist/Spendy.html, versione ${version}, ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
