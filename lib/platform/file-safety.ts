/**
 * Controllo dei contenuti attivi nei file caricati: macro, script, oggetti
 * incorporati, collegamenti a risorse esterne. Un manoscritto non ne ha
 * bisogno, quindi un file che ne contiene viene rifiutato sempre, con o senza
 * antivirus.
 *
 * Non è un antivirus: non riconosce malware noto né file costruiti per
 * sfruttare un difetto del programma che li apre. Riduce il rischio togliendo
 * i veicoli più comuni. L'antivirus esterno (`FILE_SCANNER_URL`) resta il
 * controllo completo; `UPLOAD_ALLOW_INSPECTED=1` è la scelta esplicita di
 * accettare i file ispezionati anche senza antivirus.
 */
import JSZip from "jszip";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFStream, type PDFObject } from "pdf-lib";
import { PlatformError } from "./http";

/** Oltre questa dimensione un PDF non viene analizzato qui: serve l'antivirus. */
export const PDF_INSPECTION_MAX_BYTES = 30 * 1024 * 1024;

export type ContentInspection = { inspected: boolean; findings: string[] };

const EXECUTABLE = /\.(exe|dll|com|scr|pif|msi|bat|cmd|ps1|vbs|vbe|js|jse|wsf|wsh|hta|jar|lnk)$/i;

async function inspectDocx(bytes: Uint8Array): Promise<ContentInspection> {
  const findings = new Set<string>();
  const zip = await JSZip.loadAsync(bytes);
  const names = Object.keys(zip.files);
  for (const name of names) {
    if (/vbaProject|vbaData/i.test(name)) findings.add("macro");
    if (/^word\/activeX\//i.test(name)) findings.add("controlli ActiveX");
    if (/^word\/embeddings\//i.test(name)) findings.add("oggetti incorporati");
    if (/^customUI/i.test(name)) findings.add("interfaccia personalizzata");
    if (EXECUTABLE.test(name)) findings.add("file eseguibili");
  }
  const types = await zip.file("[Content_Types].xml")?.async("string");
  if (types && /macroEnabled|vbaProject/i.test(types)) findings.add("macro");
  // Collegamenti a risorse esterne: un modello, un oggetto o un'immagine remoti vengono scaricati all'apertura. I link ipertestuali nel testo sono ammessi.
  for (const name of names.filter((n) => n.endsWith(".rels"))) {
    const xml = (await zip.file(name)?.async("string")) ?? "";
    for (const tag of xml.match(/<Relationship\b[^>]*>/g) ?? []) {
      if (!/TargetMode\s*=\s*["']External["']/i.test(tag)) continue;
      const type = /\bType\s*=\s*["']([^"']*)["']/i.exec(tag)?.[1] ?? "";
      if (!/\/hyperlink$/i.test(type)) findings.add("collegamenti a risorse esterne");
    }
  }
  return { inspected: true, findings: [...findings] };
}

const PDF_SCRIPT_KEYS = new Set(["JS", "JavaScript"]);
const PDF_EMBED_KEYS = new Set(["EmbeddedFiles", "EmbeddedFile", "EF", "RichMedia", "XFA"]);
const PDF_ACTIONS: Record<string, string> = { JavaScript: "script", Launch: "avvio di programmi", ImportData: "importazione di dati", SubmitForm: "invio di moduli", GoToE: "file incorporati", Rendition: "contenuti multimediali attivi", Movie: "contenuti multimediali attivi" };

function walkPdf(object: PDFObject | undefined, findings: Set<string>, depth: number) {
  if (!object || depth > 40) return;
  if (object instanceof PDFStream) return walkPdf(object.dict, findings, depth + 1);
  if (object instanceof PDFArray) {
    for (let i = 0; i < object.size(); i++) walkPdf(object.get(i), findings, depth + 1);
    return;
  }
  if (!(object instanceof PDFDict)) return;
  for (const [key, value] of object.entries()) {
    const name = key.decodeText();
    if (PDF_SCRIPT_KEYS.has(name)) findings.add("script");
    if (PDF_EMBED_KEYS.has(name)) findings.add(name === "XFA" ? "moduli attivi" : name === "RichMedia" ? "contenuti multimediali attivi" : "file incorporati");
    if (value instanceof PDFName) {
      const v = value.decodeText();
      if (name === "S" && PDF_ACTIONS[v]) findings.add(PDF_ACTIONS[v]!);
      if (name === "Type" && v === "EmbeddedFile") findings.add("file incorporati");
    } else walkPdf(value, findings, depth + 1);
  }
}

async function inspectPdf(bytes: Uint8Array): Promise<ContentInspection> {
  if (bytes.byteLength > PDF_INSPECTION_MAX_BYTES) return { inspected: false, findings: [] };
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: true });
  } catch {
    // Un PDF che non si riesce a leggere per intero non è verificabile qui.
    return { inspected: false, findings: [] };
  }
  if (doc.isEncrypted) return { inspected: true, findings: ["protezione con password"] };
  // Un file che si presenta come PDF ma non ha pagine leggibili non è stato davvero letto: non lo si dichiara pulito.
  let pages = 0;
  try {
    pages = doc.getPageCount();
  } catch {
    pages = 0;
  }
  if (pages < 1) return { inspected: false, findings: [] };
  const findings = new Set<string>();
  // Gli oggetti dentro i flussi compressi sono già stati aperti dal lettore: si visitano tutti, non solo quelli raggiungibili.
  for (const [, object] of doc.context.enumerateIndirectObjects()) walkPdf(object, findings, 0);
  return { inspected: true, findings: [...findings] };
}

/** Cerca contenuti attivi in un DOCX o in un PDF. I TXT non ne possono avere. */
export async function inspectActiveContent(mime: string, bytes: Uint8Array): Promise<ContentInspection> {
  try {
    if (mime === "application/pdf") return await inspectPdf(bytes);
    if (mime.includes("wordprocessingml")) return await inspectDocx(bytes);
  } catch {
    return { inspected: false, findings: [] };
  }
  return { inspected: true, findings: [] };
}

export function scannerConfigured() {
  return Boolean(process.env.FILE_SCANNER_URL && process.env.FILE_SCANNER_TOKEN);
}
/** Scelta esplicita: senza antivirus si accettano i file che superano il controllo dei contenuti attivi. */
export function inspectedUploadsAllowed() {
  return process.env.UPLOAD_ALLOW_INSPECTED === "1";
}
/** DOCX e PDF si possono caricare se c'è l'antivirus o se è stata fatta la scelta esplicita. */
export function binaryUploadsAvailable() {
  return scannerConfigured() || inspectedUploadsAllowed();
}

/**
 * Rifiuta un file con contenuti attivi e, senza antivirus, un file che non è
 * stato possibile verificare. Restituisce l'esito dell'ispezione.
 */
export async function assertNoActiveContent(mime: string, bytes: Uint8Array): Promise<ContentInspection> {
  const result = await inspectActiveContent(mime, bytes);
  if (result.findings.length)
    throw new PlatformError(422, "ACTIVE_CONTENT", `Il file contiene elementi che un manoscritto non richiede (${result.findings.join(", ")}) e non può essere caricato. Salvalo come documento semplice, senza macro né allegati, e riprova.`);
  if (!result.inspected && !scannerConfigured())
    throw new PlatformError(422, "UNVERIFIABLE_FILE", "Non riusciamo a verificare questo file. Prova con un DOCX, con un PDF più leggero o con un file TXT.");
  return result;
}
