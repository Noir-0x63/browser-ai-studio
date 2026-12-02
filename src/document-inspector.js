/**
 * Reverie Studio — Client-side Document Inspector
 * Extracts structure and rasterizes PDF pages to PNG via pdfjs-dist for visual verification.
 */

let pdfjsLibPromise = null;

async function loadPdfJs() {
  if (pdfjsLibPromise) return pdfjsLibPromise;
  pdfjsLibPromise = (async () => {
    const pdfjs = await import("pdfjs-dist");
    const workerMod = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;
    return pdfjs;
  })().catch((err) => {
    pdfjsLibPromise = null;
    throw err;
  });
  return pdfjsLibPromise;
}

/**
 * Inspects a PDF ArrayBuffer/Uint8Array: extracts page count, per-page text summary,
 * and optionally renders requested pages to PNG data URLs via HTML5 Canvas.
 */
export async function inspectPdfBuffer(buffer, {
  pages = [1, 2, 3],
  maxPages = 4,
  scale = 1.4,
  renderImages = true,
  maxTextPerPage = 1500
} = {}) {
  if (typeof document === "undefined") {
    throw new Error("La inspección visual de PDF requiere un entorno de navegador.");
  }
  const pdfjs = await loadPdfJs();
  const data = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const loadingTask = pdfjs.getDocument({ data });
  const pdfDoc = await loadingTask.promise;

  try {
    const totalPages = pdfDoc.numPages;
    const requested = Array.isArray(pages) && pages.length
      ? pages.map(n => Math.trunc(Number(n))).filter(n => n >= 1 && n <= totalPages)
      : [1, 2, 3].filter(n => n <= totalPages);
    const targetPages = [...new Set(requested)].slice(0, Math.max(1, Math.min(5, maxPages)));

    const pageSummaries = [];
    const renderedImages = [];

    for (const pageNum of targetPages) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const rawText = (textContent.items || [])
        .map(item => (typeof item.str === "string" ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      const viewport = page.getViewport({ scale });
      pageSummaries.push({
        page: pageNum,
        widthPt: Math.round(viewport.width / scale),
        heightPt: Math.round(viewport.height / scale),
        charCount: rawText.length,
        textPreview: rawText.slice(0, maxTextPerPage)
      });

      if (renderImages) {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        renderedImages.push({
          page: pageNum,
          width: canvas.width,
          height: canvas.height,
          mime: "image/png",
          dataUrl: canvas.toDataURL("image/png")
        });
      }
    }

    return {
      format: "pdf",
      pageCount: totalPages,
      inspectedPages: targetPages,
      pages: pageSummaries,
      renderedImages
    };
  } finally {
    await pdfDoc.destroy();
  }
}

/**
 * Generates Python code snippet to structurally inspect DOCX, XLSX, PPTX, or CSV inside Pyodide.
 */
export function buildOfficeInspectionPython(filePath) {
  const rawPath = String(filePath || "");
  const safePath = JSON.stringify(rawPath);
  const dotIdx = rawPath.lastIndexOf(".");
  const ext = dotIdx >= 0 ? rawPath.slice(dotIdx).toLowerCase() : "";

  let inspectorBlock;
  if (ext === ".docx") {
    inspectorBlock = `
from docx import Document
doc = Document(target)
paras = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
headings = [p.text.strip() for p in doc.paragraphs if p.style and "Heading" in p.style.name and p.text.strip()]
tables = [{"rows": len(t.rows), "cols": len(t.columns)} for t in doc.tables]
report.update({
    "format": "docx",
    "paragraph_count": len(doc.paragraphs),
    "non_empty_paragraphs": len(paras),
    "headings": headings[:25],
    "table_count": len(tables),
    "tables": tables[:20],
    "section_count": len(doc.sections),
    "preview_paragraphs": paras[:10]
})`.trim();
  } else if (ext === ".xlsx") {
    inspectorBlock = `
import openpyxl
wb_values = openpyxl.load_workbook(target, data_only=True)
wb_formulas = openpyxl.load_workbook(target, data_only=False)
sheets = []
errors = []
err_tokens = ("#REF!", "#DIV/0!", "#VALUE!", "#NAME?", "#N/A", "#NUM!")
for name in wb_values.sheetnames:
    ws_val = wb_values[name]
    ws_frm = wb_formulas[name]
    sample = []
    formula_count = 0
    for r_idx, row in enumerate(ws_val.iter_rows(values_only=True), start=1):
        if r_idx <= 6:
            sample.append([str(c)[:60] if c is not None else "" for c in list(row)[:10]])
        for c_idx, val in enumerate(row, start=1):
            if isinstance(val, str) and any(tok in val for tok in err_tokens):
                errors.append({"sheet": name, "row": r_idx, "col": c_idx, "value": val})
    for row in ws_frm.iter_rows(values_only=True):
        for val in row:
            if isinstance(val, str) and val.startswith("="):
                formula_count += 1
    sheets.append({
        "name": name,
        "rows": ws_val.max_row,
        "cols": ws_val.max_column,
        "formulas": formula_count,
        "sample": sample
    })
report.update({
    "format": "xlsx",
    "sheet_count": len(wb_values.sheetnames),
    "sheets": sheets,
    "formula_errors": errors[:20]
})`.trim();
  } else if (ext === ".pptx") {
    inspectorBlock = `
from pptx import Presentation
prs = Presentation(target)
slides = []
for idx, slide in enumerate(prs.slides, start=1):
    title = slide.shapes.title.text.strip() if slide.shapes.title else ""
    texts = []
    for shape in slide.shapes:
        if shape.has_text_frame:
            t = shape.text_frame.text.strip()
            if t:
                texts.append(t[:200])
    slides.append({
        "slide": idx,
        "title": title,
        "shape_count": len(slide.shapes),
        "text_blocks": len(texts),
        "preview": " | ".join(texts[:3])[:300]
    })
report.update({
    "format": "pptx",
    "slide_count": len(prs.slides),
    "slides": slides
})`.trim();
  } else if (ext === ".csv" || ext === ".tsv") {
    inspectorBlock = `
import pandas as pd
sep = "\\t" if ext == ".tsv" else None
try:
    df = pd.read_csv(target, sep=sep, engine="python" if sep is None else "c")
except UnicodeDecodeError:
    df = pd.read_csv(target, sep=sep, engine="python" if sep is None else "c", encoding="latin-1")
report.update({
    "format": ext.lstrip("."),
    "rows": int(df.shape[0]),
    "cols": int(df.shape[1]),
    "columns": [str(c) for c in df.columns[:40]],
    "null_counts": {str(k): int(v) for k, v in df.isna().sum().items()},
    "head": json.loads(df.head(5).to_json(orient="records", default_handler=str))
})`.trim();
  } else {
    inspectorBlock = `report["format"] = ext.lstrip(".") or "binary"`;
  }

  return `
import os, json
target = ${safePath}
ext = os.path.splitext(target)[1].lower()
report = {"path": target, "ext": ext}

if not os.path.exists(target):
    raise FileNotFoundError(f"Archivo no encontrado: {target}")

report["size_bytes"] = os.path.getsize(target)
${inspectorBlock}

print(json.dumps(report, ensure_ascii=False))
`.trim();
}
