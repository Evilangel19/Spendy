<img src="app/icona.svg" alt="" width="96" align="right">

# Sp€ndy

Spese, budget e presenze di lavoro in un solo programma per Windows. Funziona senza internet e senza account: i dati stanno in un file sul tuo computer.

![La pagina Budget mensile](docs/budget.png)

## Che cosa fa

- **Budget mensile**: saldo dei conti, entrate, spese per categoria, grafico e confronto con il periodo precedente.
- **Spese mensili**: tutte le voci in una tabella dove si scrive direttamente, come in un foglio di calcolo. I pulsanti rapidi registrano una spesa con un clic, e uno solo può fare più operazioni insieme, per esempio una ricarica con la sua commissione.
- **Presenze**: il calendario dell'anno con ore lavorate, ferie, permessi, malattia e straordinari, da confrontare con la busta paga. Giorni di riposo e colori si scelgono dalle impostazioni.
- **Excel e PDF**: esporta un mese, un anno o tutto.

![La pagina Spese mensili](docs/spese.png)

![La pagina Presenze](docs/presenze.png)

## Come si installa

Non si installa: è una cartella da tenere dove vuoi. Serve Windows 10 o 11.

1. Scarica `Spendy-portatile.zip` dalla pagina [Releases](../../releases) ed estrailo in una cartella tua, per esempio in Documenti (non in Programmi, dove Windows non lascia scrivere).
2. Apri `Spendy.exe`. Il programma non ha una firma digitale, quindi la prima volta Windows può mostrare un avviso: premi **Ulteriori informazioni** e poi **Esegui comunque**.

## Dove stanno i dati

Nella cartella `dati`, accanto al programma. Dentro c'è anche `copie`, con una copia per ogni giorno di uso (le ultime 30): se il file dei dati si rovina, Sp€ndy riprende da solo la più recente.

- **Cambiare computer**: copia tutta la cartella.
- **Aggiornare**: chiudi Sp€ndy e sostituisci solo `Spendy.exe`.
- **Usarlo nel browser**: `Spendy.html`, nella stessa pagina Releases, è la stessa app in un solo file. Tiene i dati nel browser in cui la apri. Per passarli da una versione all'altra usa **Impostazioni > Copie e file**.

## Da sapere

Sp€ndy è nata per uso personale e il codice è stato scritto con l'aiuto di Claude, un assistente di Anthropic.

## Per chi vuole modificarla

È una pagina in HTML, CSS e JavaScript senza librerie, dentro [Tauri 2](https://tauri.app).

- `app`: l'app. `js/avvio.js` legge i dati e carica gli altri pezzi, `js/deposito.js` decide dove si salvano.
- `src-tauri/src/main.rs`: la finestra, il file dei dati, le copie automatiche, "Salva con nome".
- `strumenti/unisci.mjs`: crea la versione in un solo file.
- `prove/programma.mjs`: apre il programma vero su Windows e controlla che salvi, esporti e si riprenda da un file rovinato. `prove/esempio.json` contiene dati inventati, da caricare per vedere l'app piena.

Con [Node](https://nodejs.org) e [Rust](https://tauri.app/start/prerequisites/) installati:

```
npm ci
npm run build
npm run html
```

A ogni modifica GitHub prepara e prova il programma da solo: il risultato è nella pagina Actions.

## Licenza

[AGPL-3.0](LICENSE)
