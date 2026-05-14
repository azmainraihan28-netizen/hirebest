// Client-side file parsing for PDFs, DOCX, and images (PNG/JPG/SVG via OCR)
import mammoth from "mammoth";
import { extractTextFromImage } from "./ocr.functions";

// Lazy-load pdfjs only in the browser — it touches DOMMatrix on import which
// crashes the Cloudflare Worker SSR runtime.
let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;
async function loadPdfjs() {
  if (typeof window === "undefined") throw new Error("PDF parsing is browser-only");
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const pdfjs = await import("pdfjs-dist");
      const workerSrc = (await import("pdfjs-dist/build/pdf.worker.mjs?url")).default;
      pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
      return pdfjs;
    })();
  }
  return pdfjsPromise;
}

export async function parsePdf(file: File | Blob): Promise<string> {
  const pdfjs = await loadPdfjs();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((it: any) => it.str).join(" ") + "\n";
  }
  return text.trim();
}

export async function parseDocx(file: File | Blob): Promise<string> {
  const buf = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buf });
  return result.value.trim();
}

function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Failed to read file"));
    r.readAsDataURL(file);
  });
}

// Image quality inspection — runs client-side before OCR/analysis.
// Detects: too small (low resolution) and likely-blurred images using
// a fast variance-of-Laplacian estimate on a downsampled grayscale buffer.
export type ImageQuality = {
  ok: boolean;
  width: number;
  height: number;
  sharpness: number;     // higher = sharper (variance of Laplacian)
  warnings: string[];
};

const MIN_OCR_WIDTH = 600;
const MIN_OCR_HEIGHT = 600;
const SHARPNESS_THRESHOLD = 60;

async function loadImageElement(file: File): Promise<HTMLImageElement> {
  if (file.name.toLowerCase().endsWith(".svg")) {
    const text = await file.text();
    const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
    try {
      return await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error("Could not load image"));
        i.src = url;
      });
    } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  }
  const dataUrl = await fileToDataUrl(file);
  return await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Could not load image"));
    i.src = dataUrl;
  });
}

function estimateSharpness(canvas: HTMLCanvasElement): number {
  const target = 256;
  const w = Math.min(target, canvas.width);
  const h = Math.round((canvas.height / canvas.width) * w);
  const ds = document.createElement("canvas");
  ds.width = w; ds.height = h;
  const ctx = ds.getContext("2d")!;
  ctx.drawImage(canvas, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const gray = new Float32Array(w * h);
  for (let i = 0, j = 0; i < data.length; i += 4, j++) {
    gray[j] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  let sum = 0, sumSq = 0, n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap = -4 * gray[i] + gray[i - 1] + gray[i + 1] + gray[i - w] + gray[i + w];
      sum += lap; sumSq += lap * lap; n++;
    }
  }
  if (!n) return 0;
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

export async function inspectImageQuality(file: File): Promise<ImageQuality> {
  const warnings: string[] = [];
  try {
    const img = await loadImageElement(file);
    const w = img.naturalWidth || img.width || 0;
    const h = img.naturalHeight || img.height || 0;

    if (w < MIN_OCR_WIDTH || h < MIN_OCR_HEIGHT) {
      warnings.push(`Low resolution (${w}×${h}px) — text may be unreadable. Re-scan at 300 DPI or higher.`);
    }

    let sharpness = Infinity;
    if (!file.name.toLowerCase().endsWith(".svg") && w > 0 && h > 0) {
      const c = document.createElement("canvas");
      const cw = Math.min(1024, w);
      const ch = Math.round((h / w) * cw);
      c.width = cw; c.height = ch;
      c.getContext("2d")!.drawImage(img, 0, 0, cw, ch);
      sharpness = estimateSharpness(c);
      if (sharpness < SHARPNESS_THRESHOLD) {
        warnings.push(`Image looks blurred (sharpness ${sharpness.toFixed(0)}) — OCR may misread characters.`);
      }
    }

    return { ok: warnings.length === 0, width: w, height: h, sharpness, warnings };
  } catch (e) {
    return { ok: false, width: 0, height: 0, sharpness: 0, warnings: [(e as Error).message || "Could not inspect image"] };
  }
}

// OCR tuning constants for SVG rasterization
const OCR_TARGET_MIN_WIDTH = 2000;   // upscale narrow SVGs for crisper OCR
const OCR_MAX_WIDTH = 4096;          // hard cap per page (Gemini vision sweet spot)
const OCR_PAGE_MAX_HEIGHT = 5000;    // split taller canvases into multiple pages
const OCR_MAX_PAGES = 6;             // safety cap

type SvgDims = { width: number; height: number; viewBox?: { x: number; y: number; w: number; h: number } };

function readSvgDimensions(svgText: string): SvgDims {
  // Parse the root <svg> for width/height/viewBox. Fall back to letter @ 150dpi.
  const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
  const root = doc.documentElement;
  const parseLen = (v: string | null) => {
    if (!v) return 0;
    const m = v.match(/([\d.]+)/);
    return m ? parseFloat(m[1]) : 0;
  };
  let w = parseLen(root.getAttribute("width"));
  let h = parseLen(root.getAttribute("height"));
  const vbAttr = root.getAttribute("viewBox");
  let viewBox: SvgDims["viewBox"];
  if (vbAttr) {
    const parts = vbAttr.split(/[\s,]+/).map(Number).filter((n) => !Number.isNaN(n));
    if (parts.length === 4) {
      viewBox = { x: parts[0], y: parts[1], w: parts[2], h: parts[3] };
      if (!w) w = parts[2];
      if (!h) h = parts[3];
    }
  }
  if (!w) w = 1275; // 8.5in @ 150dpi
  if (!h) h = 1650; // 11in  @ 150dpi
  return { width: w, height: h, viewBox };
}

function ensureSvgFitsViewport(svgText: string, dims: SvgDims): string {
  // Inject width/height/viewBox so the rasterized image always has known intrinsic dims
  // and scales to fill the canvas (preserveAspectRatio defaults to xMidYMid meet).
  const vb = dims.viewBox ?? { x: 0, y: 0, w: dims.width, h: dims.height };
  const attrs = `width="${dims.width}" height="${dims.height}" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" preserveAspectRatio="xMidYMid meet"`;
  if (/<svg\b[^>]*>/i.test(svgText)) {
    return svgText.replace(/<svg\b([^>]*)>/i, (_m, existing) => {
      const cleaned = String(existing)
        .replace(/\s(width|height|viewBox|preserveAspectRatio)="[^"]*"/gi, "");
      return `<svg${cleaned} ${attrs}>`;
    });
  }
  return svgText;
}

async function loadImageFromSvg(svgText: string): Promise<HTMLImageElement> {
  const blobUrl = URL.createObjectURL(new Blob([svgText], { type: "image/svg+xml" }));
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Could not load SVG"));
      i.src = blobUrl;
    });
  } finally {
    // Revoke after a tick so the decoded image stays valid for drawImage.
    setTimeout(() => URL.revokeObjectURL(blobUrl), 0);
  }
}

async function rasterizeSvgToPages(file: File): Promise<string[]> {
  // Auto-fit width to OCR target, split very tall canvases into multiple pages.
  const rawSvg = await file.text();
  const dims = readSvgDimensions(rawSvg);
  const svgText = ensureSvgFitsViewport(rawSvg, dims);

  // Compute scale: upscale narrow SVGs, cap very wide ones.
  const baseW = dims.width;
  let scale = 1;
  if (baseW < OCR_TARGET_MIN_WIDTH) scale = OCR_TARGET_MIN_WIDTH / baseW;
  if (baseW * scale > OCR_MAX_WIDTH) scale = OCR_MAX_WIDTH / baseW;

  const targetW = Math.round(baseW * scale);
  const targetH = Math.round(dims.height * scale);

  const img = await loadImageFromSvg(svgText);

  // Single page if it fits.
  if (targetH <= OCR_PAGE_MAX_HEIGHT) {
    const canvas = document.createElement("canvas");
    canvas.width = targetW; canvas.height = targetH;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return [canvas.toDataURL("image/png")];
  }

  // Multi-page: render once at full size, then slice vertically with a small overlap
  // so text lines that fall on a page boundary remain readable.
  const full = document.createElement("canvas");
  full.width = targetW; full.height = targetH;
  const fctx = full.getContext("2d")!;
  fctx.imageSmoothingEnabled = true;
  fctx.imageSmoothingQuality = "high";
  fctx.fillStyle = "#ffffff"; fctx.fillRect(0, 0, targetW, targetH);
  fctx.drawImage(img, 0, 0, targetW, targetH);

  const overlap = 80;
  const pageH = OCR_PAGE_MAX_HEIGHT;
  const pages: string[] = [];
  for (let y = 0, i = 0; y < targetH && i < OCR_MAX_PAGES; y += pageH - overlap, i++) {
    const sliceH = Math.min(pageH, targetH - y);
    const slice = document.createElement("canvas");
    slice.width = targetW; slice.height = sliceH;
    const sctx = slice.getContext("2d")!;
    sctx.fillStyle = "#ffffff"; sctx.fillRect(0, 0, targetW, sliceH);
    sctx.drawImage(full, 0, y, targetW, sliceH, 0, 0, targetW, sliceH);
    pages.push(slice.toDataURL("image/png"));
  }
  return pages;
}

export async function parseImage(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".svg")) {
    const pages = await rasterizeSvgToPages(file);
    const texts: string[] = [];
    for (let i = 0; i < pages.length; i++) {
      const res = await extractTextFromImage({
        data: { dataUrl: pages[i], filename: pages.length > 1 ? `${file.name} (page ${i + 1}/${pages.length})` : file.name },
      });
      if (!res.ok) throw new Error(res.error || "Could not extract text from image");
      texts.push(res.text);
    }
    return texts.join("\n\n").trim();
  }
  const dataUrl = await fileToDataUrl(file);
  const res = await extractTextFromImage({ data: { dataUrl, filename: file.name } });
  if (!res.ok) throw new Error(res.error || "Could not extract text from image");
  return res.text;
}


export async function parseFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return parsePdf(file);
  if (name.endsWith(".docx") || name.endsWith(".doc")) return parseDocx(file);
  if (name.endsWith(".txt")) return await file.text();
  if (name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".webp") || name.endsWith(".svg")) {
    return parseImage(file);
  }
  throw new Error("Unsupported file type. Use PDF, DOCX, TXT, PNG, JPG, or SVG.");
}
