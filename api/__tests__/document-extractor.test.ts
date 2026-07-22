import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { randomBytes } from "node:crypto";
import { extractUploadedDocument } from "../lib/document-extractor";

async function pdfBase64() {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  const first = document.addPage();
  first.drawText("Contrato Mintral 2026", { x: 50, y: 700, font, size: 16 });
  const second = document.addPage();
  second.drawText("Requisitos tecnicos y comerciales", { x: 50, y: 700, font, size: 12 });
  return Buffer.from(await document.save()).toString("base64");
}

async function docxBase64() {
  const archive = new JSZip();
  archive.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
  archive.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  archive.file("word/document.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Plan de ejecución minera</w:t></w:r></w:p><w:p><w:r><w:t>Control documental validado</w:t></w:r></w:p><w:sectPr/></w:body></w:document>`);
  return Buffer.from(await archive.generateAsync({ type: "uint8array" })).toString("base64");
}

describe("binary document extraction", () => {
  it("extracts text and page metadata from a real PDF", async () => {
    const result = await extractUploadedDocument({ fileName: "contrato.pdf", mimeType: "application/pdf", base64: await pdfBase64() });
    expect(result).toMatchObject({ sourceType: "application/pdf", pageCount: 2 });
    expect(result.pages).toHaveLength(2);
    expect(result.checksumSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result.content).toContain("Contrato Mintral 2026");
    expect(result.content).toContain("Requisitos tecnicos y comerciales");
  });

  it("validates and extracts a near-limit Base64 payload without overflowing the stack", async () => {
    const document = await PDFDocument.create();
    document.addPage().drawText("Documento técnico de gran tamaño");
    await document.attach(randomBytes(3_500_000), "evidencia.bin", { mimeType: "application/octet-stream" });
    const base64 = Buffer.from(await document.save()).toString("base64");
    expect(base64.length).toBeGreaterThan(4_000_000);
    await expect(extractUploadedDocument({ fileName: "evidencia.pdf", mimeType: "application/pdf", base64 })).resolves.toMatchObject({ pageCount: 1 });
  }, 20_000);

  it("extracts paragraphs from a valid DOCX package", async () => {
    const result = await extractUploadedDocument({
      fileName: "plan.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      base64: await docxBase64(),
    });
    expect(result).toMatchObject({ sourceType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", pageCount: null });
    expect(result.pages).toHaveLength(1);
    expect(result.checksumSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result.content).toContain("Plan de ejecución minera");
    expect(result.content).toContain("Control documental validado");
  });

  it("rejects spoofed, malformed and unsupported uploads", async () => {
    await expect(extractUploadedDocument({ fileName: "falso.pdf", mimeType: "application/pdf", base64: Buffer.from("not a pdf").toString("base64") })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(extractUploadedDocument({ fileName: "falso.docx", mimeType: "application/pdf", base64: await docxBase64() })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(extractUploadedDocument({ fileName: "archivo.exe", mimeType: "application/octet-stream", base64: Buffer.from("binary").toString("base64") })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(extractUploadedDocument({ fileName: "archivo.pdf", mimeType: "application/pdf", base64: "%%%" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
