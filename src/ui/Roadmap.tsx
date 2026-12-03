// Roadmap: tutti i progetti insieme, una colonna per progetto con la sua linea di task dall'alto in basso.
// Gli stati sono quelli del grafo: un clic sul cerchio mette in corso o segna fatta, e la Home lo vede subito.
// Le colonne si riordinano trascinando la testata e si chiudono al solo nome con un clic sul nome.
// Il trascinamento usa gli eventi del puntatore: dentro la finestra di Tauri il drag & drop HTML lo prende Windows.
import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import {
  cambiaStato,
  impostaInizio,
  roadmapProgetti,
  spostaNellOrdine,
  type Esito,
  type EsitoStato,
  type OpzioniStato,
  type Progetto,
  type RoadmapProgetto,
  type Stato,
  type VoceRoadmap,
} from "../regole";
import { ETICHETTE_PRIORITA } from "./aspetto";
import { Conferma } from "./Dialoghi";
import { CampoInizio, etichettaInizio, propostaInizio } from "./Inizio";
import { Icona, TERN } from "./schermo";

type Props = {
  progetti: Progetto[];
  ordine: string[];
  chiuse: string[];
  applica: (esito: Esito) => boolean;
  onOrdine: (ordine: string[]) => void;
  onChiuse: (chiuse: string[]) => void;
};

// Oltre questi pixel la pressione sulla testata diventa un trascinamento, sotto resta un clic.
const SOGLIA_TRASCINAMENTO = 5;

const oggiPerEsteso = () =>
  new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });

export function Roadmap({ progetti, ordine, chiuse, applica, onOrdine, onChiuse }: Props) {
  const linee = roadmapProgetti(progetti, ordine);
  const ids = linee.map((l) => l.progetto.id);
  const [controsenso, setControsenso] = useState<{ messaggio: string; conferma: () => void } | null>(null);
  const trascina = useTrascinamento(ids, (id, primaDi) => onOrdine(spostaNellOrdine(ids, id, primaDi)));

  const applicaStato = (comando: (opzioni: OpzioniStato) => EsitoStato) => {
    const esito = comando({});
    if (esito.tipo !== "richiedeConferma") {
      applica(esito);
      return;
    }
    setControsenso({
      messaggio: esito.controsenso,
      conferma: () => {
        const confermato = comando({ confermato: true });
        if (confermato.tipo !== "richiedeConferma") applica(confermato);
      },
    });
  };

  const alterna = (id: string) => onChiuse(chiuse.includes(id) ? chiuse.filter((c) => c !== id) : [...chiuse, id]);
  // Alt + frecce sulla testata: lo stesso spostamento del trascinamento, da tastiera.
  const sposta = (id: string, verso: -1 | 1) => {
    const i = ids.indexOf(id);
    const j = i + verso;
    if (j < 0 || j >= ids.length) return;
    onOrdine(spostaNellOrdine(ids, id, verso === -1 ? ids[j] : (ids[j + 1] ?? null)));
  };
  const primaFerma = linee.findIndex((l) => !l.attivo);

  return (
    <section className="roadmap" aria-label="Roadmap">
      <header className="roadmap-testa">
        <h2 className={TERN ? "t-page-title" : undefined}>Roadmap</h2>
        <p className="roadmap-oggi">{oggiPerEsteso()}</p>
      </header>
      {linee.length === 0 ? (
        <div className={TERN ? "t-empty" : "vuoto"}>
          {TERN && (
            <span className="t-empty-ic">
              <Icona nome="columns" />
            </span>
          )}
          <p className={TERN ? "t-empty-title" : undefined}>Nessun progetto</p>
          <p>Crea un progetto dalla Home: qui compare la sua linea di task.</p>
        </div>
      ) : (
        <div className={`roadmap-colonne${trascina.attivo ? " trascinando" : ""}`} ref={trascina.contenitore}>
          {linee.map((linea, i) => (
            <Colonna
              key={linea.progetto.id}
              indice={i}
              linea={linea}
              chiusa={chiuse.includes(linea.progetto.id)}
              primaFerma={i === primaFerma && i > 0}
              trascinata={trascina.id === linea.progetto.id}
              cadeQui={trascina.primaDi === linea.progetto.id}
              onPremi={(e) => trascina.premi(e, linea.progetto.id)}
              onAlterna={() => {
                if (!trascina.appenaTrascinato()) alterna(linea.progetto.id);
              }}
              onSposta={(verso) => sposta(linea.progetto.id, verso)}
              applica={applica}
              applicaStato={applicaStato}
            />
          ))}
          <div className={`roadmap-fondo${trascina.attivo && trascina.primaDi === null ? " cade-qui" : ""}`} />
        </div>
      )}
      {controsenso && (
        <Conferma
          titolo="Controsenso"
          messaggio={controsenso.messaggio}
          etichettaConferma="Conferma"
          onAnnulla={() => setControsenso(null)}
          onConferma={() => {
            setControsenso(null);
            controsenso.conferma();
          }}
        />
      )}
    </section>
  );
}

function Colonna(props: {
  indice: number;
  linea: RoadmapProgetto;
  chiusa: boolean;
  primaFerma: boolean;
  trascinata: boolean;
  cadeQui: boolean;
  onPremi: (e: PointerEvent<HTMLButtonElement>) => void;
  onAlterna: () => void;
  onSposta: (verso: -1 | 1) => void;
  applica: (esito: Esito) => boolean;
  applicaStato: (comando: (opzioni: OpzioniStato) => EsitoStato) => void;
}) {
  const { linea, chiusa } = props;
  const { progetto, attivo, voci } = linea;
  const inCorso = voci.filter((v) => v.task.stato === "inCorso").length;
  const classi = [
    "roadmap-colonna",
    TERN && "t-lane",
    chiusa && "chiusa",
    !attivo && "ferma",
    props.primaFerma && "prima-ferma",
    props.trascinata && "trascinata",
    props.cadeQui && "cade-qui",
  ]
    .filter(Boolean)
    .join(" ");
  const suTasto = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    props.onSposta(e.key === "ArrowLeft" ? -1 : 1);
  };
  return (
    <section
      className={classi}
      data-progetto={progetto.id}
      data-attivo={attivo}
      aria-label={progetto.nome}
      style={{ "--i": props.indice } as CSSProperties}
    >
      <button
        className={`roadmap-colonna-testa${TERN ? " t-lane-head" : ""}`}
        aria-expanded={!chiusa}
        title={`${chiusa ? "Apri" : "Chiudi"} «${progetto.nome}». Trascina per spostare la colonna (anche Alt + frecce).`}
        onPointerDown={props.onPremi}
        onClick={props.onAlterna}
        onKeyDown={suTasto}
      >
        <span className="roadmap-colonna-nome">{progetto.nome}</span>
        {inCorso > 0 && (
          <span className="roadmap-in-corso" title={`${inCorso} in corso`}>
            <span className={TERN ? "t-dot live" : "pallino-in-corso"} aria-hidden="true" />
            {TERN && <span className="t-count">{inCorso}</span>}
          </span>
        )}
        <span className="roadmap-chevron" aria-hidden="true">
          {TERN ? <Icona nome="chev" /> : "▾"}
        </span>
      </button>
      {!chiusa && (
        <div className="roadmap-colonna-corpo">
          {!attivo && voci.length > 0 && <p className="roadmap-nota">Nulla in corso. Da cominciare:</p>}
          {voci.length === 0 ? (
            <p className="roadmap-nota">Nessuna task da fare.</p>
          ) : (
            <ol className="roadmap-linea">
              {voci.map((voce, i) => (
                <Tappa
                  key={voce.task.id}
                  voce={voce}
                  successiva={voci[i + 1]}
                  precedente={voci[i - 1]}
                  progetto={progetto}
                  applica={props.applica}
                  applicaStato={props.applicaStato}
                />
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}

// Prossimo stato col clic sul cerchio: da fare → in corso → fatta. Una fatta si riapre dalla Home.
const PROSSIMO: Partial<Record<Stato, Stato>> = { daFare: "inCorso", inCorso: "fatta" };
const AZIONE: Partial<Record<Stato, string>> = { daFare: "Metti in corso", inCorso: "Segna fatta" };

function Tappa(props: {
  voce: VoceRoadmap;
  precedente?: VoceRoadmap;
  successiva?: VoceRoadmap;
  progetto: Progetto;
  applica: (esito: Esito) => boolean;
  applicaStato: (comando: (opzioni: OpzioniStato) => EsitoStato) => void;
}) {
  const { voce, progetto } = props;
  const { task } = voce;
  const [modifica, setModifica] = useState(false);
  const prossimo = PROSSIMO[task.stato];
  // Il tratto verso la tappa dopo: pieno fin dove il lavoro è arrivato, acceso verso la task in corso, a puntini dopo.
  const dopo = props.successiva?.task.stato;
  const tratto = dopo === undefined ? null : dopo === "daFare" ? "aspetta" : dopo === "inCorso" ? "corrente" : "percorso";
  const orario = task.inizio ? etichettaInizio(task.inizio) : null;
  const titoloCerchio = prossimo
    ? `${AZIONE[task.stato]} «${task.titolo}»`
    : `«${task.titolo}» è fatta. Si riapre dalla Home.`;

  return (
    <li
      className={`tappa stato-${task.stato} priorita-${voce.priorita}${voce.bloccata ? " bloccata" : ""}${tratto ? ` tratto-${tratto}` : ""}`}
    >
      <div className="tappa-ora">
        {modifica ? (
          <CampoInizio
            inizio={task.inizio}
            proposta={task.inizio ? undefined : propostaInizio(props.precedente?.task.inizio)}
            autoFocus
            onCambia={(inizio) => props.applica(impostaInizio(progetto, task.id, inizio))}
            onFine={() => setModifica(false)}
          />
        ) : (
          <button
            className={`tappa-orario${orario ? "" : " vuoto"}${voce.orarioInConflitto ? " in-conflitto" : ""}`}
            disabled={task.stato === "fatta"}
            onClick={() => setModifica(true)}
            aria-label={orario ? `Inizio ${orario.giorno ?? "oggi"} alle ${orario.ora}: cambia` : `Imposta l'ora d'inizio di «${task.titolo}»`}
            title={
              voce.orarioInConflitto
                ? "Inizia prima di una task da cui dipende: la linea segue la dipendenza"
                : task.stato === "fatta"
                  ? undefined
                  : "Ora d'inizio"
            }
          >
            {orario ? (
              <>
                {orario.giorno && <span className={`tappa-giorno${orario.passato ? " passato" : ""}`}>{orario.giorno}</span>}
                <span className="tappa-ore">{orario.ora}</span>
              </>
            ) : TERN ? (
              <Icona nome="clock" />
            ) : (
              "--:--"
            )}
          </button>
        )}
      </div>
      <div className="tappa-perno">
        {prossimo ? (
          <button
            className="tappa-cerchio"
            aria-label={titoloCerchio}
            title={titoloCerchio}
            onClick={() => props.applicaStato((opzioni) => cambiaStato(progetto, task.id, prossimo, opzioni))}
          >
            <Segno stato={task.stato} />
          </button>
        ) : (
          <span className="tappa-cerchio" role="img" aria-label={titoloCerchio} title={titoloCerchio}>
            <Segno stato={task.stato} />
          </span>
        )}
      </div>
      <div className="tappa-testo">
        <span className="tappa-titolo">{task.titolo}</span>
        {task.stato !== "fatta" && (
          <span className="tappa-segni">
            <span
              className={`tappa-priorita priorita-${voce.priorita}`}
              role="img"
              aria-label={`Priorità ${ETICHETTE_PRIORITA[voce.priorita]}`}
              title={`Priorità ${ETICHETTE_PRIORITA[voce.priorita]}`}
            />
            {voce.bloccata && (
              <span className="tappa-bloccata" role="img" aria-label="Bloccata" title="Bloccata: dipende da una task non fatta">
                {TERN ? <Icona nome="lock" /> : "🔒"}
              </span>
            )}
          </span>
        )}
      </div>
    </li>
  );
}

// Dentro il cerchio: la spunta disegnata quando è fatta, il nucleo che respira quando è in corso.
function Segno({ stato }: { stato: Stato }) {
  if (stato === "fatta") {
    return (
      <svg className="tappa-spunta" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M4 8.4l2.6 2.6L12 5.4" />
      </svg>
    );
  }
  if (stato === "inCorso") return <span className="tappa-nucleo" aria-hidden="true" />;
  return null;
}

// Trascinamento delle colonne con il puntatore. «primaDi» è la colonna davanti a cui cadrebbe, null in fondo.
function useTrascinamento(ids: string[], onLascia: (id: string, primaDi: string | null) => void) {
  const contenitore = useRef<HTMLDivElement>(null);
  const [stato, setStato] = useState<{ id: string; primaDi: string | null; dx: number } | null>(null);
  const partenza = useRef<{ id: string; x: number; y: number; attivo: boolean } | null>(null);
  const ultimo = useRef(0);

  // La colonna afferrata segue il puntatore in orizzontale; le altre restano ferme e una linea segna dove cadrà.
  useLayoutEffect(() => {
    const el = stato && contenitore.current?.querySelector<HTMLElement>(`[data-progetto="${stato.id}"]`);
    if (!el) return;
    el.style.translate = `${stato.dx}px 0`;
    return () => {
      el.style.translate = "";
    };
  }, [stato]);

  // I progetti attivi stanno sempre prima dei fermi: una colonna si sposta solo tra quelle del suo gruppo.
  // Lasciata oltre l'ultima del gruppo, va davanti alla prima del gruppo dopo (o in fondo).
  const dove = (x: number, id: string): string | null => {
    const tutte = [...(contenitore.current?.querySelectorAll<HTMLElement>("[data-progetto]") ?? [])];
    const gruppo = tutte.find((c) => c.dataset.progetto === id)?.dataset.attivo;
    const stesse = tutte.filter((c) => c.dataset.attivo === gruppo && c.dataset.progetto !== id);
    const prima = stesse.find((c) => {
      const r = c.getBoundingClientRect();
      return x < r.left + r.width / 2;
    });
    if (prima) return prima.dataset.progetto!;
    return tutte.find((c) => c.dataset.attivo !== gruppo && gruppo === "true")?.dataset.progetto ?? null;
  };

  const premi = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0 || ids.length < 2) return;
    partenza.current = { id, x: e.clientX, y: e.clientY, attivo: false };
    const bersaglio = e.currentTarget;
    const muovi = (ev: globalThis.PointerEvent) => {
      const p = partenza.current!;
      const dx = ev.clientX - p.x;
      if (!p.attivo) {
        if (Math.hypot(dx, ev.clientY - p.y) < SOGLIA_TRASCINAMENTO) return;
        p.attivo = true;
        bersaglio.setPointerCapture(ev.pointerId);
      }
      setStato({ id, dx, primaDi: dove(ev.clientX, id) });
    };
    const fine = (ev: globalThis.PointerEvent) => {
      window.removeEventListener("pointermove", muovi);
      window.removeEventListener("pointerup", fine);
      window.removeEventListener("pointercancel", fine);
      const p = partenza.current;
      partenza.current = null;
      setStato(null);
      if (!p?.attivo) return;
      ultimo.current = performance.now();
      if (ev.type === "pointerup") onLascia(id, dove(ev.clientX, id));
    };
    window.addEventListener("pointermove", muovi);
    window.addEventListener("pointerup", fine);
    window.addEventListener("pointercancel", fine);
  };

  // Lasciata dov'era già, la colonna non si sposta: niente segno di dove cade.
  const fermo = stato !== null && stato.primaDi === (ids[ids.indexOf(stato.id) + 1] ?? null);
  return {
    contenitore,
    premi,
    attivo: stato !== null,
    id: stato?.id ?? null,
    primaDi: stato && !fermo ? stato.primaDi : undefined,
    // Il clic che arriva subito dopo il rilascio di un trascinamento non chiude la colonna.
    appenaTrascinato: () => performance.now() - ultimo.current < 250,
  };
}
