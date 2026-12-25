/* Prova il programma vero su Windows: lo apre, lo usa come farebbe una persona e controlla i file sul disco.
   La pagina si comanda dalla porta di controllo di WebView2, che si accende da fuori: il programma non cambia. Basta una variabile
   d'ambiente, ma su GitHub il programma gira da amministratore e allora conta solo il registro (vedi .github/workflows/programma.yml).
   Uso: node prove/programma.mjs dist/Spendy/Spendy.exe [cartella delle immagini] */
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { setTimeout as aspetta } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const EXE = resolve(process.argv[2]);
const FOTO = resolve(process.argv[3] || 'dist/prova');
const DATI = join(dirname(EXE), 'dati');
const ESEMPIO = resolve('prove/esempio.json');
const PORTA = 9333;
let errori = 0;
const prova = (nome, ok, dettaglio = '') => {
  console.log((ok ? '  bene   ' : '  MALE   ') + nome + (ok ? '' : '  ' + JSON.stringify(dettaglio)));
  if (!ok) errori++;
};
const finche = async (f, ms = 15000) => {
  for (const fine = Date.now() + ms; Date.now() < fine; await aspetta(100)) {
    try {
      const x = await f();
      if (x) return x;
    } catch {}
  }
  return null;
};
const leggi = (n = 'spendy.json') => JSON.parse(readFileSync(join(DATI, n), 'utf8'));
const powershell = (c) => execFileSync('powershell', ['-NoProfile', '-Command', c], { encoding: 'utf8' });
const schermo = (nome) =>
  powershell(`Add-Type -AssemblyName System.Windows.Forms,System.Drawing;$b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds;$i=New-Object System.Drawing.Bitmap $b.Width,$b.Height;[System.Drawing.Graphics]::FromImage($i).CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size);$i.Save('${join(FOTO, nome)}')`);

async function apri(exe = EXE) {
  const env = { ...process.env };
  if (!env.GITHUB_ACTIONS) env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=' + PORTA;
  const p = spawn(exe, [], { env, stdio: 'ignore' });
  p.uscita = new Promise((ok) => p.on('exit', ok));
  const b = await finche(() => chromium.connectOverCDP('http://127.0.0.1:' + PORTA), 40000);
  if (!b) {
    schermo('errore.png');
    console.log(powershell("Get-CimInstance Win32_Process | Where-Object Name -match 'spendy|webview2' | Select-Object -First 4 | ForEach-Object { $_.Name + ' ' + $_.CommandLine }"));
    throw new Error('il programma non risponde. Uscita: ' + p.exitCode);
  }
  const g = await finche(() => b.contexts()[0].pages().find((x) => x.url().includes('tauri')));
  g.on('pageerror', (e) => prova('errore nella pagina', false, e.message));
  await g.waitForSelector('#foglio');
  // la X della finestra
  const chiudi = async () => {
    const inizio = Date.now();
    execFileSync('taskkill', ['/PID', String(p.pid)]);
    const codice = await Promise.race([p.uscita, aspetta(8000, 'ferma')]);
    await b.close().catch(() => {});
    await aspetta(700);
    return { codice, ms: Date.now() - inizio };
  };
  return { p, g, chiudi };
}

if (existsSync(DATI)) {
  console.log('Accanto a questo programma ci sono già dei dati e la prova li cancellerebbe. Usa una copia di Spendy.exe in una cartella vuota.');
  process.exit(1);
}
mkdirSync(FOTO, { recursive: true });
const oggi = new Date().toLocaleDateString('sv-SE');

console.log('Primo avvio');
let s = await apri();
prova('titolo', (await s.g.title()) === 'Sp€ndy');
prova('parte vuoto', await s.g.locator('h2:has-text("Per iniziare")').isVisible());
prova('i dati stanno accanto al programma', (await s.g.evaluate(() => PROG.cartella)).toLowerCase() === DATI.toLowerCase(), await s.g.evaluate(() => PROG.cartella));
await s.g.setInputFiles('#file', ESEMPIO);
prova('copia caricata', await finche(() => leggi().tx.length === JSON.parse(readFileSync(ESEMPIO, 'utf8')).tx.length));
await s.g.click('#fogli >> text=Spese mensili');
const prima = leggi().tx.length;
await s.g.click('.q:has-text("Caffè")');
prova('spesa scritta nel file', await finche(() => leggi().tx.length === prima + 1, 3000));
prova('copia di oggi', leggi(join('copie', `spendy ${oggi}.json`)).tx.length === prima + 1);
await aspetta(1200);
schermo('spese.png');
await s.g.click('#fogli >> text=Scuro');
await s.g.click('#fogli >> text=Budget mensile');
await aspetta(1500);
schermo('scuro.png');

console.log('Esporta con "Salva con nome"');
const pdf = join(FOTO, 'prova.pdf');
await s.g.click('text=Esporta');
await s.g.click('#fd [data-k=pdf]');
await aspetta(2500);
schermo('salva.png');
powershell(`Add-Type -AssemblyName System.Windows.Forms;[System.Windows.Forms.SendKeys]::SendWait('${pdf}{ENTER}')`);
prova('PDF creato', await finche(() => existsSync(pdf) && readFileSync(pdf).subarray(0, 5).toString() === '%PDF-'));
prova('messaggio', await finche(async () => (await s.g.innerText('#toast')).includes('Creato: prova.pdf'), 3000), await s.g.innerText('#toast'));

await s.g.click('#toast >> text=Apri');
await aspetta(1500);
prova('il PDF si apre', !(await s.g.innerText('#toast')).includes('Nessun programma'), await s.g.innerText('#toast'));
await s.g.click('#fogli >> text=Impostazioni');
await s.g.click('.sez >> text=Copie e file');
await s.g.click('text=Apri la cartella dei dati');
const cartelle = () => powershell('(New-Object -ComObject Shell.Application).Windows() | ForEach-Object { $_.LocationURL }');
prova('la cartella dei dati si apre', await finche(() => /\/Spendy\/dati\s*$/im.test(cartelle()), 8000), cartelle());

console.log('Una sola finestra per volta');
const altro = spawn(EXE, [], { stdio: 'ignore' });
const uscito = await Promise.race([new Promise((ok) => altro.on('exit', () => ok(true))), aspetta(10000, false)]);
prova('il secondo si chiude da solo', uscito);

console.log('Chiusura e riapertura');
await s.g.click('#fogli >> text=Spese mensili');
await s.g.click('.voci td[data-a=scrivi] >> nth=0');
await s.g.keyboard.type('7,5');
let c = await s.chiudi();
prova('si chiude bene e in fretta', c.codice === 0 && c.ms < 4000, c);
prova("l'importo lasciato a metà è registrato", leggi().tx.at(-1).amt === 750, leggi().tx.at(-1));
prova('nessun file provvisorio', !readdirSync(DATI).some((f) => f.endsWith('.nuovo')), readdirSync(DATI));
s = await apri();
prova('i dati ci sono ancora', (await s.g.evaluate(() => S.tx.length)) === prima + 2);
prova('il tono scuro è ricordato', (await s.g.evaluate(() => document.documentElement.dataset.tema)) === 'scuro');
const posto = leggi('finestra.json');
await s.chiudi();

console.log('File rovinato');
writeFileSync(join(DATI, 'spendy.json'), '{"app":"spendy","acc');
s = await apri();
prova('riprende la copia automatica', (await s.g.evaluate(() => S.tx.length)) === prima + 2 && (await s.g.innerText('.avviso')).includes('rovinato'));
prova("l'originale è da parte", readdirSync(DATI).some((f) => f.startsWith('spendy rovinato')));
await s.chiudi();
const dopo = leggi('finestra.json');
prova('la finestra torna dove era', ['x', 'y', 'larga', 'alta'].every((k) => Math.abs(posto[k] - dopo[k]) <= 1), [posto, dopo]);

// Solo su GitHub: usa la cartella dell'utente, dove su un computer vero potrebbero esserci dati veri
if (process.env.GITHUB_ACTIONS) {
  console.log('Aperto da dentro lo zip (una cartella temporanea che Windows poi cancella)');
  const zip = join(tmpdir(), 'Temp1_Spendy-portatile.zip');
  mkdirSync(zip, { recursive: true });
  copyFileSync(EXE, join(zip, 'Spendy.exe'));
  s = await apri(join(zip, 'Spendy.exe'));
  await s.g.click('#fogli >> text=Spese mensili');
  await s.g.click('.q:has-text("Caffè")');
  const utente = join(process.env.LOCALAPPDATA, 'com.evilangel19.spendy', 'dati');
  prova("i dati vanno nella cartella dell'utente", (await finche(() => existsSync(join(utente, 'spendy.json')), 4000)) && !existsSync(join(zip, 'dati')), await s.g.evaluate(() => PROG.cartella));
  await s.chiudi();
  rmSync(utente, { recursive: true, force: true });
}

rmSync(DATI, { recursive: true, force: true }); // la cartella da distribuire non deve contenere dati
console.log(errori ? `${errori} prove non riuscite` : 'Tutto a posto');
process.exit(errori ? 1 : 0);
