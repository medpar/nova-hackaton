# Hackathon brief

Facts from the organisers, collected on Fri 11 Dec 2026 from the challenge slides (`Nova_Hackathon_The_Challenge.pdf`), the dataset kit, the Claude credits handout and every page of the Builderbase track dashboard. Where sources disagree, the difference is noted. Times are Madrid time (CET, GMT+1).

## The event

- **Name:** Claude Community × Nova Hackathon — Reinventing Networking in the AI Era (Edition 02).
- **When / where:** 11–13 Dec 2026, Nova House, C/ de Aranjuez 2, Tetuán, 28039 Madrid. About 50 participants.
- **Organisers:** Geoffrey Rolin Jacquemyns and Eduardo García Garzón (Pitchless) for Claude Community Events. Run on Builderbase.
- **Partners on the slides:** Claude, Karumi, Prosper, Nova.
- **Our team:** Tokenmaxxers — Mario (lead) and Alonso. 2 of 4 seats used; teams are 2 to 4 people.

## The challenge

> Build AI solutions that help people connect professionally.

The public brief frames it as: AI is changing how we work, yet networking still runs on small talk and luck. How should people meet, connect and build meaningful professional relationships when AI is part of everything we do? The challenge is open on purpose: pick an angle and have a working prototype to demo on Sunday afternoon.

The organisers say to **start from the problems people actually have**. Quotes they chose for the slides:

- "In architecture there are no job postings, there's 'knowing someone'." — Architect, Seville
- "I write thoughtful LinkedIn messages and nobody replies." — Product manager, Barcelona
- "Back home I had a 15-year network. Here nobody knows who I am." — UX/UI designer, Málaga
- "I don't know what to say or who to write to without being a pest." — Process engineer, Vigo
- "At meetups it's always the same people, talking to each other." — Account executive, Madrid
- "Changing jobs without my company finding out." — Solar energy engineer, Zaragoza

Focus areas they suggested ("we want a variety of projects"):

1. LinkedIn is broken: AI social networks
2. New types of events with AI
3. New types of communities
4. Agents that connect, advise or manage
5. Mentoring
6. Networks within companies
7. Different ways of finding jobs (interns, blue collar)
8. Your own idea ("we also value creativity")

## About Nova (the host, and half the jury)

Nova is a merit-based professional network: members join by nomination or application, and the network connects them through mentoring, peer groups, events and career opportunities. 25,000+ members, 80+ countries, 30+ cities. Their matchmaking engine, **Gravity**, pairs every member with someone new for a 1-on-1 each week.

Why this matters for us: two of the four judges work at Nova and think about this problem daily. A weekly 1-on-1 matcher is something they already run, so an idea in that space needs a clear reason it is different.

## What Nova gives us to build on

### 1. The dataset

200 survey responses about professional networking in Spain, built on real anonymised career paths with simulated answers. Five tables: `respuestas`, `historial_laboral`, `empresas`, `relaciones`, `cuestionario`. Full reference in [dataset.md](dataset.md); findings in [insights.md](insights.md).

The slides suggest three ways to use it with Claude Code:

- "Read json/respuestas.json and group the P12 frustrations into 5 problems, with how many people mention each"
- "Who in R007's network knows someone inside the target companies in their P26?"
- "Play R129 using prompt_entrevista.txt: I'm going to interview you"

### 2. Nova Recruiter (the "API")

Nova's AI sourcing platform. Its search engine covers 800M+ public profiles, and its MCP server lets Claude search candidates and build lists from a conversation. The Builderbase judging text says the MVP should make "real use of Nova's dataset and API", so plan to use this as well as the dataset.

Access steps from the slides (a human does these; the account runs on staging and payment is Stripe test mode, so no real charge):

1. Create an account at `recruiter-staging.novatalent.com/login`.
2. Go to Settings › MCP.
3. Subscribe to the Growth plan.
4. At the Stripe checkout use the test card `4242 4242 4242 4242`, any future expiry date and any CVC.
5. Copy the MCP Server URL, add it to Claude as a custom connector, sign in and click "Allow".

MCP Server URL: `https://staging-parallax.preview.novatalent.com/recruiter/mcp`. The sign-up page and the MCP server are on different hosts.

How to wire it into Claude Code is in [agent-workflow.md](agent-workflow.md#nova-recruiter-mcp); the repo's `.mcp.json` already lists it. Status: **connected** (Fri 11 Dec); its tools are catalogued in [mcp-tools.md](mcp-tools.md).

### 3. Claude API credits

Each checked-in participant can claim **$100 in Claude API credits** once (so $200 for the two of us).

- Claim with the **Console Organization ID** (Claude Console › organization settings), not a Claude.ai ID. A wrong submission is rejected and cannot be fixed by the credits team.
- One claim per participant, from one profile only. Submitting from several profiles gets you blocked.
- Credits work with the Claude API only, not on Claude.ai. They arrive within a few minutes.
- The claim link is in the credits PDF from Builderbase › Resources. It is for checked-in participants only, so it is deliberately not in this repo.

## Schedule

From the challenge slides:

| Fri 11 Dec | Sat 12 Dec | Sun 13 Dec |
|---|---|---|
| 18:00 Doors open | 09:00 Doors open, breakfast | 09:00 Doors open |
| 18:30 Opening | 12:00 Karumi talk | 12:00 Eduardo's talk |
| 19:00 Claude brief and credits | 13:30 Lunch | 13:00 Lunch |
| 19:15 Challenge presentation | 15:30 Cristian's talk | **15:30 Build stops, submit** |
| **19:45 Teams form, build starts** | 20:00 Dinner | 15:30 Demos: 5 min + 3 min Q&A |
| 21:00 Dinner | 22:00 Office closes | 18:00 Jury deliberation |
| 23:00 Office closes | | **18:30 Prizes and drinks** |

Builderbase adds daily check-ins (show the pass in the dashboard each day): Fri from 17:30, Sat and Sun from 07:00. The older public event page lists demos at 15:00; the slides and the dashboard both say submissions close **Sun 15:30**, which is the time we plan around.

## What we submit (Builderbase › Hand in)

Due **Sun 13 Dec, 15:30**. Each item can be replaced until the deadline, and "Submit" unlocks once the three required ones are in.

| Item | Required | Format and rules |
|---|---|---|
| Code repository | Yes | A link to the repo of the working product. It must be public or shared with the judges, and include a README with setup steps. |
| Pitch deck | Yes | A PDF, 5 slides maximum: problem, user, product, business, next steps. |
| Demo video | Yes | 1 minute of the product working, in case the live demo fails. A YouTube, Loom or Google Drive link viewable by anyone with the link. |
| How you built it with Claude Code | Optional | Free text: how Claude Code shaped the workflow, agents or tooling, and which parts were written with it. |

Our repo is currently **private**. It has to be made public or shared with the judges before the link goes in.

## Judging

Three criteria, each scored 1 to 5.

| Weight | Criterion | Wording |
|---|---|---|
| 50% | MVP | The product works live. Technical depth, good use of Claude, and real use of Nova's dataset and API. |
| 25% | Business | A clear problem and user, who pays and why, and why now. |
| 25% | Pitch | A clear story, a live demo (not the backup video), delivered within the time. |

The slides word the MVP line as "real use of the data"; Builderbase says "Nova's dataset and API". We take the stricter reading.

**Demo format:** 5 minutes plus 3 minutes of Q&A, live.

**Jury:** Javier Vadillo (Karumi), Ramón Rodrigáñez (Nova), Cristian García Fernández (Nova), Eduardo García Garzón (Claude Community Madrid).

**Prizes:** 1st €1,000 · 2nd €500 · 3rd a 1-year Nova membership. Results and certificates come through Builderbase and by email.

## Getting help

All through Builderbase › Help:

- **Organisers (Pitchless):** rules, venue, anything about the event.
- **Mentors:** stuck on the build, a library, an API key that will not work. Any mentor can pick it up.
- **Builderbase support:** account or platform problems, via the chat bubble.
- The slide author's note on the data: "Questions about the data? Come find me."

## Not in this repo on purpose

Venue Wi-Fi passwords (see the Builderbase overview announcement), the credits claim link, and any account credentials.
