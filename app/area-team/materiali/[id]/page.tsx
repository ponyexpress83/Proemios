import {redirect} from "next/navigation";
import type {Route} from "next";
import {pageActor,PlatformUnavailable} from "@/lib/platform/page-access";
import {REALM_HOME,realmFor} from "@/lib/platform/realms";
import {QuoteMaterials} from "@/components/author/quote-materials";
export const dynamic="force-dynamic";
export const metadata={title:"Valutazione riservata",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({params}:{params:Promise<{id:string}>}){
 const actor=await pageActor();if(!actor)return <PlatformUnavailable/>;
 const realm=realmFor(actor.roles);if(realm!=="staff")redirect(REALM_HOME[realm] as Route);
 const {id}=await params;if(!/^[a-f0-9-]{36}$/i.test(id))redirect("/area-team" as Route);
 return <main className="container"><QuoteMaterials quoteId={id} staff/></main>;
}
