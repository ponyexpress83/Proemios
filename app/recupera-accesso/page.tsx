import { AuthForm } from "@/components/platform/auth-form";
import { authConfigured, mailConfigured } from "@/lib/platform/config";
export const dynamic="force-dynamic";
export const metadata={title:"Recupera il tuo accesso",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({searchParams}:{searchParams:Promise<{area?:string}>}){const p=await searchParams;const realm=p.area==="staff"?"staff":p.area==="partner"?"partner":"author";return <AuthForm mode="reset" ready={authConfigured() && mailConfigured()} team={realm!=="author"} realm={realm}/>;}
