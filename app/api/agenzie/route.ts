import { intakePreview } from "@/lib/platform/config";
import { after } from "next/server";
import { route } from "@/lib/platform/http";
import { publicContact } from "@/lib/platform/public-forms";
import { flushMail } from "@/lib/platform/mail";
export const runtime = "nodejs";
export const POST = route(async request => {
  const result = await publicContact(request, true);
  if (result.ok && !intakePreview()) after(async () => { await flushMail(5); });
  return result;
});
