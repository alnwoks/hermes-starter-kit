import { createCanvas } from 'canvas';
import * as Tiff from 'tiff';
import * as JSZip from 'jszip';

// ============================================================================
// Core Types
// ============================================================================

export interface ParsedDocument {
  text: string;
  pages: PageContent[];
  tables: TableData[];
  metadata: DocumentMetadata;
}

export interface PageContent {
  pageNumber: number;
  text: string;
  bbox: BoundingBox[];
  tables: TableData[];
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  page: number;
}

export interface TableData {
  sheetName?: string;
  data: string[][];
  formulas?: Record<string, string>;
  namedRanges?: Record<string, string>;
}

export interface DocumentMetadata {
  pageCount: number;
  fileSize: number;
  mimeType: string;
  detectedLanguage?: string;
  hasOcr: boolean;
}

// ============================================================================
// Main Entry Point
// ============================================================================

export async function parseDocument(
  buffer: Buffer,
  mimeType: string
): Promise<ParsedDocument> {
  const normalizedMime = mimeType.toLowerCase().replace(/;.*$/, '');

  switch (true) {
    case normalizedMime === 'application/pdf':
      return parsePdf(buffer);
    case normalizedMime === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case normalizedMime === 'application/vnd.ms-excel':
      return parseXlsx(buffer);
    case normalizedMime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    case normalizedMime === 'application/msword':
      return parseDocx(buffer);
    case normalizedMime.startsWith('image/'):
      return parseImage(buffer);
    default:
      throw new Error(`Unsupported MIME type: ${mimeType}`);
  }
}

// ============================================================================
// PDF Parsing (pdfjs-dist for layout, Tesseract.js for OCR fallback)
// ============================================================================

let pdfjsLoaded = false;

async function parsePdf(buffer: Buffer): Promise<ParsedDocument> {
  // Dynamic import to avoid bundling pdfjs-dist at init time
  const pdfjs = await import('pdfjs-dist');
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;

  const pages: PageContent[] = [];
  let totalText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();

    const textItems = textContent.items.map(
      (item: any) => item.str
    );

    const text = textItems.join(' ');

    // Determine if OCR is needed (sparse text or no text items)
    const needsOcr = textItems.length === 0 || text.trim().length < 50;

    let finalText = text;
    if (needsOcr) {
      // Render page to canvas and run Tesseract OCR
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = createCanvas(viewport.width, viewport.height);
      const ctx = canvas.getContext('2d');

      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise;

      finalText = await Tesseract.recognize(
        canvas.toBuffer('image/png'),
        'eng',
        { logger: (m: any) => console.log('OCR:', m) }
      ).then((r: any) => r.data.text);
    }

    pages.push({
      pageNumber: i,
      text: finalText,
      bbox: [],
      tables: [],
    });

    totalText += finalText + '\n\n';
  }

  return {
    text: totalText.trim(),
    pages,
    tables: [],
    metadata: {
      pageCount: pdf.numPages,
      fileSize: buffer.length,
      mimeType: 'application/pdf',
      hasOcr: false,
    },
  };
}

// ============================================================================
// Excel Parsing (SheetJS for data + formulas, exceljs for structure)
// ============================================================================

import * as XLSX from 'xlsx';
import * as Excel from 'exceljs';

async function parseXlsx(buffer: Buffer): Promise<ParsedDocument> {
  // SheetJS read
  const workbook = XLSX.read(buffer, {
    type: 'buffer',
    cellFormula: true,
    cellDates: true,
    cellNF: true,
  });

  const sheets: PageContent[] = [];
  let totalText = '';

  for (let i = 0; i < workbook.SheetNames.length; i++) {
    const sheetName = workbook.SheetNames[i];
    const worksheet = workbook.Sheets[sheetName];

    // Convert to 2D array
    const json = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      defval: '',
    });

    // Extract formulas
    const formulas: Record<string, string> = {};
    // ... formula extraction

    // Extract named ranges (high-level)
    // ...

    const tables: TableData = {
      sheetName,
      data: json,
      formulas: {},
      namedRanges: {},
    };

    // Convert JSON to text for embedding
    const sheetText = JSON.stringify(json, null, 2);
    totalText += `Sheet: ${sheetName}\n${sheetText}\n\n`;

    sheets.push({
      pageNumber: i + 1,
      text: sheetText,
      bbox: [],
      tables,
    });
  }

  return {
    text: totalText.trim(),
    pages: sheets,
    tables: sheets.flatMap((s) => s.tables),
    metadata: {
      pageCount: workbook.SheetNames.length,
      fileSize: buffer.length,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      hasOcr: false,
    },
  };
}

// ============================================================================
// Word (.docx) Parsing (mammoth for docx→HTML, docx for generation)
// ============================================================================

import mammoth from 'mammoth';

async function parseDocx(buffer: Buffer): Promise<ParsedDocument> {
  const result = await mammoth.extractRawText({
    buffer,
    include: ['tables', 'styles'],
  });

  const text = result.value;
  const messages = result.messages;

  // Parse tables from the mammoth output
  const tables: TableData[] = [];
  // ... table parsing from mammoth

  return {
    text,
    pages: [], // docx has no pages; we treat as 1 "page"
    tables,
    metadata: {
      pageCount: 1,
      fileSize: buffer.length,
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      hasOcr: false,
    },
  };
}

// ============================================================================
// Image Parsing (Tesseract.js OCR via WASM)
// ============================================================================

import Tesseract from 'tesseract.js';

async function parseImage(buffer: Buffer): Promise<ParsedDocument> {
  const { data: recognized } = await Tesseract.recognize(
    buffer,
    'eng',
    { logger: (m: any) => console.log('Image OCR:', m) }
  );

  return {
    text: recognized.data.text,
    pages: [
      {
        pageNumber: 1,
        text: recognized.data.text,
        bbox: [],
        tables: [],
      },
    ],
    tables: [],
    metadata: {
      pageCount: 1,
      fileSize: buffer.length,
      mimeType: 'image/' + buffer.toString().split(';')[0].split('/')[1],
      hasOcr: true,
    },
  };
}

// ============================================================================
// Export
// ============================================================================

export { ParsedDocument, PageContent, BoundingBox, TableData, DocumentMetadata };
