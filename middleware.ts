import { NextResponse, type NextRequest } from "next/server";
import { showcaseAllows } from "@/lib/showcase";
export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (!showcaseAllows(request.method, path)) {
    const status = path.startsWith("/api") || !["GET","HEAD"].includes(request.method) ? 403 : 404;
    return new NextResponse(status === 403 ? "Funzione non disponibile nella vetrina." : "Pagina non disponibile.", { status, headers: { "Cache-Control":"private, no-store", "X-Robots-Tag":"noindex, nofollow", "Referrer-Policy":"no-referrer" } });
  }
  const canonical = request.nextUrl.hostname === "proemios.io";
  if (!canonical && path === "/robots.txt") return new NextResponse("User-agent: *\nDisallow: /\n", { headers: { "Content-Type":"text/plain; charset=utf-8", "X-Robots-Tag":"noindex, nofollow" } });
  if (!canonical && ["/sitemap.xml","/llms.txt"].includes(path)) return new NextResponse("Not found", { status: 404, headers: { "X-Robots-Tag":"noindex, nofollow" } });
  const response = NextResponse.next();
  if (!canonical) response.headers.set("X-Robots-Tag","noindex, nofollow");
  return response;
}
export const config = { matcher: ["/:path*"] };
