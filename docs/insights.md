# What the dataset says

A first pass over the kit, written on day 1 to ground the idea discussion. It has two kinds of content, and they deserve different levels of trust:

- **Counted figures** come from `python3 scripts/kit.py stats` and can be reproduced exactly.
- **Themes** come from one full read of all 200 answers to P12 (biggest frustration) and P17 (ideal tool), plus the first 90 answers to P25 (what makes you reply). Their sizes are marked "≈" because they were tallied by hand, answers can fall in several themes, and nobody has double-checked the coding. Recount before a theme size goes on a slide.

All of it inherits the dataset's caveat: the answers are simulated, so these are hypotheses about real people. See [dataset.md](dataset.md).

## Who is in the data

- 200 people: 101 women, 98 men, 1 prefers not to say. Ages 25-34 (71), 35-44 (62), 45-54 (44), 55+ (14), 18-24 (9).
- Spread across 30 cities; Madrid 48, Barcelona 28, Valencia 22, Sevilla 16, Bilbao 12.
- **This is not a tech crowd.** Only 24 of 200 are in Tecnología. The largest areas are Cultura, medios y diseño (29), Tecnología (24), Industria y energía (23), Finanzas y seguros (20), Salud (17), Hostelería, turismo y ocio (17). Nurses, architects, sound technicians, winemakers and civil servants are all here. A product that assumes LinkedIn-native tech workers misses most of them.
- Seniority: Senior 79, Intermedio 56, Junior 32, Mánager 19, C-level 10, Director/a 4. Median 12 years of experience.
- 44 freelancers, 46 in large companies, 42 in SMEs, 36 in small companies or startups, 15 public sector.

## Segments by situation and what each wants

`p01_situacion_laboral` crossed with the top goals in `p10_objetivos`:

| Segment | People | Top goals (people naming each) | Would pay themselves |
|---|---|---|---|
| Employed and looking for a change | 69 | Change job 51 · find a mentor 31 · prepare interviews with an insider 30 · change sector 23 | 30 of 69 |
| Employed | 60 | Learn from people in my sector 42 · meet people in my city 24 · find a mentor 21 | 17 of 60 (16 more only if the employer pays) |
| Freelance | 41 | Get clients 40 · gain visibility 15 · find providers or partners 13 | 21 of 41 |
| Founder or partner | 14 | Raise investment 10 · find co-founder or partners 7 | 12 of 14 |
| Unemployed | 7 | Change sector 5 · find a mentor 4 | 0 of 7 |
| Civil servant | 7 | | 1 of 7 |
| Student | 2 | | 0 of 2 |

Across everyone, the most-named goals are: change job (80 of 200), learn from people in my sector (62), find a mentor (62), get clients (55), meet people in my city (53), prepare interviews with someone on the inside (41), gain visibility (41), change sector (39).

## Counted findings

**People are unhappy with their networks and not very active.**
- Satisfaction with their network (1–5): 100 of 200 score 1 or 2. Nobody scores 5.
- Comfort doing networking: 63 of 200 score 1 or 2.
- 99 of 200 made two or fewer useful connections in the last 3 months. Median time spent: 4 hours a month.

**LinkedIn is where everyone is and where little happens.**
- 169 of 200 use LinkedIn, but only 20 call it their most useful channel.
- Former colleagues are the most useful channel for 63 of 200. Friends and family (22) and trade fairs (22) both beat LinkedIn.

**The channel is filling with AI-written noise.**
- 91 of 200 receive messages that look AI-written often or almost always. 112 of 200 use AI themselves at least sometimes to job-hunt or write to people.
- 34 of 200 get more than 20 messages from strangers a month.

**There is supply as well as demand.**
- All 200 say they could mentor on something. 109 would introduce people from their network, 60 would review a CV or portfolio, 53 would help prepare interviews, 35 could give work.
- 32 of 200 are hiring now or within 6 months, and 38 more influence hiring. 8 are recruiters.

**Willingness to pay is split.**
- 100 of 200 would not pay. 81 would pay themselves (40 up to €10/month, 35 between €10 and €30, 6 more than €30). 19 only if their employer pays.
- Founders (12 of 14) and freelancers (21 of 41) are the most willing; nobody who is unemployed would pay. The people with the sharpest need are not the ones with a budget, which matters for the "who pays" question.

**Networks are thin, weak and going stale.**
- 415 relations among 200 people. 15 people have none and 38 have exactly one.
- 291 of 415 ties are weak. In only 64 would the person feel able to ask for help; 196 are a flat no.
- 143 of 415 pairs last spoke more than a year ago.
- Only 75 of 200 people have even one contact they would ask for a favour.

**The door people want opened usually exists, but out of reach.** 191 of 200 name target companies in P26. Checking who among the 200 has worked at those companies:

| Of the 191 people with target companies | People |
|---|---|
| An insider (past or present employee) exists among the 200 | 156 |
| …and they already know that insider directly | 42 |
| …or can reach one through a single mutual contact | 37 |
| …but there is no path within two steps | 77 |
| No insider in the dataset at all | 35 |

So for 112 of 191 people the introduction they want is not reachable through their own contacts, or not present among the 200 at all. The slide example itself shows it: R007 has no insider at any of their three target companies in the dataset. That gap is where Nova Recruiter's 800M-profile search becomes the natural second source.

## Themes in the open answers

### What frustrates people (P12)

| Theme | ≈ People | In their words (ids for follow-up) |
|---|---|---|
| Closed circles: everything goes through contacts and I am not from here (newcomers, foreigners, returnees, career changers) | 50 | "En España sin padrino no entras" (R184). "Aquí me preguntan 'de quién vienes'" (R117). R013, R043, R177 |
| Asking feels shameful: I do not know what to say, I feel like a pest, it sounds like begging for a job | 35 | "Me paso días redactando un mensaje y al final no lo mando" (R150). R046, R126, R188, R196 |
| Cold outreach goes unanswered | 30 | "Escribo mensajes en LinkedIn bien pensados y no contesta nadie" (R007). R058, R095, R161 |
| No time, or events at impossible hours (shifts, kids, site work, seasons) | 30 | "Los webinars son siempre a las 18:00, justo cuando entro" (R054). R014, R121, R132 |
| Age and the self-promotion culture of LinkedIn and Instagram | 20 | "A mi edad no me voy a poner a hacer vídeos" (R049). R119, R199, R200 |
| Events are shallow, sales-driven, or always the same people | 20 | "Los eventos acaban siendo un desfile de tarjetas" (R040). R015, R041, R122 |
| Geography: islands, rural areas, everything happens in Madrid or Barcelona | 10 | "Ir a un evento me cuesta un día entero y la gasolina" (R193). R109, R192, R195 |
| Discretion: I cannot be seen looking | 10 | "Si mueves ficha se entera todo el mundo" (R139). R031, R112, R129, R155 |
| The recruiter side: good candidates do not answer, my message drowns in AI-written ones | 9 | R151, R167, R198, R075 |
| Language and unwritten local codes | 7 | "I can follow but not really join in" (R181). R156, R183 |
| My network is all the same kind of person | 7 | "Mi red es un 90% auditores" (R033). R157, R172 |

### What they wish a tool did (P17)

| Ask | ≈ People | Example |
|---|---|---|
| Tell me who in my network knows someone there, and make the introduction easy to ask for | 33 | "Qué persona de mi red puede presentarme a quién… Las intros cálidas son lo único que funciona" (R036). R026, R095, R122 |
| Tell me who is hiring, moving or starting a project before it is public, and who decides | 23 | "Que me avisara cuando alguien se va de un departamento… porque es ahí cuando se abre una plaza" (R092). R024, R087 |
| Find people who already made the change I want to make | 20 | "Gente que hace dos o tres años estaba donde estoy yo y que acepte una llamada" (R011). R033, R141 |
| Help me write the first message, or translate my experience, so it does not read as begging or as spam | 16 | "Me ayudara a escribirles algo que no suene a pedir curro" (R126). R034, R059, R162 |
| Small, stable groups or one-to-ones, organised for me, instead of big events | 15 | "Grupos pequeños y estables, de 5 o 6 personas… Y que alguien lo organice por mí" (R015). R023, R168 |
| Put me in touch with someone inside the company before the interview | 12 | "Una charla de media hora antes de la entrevista" (R004). R006, R029 |
| Do it discreetly | 12 | "Algo confidencial… sin que mi nombre circule. Pagaría por eso" (R031). R112, R129 |
| Help me keep in touch and reconnect without it being awkward | 12 | "Que me recordara a quién no he escrito en un año" (R078). R175, R179 |
| A local directory or referral network of peers (health professionals, freelancers, rural businesses) | 10 | R048, R066, R194 |
| For recruiters: reach candidates through someone who knows them | 7 | R151, R167, R198 |

Seven people left P17 empty, and a few say they want no tool at all (R093). Several ask for something that is explicitly not another feed or app: "No otro feed" (R053), "No complicated app please" (R108).

### What makes them answer a stranger (P25, first 90 answers read)

The same few conditions come up again and again:

- **A concrete, small ask**, stated in the first line. "Un 'café para conocernos' sin más me cuesta" (R008).
- **Something in common**: same city, same trade, same origin, same school. "Que sea de Zaragoza. Así de simple" (R014).
- **A path they recognise as their own.** People answer those who are where they once were: career changers, newcomers from abroad, juniors starting out. "Sé lo que es escribir y que nadie te responda, así que no les hago eso" (R013).
- **An introduction from someone they trust** (R023, R031, R040).
- **Evidence the sender read their profile**, and no hint of a sales pitch.

P25 is the acceptance test the dataset hands us for any outreach feature: a generated message can be checked against the recipient's own stated conditions.

## What this suggests for a product

These are the author's reading, offered as starting points for the idea discussion in [product.md](product.md).

1. **The introduction is the unit of value.** The most common wish (P17) and the most useful channel (P6) point the same way: people trust warm paths, and the data shows most desired doors exist but sit beyond the first hop. A product that finds the path *and* gets the introduction made is demoable end to end with this dataset (`paths`), with Nova Recruiter as the source when the 200 run out.
2. **The bottleneck is the ask.** Shame, fear of being a pest and silence are the top frustrations, while supply is abundant on paper (everyone can mentor, 109 would introduce). The missing piece is a low-cost, low-embarrassment way to ask that the receiver wants to answer. P25 says what that looks like for each individual.
3. **Do not add to the noise.** With 91 of 200 already flooded by AI-looking messages, an "AI writes your cold outreach" product makes the stated problem worse and will be heard that way by the jury. Using Claude for matching, context and timing is easier to defend than using it to produce more text.
4. **Match on trajectory, which LinkedIn cannot do.** "Someone who made the change I want" needs reasoning over career histories. `historial_laboral` plus `trayectoria` is exactly that input, and it is a use of Claude that goes beyond keyword search.
5. **Design for people who are not online networkers.** Shift workers, people over 45, rural and island residents and newcomers with a language gap are a large share of the data. Async, small-format, low-effort and plain-language are requirements here.
6. **Discretion is a paid-for niche.** A small group, but the only theme where someone volunteers "I would pay for that" unprompted.
7. **"Who pays" needs a second look.** Half would not pay and the neediest cannot. Candidates for the payer worth testing: founders and freelancers (need maps to revenue), employers and recruiters (32 hiring, 8 recruiters, a stated pain), and communities such as Nova itself, whose product is the quality of its introductions.
8. **Know what Nova already does.** Gravity pairs every member weekly for a 1-on-1. An idea near that needs a visible difference: introductions through existing ties, intent-driven rather than periodic, or reaching people outside the member base.

## Open questions worth an hour

- Recount the P12 and P17 themes with a second coder (a subagent returning `id → theme`, counted in code) so slide numbers are defensible.
- Read P25 for all 200, and P13 (what they tried and how it went) and P21b (how they spot AI messages). None has been analysed in full.
- Which tools does the Nova Recruiter MCP expose, and can it answer "who works at company X who shares a past with person Y"? Unknown until the account is set up.
- Interview 3 to 5 personas from the segment we pick (`python3 scripts/kit.py interview <id>`) before fixing the demo script.
