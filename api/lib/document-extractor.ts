import { TRPCError } from "@trpc/server";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import JSZip from "jszip";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENT_TEXT = 200_000;
export const MAX_BASE64_CHARS = Math.ceil(MAX_DOCUMENT_BYTES / 3) * 4 + 4;
const MAX_DOCX_EXPANDED_BYTES = 25 * 1024 * 1024;
const MAX_DOCX_ENTRIES = 1_000;
const MAX_PDF_PAGES = 500;

export type ExtractedDocument = {
  content: string;
  pages: string[];
  sourceType: "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  sourceSize: number;
  pageCount: number | null;
  checksumSha256: string;
  extractionMethod: "local_pdf_text" | "local_ocr_tesseract" | "local_docx_text";
  detectedClassification: "publico" | "interno" | "confidencial" | "desconocido";
};

const execFileAsync = promisify(execFile);

function detectClassification(content: string): ExtractedDocument["detectedClassification"] {
  // Use explicit document markings near the cover/header. Section titles such as
  // "Confidencialidad" describe contractual duties and are not classifications.
  const header = content.slice(0, 2_000);
  if (/\b(?:documento\s+)?confidencial\b|\bconfidential\b/i.test(header)) return "confidencial";
  if (/internal\s*\/\s*interno|uso interno|clasificaci[oó]n\s*:?\s*intern[oa]/i.test(header)) return "interno";
  if (/documento p[uú]blico|public document|clasificaci[oó]n\s*:?\s*p[uú]blic[oa]/i.test(header)) return "publico";
  return "desconocido";
}

function checksum(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}

function isValidBase64(value: string) {
  if (!value || value.length > MAX_BASE64_CHARS || value.length % 4 !== 0) return false;
  const paddingStart = value.endsWith("==") ? value.length - 2 : value.endsWith("=") ? value.length - 1 : value.length;
  for (let index = 0; index < paddingStart; index += 1) {
    const code = value.charCodeAt(index);
    const valid = (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || (code >= 48 && code <= 57) || code === 43 || code === 47;
    if (!valid) return false;
  }
  for (let index = paddingStart; index < value.length; index += 1) if (value.charCodeAt(index) !== 61) return false;
  return true;
}

function decodeBase64(value: string) {
  if (!isValidBase64(value)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "El archivo no contiene Base64 válido" });
  }
  const bytes = Buffer.from(value, "base64");
  if (!bytes.length || bytes.length > MAX_DOCUMENT_BYTES) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "El archivo debe pesar como máximo 5 MB" });
  }
  return bytes;
}

function normalizeExtractedText(value: string) {
  return value.replaceAll("\u0000", "").replace(/[ \t]+\n/g, "\n").trim();
}

function cleanExtractedText(value: string) {
  const content = normalizeExtractedText(value);
  if (!content) throw new TRPCError({ code: "BAD_REQUEST", message: "El documento no contiene texto extraíble; los PDF escaneados requieren OCR" });
  if (content.length > MAX_DOCUMENT_TEXT) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "El texto extraído supera 200.000 caracteres" });
  }
  return content;
}

async function extractPdf(bytes: Buffer): Promise<ExtractedDocument> {
  if (!bytes.subarray(0, 1_024).includes(Buffer.from("%PDF-"))) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "El archivo no tiene una cabecera PDF válida" });
  }
  const document = await getDocumentProxy(new Uint8Array(bytes));
  try {
    if (document.numPages > MAX_PDF_PAGES) {
      throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "El PDF supera el máximo de 500 páginas" });
    }
    const result = await extractText(document);
    let pages = result.text.map(normalizeExtractedText);
    let extractionMethod: ExtractedDocument["extractionMethod"] = "local_pdf_text";
    if (!normalizeExtractedText(pages.join("\n")).length) {
      pages = await extractPdfWithLocalOcr(bytes);
      extractionMethod = "local_ocr_tesseract";
    }
    const content = cleanExtractedText(pages.join("\n\n"));
    return {
      content,
      pages,
      sourceType: "application/pdf",
      sourceSize: bytes.length,
      pageCount: result.totalPages,
      checksumSha256: checksum(bytes),
      extractionMethod,
      detectedClassification: detectClassification(content),
    };
  } finally {
    await document.destroy();
  }
}

async function extractPdfWithLocalOcr(bytes: Buffer) {
  const directory = await mkdtemp(path.join(tmpdir(), "mintral-ocr-"));
  const pdfPath = path.join(directory, "source.pdf");
  const outputPrefix = path.join(directory, "page");
  try {
    await writeFile(pdfPath, bytes);
    await execFileAsync("pdftoppm", ["-png", "-r", "200", pdfPath, outputPrefix], { timeout: 120_000, maxBuffer: 2 * 1024 * 1024 });
    const images = (await readdir(directory)).filter(name => /^page-\d+\.png$/.test(name)).sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0]));
    if (!images.length) throw new Error("OCR renderer produced no pages");
    const pages: string[] = [];
    for (const image of images) {
      const { stdout } = await execFileAsync("tesseract", [path.join(directory, image), "stdout", "-l", "spa+eng", "--psm", "6"], { timeout: 60_000, maxBuffer: 2 * 1024 * 1024 });
      pages.push(normalizeExtractedText(stdout));
    }
    if (!normalizeExtractedText(pages.join("\n")).length) throw new Error("OCR produced empty text");
    return pages;
  } catch (error) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `El PDF no contiene texto y el OCR local no pudo procesarlo: ${error instanceof Error ? error.message : "error desconocido"}` });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function assertSafeDocx(bytes: Buffer) {
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "El archivo no tiene una cabecera DOCX válida" });
  }
  const archive = await JSZip.loadAsync(bytes);
  const entries = Object.values(archive.files);
  if (entries.length > MAX_DOCX_ENTRIES || !archive.file("[Content_Types].xml") || !archive.file("word/document.xml")) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "La estructura DOCX no es válida" });
  }
  const expandedBytes = entries.reduce((sum, entry) => {
    const metadata = entry as typeof entry & { _data?: { uncompressedSize?: number } };
    return sum + (metadata._data?.uncompressedSize ?? 0);
  }, 0);
  if (expandedBytes > MAX_DOCX_EXPANDED_BYTES) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "El contenido expandido del DOCX supera 25 MB" });
  }
}

async function extractDocx(bytes: Buffer): Promise<ExtractedDocument> {
  await assertSafeDocx(bytes);
  const result = await mammoth.extractRawText({ buffer: bytes });
  const content = cleanExtractedText(result.value);
  return {
    content,
    pages: [content],
    sourceType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    sourceSize: bytes.length,
    pageCount: null,
    checksumSha256: checksum(bytes),
    extractionMethod: "local_docx_text",
    detectedClassification: detectClassification(content),
  };
}

export async function extractUploadedDocument(input: { fileName: string; mimeType: string; base64: string }) {
  try {
    const bytes = decodeBase64(input.base64);
    const extension = input.fileName.toLowerCase().split(".").pop();
    if (input.mimeType === "application/pdf" && extension === "pdf") return await extractPdf(bytes);
    if (input.mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" && extension === "docx") return await extractDocx(bytes);
    throw new TRPCError({ code: "BAD_REQUEST", message: "Sólo se admiten archivos PDF o DOCX con tipo MIME coincidente" });
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({ code: "BAD_REQUEST", message: "No fue posible leer el documento; verifique que el archivo no esté dañado o protegido" });
  }
}
