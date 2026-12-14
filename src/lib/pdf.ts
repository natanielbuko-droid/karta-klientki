import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { HEALTH_QUESTIONS, type Health } from "@/lib/domain";
import { formatDateTime } from "@/lib/format";
import type { BusinessInfo, ConsentSection } from "@/lib/templates/consents";

/**
 * Generowanie PDF z podpisanymi zgodami.
 * Czcionka DejaVu Sans (licencja w assets/fonts) – obsługuje polskie znaki.
 */

export type ConsentPdfInput = {
  business: BusinessInfo;
  templateVersion: string;
  client: { firstName: string; lastName: string; phone?: string | null; email?: string | null };
  health: Health;
  sections: ConsentSection[];
  accepted: Record<ConsentSection["key"], boolean>;
  signaturePng: Uint8Array;
  signedAt: Date;
  signerIp?: string | null;
  channel: "formularz" | "salon";
};

const A4 = { w: 595.28, h: 841.89 };
const MARGIN = 50;
const ACCENT = rgb(0.62, 0.45, 0.42);
const TEXT = rgb(0.15, 0.15, 0.17);
const MUTED = rgb(0.45, 0.45, 0.48);

let fontCache: { regular: Uint8Array; bold: Uint8Array } | null = null;
async function loadFonts() {
  if (!fontCache) {
    const dir = path.join(process.cwd(), "assets", "fonts");
    const [regular, bold] = await Promise.all([
      readFile(path.join(dir, "DejaVuSans.ttf")),
      readFile(path.join(dir, "DejaVuSans-Bold.ttf")),
    ]);
    fontCache = { regular, bold };
  }
  return fontCache;
}

/** Prosty „kursor” piszący tekst z łamaniem wierszy i automatycznym dodawaniem stron. */
class Writer {
  page: PDFPage;
  y: number;
  constructor(private doc: PDFDocument, private font: PDFFont, private bold: PDFFont) {
    this.page = doc.addPage([A4.w, A4.h]);
    this.y = A4.h - MARGIN;
  }

  ensure(height: number) {
    if (this.y - height < MARGIN) {
      this.page = this.doc.addPage([A4.w, A4.h]);
      this.y = A4.h - MARGIN;
    }
  }

  wrap(text: string, size: number, font: PDFFont, width: number): string[] {
    const lines: string[] = [];
    for (const paragraph of text.split("\n")) {
      let line = "";
      for (const word of paragraph.split(/\s+/)) {
        const test = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(test, size) > width && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  text(text: string, opts: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; indent?: number; gap?: number } = {}) {
    const size = opts.size ?? 9.5;
    const font = opts.bold ? this.bold : this.font;
    const indent = opts.indent ?? 0;
    const lineHeight = size * 1.4;
    for (const line of this.wrap(text, size, font, A4.w - 2 * MARGIN - indent)) {
      this.ensure(lineHeight);
      this.page.drawText(line, { x: MARGIN + indent, y: this.y - size, size, font, color: opts.color ?? TEXT });
      this.y -= lineHeight;
    }
    this.y -= opts.gap ?? 2;
  }

  rule() {
    this.ensure(12);
    this.page.drawLine({
      start: { x: MARGIN, y: this.y - 4 },
      end: { x: A4.w - MARGIN, y: this.y - 4 },
      thickness: 0.5,
      color: rgb(0.85, 0.82, 0.8),
    });
    this.y -= 12;
  }
}

export async function generateConsentPdf(input: ConsentPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const fonts = await loadFonts();
  const font = await doc.embedFont(fonts.regular, { subset: true });
  const bold = await doc.embedFont(fonts.bold, { subset: true });

  const fullName = `${input.client.firstName} ${input.client.lastName}`;
  doc.setTitle(`Zgody – ${fullName}`);
  doc.setAuthor(input.business.name);
  doc.setCreationDate(input.signedAt);

  const w = new Writer(doc, font, bold);

  // Nagłówek
  w.text(input.business.name, { size: 16, bold: true, color: ACCENT, gap: 0 });
  const contact = [input.business.address, input.business.phone, input.business.email].filter(Boolean).join(" · ");
  if (contact) w.text(contact, { size: 8.5, color: MUTED });
  w.rule();
  w.text("Karta klientki – wywiad i zgody na zabieg stylizacji rzęs", { size: 13, bold: true, gap: 6 });

  // Dane klientki
  w.text(`Imię i nazwisko: ${fullName}`);
  if (input.client.phone) w.text(`Telefon: ${input.client.phone}`);
  if (input.client.email) w.text(`E-mail: ${input.client.email}`);
  w.text(`Data i godzina podpisu: ${formatDateTime(input.signedAt)}`, { gap: 8 });

  // Wywiad
  w.text("Wywiad zdrowotny", { size: 11, bold: true, color: ACCENT, gap: 4 });
  for (const q of HEALTH_QUESTIONS) {
    const a = input.health[q.key];
    const answer = a?.answer === true ? "TAK" : a?.answer === false ? "NIE" : "brak odpowiedzi";
    w.text(`${q.label}`, { size: 8.5, gap: 0 });
    w.text(`→ ${answer}${a?.answer && a.details ? ` – ${a.details}` : ""}`, {
      size: 8.5,
      bold: a?.answer === true,
      indent: 12,
      gap: 3,
    });
  }
  w.y -= 6;

  // Zgody
  for (const s of input.sections) {
    w.text(s.title, { size: 11, bold: true, color: ACCENT, gap: 4 });
    for (const p of s.paragraphs) w.text(p, { size: 8.5, gap: 3 });
    if (s.checkbox) {
      const checked = input.accepted[s.key];
      w.text(`[${checked ? "X" : "  "}] ${s.checkbox}${s.required ? "" : " (opcjonalne)"}`, {
        size: 9,
        bold: true,
        gap: 8,
      });
    }
  }

  // Podpis
  const sig = await doc.embedPng(input.signaturePng);
  const sigW = 220;
  const sigH = Math.min(110, (sig.height / sig.width) * sigW);
  w.ensure(sigH + 60);
  w.rule();
  w.text("Podpis klientki:", { size: 9.5, bold: true, gap: 4 });
  w.page.drawImage(sig, { x: MARGIN, y: w.y - sigH, width: sigW, height: sigH });
  w.y -= sigH + 4;
  w.page.drawLine({ start: { x: MARGIN, y: w.y }, end: { x: MARGIN + sigW, y: w.y }, thickness: 0.5, color: MUTED });
  w.y -= 4;
  w.text(`${fullName}, ${formatDateTime(input.signedAt)}`, { size: 8.5, color: MUTED });

  w.y -= 8;
  w.text(
    `Dokument podpisany elektronicznie (podpis odręczny złożony na ekranie, ${
      input.channel === "salon" ? "w salonie na urządzeniu stylistki" : "przez formularz online"
    }). Wersja szablonu: ${input.templateVersion}.${input.signerIp ? ` Adres IP: ${input.signerIp}.` : ""}`,
    { size: 7.5, color: MUTED },
  );

  return doc.save();
}
