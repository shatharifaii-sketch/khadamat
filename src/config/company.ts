/**
 * Fixed company values and DEFAULTS for the editable ones.
 *
 * Legal name, address, phone, email and office are edited by admins in
 * Admin → Legal (stored in the `company_info` table). The values below are
 * only used before that row loads or if it can't be read.
 *
 * index.html has a short static copy of the details for crawlers that don't
 * run JavaScript — update it by hand when they change.
 */
export const company = {
  /** Brand names shown in the UI. */
  brand: { en: "Khedemtak", ar: "خدمتك" },

  /** Default only — edit in Admin → Legal. */
  legalName: "Khedemtak, LLC",

  /** State the LLC was formed in. */
  jurisdiction: "Delaware, United States",

  /** Default only (empty = no address shown) — edit in Admin → Legal. */
  registeredAddress: [] as string[],

  /** Default only (empty = not shown) — edit in Admin → Legal. */
  office: { en: "", ar: "" },

  /** Default only — edit in Admin → Legal. */
  phone: "+16507403416",

  /** Default only — edit in Admin → Legal. */
  email: "support@khedemtak.com",

  website: "https://khedemtak.com",

  /** "Last updated" date for the bundled default legal texts. */
  legalLastUpdated: "2026-12-20",
} as const;

