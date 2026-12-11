# Dataset reference

The organisers' kit lives in `kit_hackathon_networking/`. This page is the working reference: what is in each table, how to join them, what the values look like, and what the data cannot tell you. The authoritative column dictionary is `kit_hackathon_networking/json/cuestionario.json`; the organisers' own notes are in `LEEME.md` (Spanish).

## What it is, and what it is not

200 responses to a survey about professional networking in Spain. The people start from **real career paths of professionals in Spain, anonymised**: names and companies are invented, universities are removed, dates are shifted. Their **survey answers are simulated** from that career path and from the networking problems Nova sees among its members.

So the dataset is a starting point for finding problems, not validation. The organisers say it directly: before quoting a figure in the pitch, check it with real people. A persona interview (below) is a hypothesis as well.

## Files

```
kit_hackathon_networking/
├── LEEME.md                    organisers' notes
├── prompt_entrevista.txt       persona interview prompt
├── encuesta_networking.xlsx    all five tables as tabs, for reading by hand
├── json/<table>.json           one array of objects per table  ← use these in code
└── csv/<table>.csv             same data, UTF-8 with BOM
```

JSON, CSV and Excel hold the same data. Prefer JSON in code: numbers are already numbers, and there is no BOM to trip over. If you read the CSVs in Python use `encoding="utf-8-sig"`.

## Tables and joins

| Table | Rows | One row is | Key |
|---|---|---|---|
| `respuestas` | 200 | a person and their survey answers | `id` (`R001`–`R200`) |
| `historial_laboral` | 788 | one stage of a person's work history | `persona_id` → `respuestas.id`, `empresa_id` → `empresas.empresa_id` |
| `empresas` | 655 | a fictional company | `empresa_id` (`E001`–`E655`) |
| `relaciones` | 415 | an undirected "knows" edge between two of the 200 | `persona_a`, `persona_b` → `respuestas.id` |
| `cuestionario` | 72 | the meaning of one column | `tabla` + `columna` |

```
respuestas.id ──< historial_laboral.persona_id
                  historial_laboral.empresa_id >── empresas.empresa_id
respuestas.id ──< relaciones.persona_a / persona_b
respuestas.p26_empresas_objetivo  (text containing empresa ids)  ··> empresas.empresa_id
```

Join on ids only. `nombre_ficticio` is a first name plus an initial and is not unique.

## `respuestas` (one row per person)

Profile columns:

| Column | Notes |
|---|---|
| `id`, `fecha_respuesta`, `nombre_ficticio` | `fecha_respuesta` is `YYYY-MM-DD`, from 2026-11-16 to 2026-12-05. |
| `genero`, `edad_rango` | Age bands: 18-24, 25-34, 35-44, 45-54, 55+. |
| `ciudad`, `comunidad_autonoma` | 30 cities. Madrid 48, Barcelona 28, Valencia 22, Sevilla 16, Bilbao 12. |
| `sector`, `area` | `sector` is free text (117 values). `area` groups it into 15 values and is the one to aggregate on. |
| `rol_actual`, `seniority` | Seniority: Junior, Intermedio, Senior, Mánager, Director/a, C-level. |
| `anos_experiencia_total` | Whole career, including before a sector change. A "Junior" can have many years. |
| `tipo_empresa`, `formacion` | |
| `trayectoria`, `cambios_recientes` | Free-text career summary and life changes in the last 2 years. Rich context for matching and personas. |

Survey questions. "Open" columns are free text and hold the reasons behind each problem; the organisers call them the richest part.

| Column | Question | Type |
|---|---|---|
| `p01_situacion_laboral` | Current work situation | single choice |
| `p02_situacion_detalle` | Describe your situation | open |
| `p03_conexiones_nuevas_3m` | Useful new connections in the last 3 months | number |
| `p04_con_quien_te_has_conectado` | Who did you connect with lately and how | open |
| `p05_canales` | Channels used to meet people professionally | multiple |
| `p06_canal_mas_util` | Most useful channel | single choice |
| `p07_comunidades` | Communities you take part in | open |
| `p08_problemas_comunidades` | Problems in those communities | open |
| `p09_reto_profesional` | Biggest professional challenge now | open |
| `p10_objetivos` | Networking goals for the next 6 months (up to 3) | multiple |
| `p11_conexiones_que_buscas` | The person or people you would like to meet | open |
| `p12_mayor_frustracion` | What frustrates you most about networking | open |
| `p13_que_has_probado` | What you tried and how it went | open |
| `p14_satisfaccion_red` | Satisfaction with your network, 1–5 | scale |
| `p15_comodidad_networking` | Comfort doing networking, 1–5 | scale |
| `p16_horas_mes_networking` | Hours per month spent networking | number |
| `p17_herramienta_ideal` | If a tool could help, what would it do | open |
| `p18_pagaria` | Would you pay for it | single choice |
| `p19_acepta_entrevista` | Accepts a 20-minute interview | `Sí` / `No` |
| `p20_usa_ia`, `p20_detalle` | Do you use AI to job-hunt or write to people; for what or why not | single choice + open |
| `p21_mensajes_ia`, `p21_detalle` | Do you get messages that look AI-written; how you notice and what you do | single choice + open |
| `p22_puede_ayudar`, `p22_tema_mentoria` | How you could help others; what you could mentor on | multiple + open |
| `p23_contratando` | Hiring now or in the next 6 months | single choice |
| `p24_mensajes_mes` | Messages from strangers per month | single choice (bands) |
| `p25_que_te_hace_contestar` | What makes you reply to a stranger | open |
| `p26_empresas_objetivo` | Companies where you would like to know someone | list |
| `idioma_respuesta` | `es` (193), `en` (5), `ca` (2) | single choice |

Exact option lists for every choice column are in `cuestionario.json` (`opciones`, separated by ` · `).

## The other tables

**`historial_laboral`**: `persona_id`, `orden` (1 = first stage), `empresa_id`, `empresa`, `descripcion`, `area`, `ciudad`, `puesto`, `inicio`, `fin`, `actual`. Every person has 1 to 6 stages.

**`empresas`**: `empresa_id`, `nombre`, `descripcion`, `area`, `tamano`, `ciudad`, `tipo` (`Privada`, `Pública`, `Tercer sector`). All fictional.

**`relaciones`**: `persona_a`, `persona_b`, `tipo_relacion`, `contexto`, `desde` (year), `ultimo_contacto`, `cercania` (`Débil`, `Media`, `Fuerte`), `confianza_para_pedir_ayuda` (`Sí`, `Quizá`, `No`). Each pair appears once and the relation holds in both directions.

## Value formats that will bite

- **Multiple-choice cells are one string** separated by `; ` (`"LinkedIn; Antiguos compañeros de trabajo"`). Split on `;` and trim.
- **`p26_empresas_objetivo`** looks like `"Marenta Hoteles (E036); Viventa (E032)"`. Extract ids with the regex `E\d{3}`. 9 people left it empty.
- **Missing values are empty strings**, not `null`, in the JSON.
- **`empresa_id` is empty for self-employed stages** (83 of 788 history rows). Those stages match no company.
- **`fin` is empty for a current job** and `actual` is `"Sí"`. 222 stages are current because some people hold more than one job.
- **Dates:** `inicio`/`fin` are `YYYY-MM`; `desde` is an integer year; `ultimo_contacto` is a band (`Este mes`, `Hace 1-6 meses`, `Hace 6-12 meses`, `Hace 1-3 años`, `Hace más de 3 años`).
- **`ciudad` in the history** can be `Extranjero (…)`; in `empresas` it can be `Varias ciudades`.
- **Booleans are Spanish strings** with accents: `"Sí"`, `"No"`, `"Quizá"`.
- **Languages:** a few answers are in English or Catalan, and some answers are short or empty, as in any survey.

## Things the organisers point out

- **Two sides of the market.** P22 says what each person can help with (all 200 can mentor on something), P23 whether they hire, P24 and P25 how many messages they get and what makes them reply. There are 8 recruiters (find them through `rol_actual`).
- **Former colleagues.** Two people overlapped if they share an `empresa_id` and their dates intersect. `relaciones` already contains those links and others (studies, sector events, clients, recruiters).
- **The network is closed.** `relaciones` only covers links among these 200 people. A person's real network is larger; reaching beyond it is what Nova Recruiter is for.
- **Reporting numbers.** Always say how many people a figure comes from ("80 of 200", not just "40%"). Under 20 people, count cases.

## Query recipes

The helper covers the common cases:

```bash
python3 scripts/kit.py stats            # distributions for the choice questions, relations, target-company reach
python3 scripts/kit.py person R129      # everything about one person
python3 scripts/kit.py paths R026       # insiders at R026's P26 companies and how to reach them
python3 scripts/kit.py interview R129   # persona prompt with the row filled in
```

From Python (`scripts/kit.py` has no dependencies):

```python
from scripts.kit import load, index, multi, target_ids, paths_for

db = load()                                   # {"respuestas": [...], "historial_laboral": [...], ...}
people, companies, history, edges, staff = index(db)

seekers = [p for p in db["respuestas"] if "Cambiar de trabajo" in multi(p["p10_objetivos"])]
edges["R026"]                                 # {other_id: relation_row}
staff["E022"]                                 # {persona_id: their latest history row at that company}
paths_for("R026", (people, companies, history, edges, staff))
```

`paths R026` is a good smoke test: it returns a direct contact, a contact reachable through one introduction, insiders with no path, and a target company with nobody inside, all in one person.

For anything that needs reading the open-text answers at scale (grouping P12 into themes, coding P17), have a subagent read `json/respuestas.json` and return a table of `id → label`, then count in code. Spot-check a sample before quoting the counts.

## Persona interviews

80 people accept an interview (`p19_acepta_entrevista = "Sí"`). The organisers encourage "interviewing" them by asking Claude to play that person with their row as context.

```bash
python3 scripts/kit.py interview R129
```

prints `prompt_entrevista.txt` with the row inserted. Paste it as the first message of a fresh conversation, or use it as the system prompt of an API call, then ask your questions. The prompt tells the persona to stay inside the row, to say when it is imagining, and to push back on ideas that do not help it instead of agreeing politely.

Good uses: testing whether a product idea lands with a specific segment, generating realistic demo conversations, and evaluating outreach messages against the person's own P25 ("what makes me reply"). Add `person` output (history and relations) to the context when the question depends on their network.

Treat what a persona says as a hypothesis, never as evidence.
