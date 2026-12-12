// Shared shapes for Orbit's derived data. Dataset column names stay in Spanish
// (see AGENTS.md); everything Orbit derives for the UI is in English.

export const LANGS = ["en", "es"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_COOKIE = "orbit_lang";
export const asLang = (v: unknown): Lang => (v === "es" ? "es" : "en");

export const NEED_KINDS = [
  "insider_access", // wants to know someone inside a company or team
  "interview_prep",
  "mentor",
  "career_switch_guide", // someone who already made the change
  "clients",
  "partners",
  "cofounder",
  "investment",
  "talent",
  "peer_learning",
  "local_community",
  "visibility",
  "cv_review",
  "other",
] as const;
export type NeedKind = (typeof NEED_KINDS)[number];

export const OFFER_KINDS = [
  "mentoring",
  "introductions",
  "cv_review",
  "interview_prep",
  "work",
  "investment_advice",
  "insider_knowledge",
  "hiring",
  "other",
] as const;
export type OfferKind = (typeof OFFER_KINDS)[number];

export type Need = { id: string; text: string; kind: NeedKind };
export type Offer = { id: string; text: string; kind: OfferKind };

export type Member = {
  id: string; // R001..R200 from the dataset, R201+ from interviews
  name: string;
  role: string;
  city: string;
  area: string;
  seniority: string;
  years: number | null;
  headline: string;
  situation: string;
  needs: Need[];
  offers: Offer[];
  wantsToMeet: string;
  tags: string[];
  source: "dataset" | "interview";
};

/** `from` gives `to` what `to` needs. */
export type Link = {
  from: string;
  to: string;
  offerId: string;
  needId: string;
  score: number; // 1-5, Claude's judgement
  reason: string;
};

export type Brief = { gives: string; receives: string; settle: string };

export type Meeting = { title: string; agenda: string[] };

export type OpenNeed = { memberId: string; needId: string; text: string };

export type Circle = {
  id: string; // C01..
  name: string;
  room: number; // room index in Nova House, 1-based
  memberIds: string[];
  links: Link[];
  status: "complete" | "open";
  openNeeds: OpenNeed[];
  summary: string;
  meeting: Meeting | null;
  briefs: Record<string, Brief>;
};

export type GuestProfile = {
  profileId: string;
  name: string;
  title: string;
  headline: string;
  location: string;
  years: number | null;
  latestCompany: string;
  novaUrl: string;
  matchPercentage: number | null;
};

export type Guest = {
  circleId: string;
  forMemberId: string;
  needText: string;
  profile: GuestProfile;
  reason: string;
  couldGive: string;
  invitation: string; // draft, never sent
  search: { query: string; total: number | null; ranAt: string; live: boolean };
};

export type Stage = {
  id: string;
  title: string;
  survey_columns: string[];
  ask: string;
  follow_ups: string[];
  listen_for: string[];
  demo: boolean;
};

export type InterviewFormat = {
  agent_name: string;
  first_message: string;
  /** Speech details that differ by language: thinking fillers and words the recogniser should expect. */
  voice?: { soft_timeout: string[]; asr_keywords: string[] };
  prompt_sections: {
    personality: string;
    environment: string;
    tone: string;
    goal: string;
    guardrails: string;
    community_context: string;
  };
  stages: Stage[];
  closing_message: string;
  profile_fields: { key: string; label: string; from_stage: string; description: string }[];
  design_notes: string;
};

export type AgentConfig = {
  agentId: string;
  mode: "demo" | "full";
  llm: string;
  voiceId: string;
  voiceName: string;
  ttsModel: string;
  stability: number;
  similarity: number;
  speed: number;
  turnEagerness: "patient" | "normal" | "eager";
  turnTimeout: number;
  maxDurationSeconds: number;
  lastPushedAt: string | null;
};

export type TranscriptTurn = { role: "agent" | "user"; text: string; at: number };

/** A survey row for a new member: same columns as `respuestas`, values may be empty. */
export type SurveyRow = Record<string, string>;

export type Interview = {
  id: string;
  memberId: string;
  startedAt: string;
  endedAt: string | null;
  channel: "voice" | "text" | "replay";
  conversationId: string | null;
  transcript: TranscriptTurn[];
  row: SurveyRow | null;
  member: Member | null;
  circleId: string | null;
  status: "live" | "profiled" | "placed" | "failed";
  note: string;
  lang?: Lang; // the language the interview ran in
};

export type DemoConfig = {
  enabled: boolean;
  memberId: string; // R201
  name: string;
  pinnedCircleId: string;
  /** The profile used when extraction fails or the replay button is pressed. */
  member: Member;
  row: SurveyRow;
  /** What the speaker will say on stage, stage id -> answer. */
  rehearsedAnswers: { stageId: string; answer: string }[];
  /** Links the pinned circle gains when the demo member joins. */
  links: Link[];
  /** Saved transcript for the replay fallback. */
  transcript: TranscriptTurn[];
  /** The pinned room's text once the demo member has joined. */
  circle: { name: string; summary: string; meeting: Meeting; briefs: Record<string, Brief> } | null;
};

export type Settings = {
  anthropicApiKey: string; // empty = use ANTHROPIC_API_KEY from .env
  elevenlabsApiKey: string; // empty = use the logged-in ElevenLabs CLI
  models: {
    live: string; // per-turn extraction during the call
    profile: string; // transcript -> row + card
    judge: string; // link judging and placement
    writer: string; // summaries, briefs, invitations
  };
  matching: {
    minScore: number;
    minSize: number;
    maxSize: number;
    restarts: number;
    preferStrangers: boolean;
  };
  skipButton: boolean; // the lobby's "Skip the interview" shortcut, for rehearsals; hide it for the stage
};

/** What a member does in the app after joining. Runtime state, one per member. */
export type ChatMessage = { id: string; from: string; to: string; text: string; at: string };

export type CalendarEvent = {
  id: string;
  title: string;
  start: string; // ISO date-time
  minutes: number;
  kind: "circle" | "one_to_one" | "house"; // the circle's meeting, a 1:1 with a member, an event at Nova House
  withId?: string; // the other member of a 1:1
  place?: string;
  rsvp?: "yes" | "no" | null;
};

/** Ids of the two events every member starts with; their titles follow the page's language. */
export const FIRST_MEETING = "first-meeting";
export const DEMO_DAY = "demo-day";

export type Workspace = {
  messages: ChatMessage[];
  events: CalendarEvent[];
  /** The Nova Recruiter guest the member invited to the open seat, by profile id. */
  invitedGuest: string | null;
};
