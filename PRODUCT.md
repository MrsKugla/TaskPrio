# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

App desktop Tauri 2 per Windows (WebView2): l'interfaccia è una pagina web dentro una finestra nativa. Vedi `docs/adr/0001-tauri-react-sqlite-locale.md`.

## Users

Una persona sola, Benedetta, che lavora su più progetti in parallelo, ognuno con molte task collegate tra loro. Ha l'ADHD: regole e priorità applicate a memoria non funzionano, servono a colpo d'occhio.

## Product Purpose

TaskPrio mostra ogni progetto come un grafo di task e applica da solo le regole di priorità (una task bloccante va prima di quelle che blocca, una presto alta ignorata troppo a lungo diventa alta). Successo: aprire l'app e capire subito cosa fare adesso, cosa blocca cosa e cosa fare quando un test fallisce.

## Positioning

Le regole di priorità sono automatiche e a catena sulle dipendenze, e ogni task porta con sé rischi, test e piani B (la catena di verifica): non è una lista di cose da fare né una kanban.

## Operating Context

- Uso quotidiano alla scrivania, su Windows, accanto agli altri strumenti di lavoro.
- Home: il grafo di un progetto alla volta, con filtri, focus e la tendina dei dettagli.
- Roadmap: tutti i progetti insieme, una colonna verticale per progetto, per pianificare la giornata con l'ora d'inizio delle task.
- Dati solo in locale (SQLite), con esporta/importa per spostarli su un altro PC.

## Capabilities and Constraints

- Termini fissati in `GLOSSARY.md` (task, dipendenza, bloccata, priorità, rischio, test, piano B, sezione, costo focus, costo tempo).
- Stati scelti a mano: da fare, in corso, fatta; una task fatta è in sola lettura finché non si riapre. Bloccata è calcolata.
- Le regole vivono in `src/regole` (TypeScript, testate); il backend Rust salva e carica soltanto.
- Lingua dell'interfaccia: italiano.

## Brand Commitments

- Due stili scelti nelle Impostazioni: «Arcade» (tasti 3D, effetto CRT) e «Tern» (componenti di tern-ui, derivati da Tern, con permesso dell'autore), ciascuno chiaro o scuro; nello stile Tern anche i colori Titanium (solo scuro).
- Nessun colore scritto fuori dai token del tema in uso.

## Evidence on Hand

Nessun dato reale da mostrare fuori dall'app: è uno strumento personale, senza clienti né testimonianze.

## Product Principles

1. A colpo d'occhio prima di tutto: priorità, stato e blocchi si leggono senza aprire nulla.
2. Le regole decidono, la persona conferma: i controsensi chiedono «Sei sicura?» invece di essere vietati.
3. Ogni vista modifica gli stessi dati: grafo, tendina e roadmap restano sincronizzati.
4. Pochi passi tra «ho capito» e «fatto»: un clic per far avanzare una task.

## Accessibility & Inclusion

Pensata per l'ADHD: poco testo, stato visibile, azioni immediate. Le animazioni che portano informazione (in corso, verso delle dipendenze) restano anche con «riduci il movimento».
