/**
 * Client HubSpot minimo per la sincronizzazione piattaforma → CRM.
 *
 * HubSpot tiene il riepilogo commerciale (contatti, trattative, attività) per
 * Valerio ed Edgar; preventivi, pacchetti, servizi aggiuntivi, briefing,
 * contratti, pagamenti, produzione e provvigioni restano solo in Proemios. Si
 * usano le proprietà standard e tre personalizzate (CUSTOM_PROPERTIES).
 *
 * Variabili:
 * - HUBSPOT_ACCESS_TOKEN (obbligatoria) e HUBSPOT_PORTAL_ID (portale autorizzato).
 * - HUBSPOT_DEAL_PIPELINE: id della pipeline delle vendite (predefinita "default").
 * - HUBSPOT_DEAL_STAGE_LEAD / _READY / _SENT / _ACCEPTED / _WON / _LOST: id delle
 *   fasi. I predefiniti sono quelli del portale Proemios 149747518, letti il
 *   21/12/2026; se una fase non esiste la sincronizzazione si ferma prima di scrivere.
 * - HUBSPOT_SALES_OWNER_EMAIL: responsabile quando il venditore non è collegato.
 * - HUBSPOT_WORK_HOURS: orario di lavoro per le scadenze, "10-17" ora di Roma.
 */

const API = "https://api.hubapi.com";

export type HubSpotFetch = typeof fetch;

export class HubSpotError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function hubSpotConfig() {
  const stage = (key: string, fallback: string) => process.env[`HUBSPOT_DEAL_STAGE_${key}`]?.trim() || fallback;
  return {
    pipeline: process.env.HUBSPOT_DEAL_PIPELINE?.trim() || "default",
    /** «Nuovi lead», mai «Appuntamento pianificato». */
    leadStage: stage("LEAD", "6611107035"),
    /** Proposta preparata dal venditore e non ancora inviata: «Qualifica all'acquisto». */
    readyStage: stage("READY", "qualifiedtobuy"),
    sentStage: stage("SENT", "contractsent"),
    /** La pipeline non ha una fase «accettata»: resta «Preventivo inviato», lo stato preciso è in proemios_stato. */
    acceptedStage: stage("ACCEPTED", "contractsent"),
    wonStage: stage("WON", "closedwon"),
    lostStage: stage("LOST", "closedlost"),
    salesOwnerEmail: process.env.HUBSPOT_SALES_OWNER_EMAIL?.trim() || null,
  };
}

/** Unico portale su cui l'app può operare (id numerico). Senza, nessuna chiamata parte: evita di scrivere sul portale sbagliato. */
export function authorizedPortalId() {
  const id = process.env.HUBSPOT_PORTAL_ID?.trim();
  return id && /^\d+$/.test(id) ? id : null;
}

/** Portale non autorizzato o non dichiarato: errore non transitorio, la sincronizzazione si ferma senza consumare eventi. */
export class HubSpotPortalError extends HubSpotError {
  constructor(message: string) {
    super(412, message);
  }
}

const ACCOUNT_DETAILS = "/account-info/v3/details";

export function createHubSpotClient(token: string, fetchImpl: HubSpotFetch = fetch, portalId: string | null = authorizedPortalId()) {
  let verified: Promise<void> | null = null;
  /** Controlla una volta per client che il token appartenga al portale autorizzato. */
  function verifyPortal() {
    verified ??= (async () => {
      if (!portalId) throw new HubSpotPortalError("HUBSPOT_PORTAL_ID mancante: nessuna operazione su HubSpot finché non è dichiarato il portale autorizzato.");
      const details = await raw<{ portalId?: number | string }>("GET", ACCOUNT_DETAILS);
      if (String(details?.portalId ?? "") !== portalId) throw new HubSpotPortalError(`Il token appartiene al portale ${details?.portalId ?? "sconosciuto"}, non a quello autorizzato: nessuna operazione eseguita.`);
    })().catch((error) => {
      verified = null;
      throw error;
    });
    return verified;
  }
  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    await verifyPortal();
    return raw<T>(method, path, body);
  }
  async function raw<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetchImpl(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 500);
      throw new HubSpotError(res.status, `HubSpot ${method} ${path.split("?")[0]} ${res.status}: ${detail || res.statusText}`);
    }
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  }
  return { call, verifyPortal };
}

export type HubSpotClient = ReturnType<typeof createHubSpotClient>;

/** HubSpot risponde ma il portale non è pronto (proprietà o fasi mancanti): la sincronizzazione si ferma senza consumare eventi. */
export class HubSpotSetupError extends HubSpotError {
  constructor(message: string) {
    super(412, message);
  }
}

/** Il piano gratuito ammette 10 proprietà personalizzate in tutto, contatti e trattative insieme: qui se ne usano tre. */
export const HUBSPOT_FREE_PROPERTY_LIMIT = 10;
type ObjectType = "contacts" | "deals";
/**
 * Le sole proprietà personalizzate, create se mancano nel gruppo «proemios».
 * `essential`: senza, la sincronizzazione non parte (l'id della trattativa
 * evita i doppioni; lo stato dei permessi dice chi non va contattato).
 */
export const CUSTOM_PROPERTIES: Array<{ object: ObjectType; name: string; label: string; essential?: true }> = [
  { object: "deals", name: "proemios_deal_id", label: "Proemios: trattativa (id)", essential: true },
  // Calcolato da Proemios (fonte di verità): HubSpot non lo usa per iscrivere nessuno.
  { object: "contacts", name: "proemios_stato_consensi", label: "Proemios: permessi di contatto", essential: true },
  { object: "deals", name: "proemios_stato", label: "Proemios: stato commerciale e di produzione" },
];

type PropertyList = { results: Array<{ name: string; hubspotDefined?: boolean }> };
async function readProperties(client: HubSpotClient) {
  const available: Record<ObjectType, Set<string>> = { contacts: new Set(), deals: new Set() };
  let otherCustom = 0;
  for (const object of ["contacts", "deals"] as const) {
    const list = await client.call<PropertyList>("GET", `/crm/v3/properties/${object}`);
    for (const p of list.results ?? []) {
      available[object].add(p.name);
      if (p.hubspotDefined === false && !p.name.startsWith("proemios_")) otherCustom++;
    }
  }
  return { available, otherCustom };
}
const missingProperties = (available: Record<ObjectType, Set<string>>) => CUSTOM_PROPERTIES.filter((p) => !available[p.object].has(p.name));

/**
 * Proprietà disponibili per contatti e trattative, creando le «proemios_*»
 * mancanti. Se una non essenziale non si può creare si prosegue e la si
 * segnala; senza le essenziali si lancia HubSpotSetupError.
 */
export async function ensureHubSpotProperties(client: HubSpotClient) {
  const { available } = await readProperties(client);
  const groups = new Set<ObjectType>();
  let lastError = "";
  for (const p of missingProperties(available)) {
    if (!groups.has(p.object)) {
      groups.add(p.object);
      try {
        await client.call("POST", `/crm/v3/properties/${p.object}/groups`, { name: "proemios", label: "Proemios", displayOrder: -1 });
      } catch (error) {
        if (!(error instanceof HubSpotError && error.status === 409)) console.warn("[HubSpot] gruppo proprietà non creato:", (error as Error).message);
      }
    }
    try {
      await client.call("POST", `/crm/v3/properties/${p.object}`, { name: p.name, label: p.label, groupName: "proemios", type: "string", fieldType: "text" });
      available[p.object].add(p.name);
    } catch (error) {
      if (error instanceof HubSpotError && error.status === 409) available[p.object].add(p.name);
      else {
        lastError = (error as Error).message;
        console.warn(`[HubSpot] proprietà ${p.name} non creata:`, lastError);
      }
    }
  }
  const missing = missingProperties(available);
  const blocking = missing.filter((p) => p.essential);
  if (blocking.length) throw new HubSpotSetupError(`Proprietà indispensabili mancanti in HubSpot (${blocking.map((p) => p.name).join(", ")}): nessun evento inviato. ${lastError}`.trim());
  return { available, missing: missing.map((p) => p.name) };
}

type Stage = { id: string; label: string; metadata?: { isClosed?: string; probability?: string } };
/** Nomi delle fasi configurate, letti dalla pipeline. Una fase che non esiste (o «vinta»/«persa» che non chiude) ferma la sincronizzazione prima di scrivere. */
export async function readStages(client: HubSpotClient) {
  const cfg = hubSpotConfig();
  const pipeline = await client.call<{ label?: string; stages?: Stage[] }>("GET", `/crm/v3/pipelines/deals/${encodeURIComponent(cfg.pipeline)}`);
  const row = (env: string, use: string, id: string, closed?: "won" | "lost") => {
    const found = pipeline.stages?.find((s) => s.id === id);
    const m = found?.metadata;
    const closes = !closed || !m || (m.isClosed === "true" && (closed === "won") === (Number(m.probability) === 1));
    return { env: `HUBSPOT_DEAL_STAGE_${env}`, use, id, label: found && closes ? found.label : null };
  };
  return {
    pipeline: pipeline.label ?? cfg.pipeline,
    stages: [
      row("LEAD", "nuova richiesta", cfg.leadStage),
      row("READY", "proposta pronta", cfg.readyStage),
      row("SENT", "proposta inviata", cfg.sentStage),
      row("ACCEPTED", "proposta accettata", cfg.acceptedStage),
      row("WON", "vinta", cfg.wonStage, "won"),
      row("LOST", "persa", cfg.lostStage, "lost"),
    ],
  };
}
export async function verifyStages(client: HubSpotClient) {
  const wrong = (await readStages(client)).stages.filter((s) => !s.label);
  if (wrong.length) throw new HubSpotSetupError(`Fasi non trovate nella pipeline di HubSpot: ${wrong.map((s) => `${s.env}=${s.id}`).join(", ")}. Nessun evento inviato.`);
}

/**
 * Controllo in sola lettura per la diagnostica: portale, fasi, proprietà e
 * permessi di lettura della chiave. Non crea e non modifica niente; i permessi
 * di scrittura si provano solo con una scrittura autorizzata.
 */
export async function inspectHubSpot(client: HubSpotClient) {
  await client.verifyPortal();
  const { pipeline, stages } = await readStages(client);
  const { available, otherCustom } = await readProperties(client);
  const denied: string[] = [];
  for (const [label, path] of [["responsabili", "/crm/v3/owners?limit=1"], ["attività", "/crm/v3/objects/tasks?limit=1&properties=hs_task_status"]] as const) {
    try {
      await client.call("GET", path);
    } catch (error) {
      if (error instanceof HubSpotError && (error.status === 401 || error.status === 403)) denied.push(label);
      else throw error;
    }
  }
  return { pipeline, stages, missing: missingProperties(available).map((p) => p.name), otherCustom, denied };
}

/** Toglie i valori vuoti e le proprietà che il portale non ha: una proprietà sconosciuta farebbe rifiutare tutta la scrittura. */
export function onlyAvailable(props: Record<string, string | null | undefined>, available: Set<string>) {
  return Object.fromEntries(Object.entries(props).filter(([k, v]) => v !== null && v !== undefined && v !== "" && available.has(k))) as Record<string, string>;
}

const enc = encodeURIComponent;
type Row = { id: string; properties: Record<string, string | null>; propertiesWithHistory?: Record<string, Array<{ value: string; timestamp: string }>> };
/** Legge un record: null se non esiste. Un record unito in HubSpot risponde con l'id nuovo. */
async function readRow(client: HubSpotClient, path: string) {
  try {
    return await client.call<Row>("GET", path);
  } catch (error) {
    if (error instanceof HubSpotError && error.status === 404) return null;
    throw error;
  }
}
const CONTACT_FIELDS = "firstname,lastname,phone,email,proemios_stato_consensi";
export const readContact = (client: HubSpotClient, by: { id: string } | { email: string }) =>
  readRow(client, "id" in by ? `/crm/v3/objects/contacts/${enc(by.id)}?properties=${CONTACT_FIELDS}` : `/crm/v3/objects/contacts/${enc(by.email)}?idProperty=email&properties=${CONTACT_FIELDS}`);
export async function updateContact(client: HubSpotClient, id: string, properties: Record<string, string>) {
  if (Object.keys(properties).length) await client.call("PATCH", `/crm/v3/objects/contacts/${enc(id)}`, { properties });
}
/** Crea il contatto per email (se nel frattempo è nato, HubSpot restituisce quello). La risposta può essere parziale: senza id è un errore. */
export async function createContact(client: HubSpotClient, email: string, properties: Record<string, string>) {
  const res = await client.call<{ results?: Array<{ id: string }>; errors?: Array<{ message?: string }> }>("POST", "/crm/v3/objects/contacts/batch/upsert", {
    inputs: [{ id: email, idProperty: "email", properties: { ...properties, email } }],
  });
  const id = res?.results?.[0]?.id;
  if (!id) throw new HubSpotError(502, `HubSpot: contatto non creato. ${res?.errors?.[0]?.message ?? "Risposta incompleta."}`);
  return id;
}

const ownerCache = new Map<string, string | null>();
export async function ownerIdByEmail(client: HubSpotClient, email: string | null | undefined) {
  if (!email) return null;
  const key = email.toLowerCase();
  if (ownerCache.has(key)) return ownerCache.get(key)!;
  // Un errore si propaga: assegnare senza responsabile perché HubSpot era occupato sarebbe un dato sbagliato.
  const res = await client.call<{ results: Array<{ id: string; email?: string }> }>("GET", `/crm/v3/owners?email=${enc(key)}&limit=1`);
  const id = res.results?.find((o) => o.email?.toLowerCase() === key)?.id ?? null;
  if (id) ownerCache.set(key, id);
  return id;
}
export function clearOwnerCache() {
  ownerCache.clear();
}

/** Trattativa con questo id Proemios (serve quando il contatto è stato staccato a mano dalla trattativa). */
export async function findDealByKey(client: HubSpotClient, key: string) {
  const res = await client.call<{ results: Row[] }>("POST", "/crm/v3/objects/deals/search", {
    filterGroups: [{ filters: [{ propertyName: "proemios_deal_id", operator: "EQ", value: key }] }],
    properties: ["proemios_deal_id"],
    limit: 1,
  });
  return res.results?.[0]?.id ?? null;
}

/**
 * Trattative del contatto, lette dalle associazioni e non dalla ricerca (che
 * HubSpot aggiorna con qualche secondo di ritardo e darebbe doppioni):
 * - `linked`: quella già collegata a questa trattativa Proemios;
 * - `open`: quella aperta nella pipeline delle vendite e non ancora collegata,
 *   cioè aperta dal commerciale in HubSpot. La si collega invece di crearne
 *   un'altra; se ce n'è più d'una, la più recente.
 */
export async function findContactDeals(client: HubSpotClient, contactId: string, pipeline: string, key: string) {
  const assoc = await client.call<{ results: Array<{ toObjectId: string | number }> }>("GET", `/crm/v4/objects/contacts/${contactId}/associations/deals?limit=500`);
  const ids = (assoc.results ?? []).map((r) => String(r.toObjectId));
  if (!ids.length) return { linked: null, open: null };
  const read = await client.call<{ results?: Row[]; errors?: unknown[] }>("POST", "/crm/v3/objects/deals/batch/read", {
    inputs: ids.map((id) => ({ id })),
    properties: ["pipeline", "dealstage", "hs_is_closed", "proemios_deal_id", "hs_lastmodifieddate"],
  });
  const rows = read.results ?? [];
  // Lettura parziale: decidere adesso potrebbe creare un doppione.
  if (rows.length < ids.length) throw new HubSpotError(502, `HubSpot: lette ${rows.length} trattative su ${ids.length} del contatto.`);
  const open = rows.filter((d) => d.properties.pipeline === pipeline && d.properties.hs_is_closed !== "true" && !d.properties.proemios_deal_id);
  open.sort((a, b) => String(b.properties.hs_lastmodifieddate ?? "").localeCompare(String(a.properties.hs_lastmodifieddate ?? "")));
  return { linked: rows.find((d) => d.properties.proemios_deal_id === key)?.id ?? null, open: open[0]?.id ?? null };
}

const DEAL_FIELDS = ["dealname", "pipeline", "dealstage", "amount", "hubspot_owner_id", "description", "hs_next_step", "hs_priority", "closed_lost_reason", "closedate", "proemios_deal_id", "proemios_stato"];
/** Trattativa con la data dell'ultima modifica di ogni campo condiviso: serve a riconoscere le modifiche fatte in HubSpot. */
export const readDeal = (client: HubSpotClient, id: string, available: Set<string>) => {
  const fields = DEAL_FIELDS.filter((f) => available.has(f)).join(",");
  return readRow(client, `/crm/v3/objects/deals/${enc(id)}?properties=${fields}&propertiesWithHistory=${fields}`);
};

export async function createDeal(client: HubSpotClient, properties: Record<string, string>, contactId: string) {
  const res = await client.call<{ id?: string }>("POST", "/crm/v3/objects/deals", {
    properties,
    associations: [{ to: { id: contactId }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 3 }] }],
  });
  if (!res?.id) throw new HubSpotError(502, "HubSpot: trattativa senza id nella risposta.");
  return res.id;
}
export async function updateDeal(client: HubSpotClient, dealId: string, properties: Record<string, string>) {
  await client.call("PATCH", `/crm/v3/objects/deals/${enc(dealId)}`, { properties });
}
export async function linkDealContact(client: HubSpotClient, dealId: string, contactId: string) {
  await client.call("PUT", `/crm/v4/objects/deals/${enc(dealId)}/associations/default/contacts/${enc(contactId)}`);
}

/** Attività collegata a una trattativa; il marcatore nel testo evita i doppioni ai ritentativi. */
export async function ensureDealTask(
  client: HubSpotClient,
  dealId: string,
  contactId: string | null,
  ownerId: string | null,
  text: { subject: string; body: string; marker: string },
  dueHours: number,
  now = new Date(),
) {
  const existing = await client.call<{ results: Array<{ toObjectId: string | number }> }>("GET", `/crm/v4/objects/deals/${dealId}/associations/tasks?limit=500`);
  const ids = (existing.results ?? []).map((r) => ({ id: String(r.toObjectId) }));
  if (ids.length) {
    const read = await client.call<{ results: Array<{ properties: Record<string, string | null> }> }>("POST", "/crm/v3/objects/tasks/batch/read", { inputs: ids, properties: ["hs_task_body"] });
    if ((read.results ?? []).length < ids.length) throw new HubSpotError(502, "HubSpot: lettura parziale delle attività.");
    if ((read.results ?? []).some((t) => String(t.properties.hs_task_body ?? "").includes(text.marker))) return null;
  }
  const res = await client.call<{ id: string }>("POST", "/crm/v3/objects/tasks", {
    properties: {
      hs_task_subject: text.subject.slice(0, 250),
      hs_task_body: `${text.body}\n${text.marker}`,
      hs_task_status: "NOT_STARTED",
      hs_task_priority: "HIGH",
      hs_task_type: "TODO",
      hs_timestamp: businessDue(now, dueHours).toISOString(),
      ...(ownerId ? { hubspot_owner_id: ownerId } : {}),
    },
    associations: [
      { to: { id: dealId }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 216 }] },
      ...(contactId ? [{ to: { id: contactId }, types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 204 }] }] : []),
    ],
  });
  return res.id;
}

/** Ora di Roma (0-23) e giorno della settimana (0 = domenica) di un istante. */
function romeClock(d: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return { hour: Number(get("hour")) % 24, minute: Number(get("minute")), day: days.indexOf(get("weekday")) };
}

/**
 * Scadenza dentro l'orario di lavoro (lun-ven, 10-17 ora di Roma, configurabile
 * con HUBSPOT_WORK_HOURS): ciò che arriva fuori orario scade nella prima fascia
 * utile, così nessuno trova attività già in ritardo al mattino.
 */
export function businessDue(now: Date, hours: number) {
  const [startH, endH] = (process.env.HUBSPOT_WORK_HOURS ?? "10-17").split("-").map(Number) as [number, number];
  let t = new Date(now.getTime());
  let left = hours * 60;
  for (let guard = 0; guard < 24 * 60 * 14 && left > 0; guard++) {
    const c = romeClock(t);
    const working = c.day >= 1 && c.day <= 5 && c.hour >= startH && c.hour < endH;
    if (working) {
      const step = Math.min(left, (endH - c.hour) * 60 - c.minute);
      t = new Date(t.getTime() + step * 60_000);
      left -= step;
    } else {
      t = new Date(t.getTime() + 15 * 60_000);
    }
  }
  return t;
}
