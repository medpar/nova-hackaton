// The ElevenLabs interviewer.
//   npm run agent -- prompt   print the system prompt composed from data/interview-format.json
//   npm run agent -- push     create the agent (first time) or update it; saves its id in data/agent.json
import { composePrompt, pushAgent } from "../src/lib/eleven";
import { store } from "../src/lib/store";

async function main() {
  const step = process.argv[2] ?? "prompt";
  const format = store.format();
  if (!format) throw new Error("data/interview-format.json is missing.");
  if (step === "prompt") {
    console.log(composePrompt(format, store.agent().mode));
    return;
  }
  if (step === "push") {
    const a = await pushAgent();
    console.log(`agent ${a.agentId} pushed at ${a.lastPushedAt} (llm ${a.llm}, voice ${a.voiceName}, mode ${a.mode})`);
    return;
  }
  throw new Error(`Unknown step: ${step}`);
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
