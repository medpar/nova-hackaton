import type { Metadata } from "next";
import { InterviewRoom, type InterviewConfig } from "@/components/interview-room";
import { getLang } from "@/lib/lang";
import { ready, store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Orbit" };

// The new member's row, in the order the survey has these columns.
const ROW_COLUMNS = [
  "ciudad",
  "sector",
  "rol_actual",
  "seniority",
  "p01_situacion_laboral",
  "p02_situacion_detalle",
  "p09_reto_profesional",
  "p10_objetivos",
  "p11_conexiones_que_buscas",
  "p26_empresas_objetivo",
  "p22_puede_ayudar",
  "p22_tema_mentoria",
];

export default async function InterviewPage() {
  const lang = await getLang();
  await ready();
  const copy = store.copy(lang) as {
    interview_ui: Record<string, string>;
    result_ui: { building_steps: string[]; needs_label: string; gives_label: string };
    row_labels: Record<string, string>;
    option_labels: Record<string, string>;
  };
  const format = store.format(lang);
  const agent = store.agent(lang);
  const demo = store.demo(lang);
  const config: InterviewConfig = {
    ui: copy.interview_ui,
    buildingSteps: copy.result_ui.building_steps,
    needsLabel: copy.result_ui.needs_label,
    givesLabel: copy.result_ui.gives_label,
    agent: { ready: Boolean(agent.agentId), name: format?.agent_name ?? "Orbit", firstMessage: format?.first_message ?? "" },
    stages: (format?.stages ?? []).filter((s) => agent.mode === "full" || s.demo).map((s) => ({ id: s.id, title: s.title })),
    // The lobby starts with the demo's name everywhere, so the stage run is one click; a visitor types over it.
    demo: demo ? { enabled: demo.enabled, name: demo.name, hasReplay: demo.transcript.length > 0 } : null,
    skip: Boolean(demo?.transcript.length) && store.settings().skipButton,
    rowColumns: ROW_COLUMNS,
    rowLabels: copy.row_labels,
    optionLabels: copy.option_labels,
    lang,
  };
  // A new language is a new interviewer, so the room starts over.
  return <InterviewRoom key={lang} config={config} />;
}
