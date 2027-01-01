import {authorPayPalWebhook} from "@/lib/platform/payments";
import {route} from "@/lib/platform/http";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const POST=route(authorPayPalWebhook);
