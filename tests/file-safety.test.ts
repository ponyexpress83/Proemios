/**
 * Controllo dei contenuti attivi su file veri costruiti nel test: DOCX con
 * JSZip, PDF con pdf-lib. Nessun file reale e nessun servizio esterno.
 */
import { afterEach, describe, expect, it } from "vitest";
import JSZip from "jszip";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import { assertNoActiveContent, binaryUploadsAvailable, inspectActiveContent, inspectedUploadsAllowed, scannerConfigured } from "@/lib/platform/file-safety";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PDF = "application/pdf";
const TYPES = `<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
const rels = (inner: string) => `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${inner}</Relationships>`;
const LINK = `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.test/libro" TargetMode="External"/>`;

async function docx(extra: Record<string, string | Uint8Array> = {}, types = TYPES, documentRels = rels(LINK)) {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", types);
  zip.file("word/document.xml", `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Capitolo primo</w:t></w:r></w:p></w:body></w:document>`);
  zip.file("word/_rels/document.xml.rels", documentRels);
  for (const [name, content] of Object.entries(extra)) zip.file(name, content);
  return zip.generateAsync({ type: "uint8array" });
}
async function pdf(mutate?: (doc: PDFDocument) => void | Promise<void>, useObjectStreams = true) {
  const doc = await PDFDocument.create();
  doc.addPage().drawText("Capitolo primo");
  await mutate?.(doc);
  return doc.save({ useObjectStreams });
}
const keys = ["FILE_SCANNER_URL", "FILE_SCANNER_TOKEN", "UPLOAD_ALLOW_INSPECTED"] as const;
afterEach(() => { for (const k of keys) delete process.env[k]; });

describe("active content in uploaded files", () => {
  it("accepts a plain DOCX, hyperlinks included", async () => {
    expect(await inspectActiveContent(DOCX, await docx())).toEqual({ inspected: true, findings: [] });
  });
  it("finds macros, embedded objects, ActiveX, executables and external resources in a DOCX", async () => {
    expect((await inspectActiveContent(DOCX, await docx({ "word/vbaProject.bin": new Uint8Array([1, 2, 3]) }))).findings).toContain("macro");
    expect((await inspectActiveContent(DOCX, await docx({}, TYPES.replace("document.main+xml", "document.macroEnabled.main+xml")))).findings).toContain("macro");
    expect((await inspectActiveContent(DOCX, await docx({ "word/embeddings/oleObject1.bin": new Uint8Array([0]) }))).findings).toContain("oggetti incorporati");
    expect((await inspectActiveContent(DOCX, await docx({ "word/activeX/activeX1.xml": "<x/>" }))).findings).toContain("controlli ActiveX");
    expect((await inspectActiveContent(DOCX, await docx({ "word/media/setup.exe": new Uint8Array([77, 90]) }))).findings).toContain("file eseguibili");
    // Modello remoto: viene scaricato all'apertura del documento.
    const template = rels(`<Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/attachedTemplate" Target="https://evil.example/t.dotm" TargetMode="External"/>`);
    expect((await inspectActiveContent(DOCX, await docx({ "word/_rels/settings.xml.rels": template }))).findings).toEqual(["collegamenti a risorse esterne"]);
    const remoteImage = rels(`<Relationship Id="rId2" TargetMode='External' Target="https://evil.example/p.png" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image"/>`);
    expect((await inspectActiveContent(DOCX, await docx({}, TYPES, remoteImage))).findings).toEqual(["collegamenti a risorse esterne"]);
  });
  it("accepts a plain PDF and finds scripts, launch actions and attachments, also inside compressed object streams", async () => {
    expect(await inspectActiveContent(PDF, await pdf())).toEqual({ inspected: true, findings: [] });
    for (const streams of [true, false]) {
      expect((await inspectActiveContent(PDF, await pdf((d) => d.addJavaScript("apri", "app.alert('x')"), streams))).findings).toContain("script");
      const openAction = await pdf((d) => { d.catalog.set(PDFName.of("OpenAction"), d.context.obj({ S: "JavaScript", JS: PDFString.of("app.alert(1)") })); }, streams);
      expect((await inspectActiveContent(PDF, openAction)).findings).toContain("script");
      const launch = await pdf((d) => { d.catalog.set(PDFName.of("OpenAction"), d.context.obj({ S: "Launch", F: PDFString.of("cmd.exe") })); }, streams);
      expect((await inspectActiveContent(PDF, launch)).findings).toContain("avvio di programmi");
      const attached = await pdf(async (d) => { await d.attach(new Uint8Array([1, 2, 3]), "allegato.bin", { mimeType: "application/octet-stream" }); }, streams);
      expect((await inspectActiveContent(PDF, attached)).findings).toContain("file incorporati");
    }
    // Un link nel testo e un'azione di apertura su una pagina non sono contenuti attivi.
    const goTo = await pdf((d) => { d.catalog.set(PDFName.of("OpenAction"), d.context.obj({ S: "GoTo", D: [d.getPage(0).ref, "Fit"] })); });
    expect((await inspectActiveContent(PDF, goTo)).findings).toEqual([]);
  });
  it("never reports a disguised or unreadable PDF as clean", async () => {
    const plain = await pdf((d) => d.addJavaScript("apri", "app.alert('x')"), false);
    // Nome scritto con una sequenza esadecimale: i lettori PDF lo leggono come /JavaScript.
    const text = Buffer.from(plain).toString("latin1").replaceAll("/JavaScript", "/J#61vaScript");
    const disguised = await inspectActiveContent(PDF, new Uint8Array(Buffer.from(text, "latin1")));
    expect(disguised.inspected && disguised.findings.length === 0).toBe(false);
    expect(await inspectActiveContent(PDF, new TextEncoder().encode("%PDF-1.7 non è un vero pdf"))).toEqual({ inspected: false, findings: [] });
    expect(await inspectActiveContent(DOCX, new Uint8Array([80, 75, 3, 4, 0, 0]))).toEqual({ inspected: false, findings: [] });
  });
  it("refuses active content always, and unverifiable files when there is no antivirus", async () => {
    await expect(assertNoActiveContent(DOCX, await docx({ "word/vbaProject.bin": new Uint8Array([1]) }))).rejects.toMatchObject({ status: 422, code: "ACTIVE_CONTENT" });
    const broken = new TextEncoder().encode("%PDF-1.7 rotto");
    await expect(assertNoActiveContent(PDF, broken)).rejects.toMatchObject({ status: 422, code: "UNVERIFIABLE_FILE" });
    Object.assign(process.env, { FILE_SCANNER_URL: "https://scanner.example.test/scan", FILE_SCANNER_TOKEN: "synthetic" });
    // Con l'antivirus un file non analizzabile qui passa al suo giudizio; le macro restano rifiutate.
    expect(await assertNoActiveContent(PDF, broken)).toEqual({ inspected: false, findings: [] });
    await expect(assertNoActiveContent(DOCX, await docx({ "word/vbaProject.bin": new Uint8Array([1]) }))).rejects.toMatchObject({ code: "ACTIVE_CONTENT" });
  });
  it("accepts DOCX and PDF without antivirus only by explicit choice", () => {
    expect([scannerConfigured(), inspectedUploadsAllowed(), binaryUploadsAvailable()]).toEqual([false, false, false]);
    process.env.UPLOAD_ALLOW_INSPECTED = "1";
    expect([scannerConfigured(), inspectedUploadsAllowed(), binaryUploadsAvailable()]).toEqual([false, true, true]);
    delete process.env.UPLOAD_ALLOW_INSPECTED;
    Object.assign(process.env, { FILE_SCANNER_URL: "https://scanner.example.test/scan", FILE_SCANNER_TOKEN: "synthetic" });
    expect([scannerConfigured(), binaryUploadsAvailable()]).toEqual([true, true]);
  });
});
