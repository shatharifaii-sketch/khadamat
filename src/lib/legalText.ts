/**
 * Legal documents are stored as plain text with a few simple rules, so admins
 * can edit them in a textarea without needing a rich-text editor:
 *
 *   ## Section heading            starts a new section
 *   ## Section heading {#my-id}   …with a fixed link anchor (e.g. #data-deletion)
 *   - item                        bullet point
 *   blank line                    separates paragraphs
 *   {{legalName}}, {{email}}…     replaced with the company details
 *
 * Text before the first "##" is the introduction.
 */

export type LegalBlock = { type: "p"; text: string } | { type: "ul"; items: string[] };

export interface LegalSection {
  id: string;
  heading: string;
  blocks: LegalBlock[];
}

export interface ParsedLegalDoc {
  intro: LegalBlock[];
  sections: LegalSection[];
}

/** The bundled default text in src/i18n/locales/<lang>/legal.json. */
export interface BundledLegalDoc {
  title: string;
  intro: string[];
  sections: { id: string; heading: string; paragraphs?: string[]; bullets?: string[] }[];
}

export const LEGAL_PLACEHOLDERS = [
  "legalName",
  "brand",
  "email",
  "phone",
  "address",
  "website",
  "jurisdiction",
] as const;

const slugify = (s: string, i: number) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "") || `section-${i + 1}`;

const toBlocks = (lines: string[]): LegalBlock[] => {
  const blocks: LegalBlock[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    para = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    if (bullet) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.type === "ul") last.items.push(bullet[1]);
      else blocks.push({ type: "ul", items: [bullet[1]] });
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks;
};

export function parseLegalText(text: string): ParsedLegalDoc {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const intro: string[] = [];
  const sections: { heading: string; id?: string; lines: string[] }[] = [];

  for (const line of lines) {
    const h = line.match(/^##\s+(.+?)\s*(?:\{#([\w-]+)\})?\s*$/);
    if (h) sections.push({ heading: h[1], id: h[2], lines: [] });
    else if (sections.length) sections[sections.length - 1].lines.push(line);
    else intro.push(line);
  }

  const used = new Set<string>();
  return {
    intro: toBlocks(intro),
    sections: sections.map((s, i) => {
      let id = s.id ?? slugify(s.heading, i);
      while (used.has(id)) id = `${id}-${i + 1}`;
      used.add(id);
      return { id, heading: s.heading, blocks: toBlocks(s.lines) };
    }),
  };
}

/** Turns the bundled JSON into the editable text format (used as the starting text). */
export function bundledToText(doc: BundledLegalDoc): string {
  const out: string[] = [doc.intro.join("\n\n")];
  for (const s of doc.sections) {
    const body: string[] = [];
    if (s.paragraphs?.length) body.push(s.paragraphs.join("\n\n"));
    if (s.bullets?.length) body.push(s.bullets.map((b) => `- ${b}`).join("\n"));
    out.push(`## ${s.heading} {#${s.id}}\n\n${body.join("\n\n")}`);
  }
  return out.join("\n\n") + "\n";
}

/** Replaces {{legalName}} etc. Unknown placeholders are left as they are. */
export const fillPlaceholders = (text: string, values: Record<string, string>) =>
  text.replace(/\{\{(\w+)\}\}/g, (m, key) => values[key] ?? m);
