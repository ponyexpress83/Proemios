import { NextResponse,type NextRequest } from "next/server";
import { staffReturnPath } from "./lib/platform/realms";
const PROTECTED = ["/spazio","/area-autore","/area-team","/partner","/admin","/sicurezza"];
export function middleware(request:NextRequest){
 const path=request.nextUrl.pathname;
 const authenticated=Boolean(request.cookies.get("better-auth.session_token")||request.cookies.get("__Secure-better-auth.session_token"));
 // I link commerciali già inviati col vecchio percorso /spazio?lead=… restano validi.
 if(path==="/spazio" && request.nextUrl.searchParams.has("lead")){
  return NextResponse.redirect(new URL(staffReturnPath(request.nextUrl.searchParams),request.url));
 }
 if(PROTECTED.some(p=>path===p||path.startsWith(p+"/"))&&!authenticated){
  const securityArea=path==="/sicurezza"?request.nextUrl.searchParams.get("area"):null;
  const staff=path.startsWith("/area-team")||path.startsWith("/admin")||securityArea==="staff";
  const dest=staff?"/accesso-team":(path.startsWith("/partner")||securityArea==="partner")?"/accesso-partner":"/accedi";
  const login = new URL(dest,request.url);
  if(staff) login.searchParams.set("ritorno",staffReturnPath(request.nextUrl.searchParams));
  // Conserva soltanto il percorso interno e il riferimento di analisi valido.
  if(path==="/area-autore/analisi"||path==="/area-autore/servizi"){
    const jobId=request.nextUrl.searchParams.get("jobId");
    login.searchParams.set("ritorno",path+(path.endsWith("/analisi")&&jobId&&/^[a-f0-9-]{36}$/i.test(jobId)?"?jobId="+jobId:""));
  }
  return NextResponse.redirect(login);
 }
 const response=NextResponse.next();
 response.headers.set("Cache-Control","private, no-store");
 response.headers.set("Referrer-Policy",path==="/area-autore/analisi"?"same-origin":"no-referrer");
 return response;
}
export const config={matcher:["/spazio/:path*","/area-autore/:path*","/area-team/:path*","/partner/:path*","/admin/:path*","/sicurezza/:path*"]};
