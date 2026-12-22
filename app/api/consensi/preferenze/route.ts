import { route } from "@/lib/platform/http";
import { preferencesEndpoint } from "@/lib/platform/preferences";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const GET = route(preferencesEndpoint);
export const POST = route(preferencesEndpoint);
