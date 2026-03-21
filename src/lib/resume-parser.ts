import JSZip from "jszip";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";

const TEXT_EXTENSIONS = new Set(["txt", "text", "md", "csv", "rtf"]);
const GOOGLE_SHORTCUT_EXTENSIONS = new Set(["gdoc", "gsheet", "gslides", "gdraw", "gsite"]);

function xmlToPlainText(xml: string): string {
  return xml
    .replace(/<w:tab\/?\s*>/gi, "\t")
    .replace(/<w:br\/?\s*>/gi, "\n")
    .replace(/<\/w:p[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractTextFromDocx(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(file);
  const docXml = zip.file("word/document.xml");
  if (!docXml) throw new Error("Invalid .docx file.");
  const xml = await docXml.async("string");
  return xmlToPlainText(xml);
}

async function extractTextFromPdf(file: File): Promise<string> {
  GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const fileBytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await getDocument({ data: fileBytes, useSystemFonts: true }).promise;

  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();

    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean)
      .join(" ")
      .replace(/\s{2,}/g, " ")
      .trim();

    if (pageText) pages.push(pageText);
  }

  return pages.join("\n\n").trim();
}

function ensureReadableText(text: string): string {
  if (!text.trim()) {
    throw new Error("This file appears empty. Please upload a filled resume or paste your text.");
  }

  if (/\u0000/.test(text.slice(0, 2000))) {
    throw new Error("This file appears to be binary. Please upload a .docx/.pdf or paste your resume text.");
  }

  return text;
}

export async function parseResumeFile(file: File): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase();

  if (!ext) {
    throw new Error("Unsupported file type. Please upload a .docx/.pdf file or paste text.");
  }

  if (GOOGLE_SHORTCUT_EXTENSIONS.has(ext)) {
    throw new Error("This is a Google Drive shortcut file. Open it and download as .docx or .pdf, then upload that file.");
  }

  if (ext === "docx") {
    return ensureReadableText(await extractTextFromDocx(file));
  }

  if (ext === "pdf") {
    return ensureReadableText(await extractTextFromPdf(file));
  }

  if (ext === "doc") {
    throw new Error("Legacy .doc files aren't supported yet. Please re-save as .docx or .pdf, then upload.");
  }

  if (TEXT_EXTENSIONS.has(ext)) {
    return ensureReadableText(await file.text());
  }

  throw new Error(`Unsupported file type (.${ext}). Please upload .docx, .pdf, .txt, or paste your resume text.`);
}
