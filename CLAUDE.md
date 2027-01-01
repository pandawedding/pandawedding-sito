# PandA Wedding: sito web

Sito vetrina per **PandA Wedding** (Panda Bros. Productions di Alberto Molinaroli), fotografi e videomaker di matrimonio con base a Verona, attivi in Italia e destinazioni estere. I titolari sono Pierluigi e Alberto.

Il sito esiste già su Framer: questo progetto lo **ricostruisce da zero in codice** con un nuovo stile visivo, mantenendo **testi e font originali**.

## Regole di lavoro

- Rispondi e commenta in italiano. Codice, nomi di file e variabili in inglese.
- **Mobile-first**: progetta prima per 390 px, poi tablet e desktop.
- Non cambiare i testi originali senza chiedere. Le uniche correzioni consentite sono quelle elencate in "Correzioni ai testi".
- Prima di grandi modifiche di struttura, proponi un piano breve e aspetta conferma.
- Dopo ogni blocco di lavoro finito: `git add`, commit con messaggio chiaro in inglese, poi chiedi se fare push.
- Mai committare chiavi o segreti. Usa `.env` (già nel `.gitignore`) e un `.env.example` senza valori.
- Performance: immagini in AVIF/WebP con `srcset`, lazy loading sotto la piega, niente librerie JS pesanti se bastano CSS e poche righe di JS.

## Stack

- **Astro** + **Tailwind CSS**, sito statico, JavaScript solo dove serve (carosello, menu, animazioni, form).
- Contenuti dei Real Weddings come **content collection** (Markdown/MDX), una pagina per ogni "diario".
- Hosting: **Cloudflare** (Workers con file statici, deciso il 27/11/2026), deploy automatico da GitHub; build `npm run build`, deploy `npx wrangler deploy` con `wrangler.jsonc` (cartella `dist`), Node da `.node-version`. Intestazioni in `public/_headers`. Vercel (Hobby) resta solo come anteprima finché il dominio non passa a Cloudflare.
- Form contatti: endpoint serverless che invia email a `info@pandawedding.it` (es. Resend), con protezione antispam (honeypot, o Cloudflare Turnstile).
- Analytics: **PostHog Cloud EU** (`https://eu.i.posthog.com`), chiave in variabile d'ambiente `PUBLIC_POSTHOG_KEY`.

## Identità visiva

### Colori

| Ruolo | Valore | Note |
|---|---|---|
| Accento | `#FF4040` | Il rosso del sito originale (misurato dagli screenshot). Resta l'unico colore di accento. |
| Sfondo base | `#0B0B0C` | Nuovo, per lo stile cinematografico. |
| Sfondo rialzato | `#151517` | Card, form, sezioni alternate. |
| Testo principale | `#F5F5F7` | |
| Testo secondario | `#A1A1A6` | |
| Sfondo chiaro | `#FFFFFF` | Solo sezioni Portfolio e Contatti (vedi "Tema"). |
| Testo scuro originale | `#171513` | Testo sulle sezioni chiare. |

Definisci tutto come variabili CSS / token Tailwind. Verifica il contrasto del testo (almeno 4.5:1) e usa il rosso su sfondo scuro per titoli grandi e CTA, non per testi piccoli.

### Font

- **Josefin Sans** (variabile, licenza OFL): titoli, testi, menu, bottoni. I titoli sono spesso in **maiuscolo** con spaziatura tra le lettere (letter-spacing) generosa nelle etichette piccole.
- **Amalfi Coast Chic Calligraphy** (calligrafico): solo per il logo/wordmark "PandA Wedding" e per piccoli accenti decorativi (es. i nomi "Pierluigi" e "Alberto" in verticale). Mai per paragrafi.
- File in `public/fonts/`. Converti Josefin Sans variabile in `.woff2`. Amalfi Coast ha già i `.woff2`. Caricamento **locale** con `@font-face` e `font-display: swap`, niente Google Fonts. Precarica solo i font usati sopra la piega.
- Font `BOOWIE`: presente nel pacchetto ma non è chiaro se usato. **Non usarlo finché non viene confermato.**
- Nel sito originale i testi in italiano delle card (Frames, Pages) compaiono in serif di sistema (Times) per un font mancante: nel nuovo sito usa Josefin Sans.

### Firma grafica da mantenere

- Nei titoli alcune lettere o parole sono in rosso (es. "STORIES MADE TO BE **FELT**, NOT SIMPLY **REMEMBERED**", "Fr**a**mes", "**Pa**ges", "Photography captures **a single frame**").
- Etichette in maiuscolo rosso con spaziatura larga (es. `CASTELLO DI MUGNANA · FIRENZE`).
- Testo verticale ruotato sulle card ("WEDDING FILMS", "REAL WEDDINGS", "WE ARE PIERLUIGI AND ALBERTO").
- Angoli arrotondati leggeri sulle immagini.
- Bottoni piatti rossi con freccia, testo maiuscolo spaziato (es. `OUR APPROACH →`).

## Direzione di stile: Netflix + Apple

**Apple:** molto spazio, una sola idea per schermata, tipografia grande, immagini a tutta larghezza, animazioni sottili allo scroll (fade e leggero parallax), niente decorazioni inutili.

**Netflix:** base scura, hero a tutto schermo, **righe orizzontali scorrevoli** per i contenuti (swipe su mobile, frecce su desktop), card che si ingrandiscono leggermente all'hover, anteprima video in autoplay muto sulle card dei film (solo desktop, mai su connessioni lente).

### Tema

Il sito è **prevalentemente scuro/nero**.
**Eccezioni volute:** la sezione **Portfolio** (foto) ha **sfondo bianco**, per dare respiro alle fotografie e variare il ritmo; anche la sezione **Contatti** è bianca, con testi scuri e rossi (commit `8bf6c49`). Header e menu si adattano quando passano sopra le sezioni bianche.

Conseguenze da gestire:
- Il logo "PandA Wedding" ha le lettere scure nell'originale: su sfondo nero deve diventare **chiaro** (P e A restano `#FF4040`), su sfondo bianco resta scuro. Essendo testo in font, basta cambiare il colore via CSS.
- Header, menu mobile e testi si adattano al tema della sezione su cui si trovano (variabili CSS e `data-theme="light"` solo sulle sezioni Portfolio e Contatti).
- Le foto del Portfolio con sfondi chiari non devono "sparire" sul bianco: usa angoli arrotondati e, se serve, una sottile ombra o bordo.
- Il passaggio dallo scuro alla sezione bianca deve essere morbido (sfumatura tra le sezioni), mai un lampo.

Regole:
- Rispetta `prefers-reduced-motion`: se attivo, niente parallax né autoplay.
- Foto e video sono i protagonisti: poco testo sopra le immagini, gradienti scuri solo dove serve per leggere.
- Menu mobile a schermo intero con voci grandi.

## Lingue (decisione del 02/11/2026)

- **Inglese lingua principale** su `/`, **italiano** su `/it/` (routing i18n di Astro, `prefixDefaultLocale: false`). Stessa landing in entrambe: `src/components/HomePage.astro`, pagine `src/pages/index.astro` e `src/pages/it/index.astro`.
- **Tutti i testi** stanno in `src/i18n/index.ts` (`ui.en` / `ui.it`); i componenti li leggono con `Astro.currentLocale`. Niente testi fissi nei componenti: aggiungili al dizionario in tutte e due le lingue. La versione italiana è riscritta (non tradotta parola per parola) ed è in attesa delle correzioni del proprietario.
- Testi nei dati: film in `src/data/films.ts` (campi per lingua), alt del portfolio in italiano in `src/data/portfolio.ts` e in inglese in `src/data/portfolio-alts-en.ts`.
- **Diari:** `src/content/diaries/en/<slug>.md` e `src/content/diaries/it/<slug>.md`, stesso nome file. Pagine `/real-weddings/<slug>/` e `/it/real-weddings/<slug>/`. Il titolo del diario contiene sempre la location (es. `Giada & Luca, Villa La Favorita`).
- **SEO:** `hreflang` en / it / x-default in ogni pagina e nella sitemap; `html lang`, `og:locale` e dati strutturati seguono la lingua.
- **Passaggio all'italiano:** solo nel browser, alla visita di una pagina inglese, se la prima lingua del browser è l'italiano (o l'utente ha scelto IT). Mai per i crawler e mai lato server, altrimenti Google non vede l'inglese. Il selettore EN | IT nell'header salva la scelta in `localStorage` (`lang`) e vince sempre.
- Ancore uguali nelle due lingue (`#films`, `#portfolio`, `#real-weddings`, `#about`, `#contatti`, `#brochure`); link condivisibile del diario `#diary/<slug>` in inglese, `#diario/<slug>` in italiano (sono accettati entrambi).

## Struttura: landing page unica

Il sito è **una sola landing page** a sezioni (decisione del 30/10/2026), formato ispirato ad Apple con un accenno di Netflix per i video. Riferimento di formato (non di contenuti): https://primafilm-production.up.railway.app/

**Esplorabile senza interrompere il flusso:** ogni sezione mostra una selezione; chi vuole approfondisce sul posto (`Vedi altre foto`, `Scopri di più`) o in un pannello sopra la pagina (player video, diario, foto ingrandita). Chiudendo si torna esattamente dove si era.

Menu ad ancore (con evidenza della sezione corrente): Wedding Films · Portfolio · Real Weddings · About Us · Contact (in italiano: Wedding Film · Portfolio · Real Weddings · Chi siamo · Contatti), più il selettore EN | IT. Il logo riporta in cima.

1. **Hero** (`#top`): foto a tutto schermo, tagline *Italian Wedding Photographers and Videographers based in Verona*, titolo *STORIES MADE TO BE FELT, NOT SIMPLY REMEMBERED*, montaggio video in loop da più matrimoni, in due versioni a visite alterne (`hero-1-*` / `hero-2-*`, orizzontale e verticale montate dal proprietario, stessa inquadratura d'apertura; scelta in `localStorage` `hero`), chip ▶ `Our films` / `I nostri film` che porta alla riga dei Wedding Films (il montaggio non è il trailer di una coppia).
2. **Presentazione**: *WE ARE PIERLUIGI AND ALBERTO* (in verticale su una riga, fuori dalla foto nel margine destro e centrato sulla sua altezza, dimensione che segue la larghezza della foto; solo la P e la A rosse in Amalfi Coast), testo *For those looking for more than beautiful images...*, foto dei due, `OUR APPROACH →`.
3. **Frames / Wedding Films** (`#films`): riga Netflix di card film (poster, location, coppia, descrizione). Il trailer si apre in un player a schermo intero; Vimeo (`dnt=1`) si carica solo al click. Le anteprime partono in autoplay muto quando la card è visibile, anche su mobile. Ogni card ha anche `Request the full film ›`; sotto la riga, riquadro *Watch a full film* (`#full-film`) con Full names + Where + Phone number + Email (tutti obbligatori; telefono aggiunto l’01/01/2027): invia subito a `/api/contact` (`type: "film"`, con il film scelto dalla card) e mostra la conferma sul posto, senza portare l’utente ai Contatti.
4. **Inspirations / Portfolio** (`#portfolio`): **sezione bianca** (`data-theme="light"`), selezione di foto + `Vedi altre foto` a blocchi + visore a schermo intero. Chiude con *Next chapter, your story*.
5. **Pages / Real Weddings** (`#real-weddings`): riga orizzontale di card dei matrimoni (`ScrollRow`, come i Wedding Film: swipe su mobile, trascinamento con il mouse e frecce su desktop); `Read the diary ›` / `Leggi il diario ›` apre il diario in un pannello (link condivisibile, vedi "Lingue"). Ogni diario ha anche una pagina statica `/real-weddings/<slug>/` per la SEO; il pannello carica l'articolo da quella pagina solo all'apertura (niente contenuto duplicato nella landing). I diari sono una content collection in `src/content/diaries/<lingua>/`; le foto di un diario vanno in `src/assets/real-weddings/<slug>/`.
6. **About** (`#about`): impaginazione editoriale, le due foto piccole, vicine e leggermente inclinate accanto al testo (su mobile sopra): *The right team makes the difference*, *Photography captures the moment / Cinema brings you back to it*, *Research & Approach* con i tre paragrafi in inglese. Nessuna CTA: subito dopo vengono i contatti.
7. **Contatti** (`#contatti`): **sezione bianca** (`data-theme="light"`). *Your story deserves more than ordinary.* / *Let's talk about your wedding.*, email, WhatsApp, form con etichette e placeholder di Framer: Full names*, Email*, Wedding date*, Location / Venue*, Phone number*, Wedding planner, Message & your vision (* obbligatori; deciso dal proprietario l'01/12/2026). Subito dopo: interludio *Tailoring your story, together*.
8. **Footer**: nome, *Stories made to be felt*, WhatsApp (`https://wa.me/393489538074`), dati societari.

**Testi:** quelli attuali nel codice sono la base approvata (allineati a Framer il 30/10/2026). Framer non è più la fonte vincolante: si possono aggiungere CTA e brevi testi d'interfaccia in stile Apple (bottone principale + link testuale rosso con `›`, classe `.cta-link`), ma non riscrivere i testi esistenti senza chiedere.

**CTA:** ogni sezione chiude con un'azione chiara (bottone principale) e, dove serve, un link secondario. Etichette nella lingua della pagina (`Get in touch` / `Contattaci`, `Our approach` / `Il nostro approccio`, `Watch the trailer` / `Guarda il trailer`, `Message us` / `Scrivici`). **WhatsApp sempre accanto a ogni `Get in touch`**: componente `WhatsAppLink` (logo WhatsApp + `Message us`).

Pagine separate: solo `/privacy`, `/cookie-policy`, le pagine statiche dei diari e la pagina **Servizi** (`/services/`, `/it/servizi/`): descrittiva, per la SEO, linkata solo da un link discreto nel footer (non dal menu). Testi in `src/data/services.ts`. **Guide alle zone** (`/guides/<zona>/`, `/it/guide/<zona>/`, indice `/guides/`): articoli editoriali per la SEO nello stile dei diari, content collection in `src/content/guides/<lingua>/` (stesso nome file, percorso in `urlSlug`), linkate dal footer e da Servizi. **Per i wedding planner** (`/wedding-planners/`, `/it/wedding-planner/`, testi in `src/data/planners.ts`): pagina per i planner che valutano fornitori, linkata dal footer e da Servizi; solo cose confermate (niente tempi di consegna o promesse da verificare). Le location citate vanno descritte in modo neutro: mai scrivere che ci avete lavorato se non è vero. **Mai prezzi** sul sito: il listino sta solo nella brochure. Non nasconderla con CSS né mostrarla solo ai crawler (Google lo penalizza).

**Brochure:** riquadro `#brochure` nei Contatti, sotto il form (il contatto completo viene prima; email e telefono obbligatori dall’01/01/2027, per rispondere subito su WhatsApp; tono leggero: "Just looking?"). Componente `BrochureLink` (`Just looking? Get the brochure ›`) sotto i `Get in touch` di Portfolio, Real Weddings e footer. Brochure e form contatti inviano a `/api/contact` con `type` (`brochure` / `inquiry`) e `lang`: Worker di Cloudflare in `worker/index.ts` (solo `/api/*`, il resto sono file statici), email via Resend REST con `reply_to` = email del cliente, segreto `RESEND_API_KEY` su Cloudflare (in locale `.dev.vars`); destinatario nella variabile `CONTACT_TO` del pannello Cloudflare (il Gmail dei titolari: l'inoltro Aruba da `info@` a Gmail perdeva queste email), conservata ai deploy da `keep_vars`, mai nel repository; senza variabile va a `info@pandawedding.it`; per `brochure` avvisa i titolari con l’email del richiedente: la brochure (cartella `brochure/`, con il listino) si invia di persona e non va mai nel repository né sul sito. I PDF di Servizi, FAQ e listino (EN e IT) si generano con `npm run brochure:pdf` in `brochure/`: testi in `servicesPdf` (`src/data/services.ts`), pagina di stampa `src/pages/brochure-pdf/[lang].astro` (mai nel build del sito). I prezzi sono **campi compilabili** del PDF, da riempire per ogni cliente; valori di partenza facoltativi in `brochure/listino.json` (per id, es. `"photography"`), mai nel repository. Campi trasparenti in Josefin Sans 400 statico (`@fontsource/josefin-sans`, convertito da `.woff` a `.ttf` in `scripts/lib/josefin-ttf.mjs`: un `.woff2` inserito nel PDF appare a puntini in molti lettori; la versione variabile nei campi si vede sottile): prezzi rossi, cliente e note bianchi; sotto Wedding Photography e Wedding Film una riga compilabile per i dettagli dell'offerta (`detail-photography`, `detail-film` in `listino.json`). La copia per il cliente, con i campi fissati (senza il riquadro grigio di Edge), si crea con `npm run brochure:flatten -- <pdf compilato>` → `…-client.pdf`. Lo stesso comando crea anche la versione **senza prezzi** (`…-no-prices.pdf` / `…-senza-prezzi.pdf`, pagina `/brochure-pdf/<lingua>-list/`): servizi ed extra come semplice elenco, senza campi, note né dicitura fiscale.

**Video:** i trailer originali stanno in `src/assets/trailers/` (esclusi da git, troppo pesanti). Le clip per il sito si generano con `node scripts/make-clips.mjs` (ffmpeg da `@ffmpeg-installer/ffmpeg`) in `public/videos/`: hero in loop (orizzontale 1080p e verticale per mobile) e anteprime delle card film al passaggio del mouse su desktop. Autoplay solo se non c'è "riduci movimento", risparmio dati o connessione lenta; il trailer completo con audio resta su Vimeo, al click.

I testi di partenza vengono dal sito Framer: `https://delightful-plans-781348--build-luxury-portfolio-xdyarmjqp.framer.app/`. I diari di Imani & John e Daniel & Josiane vanno ancora scritti dal proprietario.

## Nomi delle foto (SEO)

Ogni foto caricata nel sito (diari, portfolio, guide, pagine) ha un **nome descrittivo in inglese**: Google lo legge e il build di Astro lo conserva (`41-bride-groom-kiss-fireworks.Xy12ab.webp`).

- Minuscole e trattini, niente spazi, `_`, `&`, accenti. 3–6 parole su cosa si vede.
- Parole generiche che la gente cerca (`bride`, `groom`, `bride-groom`, `bridesmaids`, `wedding-cake`), **mai i nomi degli sposi**: quelli stanno solo nel nome della cartella del diario.
- La location quando si vede (`21-bride-groom-vows-villa-arvedi.jpg`).
- Numero d'ordine davanti dove l'ordine conta: diari `NN-` (la `01-` è la copertina), portfolio `NNNN-` (è l'id dei testi alternativi in `src/data/portfolio.ts` ed è anche l'ordine nella sezione; le prime 9 sono quelle mostrate subito). Le foto usate da guide, Servizi e pagina planner che non sono nel portfolio stanno in `src/assets/photos/`.
- Vietati i nomi da fotocamera o generici (`IMG_1234`, `DSC_0001`, `01.jpg`).
- Strumenti: `npm run photos:suggest -- <cartella>` propone i nomi dai testi alternativi del diario inglese (poi si correggono a mano, es. `couple` → `bride` / `groom`); `npm run photos:rename -- <vecchio> <nuovo>` (o `-- --map file.json`) rinomina con `git mv` e aggiorna i riferimenti in `src/`; `npm run photos:check` controlla tutto. Lo stesso controllo blocca i commit (hook in `.githooks/`, attivato da `npm run sync`).

## Correzioni ai testi (autorizzate)

- `our approch` → `our approach`
- `toghether` → `together`
- `revelead` → `revealed`
- `FRASE PER CALL TO ACTION` (segnaposto in About Us): **non pubblicare**. Chiedi il testo vero.

## SEO

- **Versione di prova non indicizzata:** finché `site.indexable` in `src/data/site.ts` è `false`, ogni pagina ha `<meta name="robots" content="noindex, nofollow">`. Metterlo a `true` solo al lancio sul dominio definitivo.
- **Migrazione dal vecchio sito (al lancio, solo con il via del proprietario):** il vecchio sito Squarespace `pandabrosproductions.com` va reindirizzato con 301 pagina per pagina. Worker separato in `redirects/` (tabella in `redirects/index.ts`, controllo `node redirects/check.mjs` dopo il build), pubblicato solo al lancio con `npx wrangler deploy -c redirects/wrangler.jsonc`; gestisce anche `pandawedding.it` → `www.pandawedding.it`. Ordine: domini su Cloudflare (copiando prima tutti i record DNS, posta compresa) → `www.pandawedding.it` come dominio del Worker del sito → `indexable: true` → Worker dei redirect → Search Console (verifica dei due domini, sitemap, "Cambio di indirizzo") → scheda Google rinominata in PandA Wedding con il nuovo sito → Instagram e portali. Il vecchio dominio non deve mai scadere; Squarespace si chiude solo dopo aver verificato i redirect. Il nome precedente è nei dati strutturati come `alternateName`.
- Una sola `<title>` e meta description per pagina, in coerenza con il brand "PandA Wedding" (il sito Framer usa "Panda Foto Video Molinaroli": da decidere con il proprietario).
- Open Graph e Twitter card con immagine dedicata, `sitemap.xml`, `robots.txt`, dati strutturati `LocalBusiness` / `Photographer`.
- Testi alternativi (`alt`) descrittivi su tutte le immagini. **Mai i nomi degli sposi** né negli alt né nei nomi dei file (vedi "Nomi delle foto"): `bride` / `groom` / `bride and groom`, in italiano `la sposa` / `lo sposo` / `gli sposi`; la location quando si vede, frasi naturali, niente elenchi di parole chiave. I nomi restano nei titoli e nel testo dei diari. Unica eccezione: Pierluigi e Alberto. La copertina di un diario ha il suo alt nel campo `coverAlt` del Markdown.
- Lingue: vedi "Lingue" (inglese su `/`, italiano su `/it/`, hreflang).

## PostHog

Inizializza con `api_host: "https://eu.i.posthog.com"`. Sul dominio si userà un reverse proxy (`/ingest`) per non perdere dati con gli ad-blocker.

**Consenso:** al caricamento PostHog parte **disattivato** (`opt_out_capturing_by_default: true`). Si attiva solo dopo l'accettazione nel banner cookie. Il banner ha "Accetta" e "Rifiuta" con pari evidenza. Implementato in `src/scripts/analytics.ts` + `src/components/CookieBanner.astro`: lo script di PostHog si carica **solo dopo** "Accetta" (prima nessuna richiesta), scelta in `localStorage` (`consent`), si riapre con `[data-cookie-settings]` (footer, cookie policy). Eventi da `data-track` e dai click su film/diari/email. Testi di privacy e cookie policy in `src/data/legal.ts`: bozza da far verificare a un consulente.

**Eventi personalizzati:**

| Evento | Quando |
|---|---|
| `cta_click` | Click su un bottone CTA (proprietà: `label`, `page`, `position`) |
| `contact_form_start` | Primo campo compilato |
| `contact_form_submit` | Invio riuscito (senza dati personali nelle proprietà) |
| `brochure_request` | Richiesta brochure inviata (senza l'email) |
| `film_request` | Richiesta di un film completo inviata (senza dati) |
| `click_whatsapp` / `click_email` | Click sui contatti diretti |
| `film_play` | Avvio di un video (proprietà: `film`) |
| `diary_open` | Apertura di un Real Wedding (proprietà: `slug`) |
| `row_scroll` | Scorrimento di una riga orizzontale (proprietà: `row`) |

Attiva anche pageview automatica, UTM e scroll depth. Funnel da configurare: visita → pagina film o portfolio → Contatti → `contact_form_submit`.

**Privacy:** non inviare mai a PostHog nome, email o telefono di chi compila il form.

## Privacy e legale

- Pagine `/privacy` e `/cookie-policy`.
- I video Vimeo impostano cookie e tracker: mostra prima un'**anteprima statica** e carica l'iframe (con `dnt=1`) solo al click, previo consenso.
- Dati societari nel footer (in `src/data/site.ts`): *Panda Bros. Productions di Molinaroli Alberto*, Via Pontesello 9, 37030 Colognola ai Colli (VR), P.IVA 04207220239 (confermati dal proprietario il 03/11/2026). Compaiono anche nei dati strutturati e nella privacy policy.

## Da definire con il proprietario

- Font usato per l'email in Contatti (sembra un serif) e per i campi del form (sembra un altro sans). Se non indicato, Josefin Sans.
- Testi e foto di Portfolio, Wedding Films e Real Weddings.
- Dominio e registrar.
