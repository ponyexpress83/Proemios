import { AuthForm } from "@/components/platform/auth-form";
export const metadata={title:"Nuova password",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page({searchParams}:{searchParams:Promise<{token?:string;area?:string}>}){const p=await searchParams;const realm=p.area==="staff"?"staff":p.area==="partner"?"partner":"author";return <AuthForm mode="new-password" token={p.token} realm={realm} team={realm!=="author"}/>;}
