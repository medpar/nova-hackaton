import type { Metadata } from "next";
import { InterviewRoom, type InterviewConfig } from "@/components/interview-room";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your Orbit interview" };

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

export default function InterviewPage() {
  const copy = store.copy() as { interview_ui: Record<string, string>; result_ui: { building_steps: string[]; needs_label: string; gives_label: string } };
  const format = store.format();
  const agent = store.agent();
  const demo = store.demo();
  const config: InterviewConfig = {
    ui: copy.interview_ui,
    buildingSteps: copy.result_ui.building_steps,
    needsLabel: copy.result_ui.needs_label,
    givesLabel: copy.result_ui.gives_label,
    agent: { ready: Boolean(agent.agentId), name: format?.agent_name ?? "Orbit", firstMessage: format?.first_message ?? "" },
    stages: (format?.stages ?? []).filter((s) => agent.mode === "full" || s.demo).map((s) => ({ id: s.id, title: s.title })),
    demo: demo ? { enabled: demo.enabled, name: demo.name, hasReplay: demo.transcript.length > 0 } : null,
    rowColumns: ROW_COLUMNS,
  };
  return <InterviewRoom config={config} />;
}
