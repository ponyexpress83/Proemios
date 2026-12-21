/** Fasi vere del portale 149747518, lette il 21/12/2026. */
const STAGES: Array<[string, string, string?]> = [["6611107035", "Nuovi lead"], ["6611107036", "In attesa di risposta"], ["appointmentscheduled", "Appuntamento pianificato"], ["qualifiedtobuy", "Qualifica all'acquisto"], ["decisionmakerboughtin", "Responsabile delle decisioni coinvolto"], ["contractsent", "Preventivo inviato"], ["6611107037", "Non risponde"], ["closedwon", "Chiusura vinta", "1.0"], ["closedlost", "Chiusura persa", "0.0"], ["6616470728", "Esito AddLance da verificare"]];
export const NEW = "6611107035", LOST = "closedlost", WON = "closedwon", SENT = "contractsent";
type Rec = { id: string; properties: Record<string, string>; at: Record<string, number>; contacts: Set<string>; tasks: string[] };

/** HubSpot in memoria: solo gli endpoint usati, con la data di modifica di ogni campo. */
export function fakeHubSpot() {
  const s = {
    props: { contacts: new Set(["email", "firstname", "lastname", "phone"]), deals: new Set(["dealname", "amount", "pipeline", "dealstage", "hubspot_owner_id", "description", "hs_next_step", "hs_priority", "closed_lost_reason", "closedate"]) } as Record<string, Set<string>>,
    contacts: new Map<string, Rec>(), deals: new Map<string, Rec>(), tasks: new Map<string, Record<string, string>>(),
    owners: [{ id: "77", email: "vendite@example.test" }, { id: "4242", email: "edgar@example.test" }],
    portalId: 12345, calls: [] as string[], customLimit: 10,
    stages: STAGES.map(([id, label, p]) => ({ id, label, metadata: { isClosed: String(Boolean(p)), probability: p ?? "0.4" } })),
    /** Risposta di errore per le chiamate che corrispondono; `times` = quante volte. */
    fail: null as null | { match: RegExp; status: number; times: number; after?: boolean },
    /** Scritture accettate con «ok» ma non applicate, o letture parziali. */
    ignoreField: null as null | string, partialRead: false, searchLag: false, clock: Date.now(), seq: 500,
  };
  const id = () => String(++s.seq);
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  const view = (d: Rec) => ({ id: d.id, properties: { ...d.properties, hs_is_closed: String([WON, LOST].includes(d.properties.dealstage!)) }, propertiesWithHistory: Object.fromEntries(Object.entries(d.properties).map(([k, v]) => [k, [{ value: v, timestamp: new Date(d.at[k] ?? 0).toISOString() }]])) });
  const set = (d: Rec, props: Record<string, string>, at: number) => { for (const [k, v] of Object.entries(props)) if (k !== s.ignoreField && d.properties[k] !== v) { d.properties[k] = v; d.at[k] = at; } };
  const rec = (props: Record<string, string>, contacts: string[] = []): Rec => { const r: Rec = { id: id(), properties: {}, at: {}, contacts: new Set(contacts), tasks: [] }; set(r, props, s.clock); return r; };
  const handle = (method: string, url: URL, body: any): Response => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const path = url.pathname;
    let m: RegExpMatchArray | null;
    if (path === "/account-info/v3/details") return reply({ portalId: s.portalId });
    if (path === "/crm/v3/limits/custom-properties") { const used = [...s.props.contacts!, ...s.props.deals!].filter((n) => n.startsWith("proemios_") || n.startsWith("altra_")).length; return reply({ overallLimit: s.customLimit, overallUsage: used }); }
    if (path === "/crm/v3/pipelines/deals/default") return reply({ label: "Vendite", stages: s.stages });
    if (method === "GET" && path === "/crm/v3/objects/tasks") return reply({ results: [] });
    if ((m = path.match(/^\/crm\/v3\/owners\/(\w+)$/))) { const o = s.owners.find((x) => x.id === m![1]); return o ? reply(o) : reply({ message: "not found" }, 404); }
    if (path === "/crm/v3/owners") return reply({ results: s.owners.filter((o) => o.email === url.searchParams.get("email")) });
    if (/\/groups$/.test(path)) return reply({}, 201);
    if ((m = path.match(/^\/crm\/v3\/properties\/(contacts|deals)$/))) {
      const own = (n: string) => n.startsWith("proemios_") || n.startsWith("altra_");
      if (method === "GET") return reply({ results: [...s.props[m[1]!]!].map((name) => ({ name, hubspotDefined: !own(name) })) });
      if ([...s.props.contacts!, ...s.props.deals!].filter(own).length >= s.customLimit) return reply({ message: "property limit reached" }, 400);
      s.props[m[1]!]!.add(body.name); return reply({}, 201);
    }
    if (path === "/crm/v3/objects/contacts/batch/upsert") {
      const email = body.inputs[0].id; const found = [...s.contacts.values()].find((c) => c.properties.email === email);
      const c = found ?? rec({}); set(c, body.inputs[0].properties, s.clock); s.contacts.set(c.id, c);
      return reply({ results: [{ id: c.id }] });
    }
    if ((m = path.match(/^\/crm\/v3\/objects\/(contacts|deals)\/([^/]+)$/)) && ["GET", "PATCH"].includes(method)) {
      const key = decodeURIComponent(m[2]!), all = m[1] === "contacts" ? s.contacts : s.deals;
      const r = url.searchParams.get("idProperty") === "email" ? [...all.values()].find((c) => c.properties.email === key) : all.get(key);
      if (!r) return reply({ message: "not found" }, 404);
      const unknown = Object.keys(body?.properties ?? {}).find((k) => !s.props[m![1]!]!.has(k));
      if (unknown) return reply({ message: `PROPERTY_DOESNT_EXIST ${unknown}` }, 400);
      if (method === "PATCH") set(r, body.properties, s.clock);
      return reply(view(r));
    }
    if (path === "/crm/v3/objects/deals/search") { const f = body.filterGroups[0].filters[0]; return reply({ results: s.searchLag ? [] : [...s.deals.values()].filter((d) => d.properties[f.propertyName] === f.value).map(view) }); }
    if ((m = path.match(/^\/crm\/v4\/objects\/contacts\/(\w+)\/associations\/deals$/))) return reply({ results: [...s.deals.values()].filter((d) => d.contacts.has(m![1]!)).map((d) => ({ toObjectId: d.id })) });
    if (path === "/crm/v3/objects/deals/batch/read") { const rows = body.inputs.map((i: { id: string }) => view(s.deals.get(i.id)!)); return s.partialRead ? reply({ results: rows.slice(1), errors: [{ message: "uno non letto" }] }, 207) : reply({ results: rows }); }
    if (method === "POST" && path === "/crm/v3/objects/deals") { const d = rec(body.properties, body.associations.map((a: { to: { id: string } }) => a.to.id)); s.deals.set(d.id, d); return reply({ id: d.id }, 201); }
    if ((m = path.match(/^\/crm\/v4\/objects\/deals\/(\w+)\/associations\/default\/contacts\/(\w+)$/))) { s.deals.get(m[1]!)!.contacts.add(m[2]!); return reply({}); }
    if ((m = path.match(/^\/crm\/v4\/objects\/deals\/(\w+)\/associations\/tasks$/))) return reply({ results: s.deals.get(m[1]!)!.tasks.map((x) => ({ toObjectId: x })) });
    if (path === "/crm/v3/objects/tasks/batch/read") return reply({ results: body.inputs.map((i: { id: string }) => ({ properties: s.tasks.get(i.id) })) });
    if (method === "POST" && path === "/crm/v3/objects/tasks") { const t = id(); s.tasks.set(t, body.properties); s.deals.get(body.associations[0].to.id)!.tasks.push(t); return reply({ id: t }, 201); }
    return reply({ message: `non simulato: ${method} ${path}` }, 400);
  };
  const impl = async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input)), method = init?.method ?? "GET", call = `${method} ${url.pathname}`;
    s.calls.push(call);
    const f = s.fail?.match.test(call) && s.fail.times > 0 ? s.fail : null;
    if (f) { f.times--; if (!f.after) return reply({ message: "non disponibile" }, f.status); }
    const out = handle(method, url, init?.body ? JSON.parse(String(init.body)) : undefined);
    // `after`: HubSpot ha eseguito, ma la risposta si è persa.
    return f ? reply({ message: "tempo scaduto" }, f.status) : out;
  };
  return { s, rec, set, fetch: impl as unknown as typeof fetch, deals: () => [...s.deals.values()] };
}
