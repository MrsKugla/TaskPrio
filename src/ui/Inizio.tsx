// Ora d'inizio di una task: come si scrive, come si mostra, il campo per sceglierla.
// Il valore è in ora locale, senza fuso, nel formato di <input type="datetime-local">: «2026-12-03T10:00».
import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type RefObject } from "react";
import { Icona, TERN } from "./schermo";

const due = (n: number) => String(n).padStart(2, "0");
const formato = (d: Date) => `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}T${due(d.getHours())}:${due(d.getMinutes())}`;
const daTesto = (inizio: string) => {
  const [data, ora] = inizio.split("T");
  const [anno, mese, giorno] = data.split("-").map(Number);
  const [ore, minuti] = ora.split(":").map(Number);
  return new Date(anno, mese - 1, giorno, ore, minuti);
};

const GIORNI = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
const MS_AL_GIORNO = 24 * 60 * 60 * 1000;

// Oggi solo l'ora; gli altri giorni anche il giorno, così l'orario di ieri non si scambia per quello di oggi.
export function etichettaInizio(inizio: string, ora = new Date()): { giorno?: string; ora: string; passato: boolean } {
  const data = daTesto(inizio);
  const mezzanotte = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const scarto = Math.round((mezzanotte(data) - mezzanotte(ora)) / MS_AL_GIORNO);
  const giorno =
    scarto === 0 ? undefined : scarto === -1 ? "ieri" : scarto === 1 ? "domani" : `${GIORNI[data.getDay()]} ${data.getDate()}`;
  return { giorno, ora: inizio.slice(11, 16), passato: scarto < 0 };
}

// Proposta per una task senza orario: un'ora dopo quella prima di lei, altrimenti la prossima ora piena.
export function propostaInizio(precedente: string | undefined, ora = new Date()): string {
  if (precedente) return formato(new Date(daTesto(precedente).getTime() + 60 * 60 * 1000));
  const prossima = new Date(ora);
  prossima.setHours(ora.getHours() + 1, 0, 0, 0);
  return formato(prossima);
}

// Si salva uscendo dal campo o con Invio, non a ogni tasto: a metà scrittura il valore non è ancora un orario.
// Un orario lasciato a metà non si salva e torna quello di prima; il campo svuotato toglie l'orario.
// Con una «proposta» il campo parte da lì: uscendo senza toccarla non si salva nulla, Invio la conferma.
// Nello stile tern il calendario è quello di TaskPrio (Calendario, sotto) al posto di quello di Windows:
// si apre col bottone a destra, con Alt+↓ o F4. Si scrive nel campo come prima.
export function CampoInizio(props: {
  inizio?: string;
  proposta?: string;
  autoFocus?: boolean;
  id?: string;
  onCambia: (inizio: string | null) => void;
  onFine?: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const guscio = useRef<HTMLSpanElement>(null);
  const [calendario, setCalendario] = useState(false);
  // Invio ed Esc chiudono il campo: l'uscita che segue non deve salvare una seconda volta.
  const chiuso = useRef(false);
  const iniziale = props.inizio ?? props.proposta ?? "";
  const salva = (anche: "sempre" | "seCambiato") => {
    const campo = ref.current;
    if (!campo || chiuso.current) return;
    if (campo.validity.badInput) {
      campo.value = iniziale;
      return;
    }
    const valore = campo.value || null;
    const cambiato = (valore ?? "") !== iniziale;
    if ((anche === "sempre" || cambiato) && valore !== (props.inizio ?? null)) props.onCambia(valore);
  };
  // Conferma (Invio o «Fatto»): salva e chiude il campo della roadmap; nella tendina il campo resta, senza fuoco.
  const conferma = () => {
    salva("sempre");
    setCalendario(false);
    if (props.onFine) {
      chiuso.current = true;
      props.onFine();
    } else ref.current!.blur();
  };
  // Il fuoco che passa dal campo al calendario (o indietro) resta dentro: si salva solo uscendo da entrambi.
  const esci = (e: FocusEvent) => {
    if (guscio.current?.contains(e.relatedTarget as Node | null)) return;
    setCalendario(false);
    salva("seCambiato");
    props.onFine?.();
  };
  const suTasto = (e: KeyboardEvent<HTMLInputElement>) => {
    if (TERN && (e.key === "F4" || (e.altKey && e.key === "ArrowDown"))) {
      e.preventDefault();
      setCalendario(true);
    } else if (e.key === "Enter") {
      e.preventDefault();
      conferma();
    } else if (e.key === "Escape" && props.onFine && !calendario) {
      e.preventDefault();
      e.stopPropagation();
      chiuso.current = true;
      props.onFine();
    }
  };
  return (
    <span
      ref={guscio}
      className="campo-inizio"
      onBlur={esci}
      // Esc col calendario aperto chiude solo il calendario, ovunque sia il fuoco (campo, bottone, pannello).
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !calendario) return;
        e.preventDefault();
        e.stopPropagation();
        setCalendario(false);
        ref.current!.focus();
      }}
    >
      <input
        ref={ref}
        id={props.id}
        key={props.inizio ?? ""}
        className="t-input"
        type="datetime-local"
        defaultValue={iniziale}
        autoFocus={props.autoFocus}
        onKeyDown={suTasto}
      />
      {TERN && (
        <button
          type="button"
          className="campo-inizio-apri"
          aria-label="Scegli data e ora"
          aria-expanded={calendario}
          title="Scegli data e ora (Alt+↓)"
          onClick={() => setCalendario((a) => !a)}
        >
          <Icona nome="calendar" />
        </button>
      )}
      {calendario && (
        <Calendario
          ancora={guscio}
          valore={ref.current?.value || ""}
          proposta={iniziale || propostaInizio(undefined)}
          onScegli={(valore) => {
            ref.current!.value = valore;
          }}
          onFatto={conferma}
        />
      )}
    </span>
  );
}

const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
const SETTIMANA = ["lun", "mar", "mer", "gio", "ven", "sab", "dom"];
const ORE = Array.from({ length: 24 }, (_, i) => i);
const MINUTI = Array.from({ length: 60 }, (_, i) => i);
// Anni nella vista dei mesi: qualche anno prima e dopo quello mostrato, come la lista del calendario di Windows.
const ANNI_PRIMA = 3;
const ANNI_DOPO = 8;

const stessoGiorno = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// Il calendario: in cima mese e anno (un clic apre la lista di anni e mesi) con le frecce, sotto i giorni,
// a destra le colonne di ore e minuti, in fondo «Cancella», «Oggi» e «Fatto». Come quello di Windows.
// Ogni scelta scrive subito nel campo; si salva con «Fatto», Invio o uscendo.
// Sta nello strato in cima alla pagina (popover), così le colonne che scorrono non lo tagliano.
function Calendario(props: {
  ancora: RefObject<HTMLSpanElement | null>;
  valore: string;
  proposta: string;
  onScegli: (valore: string) => void;
  onFatto: () => void;
}) {
  const pannello = useRef<HTMLDivElement>(null);
  const [valore, setValore] = useState(props.valore);
  const scelta = valore ? daTesto(valore) : null;
  const base = scelta ?? daTesto(props.proposta);
  const [mostrato, setMostrato] = useState({ anno: base.getFullYear(), mese: base.getMonth() });
  const [vista, setVista] = useState<"giorni" | "mesi">("giorni");
  const [annoAperto, setAnnoAperto] = useState(mostrato.anno);
  const oggi = new Date();

  const scegli = (d: Date) => {
    const testo = formato(d);
    setValore(testo);
    props.onScegli(testo);
  };
  // Scegliere il giorno tiene l'ora, scegliere l'ora tiene il giorno. Partendo da vuoto, l'ora è quella proposta.
  const conGiorno = (anno: number, mese: number, giorno: number) =>
    new Date(anno, mese, giorno, base.getHours(), base.getMinutes());
  const conOra = (ore: number, minuti: number) =>
    new Date(base.getFullYear(), base.getMonth(), base.getDate(), ore, minuti);

  // Sotto il campo, allineato a sinistra; sopra se sotto non c'è posto. Segue il campo se la pagina scorre.
  useLayoutEffect(() => {
    const el = pannello.current!;
    el.showPopover();
    const posiziona = () => {
      const campo = props.ancora.current?.getBoundingClientRect();
      if (!campo) return;
      const { width, height } = el.getBoundingClientRect();
      const sotto = campo.bottom + 6 + height <= innerHeight - 8;
      el.style.top = `${sotto ? campo.bottom + 6 : Math.max(8, campo.top - 6 - height)}px`;
      el.style.left = `${Math.max(8, Math.min(campo.left, innerWidth - width - 8))}px`;
      el.classList.toggle("sopra", !sotto);
    };
    posiziona();
    addEventListener("scroll", posiziona, true);
    addEventListener("resize", posiziona);
    return () => {
      removeEventListener("scroll", posiziona, true);
      removeEventListener("resize", posiziona);
    };
  }, [props.ancora]);

  // Ore e minuti scelti stanno al centro della loro colonna, tra le due sfumature: all'apertura e ogni volta
  // che l'ora cambia da fuori la colonna (scritta nel campo, «Oggi»). Il clic su una voce la lascia dov'è.
  const oreMinuti = scelta ? scelta.getHours() * 60 + scelta.getMinutes() : -1;
  const primaVolta = useRef(true);
  useLayoutEffect(() => {
    const liscio = !primaVolta.current;
    primaVolta.current = false;
    for (const colonna of pannello.current!.querySelectorAll<HTMLElement>(".cal-colonna")) {
      if (liscio && colonna.contains(document.activeElement)) continue;
      const attiva = colonna.querySelector<HTMLElement>("[aria-selected='true']");
      if (!attiva) continue;
      const [c, a] = [colonna.getBoundingClientRect(), attiva.getBoundingClientRect()];
      colonna.scrollBy({ top: a.top + a.height / 2 - (c.top + c.height / 2), behavior: liscio ? "smooth" : "instant" });
    }
  }, [oreMinuti]);

  // Nella vista dei mesi l'anno aperto si vede intero.
  useLayoutEffect(() => {
    if (vista === "mesi") pannello.current!.querySelector(".cal-anno.aperto")?.scrollIntoView({ block: "nearest" });
  }, [vista, annoAperto]);

  const spostaMese = (passo: number) => {
    const d = new Date(mostrato.anno, mostrato.mese + passo, 1);
    setMostrato({ anno: d.getFullYear(), mese: d.getMonth() });
  };

  // Frecce sui giorni: un giorno o una settimana, cambiando mese se serve; PagSu e PagGiù un mese.
  const suTastoGiorni = (e: KeyboardEvent) => {
    const passi: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let nuovo: Date | null = null;
    if (e.key in passi) nuovo = conGiorno(base.getFullYear(), base.getMonth(), base.getDate() + passi[e.key]);
    else if (e.key === "PageUp" || e.key === "PageDown") {
      const passo = e.key === "PageUp" ? -1 : 1;
      const ultimo = new Date(base.getFullYear(), base.getMonth() + passo + 1, 0).getDate();
      nuovo = conGiorno(base.getFullYear(), base.getMonth() + passo, Math.min(base.getDate(), ultimo));
    }
    if (!nuovo) return;
    e.preventDefault();
    scegli(nuovo);
    setMostrato({ anno: nuovo.getFullYear(), mese: nuovo.getMonth() });
    requestAnimationFrame(() => pannello.current?.querySelector<HTMLElement>(".cal-giorno[tabindex='0']")?.focus());
  };

  const primo = new Date(mostrato.anno, mostrato.mese, 1);
  const scarto = (primo.getDay() + 6) % 7;
  const giorni = Array.from({ length: 42 }, (_, i) => new Date(mostrato.anno, mostrato.mese, 1 - scarto + i));
  // Il giorno raggiungibile col Tab: quello scelto se è in questo mese, altrimenti oggi o il primo.
  const fuoco = giorni.find((d) => scelta && stessoGiorno(d, scelta) && d.getMonth() === mostrato.mese)
    ?? giorni.find((d) => stessoGiorno(d, oggi) && d.getMonth() === mostrato.mese)
    ?? primo;

  return (
    <div
      ref={pannello}
      className="calendario t-pop"
      popover="manual"
      tabIndex={-1}
      role="dialog"
      aria-label="Data e ora d'inizio"
    >
      <div className="cal-corpo">
        <div className="cal-data">
          <div className="cal-testa">
            <button
              type="button"
              className="cal-mese-anno"
              aria-expanded={vista === "mesi"}
              onClick={() => {
                setAnnoAperto(mostrato.anno);
                setVista(vista === "mesi" ? "giorni" : "mesi");
              }}
            >
              {MESI[mostrato.mese]} {mostrato.anno}
              <Icona nome="chev" />
            </button>
            {vista === "giorni" && (
              <span className="cal-frecce">
                <button type="button" className="t-btn icon sm quiet" aria-label="Mese prima" onClick={() => spostaMese(-1)}>
                  <Icona nome="chev-up" />
                </button>
                <button type="button" className="t-btn icon sm quiet" aria-label="Mese dopo" onClick={() => spostaMese(1)}>
                  <Icona nome="chev" />
                </button>
              </span>
            )}
          </div>

          {vista === "giorni" ? (
            <div className="cal-griglia" role="grid" aria-label={`${MESI[mostrato.mese]} ${mostrato.anno}`} onKeyDown={suTastoGiorni}>
              {SETTIMANA.map((g) => (
                <span key={g} className="cal-settimana" role="columnheader">
                  {g}
                </span>
              ))}
              {giorni.map((d) => {
                const fuori = d.getMonth() !== mostrato.mese;
                const attivo = scelta !== null && stessoGiorno(d, scelta);
                return (
                  <button
                    key={d.getTime()}
                    type="button"
                    role="gridcell"
                    className={`cal-giorno${fuori ? " fuori" : ""}${stessoGiorno(d, oggi) ? " oggi" : ""}`}
                    aria-selected={attivo}
                    aria-label={d.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                    tabIndex={d === fuoco ? 0 : -1}
                    onClick={() => {
                      scegli(conGiorno(d.getFullYear(), d.getMonth(), d.getDate()));
                      if (fuori) setMostrato({ anno: d.getFullYear(), mese: d.getMonth() });
                    }}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="cal-anni">
              {Array.from({ length: ANNI_PRIMA + ANNI_DOPO + 1 }, (_, i) => mostrato.anno - ANNI_PRIMA + i).map((anno) => (
                <div key={anno} className={`cal-anno${anno === annoAperto ? " aperto" : ""}`}>
                  <button
                    type="button"
                    className="cal-anno-testa"
                    aria-expanded={anno === annoAperto}
                    onClick={() => setAnnoAperto(anno === annoAperto ? NaN : anno)}
                  >
                    {anno}
                  </button>
                  {anno === annoAperto && (
                    <div className="cal-mesi">
                      {MESI.map((nome, mese) => (
                        <button
                          key={nome}
                          type="button"
                          className={`cal-mese${anno === oggi.getFullYear() && mese === oggi.getMonth() ? " oggi" : ""}`}
                          aria-selected={anno === mostrato.anno && mese === mostrato.mese}
                          aria-label={`${nome} ${anno}`}
                          onClick={() => {
                            setMostrato({ anno, mese });
                            setVista("giorni");
                          }}
                        >
                          {nome.slice(0, 3)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="cal-ora" role="group" aria-label="Ora">
          {/* Anteprima dell'ora scelta, all'altezza di mese e anno: si può anche scrivere. */}
          <CampoOra
            ore={scelta?.getHours()}
            minuti={scelta?.getMinutes()}
            onCambia={(o, m) => scegli(conOra(o, m))}
            onConferma={props.onFatto}
          />
          <div className="cal-colonne-ora">
            <ColonnaOra etichetta="Ore" voci={ORE} scelta={scelta?.getHours()} onScegli={(o) => scegli(conOra(o, base.getMinutes()))} />
            <ColonnaOra etichetta="Minuti" voci={MINUTI} scelta={scelta?.getMinutes()} onScegli={(m) => scegli(conOra(base.getHours(), m))} />
          </div>
        </div>
      </div>

      <div className="cal-piede">
        <button
          type="button"
          className="t-btn sm quiet"
          onClick={() => {
            setValore("");
            props.onScegli("");
          }}
        >
          Cancella
        </button>
        <button
          type="button"
          className="t-btn sm quiet"
          onClick={() => {
            scegli(conGiorno(oggi.getFullYear(), oggi.getMonth(), oggi.getDate()));
            setMostrato({ anno: oggi.getFullYear(), mese: oggi.getMonth() });
            setVista("giorni");
          }}
        >
          Oggi
        </button>
        <button type="button" className="t-btn sm primary" onClick={props.onFatto}>
          Fatto
        </button>
      </div>
    </div>
  );
}

// L'ora scritta a mano: «14:30», «1430», «9.5», «9». Si controlla uscendo dal campo o con Invio;
// un'ora che non esiste torna quella di prima. Invio la conferma e salva, come «Fatto».
function CampoOra(props: { ore?: number; minuti?: number; onCambia: (ore: number, minuti: number) => void; onConferma: () => void }) {
  const mostrata = props.ore === undefined ? "" : `${due(props.ore)}:${due(props.minuti!)}`;
  const [testo, setTesto] = useState(mostrata);
  const [errore, setErrore] = useState(false);
  const [prima, setPrima] = useState(mostrata);
  // Il rosso di un'ora non valida resta un attimo, anche con «riduci il movimento» che ferma lo scossone.
  useEffect(() => {
    if (!errore) return;
    const timer = setTimeout(() => setErrore(false), 1200);
    return () => clearTimeout(timer);
  }, [errore]);
  // Ore e minuti scelti nelle colonne riscrivono il campo.
  if (prima !== mostrata) {
    setPrima(mostrata);
    setTesto(mostrata);
    setErrore(false);
  }
  const convalida = (): boolean => {
    const ora = leggiOra(testo);
    if (!ora) {
      if (testo.trim() !== "" && testo !== mostrata) setErrore(true);
      setTesto(mostrata);
      return false;
    }
    setErrore(false);
    setTesto(`${due(ora.ore)}:${due(ora.minuti)}`);
    if (ora.ore !== props.ore || ora.minuti !== props.minuti) props.onCambia(ora.ore, ora.minuti);
    return true;
  };
  return (
    <input
      className={`cal-ora-anteprima${errore ? " errore" : ""}`}
      aria-label="Ora (hh:mm)"
      aria-invalid={errore}
      inputMode="numeric"
      placeholder="--:--"
      maxLength={5}
      value={testo}
      onChange={(e) => {
        const nuovo = e.target.value;
        setTesto(nuovo);
        setErrore(false);
        // Ora scritta per intero («11:10», «1110»): le colonne la seguono subito, senza aspettare l'uscita.
        const ora = /^\d{1,2}[:.,\s]\d{2}$|^\d{4}$/.test(nuovo.trim()) ? leggiOra(nuovo) : null;
        if (ora && (ora.ore !== props.ore || ora.minuti !== props.minuti)) {
          const scritta = `${due(ora.ore)}:${due(ora.minuti)}`;
          // Il campo tiene ciò che si sta scrivendo: non si riscrive col valore appena scelto.
          setPrima(scritta);
          props.onCambia(ora.ore, ora.minuti);
        }
      }}
      onFocus={(e) => e.target.select()}
      onBlur={convalida}
      onKeyDown={(e) => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        e.stopPropagation();
        // Un'ora non valida non chiude il calendario: resta quella di prima, segnata in rosso.
        if (convalida()) requestAnimationFrame(props.onConferma);
      }}
    />
  );
}

function leggiOra(testo: string): { ore: number; minuti: number } | null {
  const pulito = testo.trim();
  const parti = /^(\d{1,2})(?:[:.,\s](\d{1,2}))?$/.exec(pulito) ?? /^(\d{1,2})(\d{2})$/.exec(pulito);
  if (!parti) return null;
  const ore = Number(parti[1]);
  const minuti = Number(parti[2] ?? 0);
  return ore < 24 && minuti < 60 ? { ore, minuti } : null;
}

// Voci che le frecce fanno scorrere a ogni clic.
const PASSO_FRECCE = 3;

// Una colonna che scorre, con le frecce sopra e sotto e le voci che sfumano verso di loro.
function ColonnaOra(props: { etichetta: string; voci: number[]; scelta?: number; onScegli: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const scorri = (verso: -1 | 1) => {
    const lista = ref.current!;
    const voce = lista.querySelector<HTMLElement>(".cal-voce-ora");
    lista.scrollBy({ top: verso * PASSO_FRECCE * (voce?.offsetHeight ?? 28), behavior: "smooth" });
  };
  return (
    <div className="cal-colonna-ora">
      <button type="button" className="cal-freccia" tabIndex={-1} aria-label={`${props.etichetta}: scorri su`} onClick={() => scorri(-1)}>
        <Icona nome="chev-up" />
      </button>
      {/* Un solo punto del Tab per colonna, la voce scelta; ↑ e ↓ la cambiano. */}
      <div
        ref={ref}
        className="cal-colonna"
        role="listbox"
        aria-label={props.etichetta}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          const n = props.voci.length;
          const nuova = ((props.scelta ?? 0) + (e.key === "ArrowUp" ? -1 : 1) + n) % n;
          props.onScegli(nuova);
          requestAnimationFrame(() => {
            const voce = ref.current?.children[nuova] as HTMLElement | undefined;
            voce?.focus({ preventScroll: true });
            voce?.scrollIntoView({ block: "center", behavior: "smooth" });
          });
        }}
      >
        {props.voci.map((n) => (
          <button
            key={n}
            type="button"
            role="option"
            className="cal-voce-ora"
            aria-selected={n === props.scelta}
            tabIndex={n === (props.scelta ?? 0) ? 0 : -1}
            onClick={() => props.onScegli(n)}
          >
            {due(n)}
          </button>
        ))}
      </div>
      <button type="button" className="cal-freccia" tabIndex={-1} aria-label={`${props.etichetta}: scorri giù`} onClick={() => scorri(1)}>
        <Icona nome="chev" />
      </button>
    </div>
  );
}
