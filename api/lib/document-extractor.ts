import { TRPCError } from "@trpc/server";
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
  sourceType: "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  sourceSize: number;
  pageCount: number | null;
};

function decodeBase64(value: string) {
  if (!value || value.length > MAX_BASE64_CHARS || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "El archivo no contiene Base64 válido" });
  }
  const bytes = Buffer.from(value, "base64");
  if (!bytes.length || bytes.length > MAX_DOCUMENT_BYTES) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "El archivo debe pesar como máximo 5 MB" });
  }
  return bytes;
}

function cleanExtractedText(value: string) {
  const content = value.replaceAll("\u0000", "").replace(/[ \t]+\n/g, "\n").trim();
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
    const result = await extractText(document, { mergePages: true });
    return { content: cleanExtractedText(result.text), sourceType: "application/pdf", sourceSize: bytes.length, pageCount: result.totalPages };
  } finally {
    await document.destroy();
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
  return {
    content: cleanExtractedText(result.value),
    sourceType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    sourceSize: bytes.length,
    pageCount: null,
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
