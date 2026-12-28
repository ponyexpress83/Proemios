import type { Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { pageActor, PlatformUnavailable } from "@/lib/platform/page-access";
import { realmFor, REALM_HOME } from "@/lib/platform/realms";
import { publicQuoteSettings } from "@/lib/platform/public-forms";
import { EXTRA_CATEGORIES, EXTRA_UNITS, euroCents, withVat } from "@/lib/service-catalog";
export const dynamic = "force-dynamic";
export const metadata = { title: "Servizi aggiuntivi", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function Page(){
  const actor = await pageActor();
  if (!actor) return <PlatformUnavailable />;
  const realm=realmFor(actor.roles);
  if(realm!=="author"||!actor.roles.includes("author"))redirect(REALM_HOME[realm] as Route);
  const {catalog,vat}=await publicQuoteSettings();
  return <section className="operative"><div className="container"><div className="operative-intro"><Link href="/area-autore">← Torna alla tua area</Link><h1>Servizi per il tuo libro</h1><p>Scegli un servizio aggiuntivo dal catalogo e richiedi una nuova proposta. Per aggiungerlo a un lavoro in corso, contatta il team dalla scheda del progetto: non sarà addebitato senza una nuova conferma.</p></div><div className="author-real-grid">{catalog.items.filter(i=>i.active).map(item=><article key={item.key} className="workspace-card"><span className="status-pill lavender">{EXTRA_CATEGORIES[item.category]}</span><h2>{item.name}</h2><p>{item.description}</p><p><strong>{item.priceCents===null?"Su preventivo":euroCents(withVat(item.priceCents,vat).grossCents)+" "+EXTRA_UNITS[item.unit]+(vat.vatMode==="exempt"?" (esente IVA)":" IVA inclusa")}</strong></p><Link className="author-cta" href={`/preventivo?extra=${encodeURIComponent(item.key)}` as Route}>Aggiungi a un nuovo preventivo →</Link></article>)}</div></div></section>;
}
