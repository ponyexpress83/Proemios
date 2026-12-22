import { route } from "@/lib/platform/http";
import { publicQuoteFeedback } from "@/lib/platform/public-forms";
export const runtime = "nodejs";
export const POST = route(publicQuoteFeedback);
