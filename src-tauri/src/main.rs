// Su Windows non apre la finestra nera della console
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! Il guscio di Sp€ndy: apre la finestra, tiene i dati in un file e salva i file esportati.
//! L'app vera e propria è nella cartella "app". Da lì si possono chiamare solo i comandi scritti qui sotto.

use serde::{Deserialize, Serialize};
use std::{
    fs, io,
    io::Write,
    path::{Path, PathBuf},
    sync::Mutex,
    time::{Duration, SystemTime, UNIX_EPOCH},
};
use tauri::{
    ipc::InvokeBody, AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, State, WebviewWindow, WebviewWindowBuilder, WindowEvent,
};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;

const DATI: &str = "spendy.json";
const ASPETTO: &str = "aspetto.json";
const FINESTRA: &str = "finestra.json";
const COPIE: &str = "copie";
/// Quante copie automatiche restano, una per ogni giorno di uso.
const QUANTE: usize = 30;

struct Stato {
    cartella: PathBuf,
    /// Una scrittura alla volta.
    scrittura: Mutex<()>,
    /// Il file scelto per l'ultima esportazione: è l'unico che la pagina può far scrivere e aprire.
    ultimo: Mutex<Option<PathBuf>>,
    /// Posizione e misure della finestra quando non è a tutto schermo.
    misure: Mutex<Option<Misure>>,
}

type Esito<T> = Result<T, String>;
fn testo_errore(e: impl std::fmt::Display) -> String {
    e.to_string()
}

/* ==================== Dove stanno i dati ==================== */

/// Accanto al programma, nella cartella "dati": così si sposta o si copia tutto insieme.
/// Se lì non si può scrivere, o se il programma è stato aperto da dentro lo zip (Windows lo mette in una cartella
/// temporanea, che poi cancella), i dati vanno nella cartella dell'utente. Dati che esistono già si riprendono da dove sono.
fn trova_cartella(utente: PathBuf) -> PathBuf {
    let Some(qui) = std::env::current_exe().ok().and_then(|p| p.parent().map(Path::to_path_buf)) else { return utente };
    let accanto = qui.join("dati");
    if accanto.join(DATI).is_file() {
        return accanto;
    }
    if utente.join(DATI).is_file() {
        return utente;
    }
    let vera = |p: &Path| p.canonicalize().unwrap_or_else(|_| p.to_path_buf());
    let di_passaggio = vera(&qui).starts_with(vera(&std::env::temp_dir()));
    if !di_passaggio && scrivibile(&accanto) {
        accanto
    } else {
        utente
    }
}

fn scrivibile(cartella: &Path) -> bool {
    let prova = cartella.join("prova.tmp");
    let ok = fs::create_dir_all(cartella).is_ok() && fs::write(&prova, b"ok").is_ok();
    let _ = fs::remove_file(prova);
    ok
}

/// Scrive un file nuovo e poi lo scambia con il vecchio: se il computer si spegne a metà, il vecchio resta intero.
fn scrivi_file(file: &Path, contenuto: &[u8]) -> io::Result<()> {
    if let Some(c) = file.parent() {
        fs::create_dir_all(c)?;
    }
    let nuovo = file.with_extension("nuovo");
    let mut f = fs::File::create(&nuovo)?;
    f.write_all(contenuto)?;
    f.sync_all()?;
    drop(f);
    // Un antivirus o la sincronizzazione su cloud possono tenere occupato il file per un attimo
    let mut volta = 1;
    loop {
        match fs::rename(&nuovo, file) {
            Ok(()) => return Ok(()),
            Err(_) if volta < 6 => std::thread::sleep(Duration::from_millis(60 * volta)),
            Err(e) => return Err(e),
        }
        volta += 1;
    }
}

/// I dati di Sp€ndy: un oggetto JSON con conti, categorie, movimenti e giorni.
fn sono_dati(testo: &str) -> bool {
    serde_json::from_str::<serde_json::Value>(testo).is_ok_and(|v| {
        v["accounts"].as_array().is_some_and(|a| !a.is_empty()) && v["cats"].is_array() && v["tx"].is_array() && v["days"].is_object()
    })
}

/* ==================== Copie automatiche ==================== */

/// "spendy 2026-12-25.json" → "2026-12-25". Gli altri file della cartella non si toccano.
fn giorno_copia(nome: &str) -> Option<&str> {
    nome.strip_prefix("spendy ")?.strip_suffix(".json").filter(|g| e_giorno(g))
}
fn e_giorno(g: &str) -> bool {
    g.len() == 10 && g.bytes().enumerate().all(|(i, b)| if i == 4 || i == 7 { b == b'-' } else { b.is_ascii_digit() })
}
/// Le copie, dalla più vecchia alla più recente: giorno e file.
fn elenco_copie(cartella: &Path) -> Vec<(String, PathBuf)> {
    let mut l: Vec<_> = fs::read_dir(cartella.join(COPIE))
        .into_iter()
        .flatten()
        .flatten()
        .filter_map(|f| giorno_copia(&f.file_name().to_string_lossy()).map(|g| (g.to_string(), f.path())))
        .collect();
    l.sort();
    l
}
/// La copia di oggi contiene sempre gli ultimi dati di oggi. Quelle più vecchie di 30 giorni di uso si tolgono.
fn copia_del_giorno(cartella: &Path, giorno: &str, testo: &str) -> io::Result<()> {
    scrivi_file(&cartella.join(COPIE).join(format!("spendy {giorno}.json")), testo.as_bytes())?;
    let l = elenco_copie(cartella);
    for (_, vecchia) in &l[..l.len().saturating_sub(QUANTE)] {
        let _ = fs::remove_file(vecchia);
    }
    Ok(())
}

/* ==================== Lettura e scrittura ==================== */

#[derive(Serialize)]
struct Avvio {
    versione: String,
    cartella: String,
    dati: Option<String>,
    aspetto: Option<String>,
    /// Il file dei dati era rovinato: giorno della copia usata al suo posto, vuoto se non ce n'era una.
    ripresa: Option<String>,
}

fn leggi_dati(cartella: &Path) -> Esito<(Option<String>, Option<String>)> {
    let file = cartella.join(DATI);
    let grezzo = match fs::read(&file) {
        Ok(b) => b,
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok((None, None)),
        Err(e) => return Err(format!("{}: {e}", file.display())),
    };
    if let Ok(t) = String::from_utf8(grezzo) {
        if sono_dati(&t) {
            return Ok((Some(t), None));
        }
    }
    // Rovinato: l'originale si mette da parte e si riprende la copia più recente che si legge
    let adesso = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    fs::rename(&file, cartella.join(format!("spendy rovinato {adesso}.json"))).map_err(testo_errore)?;
    for (giorno, copia) in elenco_copie(cartella).into_iter().rev() {
        if let Ok(t) = fs::read_to_string(copia) {
            if sono_dati(&t) {
                scrivi_file(&file, t.as_bytes()).map_err(testo_errore)?;
                return Ok((Some(t), Some(giorno)));
            }
        }
    }
    Ok((None, Some(String::new())))
}

#[tauri::command(async)]
fn leggi(app: AppHandle, stato: State<Stato>) -> Esito<Avvio> {
    let _uno = stato.scrittura.lock().unwrap();
    let (dati, ripresa) = leggi_dati(&stato.cartella)?;
    Ok(Avvio {
        versione: app.package_info().version.to_string(),
        cartella: stato.cartella.display().to_string(),
        dati,
        aspetto: fs::read_to_string(stato.cartella.join(ASPETTO)).ok(),
        ripresa,
    })
}

#[derive(Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
enum Deposito {
    Dati,
    Aspetto,
}

#[tauri::command(async)]
fn salva(stato: State<Stato>, quale: Deposito, testo: String, giorno: String) -> Esito<()> {
    let _uno = stato.scrittura.lock().unwrap();
    if quale == Deposito::Aspetto {
        return scrivi_file(&stato.cartella.join(ASPETTO), testo.as_bytes()).map_err(testo_errore);
    }
    if !sono_dati(&testo) || !e_giorno(&giorno) {
        return Err("dati non validi".into());
    }
    scrivi_file(&stato.cartella.join(DATI), testo.as_bytes()).map_err(testo_errore)?;
    // I dati sono già al sicuro: se la copia non riesce si ritenta alla prossima modifica
    let _ = copia_del_giorno(&stato.cartella, &giorno, &testo);
    Ok(())
}

/* ==================== File esportati ==================== */

/// Chiede dove salvare un file (Excel, PDF o copia dei dati). Restituisce il nome scelto, niente se si rinuncia.
#[tauri::command]
async fn scegli(app: AppHandle, finestra: WebviewWindow, stato: State<'_, Stato>, nome: String) -> Esito<Option<String>> {
    let tipo = Path::new(&nome).extension().and_then(|e| e.to_str()).unwrap_or("").to_string();
    let descrizione = match tipo.as_str() {
        "xlsx" => "Excel",
        "pdf" => "PDF",
        "json" => "Copia di Sp€ndy",
        _ => return Err("tipo di file non previsto".into()),
    };
    let scelto = app.dialog().file().set_parent(&finestra).set_file_name(&nome).add_filter(descrizione, &[&tipo]).blocking_save_file();
    let Some(mut file) = scelto.and_then(|f| f.into_path().ok()) else { return Ok(None) };
    // Si salva solo con l'estensione giusta: così l'app non può scrivere altri tipi di file
    if !file.extension().is_some_and(|e| e.eq_ignore_ascii_case(&tipo)) {
        file = PathBuf::from(format!("{}.{tipo}", file.display()));
    }
    let nome = file.file_name().map(|n| n.to_string_lossy().to_string());
    *stato.ultimo.lock().unwrap() = Some(file);
    Ok(nome)
}

/// Scrive il file nel posto scelto un attimo prima.
#[tauri::command(async)]
fn scrivi(stato: State<Stato>, richiesta: tauri::ipc::Request) -> Esito<()> {
    let contenuto = match richiesta.body() {
        InvokeBody::Raw(b) => b.clone(),
        InvokeBody::Json(v) => serde_json::from_value(v.clone()).map_err(testo_errore)?, // su alcuni sistemi arrivano come numeri
    };
    let file = stato.ultimo.lock().unwrap().clone().ok_or("nessun file scelto")?;
    fs::write(file, contenuto).map_err(testo_errore)
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Cosa {
    Cartella,
    Ultimo,
}

/// Apre la cartella dei dati oppure l'ultimo file esportato, con il programma che li apre di solito.
#[tauri::command]
fn apri(app: AppHandle, stato: State<Stato>, cosa: Cosa) -> Esito<()> {
    let p = match cosa {
        Cosa::Cartella => stato.cartella.clone(),
        Cosa::Ultimo => stato.ultimo.lock().unwrap().clone().ok_or("nessun file")?,
    };
    app.opener().open_path(p.to_string_lossy(), None::<&str>).map_err(testo_errore)
}

/* ==================== Finestra ==================== */

#[derive(Serialize, Deserialize, Clone, Copy)]
struct Misure {
    x: i32,
    y: i32,
    larga: u32,
    alta: u32,
    #[serde(default)]
    piena: bool,
}

fn misure_ora(f: &WebviewWindow) -> Option<Misure> {
    let (p, d) = (f.outer_position().ok()?, f.inner_size().ok()?);
    Some(Misure { x: p.x, y: p.y, larga: d.width, alta: d.height, piena: false })
}

/// Rimette la finestra dov'era, se quel posto esiste ancora (uno schermo può essere stato scollegato).
/// La prima volta la mette al centro, senza uscire da uno schermo piccolo. Restituisce posizione e misure date.
fn sistema_finestra(f: &WebviewWindow, cartella: &Path) -> Option<Misure> {
    let prima = fs::read_to_string(cartella.join(FINESTRA)).ok().and_then(|t| serde_json::from_str::<Misure>(&t).ok());
    let schermi = f.available_monitors().unwrap_or_default();
    let dentro = |m: &Misure| {
        schermi.iter().any(|s| {
            let (p, d) = (s.position(), s.size());
            m.x + m.larga as i32 > p.x + 120 && m.x + 120 < p.x + d.width as i32 && m.y >= p.y - 20 && m.y + 80 < p.y + d.height as i32
                && m.larga <= d.width + 40 && m.alta <= d.height + 40
        })
    };
    if let Some(m) = prima.filter(dentro) {
        let _ = f.set_size(PhysicalSize::new(m.larga, m.alta));
        let _ = f.set_position(PhysicalPosition::new(m.x, m.y));
        if m.piena {
            let _ = f.maximize();
        }
        return Some(m);
    }
    let (Ok(Some(s)), Ok(d)) = (f.primary_monitor(), f.inner_size()) else { return None };
    let libero = s.work_area(); // lo schermo senza la barra delle applicazioni
    let titolo = (32.0 * s.scale_factor()) as u32;
    let mezzo = |inizio: i32, spazio: u32, lato: u32| inizio + (spazio as i32 - lato as i32) / 2;
    let (larga, alta) = (d.width.min(libero.size.width * 94 / 100), d.height.min((libero.size.height * 94 / 100).saturating_sub(titolo)));
    let (x, y) = (mezzo(libero.position.x, libero.size.width, larga), mezzo(libero.position.y, libero.size.height, alta + titolo));
    let _ = f.set_size(PhysicalSize::new(larga, alta));
    let _ = f.set_position(PhysicalPosition::new(x, y));
    Some(Misure { x, y, larga, alta, piena: false })
}

/// La pagina è disegnata: si può mostrare la finestra.
#[tauri::command]
fn pronta(finestra: WebviewWindow) {
    if !finestra.is_visible().unwrap_or(false) {
        let _ = finestra.show();
        let _ = finestra.set_focus();
    }
}

/// La barra del titolo segue il tono scelto nell'app.
#[tauri::command]
fn tono(finestra: WebviewWindow, quale: String) {
    let _ = finestra.set_theme(match quale.as_str() {
        "chiaro" => Some(tauri::Theme::Light),
        "scuro" => Some(tauri::Theme::Dark),
        _ => None,
    });
}

/// La pagina ha finito di salvare: si ricorda la posizione della finestra e si chiude.
#[tauri::command]
fn fine(app: AppHandle) {
    chiudi_programma(&app);
}
fn chiudi_programma(app: &AppHandle) {
    let stato = app.state::<Stato>();
    if let Some(f) = app.get_webview_window("main") {
        let piena = f.is_maximized().unwrap_or(false);
        let misure = *stato.misure.lock().unwrap();
        if let Some(m) = misure.or_else(|| misure_ora(&f)) {
            if let Ok(t) = serde_json::to_string(&Misure { piena, ..m }) {
                let _ = scrivi_file(&stato.cartella.join(FINESTRA), t.as_bytes());
            }
        }
    }
    let _aspetta = stato.scrittura.lock(); // se una scrittura è a metà, la si lascia finire
    app.exit(0);
}

fn main() {
    tauri::Builder::default()
        // Una sola finestra: due programmi aperti insieme si cancellerebbero le modifiche a vicenda
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(f) = app.get_webview_window("main") {
                let _ = f.unminimize();
                let _ = f.set_focus();
            }
        }))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![leggi, salva, scegli, scrivi, apri, pronta, tono, fine])
        .setup(|app| {
            let cartella = trova_cartella(app.path().app_local_data_dir()?.join("dati"));
            app.manage(Stato { cartella: cartella.clone(), scrittura: Mutex::new(()), ultimo: Mutex::new(None), misure: Mutex::new(None) });
            // La finestra si crea adesso, non prima: quando la pagina chiede i dati deve trovare tutto pronto
            let f = WebviewWindowBuilder::from_config(app.handle(), &app.config().app.windows[0])?.build()?;
            *app.state::<Stato>().misure.lock().unwrap() = sistema_finestra(&f, &cartella);
            // Se la pagina non risponde, la finestra compare lo stesso
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_secs(5));
                pronta(f);
            });
            Ok(())
        })
        .on_window_event(|w, e| {
            let app = w.app_handle();
            match e {
                WindowEvent::Moved(_) | WindowEvent::Resized(_) => {
                    let normale = !w.is_maximized().unwrap_or(true) && !w.is_minimized().unwrap_or(true) && w.is_visible().unwrap_or(false);
                    if let (true, Some(f), Some(s)) = (normale, app.get_webview_window("main"), app.try_state::<Stato>()) {
                        *s.misure.lock().unwrap() = misure_ora(&f);
                    }
                }
                WindowEvent::CloseRequested { api, .. } => {
                    // Prima la pagina finisce di salvare, poi chiama "fine". Se non risponde si chiude comunque
                    api.prevent_close();
                    let _ = app.emit("chiudi", ());
                    let app = app.clone();
                    std::thread::spawn(move || {
                        std::thread::sleep(Duration::from_secs(3));
                        chiudi_programma(&app);
                    });
                }
                _ => {}
            }
        })
        .run(tauri::generate_context!())
        .expect("Sp€ndy non riesce ad avviarsi");
}
