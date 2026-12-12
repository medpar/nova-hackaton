// The pitch deck's two build steps, driven through headless Chrome (no dependencies):
//   node scripts/deck.mjs shots   product screenshots for the deck, into public/deck/
//                                 (replays the saved interview, then resets the demo)
//   node scripts/deck.mjs pdf     prints /deck to pitch/orbit-deck.pdf, one slide per page
// Both need the app running (npm run dev). Another address: node scripts/deck.mjs pdf http://host:port
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const step = process.argv[2];
const base = process.argv[3] ?? "http://localhost:3000";
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Starts Chrome and returns a tiny DevTools client bound to one fresh tab. */
async function browser() {
  const profile = mkdtempSync(path.join(os.tmpdir(), "orbit-deck-"));
  const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "--mute-audio", "--autoplay-policy=no-user-gesture-required", "about:blank"], {
    stdio: ["ignore", "ignore", "pipe"],
  });
  const wsUrl = await new Promise((resolve, reject) => {
    let seen = "";
    proc.stderr.on("data", (chunk) => {
      seen += chunk;
      const m = seen.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) resolve(m[1]);
    });
    proc.on("exit", () => reject(new Error("Chrome did not start. Set CHROME to its path.")));
    setTimeout(() => reject(new Error("Chrome did not answer in 20 s.")), 20000);
  });
  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let next = 0;
  const waiting = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    const w = waiting.get(msg.id);
    if (!w) return;
    waiting.delete(msg.id);
    if (msg.error) w.reject(new Error(msg.error.message));
    else w.resolve(msg.result);
  };
  const raw = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++next;
      waiting.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const { targetId } = await raw("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await raw("Target.attachToTarget", { targetId, flatten: true });
  const send = (method, params) => raw(method, params, sessionId);
  await send("Page.enable");
  await send("Runtime.enable");
  // Keep Next's dev badge out of the pictures.
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: "addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'nextjs-portal{display:none!important}'; document.head.append(s); });",
  });

  const page = {
    send,
    async size(width, height, scale = 2) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
    },
    async go(url, settle = 1500) {
      await send("Page.navigate", { url: url.startsWith("http") ? url : base + url });
      await page.until("document.readyState === 'complete'");
      await sleep(settle);
    },
    async js(expression) {
      const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    },
    async until(expression, timeout = 60000) {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        if (await page.js(`Boolean(${expression})`).catch(() => false)) return;
        await sleep(250);
      }
      throw new Error(`Timed out waiting for: ${expression}`);
    },
    /** Clicks the first button or link whose text contains the given words. */
    async click(text) {
      const ok = await page.js(`(() => {
        const el = [...document.querySelectorAll('button, a')].find((e) => e.textContent.trim().toLowerCase().includes(${JSON.stringify(text.toLowerCase())}));
        if (!el) return false;
        el.click();
        return true;
      })()`);
      if (!ok) throw new Error(`Nothing to click named "${text}"`);
    },
    async shot(file, clip) {
      const { data } = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 }, captureBeyondViewport: true } : {}) });
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(data, "base64"));
      console.log(`wrote ${file}`);
    },
    async close() {
      ws.close();
      proc.kill();
      await sleep(300);
      rmSync(profile, { recursive: true, force: true });
    },
  };
  return page;
}

const post = (route, body) => fetch(base + route, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());

async function shots() {
  const out = "public/deck";
  const page = await browser();
  try {
    await post("/api/admin", { action: "demo_reset" });
    await page.size(1440, 900);

    // The call: replay the saved interview and catch it near the end, with the profile filled in.
    await page.go("/interview");
    await page.click("Replay");
    await page.until("document.body.innerText.includes('review an AI agent architecture')", 150000);
    await sleep(3500);
    await page.shot(`${out}/call.png`);

    // The result: the circle the newcomer lands in, with one link's reason open.
    await page.until("location.pathname === '/circle'", 240000);
    await sleep(4000);
    await page.js("document.querySelector('svg[role=group]').scrollIntoView({ block: 'center' })");
    await sleep(2500);
    await page.shot(`${out}/circle.png`);

    // The invitation draft for the guest of the open seat.
    await page.click("Read invitation draft");
    await sleep(1200);
    await page.shot(`${out}/invitation.png`);

    // Nova House with the lobby and its guest.
    await page.go("/house", 3000);
    await page.shot(`${out}/house.png`);
  } finally {
    await post("/api/admin", { action: "demo_reset" }).catch(() => {});
    await page.close();
  }
}

/** One PNG per slide as it will print, to review the deck: node scripts/deck.mjs preview [base url] */
async function preview() {
  const out = process.env.DECK_PREVIEW ?? path.join(os.tmpdir(), "orbit-deck-preview");
  const page = await browser();
  try {
    await page.size(1920, 1080, 1);
    await page.go("/deck?print=1", 2500);
    await page.js("document.fonts.ready.then(() => true)");
    const count = await page.js("document.querySelectorAll('[data-slide]').length");
    for (let i = 0; i < count; i++) await page.shot(path.join(out, `slide-${i + 1}.png`), { x: 0, y: i * 1080, width: 1920, height: 1080 });
  } finally {
    await page.close();
  }
}

async function pdf() {
  const out = "pitch/orbit-deck.pdf";
  const page = await browser();
  try {
    await page.size(1920, 1080, 1);
    await page.go("/deck?print=1", 2500);
    await page.js("document.fonts.ready.then(() => true)");
    const count = await page.js("document.querySelectorAll('[data-slide]').length");
    const { data } = await page.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, paperWidth: 20, paperHeight: 11.25, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0 });
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, Buffer.from(data, "base64"));
    console.log(`wrote ${out} (${count} slides)`);
  } finally {
    await page.close();
  }
}

const run = { shots, pdf, preview }[step];
if (!run) {
  console.error("Usage: node scripts/deck.mjs shots|pdf|preview [base url]");
  process.exit(1);
}
run().then(
  () => process.exit(0),
  (err) => {
    console.error(err.message);
    process.exit(1);
  },
);
