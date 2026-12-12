// The ElevenLabs interviewer, one agent per language.
//   npm run agent -- prompt [en|es]   print the system prompt composed from the interview format
//   npm run agent -- push [en|es]     create the agent (first time) or update it; saves its id in data/agent.json (data/agent.es.json)
// Without a language, push updates both.
import { composePrompt, pushAgent } from "../src/lib/eleven";
import { store } from "../src/lib/store";
import { asLang, LANGS } from "../src/lib/types";

async function main() {
  const step = process.argv[2] ?? "prompt";
  const only = process.argv[3] ? [asLang(process.argv[3])] : null;
  if (step === "prompt") {
    const lang = only?.[0] ?? "en";
    const format = store.format(lang);
    if (!format) throw new Error("The interview format is missing.");
    console.log(composePrompt(format, store.agent(lang).mode, lang));
    return;
  }
  if (step === "push") {
    for (const lang of only ?? LANGS) {
      const a = await pushAgent(lang);
      console.log(`${lang}: agent ${a.agentId} pushed at ${a.lastPushedAt} (llm ${a.llm}, voice ${a.voiceName}, mode ${a.mode})`);
    }
    return;
  }
  throw new Error(`Unknown step: ${step}`);
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
