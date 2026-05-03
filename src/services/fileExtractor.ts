import * as mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface ExtractedFile {
  name: string;
  content?: string;
  base64?: string;
  type: 'text' | 'image';
  chunks?: string[];
}

export function chunkText(text: string, chunkSize: number = 1000, overlap: number = 200): string[] {
  if (!text) return [];
  
  const chunks: string[] = [];
  let startIndex = 0;

  while (startIndex < text.length) {
    let endIndex = startIndex + chunkSize;
    
    // If not at the end of text, try to find a natural break point (newline or period)
    if (endIndex < text.length) {
      const lastNewline = text.lastIndexOf('\n', endIndex);
      const lastPeriod = text.lastIndexOf('. ', endIndex);
      
      const breakPoint = Math.max(lastNewline, lastPeriod);
      
      // Only break if the break point is within a reasonable distance from the end of the chunk
      if (breakPoint > startIndex + (chunkSize * 0.5)) {
        endIndex = breakPoint + 1;
      }
    }

    chunks.push(text.substring(startIndex, endIndex).trim());
    startIndex = endIndex - overlap;
    
    // Ensure we don't get stuck in an infinite loop
    if (startIndex >= text.length || endIndex >= text.length) break;
  }

  return chunks.filter(c => c.length > 0);
}

export async function extractTextFromFile(file: File): Promise<ExtractedFile> {
  const fileType = file.type;
  const fileName = file.name;

  let result: ExtractedFile;

  if (fileType.startsWith('image/')) {
    result = { name: fileName, type: 'image', base64: await readImageAsBase64(file) };
  } else if (fileType === 'application/pdf' || fileName.endsWith('.pdf')) {
    result = { name: fileName, type: 'text', content: await extractTextFromPDF(file) };
  } else if (fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || fileName.endsWith('.docx')) {
    result = { name: fileName, type: 'text', content: await extractTextFromDOCX(file) };
  } else if (fileType === 'text/plain' || fileType === 'text/markdown' || fileName.endsWith('.txt') || fileName.endsWith('.md')) {
    result = { name: fileName, type: 'text', content: await extractTextFromTXT(file) };
  } else {
    throw new Error('Unsupported file type. Please upload a PDF, DOCX, TXT, MD, or an Image.');
  }

  if (result.type === 'text' && result.content) {
    result.chunks = chunkText(result.content);
  }

  return result;
}

async function readImageAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

async function extractTextFromTXT(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error('Failed to read TXT file'));
    reader.readAsText(file);
  });
}

async function extractTextFromDOCX(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}

async function extractTextFromPDF(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item: any) => item.str);
    fullText += strings.join(' ') + '\n';
  }

  return fullText;
}
