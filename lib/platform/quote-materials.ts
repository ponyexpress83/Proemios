import { and, eq, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { quotes } from "@/db/schema";
import { leadOwnership, quoteRecords, quoteMaterials, memberships, notifications } from "@/db/platform-schema";
import { user } from "@/db/auth-schema";
import { audit, demandRecent, type Actor } from "./access";
import { can } from "./permissions";
import { json, notFound, forbidden, readBody, PlatformError } from "./http";
import { featureEnabled } from "./launch";
import { storageConfigured, inspectUpload, storePrivate, readPrivate, deletePrivate, scanUpload } from "./storage";
import { assertNoActiveContent, binaryUploadsAvailable, scannerConfigured, inspectedUploadsAllowed } from "./file-safety";
import { limitRequest } from "./rate-limit";
import { purchasePath } from "./commercial";

const DAYS = 30;
const uploadReady = () => featureEnabled("manuscripts") && process.env.QUOTE_MATERIALS_ENABLED === "1" && storageConfigured();
const editorial = (actor: Actor) => actor.staff && (actor.roles.includes("editor") || actor.roles.includes("coordinator")) && can(actor.grants, "file.read", { assigned: true });
const owner = (actor: Actor) => actor.staff && actor.roles.includes("owner") && actor.mfaEnabled && can(actor.grants, "file.read");
const conflict = (message: string) => new PlatformError(409, "MATERIAL_CONFLICT", message);

export async function quoteMaterial(request: Request, actor: Actor, id: string) {
  const db = getDb();
  const [q] = await db.select({record: quoteRecords, input: quotes.input, authorId: leadOwnership.authorId})
    .from(quoteRecords).innerJoin(quotes, eq(quotes.id, quoteRecords.quoteId))
    .leftJoin(leadOwnership, eq(leadOwnership.leadId, quotes.leadId)).where(eq(quoteRecords.quoteId, id));
  if (!q) throw notFound();
  const [file] = await db.select().from(quoteMaterials).where(eq(quoteMaterials.quoteId, id));
  const isAuthor = !actor.staff && actor.roles.includes("author") && q.authorId === actor.id;
  const isOwner = owner(actor);
  const isReviewer = editorial(actor) && file?.reviewerId === actor.id;
  if (!isAuthor && !isOwner && !isReviewer) throw notFound();
  // Una copia scaduta non è mai scaricabile, anche se il cron non ha ancora eliminato il blob.
  const active = file && file.expiresAt > new Date();
  const pending = !q.record.acceptedAt && ["estimate", "review"].includes(q.record.commercialState);
  const needsReview = purchasePath(q.input as Parameters<typeof purchasePath>[0]) !== "standard";
  if (request.method === "GET") {
    if (new URL(request.url).searchParams.get("download") === "1") {
      if (!file || !active) throw notFound();
      if (isOwner || isReviewer) demandRecent(actor);
      const stream = await readPrivate(file.storageKey);
      await audit(actor, "quote_material.download", "quote", id);
      const extension = file.mime === "application/pdf" ? "pdf" : file.mime.startsWith("text/plain") ? "txt" : "docx";
      return new Response(stream, {headers: {"Content-Type": "application/octet-stream", "Content-Disposition": `attachment; filename="manoscritto.${extension}"`, "Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff", "Content-Security-Policy":"sandbox", "Referrer-Policy":"no-referrer"}});
    }
    const editors = isOwner ? await db.selectDistinct({id: user.id, name: user.name}).from(user)
      .innerJoin(memberships, eq(memberships.userId, user.id))
      .where(and(eq(memberships.active, true), sql`${memberships.role} IN ('editor','coordinator')`)) : [];
    return json({material: file ? {size: file.size, expiresAt: file.expiresAt, reviewedAt: file.reviewedAt, wordCount: file.wordCount, expired: !active, reviewerId: isOwner ? file.reviewerId : undefined} : null,
      uploadReady: isAuthor && pending && needsReview && uploadReady(), canAssign: isOwner, canReview: pending && (isOwner || isReviewer), canDelete: isAuthor || isOwner, editors});
  }
  if (request.method === "POST") {
    if (!isAuthor) throw forbidden();
    if (!uploadReady()) throw new PlatformError(503,"MATERIAL_OFF","Il caricamento riservato non è ancora attivo. Puoi chiedere una valutazione al team.");
    if (!pending || !needsReview || file) throw conflict("Non è possibile aggiungere un documento a questa proposta.");
    await limitRequest("quote-material-upload", actor.id, 5, 3600);
    const len = Number(request.headers.get("content-length") ?? 0);
    if (len > 4_300_000) throw new PlatformError(413,"INVALID_FILE_SIZE","Il limite è 4 MB.");
    const form = await request.formData();
    const document = form.get("file");
    if (!(document instanceof File) || form.get("rights") !== "true") throw new PlatformError(422,"RIGHTS_REQUIRED","Conferma di essere autorizzato a condividere il documento.");
    if (document.size > 4*1024*1024) throw new PlatformError(413,"INVALID_FILE_SIZE","Il limite è 4 MB.");
    const bytes = new Uint8Array(await document.arrayBuffer());
    const inspection = inspectUpload(document.name, bytes);
    if (!inspection.text) {
      if (!binaryUploadsAvailable()) throw new PlatformError(503,"SCANNER_REQUIRED","Il controllo DOCX/PDF non è disponibile. Puoi usare TXT.");
      const content = await assertNoActiveContent(inspection.mime, bytes);
      if (!(scannerConfigured() ? await scanUpload(bytes) : inspectedUploadsAllowed() && content.inspected)) throw new PlatformError(422,"FILE_NOT_CLEARED","Non è stato possibile verificare la sicurezza del documento.");
    }
    const key = await storePrivate(`quote-${id}`, bytes, inspection.mime);
    try {
      await db.transaction(async tx => {
        const [fresh] = await tx.select().from(quoteRecords).where(eq(quoteRecords.quoteId,id)).for("update");
        const [ownership] = await tx.select({authorId: leadOwnership.authorId}).from(leadOwnership).innerJoin(quotes,eq(quotes.leadId,leadOwnership.leadId)).where(eq(quotes.id,id));
        if (ownership?.authorId !== actor.id || !fresh || fresh.acceptedAt || !["estimate","review"].includes(fresh.commercialState)) throw conflict("La proposta è cambiata.");
        await tx.insert(quoteMaterials).values({quoteId:id, authorId:actor.id, storageKey:key, mime:inspection.mime, size:bytes.byteLength, expiresAt:new Date(Date.now()+DAYS*86400_000)});
        await tx.update(quoteRecords).set({commercialState:"review",reviewRequestedAt:fresh.reviewRequestedAt ?? new Date(),version:sql`${quoteRecords.version}+1`}).where(eq(quoteRecords.quoteId,id));
        const owners = await tx.selectDistinct({id:memberships.userId}).from(memberships).where(and(eq(memberships.role,"owner"),eq(memberships.active,true)));
        if(owners.length) await tx.insert(notifications).values(owners.map(o=>({userId:o.id,title:"Documento da assegnare",body:"Un autore ha richiesto la valutazione riservata. Assegna un editor autorizzato.",href:`/area-team/materiali/${id}`})));
      });
    } catch (error) { await deletePrivate(key).catch(()=>{}); throw error; }
    await audit(actor,"quote_material.upload","quote",id,{size:bytes.byteLength});
    return json({ok:true},201);
  }
  if (request.method === "DELETE") {
    if (!isAuthor && !isOwner) throw forbidden();
    if (isOwner) demandRecent(actor);
    if (!file) return json({ok:true});
    await db.transaction(async tx=>{
      await tx.select().from(quoteRecords).where(eq(quoteRecords.quoteId,id)).for("update");
      const [current] = await tx.select().from(quoteMaterials).where(eq(quoteMaterials.quoteId,id)).for("update");
      if(!current) return;
      if (isAuthor && current.authorId !== actor.id) throw forbidden();
      // Prima il blob, poi il record: una cancellazione fallita resta rintracciabile e ripetibile.
      await deletePrivate(current.storageKey);
      await tx.delete(quoteMaterials).where(eq(quoteMaterials.quoteId,id));
    });
    await audit(actor,"quote_material.delete","quote",id);
    return json({ok:true});
  }
  if(request.method === "PATCH") {
    if (!active || !file || !pending) throw conflict("Documento non disponibile per la valutazione.");
    if (!isOwner && !isReviewer) throw forbidden();
    demandRecent(actor);
    const body = await readBody(request,z.discriminatedUnion("action",[
      z.object({action:z.literal("assign"),reviewerId:z.string().min(1).max(200)}).strict(),
      z.object({action:z.literal("review"),wordCount:z.number().int().min(1).max(10_000_000)}).strict()
    ]));
    await db.transaction(async tx=>{
      const [fresh] = await tx.select().from(quoteRecords).where(eq(quoteRecords.quoteId,id)).for("update");
      const [current] = await tx.select().from(quoteMaterials).where(eq(quoteMaterials.quoteId,id)).for("update");
      if(!fresh || fresh.acceptedAt || !["estimate","review"].includes(fresh.commercialState) || !current || current.expiresAt <= new Date() || (!isOwner && current.reviewerId !== actor.id)) throw conflict("La proposta è cambiata.");
      if(body.action==="assign"){
        if (!isOwner) throw forbidden();
        const [member] = await tx.select().from(memberships).where(and(eq(memberships.userId,body.reviewerId),eq(memberships.active,true),sql`${memberships.role} IN ('editor','coordinator')`));
        if(!member) throw notFound();
        await tx.update(quoteMaterials).set({reviewerId:body.reviewerId,reviewedAt:null,wordCount:null}).where(eq(quoteMaterials.quoteId,id));
        await tx.insert(notifications).values({userId:body.reviewerId,title:"Valutazione editoriale riservata",body:"Hai un documento assegnato da valutare.",href:`/area-team/materiali/${id}`});
      } else {
        await tx.update(quoteMaterials).set({reviewedAt:new Date(),wordCount:body.wordCount}).where(eq(quoteMaterials.quoteId,id));
      }
    });
    await audit(actor,body.action==="assign"?"quote_material.assign":"quote_material.review","quote",id);
    return json({ok:true});
  }
  throw notFound();
}

/** La pulizia non espone documenti a servizi commerciali e riprova dopo errori di storage. */
export async function cleanupQuoteMaterials(now = new Date()) {
  const db = getDb();
  const expired = await db.select({id:quoteMaterials.quoteId}).from(quoteMaterials).where(lt(quoteMaterials.expiresAt, now)).limit(20);
  let deleted=0;
  for(const row of expired) {
    await db.transaction(async tx=>{
      await tx.select().from(quoteRecords).where(eq(quoteRecords.quoteId,row.id)).for("update");
      const [current]=await tx.select().from(quoteMaterials).where(and(eq(quoteMaterials.quoteId,row.id),lt(quoteMaterials.expiresAt,now))).for("update");
      if(!current)return;
      await deletePrivate(current.storageKey);
      await tx.delete(quoteMaterials).where(eq(quoteMaterials.quoteId,row.id));
      deleted++;
    }).catch(()=>{});
  }
  return {deleted, pending:expired.length-deleted};
}
