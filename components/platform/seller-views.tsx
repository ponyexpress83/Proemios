"use client";
/**
 * Home del venditore ed Ernesto, l'assistente commerciale. Ogni indicatore si
 * apre sulle trattative che lo compongono; Ernesto segnala, propone azioni da
 * confermare e scrive bozze: niente invii, sconti o impegni automatici.
 */
import { useEffect, useState } from "react";
import { api, useLoad, useRun, Tag, Card, DealDetail } from "./crm-views";

type Channel = "email" | "phone" | "whatsapp" | "sms";
type DealCard = { id: string; title: string; contact: string; stage: string; nextAction: string | null; nextActionAt: string | null; amount: number | null; lastActivityAt: string; consent: { label: "non_contattare" | "revocato" | "marketing" | "solo_richiesta"; text: string; promotional: Channel[]; request: Channel[] } | null };
const CHANNEL_LABELS: Record<Channel, string> = { email: "email", phone: "telefono", whatsapp: "WhatsApp", sms: "SMS" };
const CONSENT_CLASS = { marketing: "consent-ok", solo_richiesta: "consent-request", revocato: "consent-revoked", non_contattare: "consent-stop" } as const;
function quiet(v: string) {
  const days = Math.floor((Date.now() - new Date(v).getTime()) / 86400_000);
  return days <= 0 ? "attività oggi" : days === 1 ? "ultima attività ieri" : `ultima attività ${days} giorni fa`;
}
type Home = {
  buckets: Array<{ key: string; label: string; hint: string; deals: DealCard[] }>;
  totals: { open: number; won: number; lost: number; potentialValue: number; byConsent: { marketing: number; requestOnly: number; revoked: number; doNotContact: number } };
  commissions: { expected: { count: number; valueCents: number; note: string }; accrued: { count: number; cents: number }; held: Array<{ id: string; cents: number; reason: string; at: string }>; paid: { count: number; cents: number }; adjustments: { count: number; cents: number }; conflicts: Array<{ quoteId: string; detail: string }> };
  assistant: { enabled: boolean };
};
const eur = (c: number) => new Intl.NumberFormat("it-IT", { useGrouping: "always", style: "currency", currency: "EUR" }).format(c / 100);
const when = (v: string | null) => (v ? new Date(v).toLocaleString("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "senza data");

/** La trattativa si apre qui: in modalità HubSpot la scheda «Trattative» non c'è, il dettaglio con Ernesto sì. */
export const dealHref = (id: string) => `/spazio?tab=sales-home&deal=${id}`;
export function SellerHomeView({ user }: { user: Parameters<typeof DealDetail>[0]["user"] }) {
  const h = useLoad<Home>("crm/seller");
  const [open, setOpen] = useState<string | null>(null);
  const [deal, setDeal] = useState<string | null>(null);
  useEffect(() => { setDeal(new URLSearchParams(location.search).get("deal")); }, []);
  if (deal) return <><a className="platform-text-button" href="/spazio?tab=sales-home" onClick={(e) => { e.preventDefault(); history.replaceState(null, "", "/spazio?tab=sales-home"); setDeal(null); h.reload(); }}>← Torna alle mie vendite</a><DealDetail id={deal} user={user} /></>;
  if (h.error) return <p className="platform-error">{h.error}</p>;
  if (!h.data) return <p role="status">Caricamento…</p>;
  const d = h.data, c = d.commissions;
  const current = d.buckets.find((b) => b.key === open);
  return (
    <>
      <ErnestoToday />
      <p>{d.totals.open} trattative aperte per {d.totals.potentialValue.toLocaleString("it-IT")} € + IVA di valore potenziale · {d.totals.won} vinte · {d.totals.lost} perse. Le fasi vengono dai fatti (proposte, accettazioni, incassi), come nel Kanban.</p>
      <p><small>Permessi dei contatti aperti: {d.totals.byConsent.marketing} con promozioni autorizzate · {d.totals.byConsent.requestOnly} solo sulla richiesta · {d.totals.byConsent.revoked} con consenso revocato · {d.totals.byConsent.doNotContact} da non contattare. Le offerte si inviano solo sui canali autorizzati: il sistema blocca le altre.</small></p>
      <div className="studio-indicators">
        {d.buckets.map((b) => (
          <button key={b.key} className={`studio-indicator seller-indicator${open === b.key ? " seller-indicator-on" : ""}`} aria-pressed={open === b.key} onClick={() => setOpen(open === b.key ? null : b.key)}>
            <span>{b.label}</span><strong>{b.deals.length}</strong><small>{b.hint}</small>
          </button>
        ))}
      </div>
      {current ? (
        <Card title={current.label}>
          {!current.deals.length ? <p className="platform-empty">Niente qui.</p> : current.deals.map((x) => (
            <div className="platform-row" key={x.id}>
              <span><strong><a href={dealHref(x.id)}>{x.title}</a></strong><small>{x.contact} · {x.stage}{x.amount ? ` · ${x.amount.toLocaleString("it-IT")} € + IVA` : ""}</small><small>{x.nextAction ? `Prossima azione: ${x.nextAction} (${when(x.nextActionAt)})` : "Nessuna prossima azione"} · {quiet(x.lastActivityAt)}</small>{x.consent ? <small><span className={`consent-badge ${CONSENT_CLASS[x.consent.label]}`}>{x.consent.text}</span>{x.consent.label !== "non_contattare" ? ` Sulla richiesta: ${x.consent.request.map((c) => CHANNEL_LABELS[c]).join(", ") || "nessun canale"}${x.consent.promotional.length ? ` · offerte: ${x.consent.promotional.map((c) => CHANNEL_LABELS[c]).join(", ")}` : " · nessuna offerta"}` : " Nessun contatto, nemmeno sulla richiesta."}</small> : null}</span>
            </div>
          ))}
        </Card>
      ) : null}
      <Card title="Le tue provvigioni">
        <div className="studio-indicators">
          <div className="studio-indicator"><span>Previste</span><strong>{c.expected.count}</strong><small>{c.expected.count ? `vendite per ${eur(c.expected.valueCents)} di imponibile. ` : ""}{c.expected.note}</small></div>
          <div className="studio-indicator"><span>Maturate</span><strong>{eur(c.accrued.cents)}</strong><small>{c.accrued.count} su incassi verificati, da liquidare</small></div>
          <div className="studio-indicator"><span>Trattenute</span><strong>{eur(c.held.reduce((t, x) => t + x.cents, 0))}</strong><small>{c.held.length} in attesa di un esito</small></div>
          <div className="studio-indicator"><span>Pagate</span><strong>{eur(c.paid.cents)}</strong><small>{c.paid.count} liquidate</small></div>
          {c.adjustments.count ? <div className="studio-indicator"><span>Rettifiche</span><strong>{eur(c.adjustments.cents)}</strong><small>{c.adjustments.count} per rimborsi</small></div> : null}
        </div>
        {c.held.length ? <><h3>Perché sono trattenute</h3><ul>{c.held.map((x) => <li key={x.id}>{eur(x.cents)}: {x.reason}</li>)}</ul></> : null}
        {c.conflicts.length ? <><h3>Attribuzioni da chiarire</h3><ul>{c.conflicts.map((x) => <li key={x.quoteId}>{x.detail}</li>)}</ul><p><small>Finché il responsabile non decide, la provvigione non viene accreditata a nessuno.</small></p></> : null}
      </Card>
    </>
  );
}

type Draft = { channel: string; subject: string | null; draft: string; points: string[]; cautions: string[] };
type Signal = { key: string; level: "alta" | "media" | "bassa"; text: string; suggestion: string };
type Pending = { id: string; kind: string; summary: string; token?: string; status?: string; expiresAt: string };
type ChatDraft = { purpose: string; channel: string; subject: string | null; text: string; allowed: boolean; cautions: string[] };
const LEVEL = { alta: "warn", media: undefined, bassa: undefined } as const;

/** Panoramica di oggi: le trattative da guardare per prime, con i motivi (regole, non AI). */
export function ErnestoToday() {
  const t = useLoad<{ deals: Array<{ id: string; title: string; contact: string | null; stage: string; score: number; signals: Signal[] }> }>("crm/ernesto/today");
  if (t.error) return <p className="platform-error">{t.error}</p>;
  if (!t.data) return null;
  const top = t.data.deals.filter((d) => d.signals.length).slice(0, 5);
  return (
    <Card title="Ernesto · da guardare oggi" action={<Tag>Regole, non stime</Tag>}>
      {!top.length ? <p className="platform-empty">Nessuna trattativa con segnali importanti oggi.</p> : top.map((d) => (
        <div className="platform-row" key={d.id}>
          <span><strong><a href={dealHref(d.id)}>{d.title}</a></strong><small>{d.contact ?? "cliente"} · {d.stage}</small>{d.signals.map((s) => <small key={s.key}><Tag tone={LEVEL[s.level]}>{s.level}</Tag> {s.text}</small>)}</span>
        </div>
      ))}
    </Card>
  );
}

/** Pannello di Ernesto sulla trattativa: segnali, proposte da confermare, bozze. Niente parte senza il tuo clic. */
export function SalesAssistant({ dealId }: { dealId: string }) {
  const info = useLoad<{ analysis: { signals: Signal[]; nextAction: { text: string; at: string } | null }; channels: { request: Channel[]; promotional: Channel[] }; pending: Pending[] }>(`crm/ernesto/deals/${dealId}`);
  const status = useLoad<{ ai: { enabled: boolean; reason: string | null } }>("crm/ernesto/status");
  const { run, busy, feedback } = useRun(info.reload);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [proposals, setProposals] = useState<Pending[]>([]);
  const [chat, setChat] = useState<{ answer: string; drafts: ChatDraft[] } | null>(null);
  const [panel, setPanel] = useState<"" | "message" | "approval" | "followup" | "chat">("");
  const aiOn = Boolean(status.data?.ai.enabled);
  const PURPOSES: Array<[string, string]> = [["follow_up", "Ricontatto"], ["reply", "Risposta all'ultimo messaggio"], ["objection", "Risposta a un dubbio"], ["call_summary", "Sintesi di una telefonata"]];
  const propose = (kind: string, payload: Record<string, unknown>) => run(async () => { const p = await api<Pending>(`crm/ernesto/deals/${dealId}/propose`, "POST", { kind, payload }); setProposals((x) => [p, ...x]); setPanel(""); }, "Proposta pronta: controllala e conferma.");
  const decide = (p: Pending, decision: "confirm" | "reject") => run(async () => { await api(`crm/ernesto/actions/${p.id}`, "POST", { token: p.token, decision }); setProposals((x) => x.filter((y) => y.id !== p.id)); }, decision === "confirm" ? "Fatto." : "Proposta annullata.");
  const next = info.data?.analysis.nextAction;
  return (
    <Card title="Ernesto" action={<Tag>Propone, decidi tu</Tag>}>
      <p><small>Ernesto legge la trattativa con i tuoi permessi, segnala cosa conta e prepara azioni e bozze. Non invia messaggi, non applica sconti e non cambia nulla finché non confermi.</small></p>
      {feedback}
      {info.error ? <p className="platform-error">{info.error}</p> : null}
      {info.data ? (
        info.data.analysis.signals.length
          ? <ul className="ernesto-signals">{info.data.analysis.signals.map((s) => <li key={s.key}><Tag tone={LEVEL[s.level]}>{s.level}</Tag> {s.text} <small>{s.suggestion}</small></li>)}</ul>
          : <p className="platform-empty">Nessun segnale: la trattativa è in ordine.</p>
      ) : <p role="status">Analisi…</p>}
      {info.data ? <p><small>Canali sulla richiesta: {info.data.channels.request.map((c) => CHANNEL_LABELS[c]).join(", ") || "nessuno"} · offerte: {info.data.channels.promotional.map((c) => CHANNEL_LABELS[c]).join(", ") || "nessuna"}</small></p> : null}
      <div className="platform-inline" role="group" aria-label="Azioni di Ernesto">
        <button className="platform-text-button" disabled={busy} onClick={info.reload}>Analizza trattativa</button>
        <button className="platform-text-button" disabled={busy || !aiOn} title={aiOn ? "" : status.data?.ai.reason ?? ""} onClick={() => setPanel(panel === "message" ? "" : "message")}>Prepara messaggio</button>
        <button className="platform-text-button" disabled={busy} onClick={() => (next ? propose("next_action", { nextAction: next.text, nextActionAt: next.at }) : setPanel(panel === "followup" ? "" : "followup"))}>Programma follow-up</button>
        <button className="platform-text-button" disabled={busy} onClick={() => setPanel(panel === "approval" ? "" : "approval")}>Chiedi approvazione</button>
        <button className="platform-text-button" disabled={busy || !aiOn} title={aiOn ? "" : status.data?.ai.reason ?? ""} onClick={() => setPanel(panel === "chat" ? "" : "chat")}>Chiedi a Ernesto</button>
      </div>
      {!aiOn && status.data ? <p><small>Bozze e domande libere non disponibili: {status.data.ai.reason}</small></p> : null}
      {panel === "followup" ? (
        <form className="platform-form" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); propose("next_action", { nextAction: String(f.get("what")), nextActionAt: new Date(String(f.get("when"))).toISOString() }); }}>
          <label>Cosa<input name="what" required minLength={3} maxLength={300} defaultValue="Ricontattare il cliente" /></label>
          <label>Quando<input name="when" type="datetime-local" required /></label>
          <button className="platform-button" disabled={busy}>Prepara</button>
        </form>
      ) : null}
      {panel === "approval" ? (
        <form className="platform-form" onSubmit={(e) => { e.preventDefault(); propose("approval", { reason: String(new FormData(e.currentTarget).get("reason")), quoteId: null }); }}>
          <label>Cosa chiedi a Valerio e perché<textarea name="reason" required minLength={10} maxLength={1000} rows={3} placeholder="Es. il cliente chiede il pagamento in tre rate" /></label>
          <button className="platform-button" disabled={busy}>Prepara la richiesta</button>
        </form>
      ) : null}
      {panel === "message" ? (
        <form className="platform-form" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const notes = String(f.get("notes") ?? "").trim(); run(async () => { const r = await api<{ draft: Draft }>(`crm/deals/${dealId}/assistant`, "POST", { purpose: f.get("purpose"), ...(notes ? { notes } : {}) }); setDraft(r.draft); }, "Bozza pronta."); }}>
          <label>Cosa ti serve<select name="purpose">{PURPOSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label>Indicazioni (facoltative)<textarea name="notes" rows={2} maxLength={3000} placeholder="Es. ha chiesto i tempi dell'editing" /></label>
          <button className="platform-button" disabled={busy}>Prepara la bozza</button>
        </form>
      ) : null}
      {panel === "chat" ? (
        <form className="platform-form" onSubmit={(e) => { e.preventDefault(); const message = String(new FormData(e.currentTarget).get("message") ?? "").trim(); run(async () => { const r = await api<{ answer: string; drafts: ChatDraft[]; actions: Pending[] }>("crm/ernesto/chat", "POST", { message, dealId }); setChat({ answer: r.answer, drafts: r.drafts }); setProposals((x) => [...r.actions, ...x]); }, "Risposta pronta."); }}>
          <label>Domanda<textarea name="message" required maxLength={2000} rows={2} placeholder="Es. come rispondo al dubbio sul prezzo?" /></label>
          <button className="platform-button" disabled={busy}>Chiedi</button>
        </form>
      ) : null}
      {chat ? (
        <div className="crm-preview" role="region" aria-label="Risposta di Ernesto">
          <p>{chat.answer}</p>
          {chat.drafts.map((d, i) => (
            <div key={i}>
              <h3>Bozza ({d.channel}){d.subject ? `: ${d.subject}` : ""}{!d.allowed ? " · canale non ammesso" : ""}</h3>
              <textarea className="crm-pre" rows={6} defaultValue={d.text} aria-label="Testo della bozza" style={{ width: "100%" }} />
              {d.cautions.length ? <ul>{d.cautions.map((c, j) => <li key={j}>{c}</li>)}</ul> : null}
              <button className="platform-text-button" onClick={() => navigator.clipboard?.writeText(d.text)}>Copia il testo</button>
            </div>
          ))}
        </div>
      ) : null}
      {draft ? (
        <div className="crm-preview" role="region" aria-label="Bozza di Ernesto">
          <h3>Bozza ({draft.channel}){draft.subject ? `: ${draft.subject}` : ""}</h3>
          <textarea className="crm-pre" rows={8} defaultValue={draft.draft} aria-label="Testo della bozza" style={{ width: "100%" }} />
          {draft.points.length ? <ul>{draft.points.map((p, i) => <li key={i}>{p}</li>)}</ul> : null}
          {draft.cautions.length ? <><strong>Da verificare prima di inviare</strong><ul>{draft.cautions.map((p, i) => <li key={i}>{p}</li>)}</ul></> : null}
          <button className="platform-text-button" onClick={() => navigator.clipboard?.writeText(draft.draft)}>Copia il testo</button>
        </div>
      ) : null}
      {proposals.length ? (
        <div role="region" aria-label="Da confermare">
          <h3>Da confermare</h3>
          {proposals.map((p) => (
            <div className="platform-row" key={p.id}>
              <span>{p.summary}<small>Scade alle {new Date(p.expiresAt).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}</small></span>
              <span><button className="platform-button" disabled={busy} onClick={() => decide(p, "confirm")}>Conferma</button> <button className="platform-text-button" disabled={busy} onClick={() => decide(p, "reject")}>Annulla</button></span>
            </div>
          ))}
        </div>
      ) : null}
    </Card>
  );
}
