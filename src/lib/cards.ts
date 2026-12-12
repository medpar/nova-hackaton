// Turning people into give/get cards: dataset rows (Spanish) and live
// interview transcripts (English) both end up as the same Member shape.
import { z } from "zod";
import { structured } from "./claude";
import { kit, type KitRow } from "./store";
import { NEED_KINDS, OFFER_KINDS, type Lang, type Member, type SurveyRow, type TranscriptTurn } from "./types";

const CardSchema = z.object({
  role: z.string().describe("Current role as a job title, in the language of the card"),
  headline: z.string().describe("Who this person is professionally, at most 12 words, no name"),
  situation: z.string().describe("Their situation right now, at most 18 words"),
  needs: z
    .array(z.object({ text: z.string(), kind: z.enum(NEED_KINDS) }))
    .describe("1 or 2 concrete things they need now"),
  offers: z
    .array(z.object({ text: z.string(), kind: z.enum(OFFER_KINDS) }))
    .describe("1 to 3 concrete things they can give"),
  wants_to_meet: z.string().describe("The person or people they want to meet, at most 24 words"),
  tags: z.array(z.string()).describe("3 to 6 lowercase English topic tags: field, function, transition, city when it matters"),
});
type Card = z.infer<typeof CardSchema>;

const CARD_RULES = `A card has two sides.

NEEDS (1 or 2): what this person needs right now from another person. Write each as something one individual could give them in a 30-minute conversation, with the specifics that decide who can help: the field, the transition, the kind of company, the city when presence matters. Good: "A frank account from someone who moved from audit into product in the last three years." Bad: "Networking", "A mentor".

OFFERS (1 to 3): what this person can give others. People undersell this, so read their whole path, not only what they listed. Write each with the experience that backs it. Good: "Mock interviews for platform engineering roles; she hires for them at a retail multinational." Bad: "Mentoring in my field".

Rules:
- English only, plain and specific. No hype, no em dashes.
- Use only what the source says. Do not invent experience, companies or seniority.
- Each need and each offer is one sentence of at most 24 words.
- Choose the kind that best describes each item.`;

const DATASET_SYSTEM = `You turn one member's row from a Spanish survey about professional networking into an English give/get card for Orbit, a product that places people in circles of 3 to 5 where everyone gives something and receives something.

${CARD_RULES}

Where to look in the row:
- Needs: p09_reto_profesional, p10_objetivos, p11_conexiones_que_buscas, p26_empresas_objetivo, p02_situacion_detalle, cambios_recientes.
- Offers: p22_puede_ayudar, p22_tema_mentoria, trayectoria, the work history (they know those companies from inside), p23_contratando.
- When a need or offer is about a company from the dataset, name it with its id in parentheses, exactly as given, for example "Viventa (E032)". Company names are fictional; the ids are what joins the data.
- If they are hiring or influence hiring (p23), that can be an offer of kind "hiring".`;

function pick(row: KitRow, cols: string[]) {
  const out: Record<string, string | number> = {};
  for (const c of cols) if (row[c] !== "" && row[c] != null) out[c] = row[c];
  return out;
}

const ROW_COLS = [
  "id", "nombre_ficticio", "edad_rango", "ciudad", "sector", "area", "rol_actual", "seniority",
  "anos_experiencia_total", "tipo_empresa", "formacion", "trayectoria", "cambios_recientes",
  "p01_situacion_laboral", "p02_situacion_detalle", "p09_reto_profesional", "p10_objetivos",
  "p11_conexiones_que_buscas", "p12_mayor_frustracion", "p17_herramienta_ideal", "p22_puede_ayudar",
  "p22_tema_mentoria", "p23_contratando", "p26_empresas_objetivo",
];

function toMember(base: Pick<Member, "id" | "name" | "city" | "area" | "seniority" | "years" | "source">, card: Card): Member {
  return {
    ...base,
    role: card.role,
    headline: card.headline,
    situation: card.situation,
    needs: card.needs.slice(0, 2).map((n, i) => ({ id: `n${i + 1}`, ...n })),
    offers: card.offers.slice(0, 3).map((o, i) => ({ id: `o${i + 1}`, ...o })),
    wantsToMeet: card.wants_to_meet,
    tags: card.tags.slice(0, 6).map((t) => t.toLowerCase()),
  };
}

export async function cardFromDatasetRow(row: KitRow, history: KitRow[], model: string): Promise<Member> {
  const user = JSON.stringify(
    {
      row: pick(row, ROW_COLS),
      work_history: history
        .sort((a, b) => Number(a.orden) - Number(b.orden))
        .map((h) => ({
          puesto: h.puesto,
          empresa: h.empresa_id ? `${h.empresa} (${h.empresa_id})` : h.empresa,
          descripcion: h.descripcion,
          ciudad: h.ciudad,
          inicio: h.inicio,
          fin: h.fin || "actual",
        })),
    },
    null,
    1,
  );
  const card = await structured({ model, system: DATASET_SYSTEM, user, schema: CardSchema, cache: true, maxTokens: 4000 });
  return toMember(
    {
      id: String(row.id),
      name: String(row.nombre_ficticio),
      city: String(row.ciudad),
      area: String(row.area),
      seniority: String(row.seniority),
      years: typeof row.anos_experiencia_total === "number" ? row.anos_experiencia_total : null,
      source: "dataset",
    },
    card,
  );
}

// ---- live interview -> survey row + card ----

/** Option lists from the organisers' cuestionario, so choice columns keep the dataset's own values. */
export function surveyOptions(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const q of kit.cuestionario()) {
    if (String(q.tabla).toLowerCase() === "respuestas" && q.opciones) out[String(q.columna)] = String(q.opciones).split(" · ").map((s) => s.trim());
  }
  return out;
}

const RowSchema = z.object({
  nombre_ficticio: z.string().describe("The interviewed person's own first name if they say it, or empty. Never the interviewer's name"),
  ciudad: z.string(),
  sector: z.string(),
  rol_actual: z.string(),
  seniority: z.string().describe("One of the seniority options, or empty"),
  p01_situacion_laboral: z.string().describe("Exactly one of the p01 options, in Spanish, or empty"),
  p02_situacion_detalle: z.string(),
  p09_reto_profesional: z.string(),
  p10_objetivos: z.string().describe("Up to 3 of the p10 options, in Spanish, separated by '; ', or empty"),
  p11_conexiones_que_buscas: z.string(),
  p22_puede_ayudar: z.string().describe("Any of the p22 options that apply, in Spanish, separated by '; ', or empty"),
  p22_tema_mentoria: z.string(),
  p26_empresas_objetivo: z.string().describe("The kind of company or team they want access to, in their words"),
});

const InterviewSchema = z.object({
  row: RowSchema,
  card: CardSchema,
  covered_stages: z.array(z.string()).describe("Ids of the interview stages the person has already answered"),
});
export type InterviewExtraction = z.infer<typeof InterviewSchema>;

function interviewSystem(stageIds: string[], lang: Lang) {
  const opts = surveyOptions();
  const language = lang === "es" ? "Spanish" : "English";
  const rules = lang === "es" ? CARD_RULES.replace("- English only, plain and specific.", "- Spanish only, as written in Spain today, plain and specific.") : CARD_RULES;
  return `You read the transcript of a short voice screening interview for Orbit and fill in two things for the person interviewed: a survey row with the same columns as Orbit's 200 existing members, and a give/get card in ${language}. Orbit places people in circles of 3 to 5 where everyone gives something and receives something.

The transcript may be partial: the interview may still be running. Fill in what has been said so far and leave everything else as an empty string or an empty list. Never guess ahead of the conversation. Speech recognition makes mistakes; read through them.

${rules}
- While the interview is still running it is fine for needs or offers to be empty lists.
- Write the card in the third person without the person's name.

The survey row:
- ciudad, sector and rol_actual: a few words each, in ${language} (the city under its usual name).
- The other free-text columns (p02, p09, p11, p22_tema_mentoria, p26): write in ${language}, close to the person's own words, one or two sentences.
- Only these four choice columns are in Spanish whatever the language of the rest: they must use the dataset's own option values, exactly:
  - p01_situacion_laboral: ${opts.p01_situacion_laboral?.join(" | ")}
  - p10_objetivos (up to 3): ${opts.p10_objetivos?.join(" | ")}
  - p22_puede_ayudar (any that apply): ${opts.p22_puede_ayudar?.join(" | ")}
  - seniority: Junior | Intermedio | Senior | Mánager | Director/a | C-level

covered_stages: the interview has these stages, in order: ${stageIds.join(", ")}. List the ids the person has already answered.${lang === "es" ? `\n\nThe card's role, headline, situation, needs, offers and wants_to_meet are all in Spanish. Tags stay lowercase English.` : ""}`;
}

export async function extractFromTranscript(opts: {
  transcript: TranscriptTurn[];
  stageIds: string[];
  model: string;
  final: boolean;
  agentName: string;
  lang?: Lang;
}): Promise<InterviewExtraction> {
  const lines = opts.transcript
    .map((t) => `${t.role === "agent" ? opts.agentName : "Person"}: ${t.text}`)
    .join("\n");
  const user = `${opts.final ? "The interview has ended. This is the full transcript." : "The interview is still running. Transcript so far:"}\n\n${lines}`;
  return structured({
    model: opts.model,
    system: interviewSystem(opts.stageIds, opts.lang ?? "en"),
    user,
    schema: InterviewSchema,
    cache: true,
    effort: opts.final ? "medium" : "low",
    maxTokens: 4000,
  });
}

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Keeps only the survey's own options in a choice column, spelled as the survey spells them. */
function snap(value: string | undefined, options: string[] | undefined, max: number): string {
  if (!value || !options?.length) return value ?? "";
  const known = new Map(options.map((o) => [plain(o), o]));
  const out: string[] = [];
  for (const part of value.split(";")) {
    const hit = known.get(plain(part));
    if (hit && !out.includes(hit)) out.push(hit);
  }
  return out.slice(0, max).join("; ");
}

export function memberFromExtraction(id: string, ex: InterviewExtraction, fallbackName: string, lang: Lang = "en"): { member: Member; row: SurveyRow } {
  const member = toMember(
    {
      id,
      // The name typed in the lobby wins: a transcript also holds the interviewer's name.
      name: fallbackName || ex.row.nombre_ficticio,
      city: ex.row.ciudad || "Madrid",
      area: ex.row.sector || "",
      seniority: snap(ex.row.seniority, surveyOptions().seniority, 1),
      years: null,
      source: "interview",
    },
    ex.card,
  );
  const opts = surveyOptions();
  const row: SurveyRow = {
    id,
    fecha_respuesta: new Date().toISOString().slice(0, 10),
    idioma_respuesta: lang,
    ...ex.row,
    seniority: snap(ex.row.seniority, opts.seniority, 1),
    p01_situacion_laboral: snap(ex.row.p01_situacion_laboral, opts.p01_situacion_laboral, 1),
    p10_objetivos: snap(ex.row.p10_objetivos, opts.p10_objetivos, 3),
    p22_puede_ayudar: snap(ex.row.p22_puede_ayudar, opts.p22_puede_ayudar, 6),
  };
  if (fallbackName || !row.nombre_ficticio) row.nombre_ficticio = fallbackName;
  return { member, row };
}
