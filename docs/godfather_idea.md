# Construid Padrino: quien ya dio tu salto

> Copia del informe de investigación del 12 dic 2026 (Alonso + Claude Code). Las referencias "notas: `archivo.md`" apuntan a las notas de investigación con fuentes, que están en `research_notes/` solo en local, no en git. Pedídselas a Alonso si hace falta.

**Recomendación: construid Padrino, un agente para la persona que quiere cambiar de sector y no tiene a nadie dentro.** Hace tres cosas. Primero encuentra a quien ya hizo exactamente su salto: entre los 200 del dataset y, cuando ahí no hay nadie, en los 800M de perfiles de Nova Recruiter buscando rol pasado más rol actual. Después verifica cada salto leyendo la carrera completa. Por último, antes de que la persona pida 20 minutos, pasa su borrador por el "portero" del receptor: un agente que solo sabe lo que ese receptor declaró que le hace contestar (`p25_que_te_hace_contestar`) y que devuelve una nota con criterios citados. Solo cuando el borrador pasa se propone una presentación con doble opt-in, y nada sale sin un clic humano.

La razón es competitiva. "Ruta cálida + intro redactada" ya ganó en 2026 (Warm Paths, Net-Work, Cofoundr), así que es lo mínimo exigible y no puede ser nuestra ventaja. Lo que gana en hackathons de Claude es un agente que se comprueba contra un estándar externo (Medkit, Tekton). Los gemelos de trayectoria son espacio en blanco: no encontramos producto ni ganador que los haga. El P25 de cada persona da el estándar contra el que puntuar. Y Nova Recruiter tiene un papel que no es decorativo: en el recuento a mano, 28 de los ~52 saltos de carrera no tienen gemelo entre los 200.

El protagonista es **R051** (médico de familia que quiere pasar a farma como MSL):
- Su `p17_herramienta_ideal` describe el producto casi palabra por palabra.
- En su empresa objetivo Farmavía (E019) están R056 (MSL en activo) y R057 (que trabajó allí y hoy contrata), y no puede llegar a ninguna de las dos en dos saltos.
- El P25 de R056 dice exactamente qué no hay que pedirle.

El número para el escenario es **77 de 191**: personas que tienen a alguien dentro de su empresa objetivo entre los 200 y ningún camino para llegar. Lo recalculé en esta sesión.

Paga Nova: Padrino convierte su tope de 5 conexiones al mes en un filtro de calidad y cubre lo que su propio Recruiter dice que no hace, "construir la relación". Los reclutadores son el segundo pagador.

Lo que se corta:
- El ensayo con la persona simulada del receptor: R056 y R057 tienen `p19_acepta_entrevista = "No"`, así que no hay consentimiento.
- Los lazos dormidos: solo 12 personas llegan a un insider a través de uno.
- La versión para reclutadores.

## El jurado premia agentes que se comprueban, no rankings de contactos

### La rúbrica, el jurado y lo que Nova admite que le falta

La mitad de la nota es el MVP en vivo: profundidad técnica, buen uso de Claude y uso real **del dataset y de la API** de Nova. Nos quedamos con la lectura más estricta de Builderbase y no con la de las diapositivas ([hackathon-brief](hackathon-brief.md)). El otro 50% se reparte a partes iguales entre negocio y pitch: 5 minutos en vivo y 3 de preguntas.

Dos de los cuatro jurados son de Nova:
- **Ramón Rodrigáñez**, cofundador, coautor del boletín *Talent First*.
- **Cristian García**, probablemente el CPO que aparece en la web.

Nova ha contado en público sus problemas (Host y jurado (notas: `host_and_jury.md`)):
- **El SaaS B2B no alcanzó product-market fit** y el piloto de headhunting inverso "Telescope" fracasó por falta de *liquidez de candidatos* ([Talent First, ene 2024](https://talentfirst.substack.com/p/turning-nova-into-a-paid-membership?r=24vvrs)).
- El Directory abierto permitió que **los juniors hicieran spam a los seniors**. Respondieron limitando a cada miembro a 5 conexiones nuevas al mes y exigiendo una intención declarada en cada petición, y siguen probando "si es la cifra correcta" ([Talent First, nov 2024](https://talentfirst.substack.com/p/the-directory-our-final-move-to-become)).
- El blog de Nova Recruiter dice que la herramienta **"does not build the relationship"** y que mandar outreach sin aprobación humana es un problema de cumplimiento normativo ([novarecruiter.ai, ago 2026](https://www.novarecruiter.ai/blog/ai-recruiting-software-in-2026-what-it-actually-does-and-what-it-doesnt/)).
- Gravity ya empareja a cada miembro con alguien nuevo cada semana ([novatalent.com](https://www.novatalent.com/)). Un emparejador más sería competir con el anfitrión.

**Eduardo García Garzón** es Head of AI en Shakers, un marketplace de talento que está en el sandbox español de la Ley de IA europea. Es doctor en psicometría y escribe sobre evaluación, con ensayos como "Somebody has to read all of it" ([su web](https://eduardogarciagarzon.pages.dev/)). Lo más probable es que pregunte "¿cómo sabéis que funciona?".

De **Javier Vadillo** (Karumi) no hay nada público. Karumi vende agentes que hacen demos en vídeo en directo, así que es probable que distinga un agente que actúa de una demo enlatada ([YC](https://www.ycombinator.com/companies/karumi)).

La edición anterior, en la oficina de Nova en octubre, fue un torneo de **negociación agente contra agente**: 60% resultado del juego y 40% artesanía según el jurado. El equipo que encabezaba el juego acabó segundo cuando se sumó la nota del jurado, según su propio repositorio ([Team 5](https://github.com/lucas-wiese/bazaar-hackathon-team-5)). Los organizadores tienen gusto por los agentes medibles, y la parte cualitativa decide.

### Qué gana en hackathons de Claude: verificadores, estándares y trazas visibles

En los eventos oficiales de Anthropic de 2026 no ganó ningún "chat sobre un prompt". Ganaron pipelines donde Claude hace varios trabajos y uno de ellos comprueba a otro:
- **Tekton** (1.º, Opus 4.8 Build Day): subagentes verificadores en contextos aislados puntuando cada reconstrucción ([Claude blog](https://claude.com/blog/meet-the-winners-of-our-claude-opus-4-8-build-day-hackathon)).
- **Sim Francisco** (2.º): un verificador y un agente adversario, y una predicción comparada con la realidad, 81,3% frente al 83,8% real (misma fuente).
- **Medkit** (1.º, Built with Opus 4.7): un **evaluador agéntico que puntúa cada consulta contra guías clínicas publicadas** ([Claude](https://claude.com/resources/articles/meet-the-winners-of-built-with-opus-4-7-claude-code-hackathon)).
- **MaestrIA**: una evaluación que subió de 74% a 81% (misma fuente).

Los ganadores también hacen visible el trabajo del agente. Wrench Board iluminaba la placa paso a paso; Net-Work garantizaba que "cada línea enlaza a su fuente". Y el patrón "el código decide, el modelo escribe" aparece tanto en Warm Paths como en el equipo madrileño de octubre (ganadores Claude (notas: `claude_agent_hackathon_winners.md`)).

Los jueces generalistas dicen lo mismo con otras palabras ([Kurbaitaev](https://dev.to/kurbaitaev/what-judges-actually-score-notes-from-a-year-of-hackathon-judging-3p4l)):
- Gana el proyecto estrecho que funciona en vivo.
- La frase de ancla va al principio.
- Reconocer una limitación cuando preguntan "¿qué se rompe primero?" **subió la nota**.

### Lo que ya no diferencia

**Ordenar contactos cálidos hacia un objetivo y redactar la intro ya está ganado y tiene producto.**
- Ganadores 2026: Warm Paths (1.º en Aaltoes, autodeclarado, [GitHub](https://github.com/Tilapit/warm-paths)), Net-Work (3.º en el GTM de París, [Sillage](https://www.getsillage.com/blog/gtm-agents-built-with-claude-hackathon)) y Cofoundr, que devuelve 10 cofundadores con intro redactada en unos 12 s ([HackerNoon](https://hackernoon.com/meet-the-hackathon-winner-cofoundrs-quest-to-make-founder-matching-more-human)).
- Productos con financiación: Village, Wintro, LeadDelta, Happenstance y The Swarm (startups (notas: `ai_networking_startups.md`)).
- Plantillas para el mismo patrón: el entrevistador simulado (PrepBear y muchos clones sin premio) y "la IA escribe tu mensaje de LinkedIn". La checklist de [product.md](product.md) prohíbe esto último de forma explícita.

Nuestra ventaja tiene que salir de tres sitios:
1. Lo que solo tiene este dataset: trayectorias reales, `relaciones` y, sobre todo, la regla de respuesta de cada persona en P25.
2. Un uso de Nova Recruiter que ningún otro recurso sustituye.
3. Una capa de verificación con un número.

## Siete candidatas originales frente a la checklist de product.md

Ninguna es un algoritmo de emparejamiento. Todas usan cifras recalculadas en esta sesión con `python3 scripts/kit.py stats`, o del análisis estructural en código de dataset_hooks (notas: `dataset_hooks.md`). Los tamaños de los temas de texto libre (P13, P21, P25) salen de **una sola persona codificando**, con un margen de ±3 aproximadamente; van marcados con "≈". Las respuestas son simuladas: son hipótesis, no evidencia de mercado.

### 1. Gemelos de trayectoria: "alguien que ya dio tu salto"

| Campo | Contenido |
|---|---|
| Frase | Para quien quiere cambiar de sector: encuentra a personas que hicieron exactamente ese salto, verifica el salto leyendo su carrera y dice a quién de ellas pedirle 20 minutos. |
| Usuario y cifra | 39 de 200 marcan "Cambiar de sector" en `p10_objetivos`. ≈52 piden un salto concreto en P02/P11. Entre los 200, 14 tienen un gemelo claro y 10 uno parcial; solo 4 conocen a su gemelo directamente. **28 de 52 no tienen ningún gemelo entre los 200**, y para ellos hace falta Nova. |
| Momento "wow" | "Nadie de los 200 hizo tu salto. En Nova, estas personas eran médicas de familia y hoy son MSL. Claude leyó sus carreras y descartó a las que no cumplían el orden." |
| Lo que solo hace un modelo | Formalizar el salto desde texto libre (`p02_situacion_detalle`, `p11_conexiones_que_buscas`, `trayectoria`) como "rol origen → rol destino". Verificar cada candidato leyendo sus experiencias: la pasada con regex de las notas obligó a rechazar a mano alrededor de la mitad de los aciertos. Ordenar por cercanía de trayectoria (primaria frente a hospital, formado fuera, edad). |
| Dataset | `historial_laboral` + `trayectoria` para los gemelos internos. `relaciones` para saber si se llega a ellos. `p22_tema_mentoria`: ≈47 de 200 ofrecen mentoría sobre una transición que hicieron. P26 para los insiders. |
| Nova Recruiter MCP | Pasos documentados en [mcp-tools.md](mcp-tools.md): `agent_search_criteria` → `search_create` con `roles.roles` (`temporal: PAST` para el origen, `CURRENT` para el destino) y `general.locations` → `search_execute` (bloquea 70–100 s) → `profile_details experiences` para verificar → `shortlist_create` + `shortlist_add_profiles` con **puntuación 0–100 y razonamiento por perfil**. `isNova` muestra qué gemelos ya son miembros. |
| Quién paga y por qué ahora | Nova, como función para sus miembros y para Recruiter. Pagarían ellos mismos 81 de 200, pero 40 de esos 81 solo hasta 10 €/mes. Por qué ahora: búsqueda temporal sobre 800M de perfiles accesible por MCP, y modelos que leen una carrera entera de forma fiable. |
| Evidencia | No se encontró **ningún producto ni ganador** que conecte con personas reales que hicieron tu salto: Career Dreamer de Google recomienda roles, no personas (recruiting (notas: `recruiting_hackathon_winners.md`)). Ibarra: en un cambio de carrera se aprende observando modelos de rol ([ASQ 1999](https://journals.sagepub.com/doi/10.2307/2667055)). P25: ≈46 de 200 contestan a quien "está donde yo estuve". Un experimento natural en los datos: R020 escribió a unas 40 personas que habían pasado de la ciencia al desarrollo y "contestaron bastantes". |
| Riesgos | No está probado que PAST + CURRENT devuelva a quien tuvo **ambos** roles y en ese orden. Los títulos en español pueden encajar mal en `taxonomy_get`. Los perfiles de staging son anónimos. Por sí sola, la idea es "búsqueda + ranking": necesita una acción después. |
| Checklist | Demo ✔ · Datos y API ✔✔ (el papel más fuerte de Nova) · Usuario/pagador ~ · Por qué ahora ✔ · Diferencia ✔ · Construible ✔ si la búsqueda funciona |

### 2. El portero del receptor: "¿te contestaría?"

| Campo | Contenido |
|---|---|
| Frase | Antes de enviar, un agente que representa al receptor puntúa tu petición contra lo que esa persona dijo que la hace contestar y te señala la línea que falla. Tú reescribes con tu voz. |
| Usuario y cifra | Del lado de quien escribe: 63 de 200 puntúan 1 o 2 su comodidad haciendo networking, y ≈35 describen pedir como algo vergonzoso. Del lado de quien recibe: **91 de 200 reciben a menudo o casi siempre mensajes que parecen de IA**, y 34 de 200 reciben más de 20 mensajes de desconocidos al mes. |
| Momento "wow" | El primer borrador de R051 ("¿me ayudarías a entrar en farma?") choca con la regla literal de R056: "pregunte algo concreto, tipo cómo es un día de MSL, no un 'ayúdame a entrar en farma'". La nota sube cuando él mismo lo reescribe. |
| Lo que solo hace un modelo | Convertir 200 respuestas libres de P25 en rúbricas comprobables. Juzgar un borrador citando el texto del receptor. Detectar señales de plantilla: ≈120 de 200 reconocen la IA por plantilla o halago, y ≈58 por desajuste ("no leyó mi perfil"). |
| Dataset | P25 de los 200. `p21_detalle` para las señales de plantilla. `p22_puede_ayudar` y `p23_contratando` para saber qué ofrece el receptor. `historial_laboral` para **rechazar afirmaciones de "algo en común" que los datos no respaldan**. |
| Nova Recruiter MCP | Débil por sí solo. Como mucho, `profile_details` para comprobar el terreno común con un perfil de Nova. |
| Quién paga y por qué ahora | Nova: automatiza su regla de "transparent outreach" (intención declarada) y protege a los seniors del spam. Por qué ahora: la avalancha de mensajes de IA. Los lectores no distinguen un texto de IA, pero la sinceridad percibida cae del 83% al 40–52% cuando el mensaje está muy asistido por IA ([Cardon & Coman, UF](https://news.ufl.edu/2025/08/writing-ai-work/)). |
| Evidencia | Medkit y Tekton ganaron con evaluadores contra un estándar. RoastMyEmail midió una media de 32/100 en primeros borradores ([DEV](https://dev.to/ahsangadit96/i-built-an-ai-that-roasts-cold-emails-heres-what-18000-drafts-taught-me-3g4p)). Nova pide "state the reason for each connection request" ([Nova](https://www.novatalent.com/team)). |
| Riesgos | Por separado se puede leer como "IA que mejora tu mensaje de LinkedIn". Hay que insistir en que mide contra la regla del receptor y que el humano escribe. Además, un P25 de dos líneas es fino, y la nota predice, no mide respuestas reales. |
| Checklist | Demo ✔ · Datos ✔ / API ✗ · Usuario/pagador ✔ · Por qué ahora ✔✔ · Diferencia ~ · Construible ✔✔ |

### 3. Ensayo con el de dentro: el café antes del café

| Campo | Contenido |
|---|---|
| Frase | Antes de hablar con alguien de dentro, ensayas con su persona simulada a partir de su fila real, y solo si dio su consentimiento. |
| Usuario y cifra | 41 de 200 quieren "Preparar entrevistas con alguien de dentro". 34 tienen un insider que ofrece preparar entrevistas, pero para 17 todos están a más de 2 saltos. **Solo 80 de 200 aceptan entrevista (`p19`)**. Recuento propio de esta sesión: 29 personas tienen un insider *actual* en su objetivo que acepta entrevista, y en 17 de esos 30 pares no hay camino. |
| Momento "wow" | R021 (bootcamp, sin primer empleo) ensaya con R004 (de periodista a backend, `p19 = Sí`). El P25 de R004 dice que a quien viene de otra profesión "le escribo largo y tendido". |
| Lo que solo hace un modelo | Juego de rol anclado en una fila real (`prompt_entrevista.txt`) y feedback sobre el ensayo. |
| Dataset / Nova | Dataset sí. Nova no: clonar perfiles de Nova sin consentimiento repetiría el caso Delphi/Attia. |
| Quién paga | Débil: candidatos, bootcamps. |
| Evidencia | OrgLens ganó el 1.º puesto en LlamaCon con "consulta el gemelo digital antes de escribir"; Talvin ganó con entrevistas de prueba simuladas por voz (recruiting (notas: `recruiting_hackathon_winners.md`)). Pero el entrevistador simulado es el hueco más saturado, y las réplicas no autorizadas provocaron retiradas y una reacción de "Black Mirror" ([VentureBeat](https://venturebeat.com/ai/you-can-now-make-an-ai-clone-of-yourself-or-anyone-else-living-or-dead-with-delphi)). |
| Riesgos | **Consentimiento.** Para el mejor protagonista, R051, los dos insiders tienen `p19 = "No"`. La persona simulada es una hipótesis y se puede manipular, como TwinCafe ([ValueAdd](https://valueaddvc.com/pulse/twincafe-ai-twin-job-interviews-2026)). |
| Checklist | Demo ✔ · Datos ✔ / API ✗ · Usuario/pagador ~ · Por qué ahora ~ · Diferencia ✔ · Construible ✔ |

### 4. Prenegociación agente a agente con doble opt-in

| Campo | Contenido |
|---|---|
| Frase | Tu agente y el del otro, limitado a lo que esa persona declaró que ofrece y acepta, negocian si el café merece la pena, en qué formato y con qué agenda. Los humanos solo ven sí o no, y nadie ve un no. |
| Usuario y cifra | 62 de 200 buscan mentor, y 33 de ellos **ya conocen** a alguien más senior de su área y no le han pedido nada. Oferta: los 200 podrían mentorizar y 109 presentarían a gente. 32 de 200 contratan ahora o en 6 meses. |
| Momento "wow" | Transcripción visible: el agente de R051 frente al de R057 (contratando ahora, ofrece "Dar trabajo o encargos"), que termina en una tarjeta de propuesta. |
| Lo que solo hace un modelo | Negociar sobre necesidades y ofertas en texto libre con restricciones como turnos o discreción. |
| Dataset / Nova | P10, P11, P22, P23, P25 y P12. Nova queda marginal: el canal de salida de Nova son campañas, que envían de verdad y están vetadas. |
| Quién paga | Nova, como intros prefiltradas que complementan Gravity. Los reclutadores, con el modelo de Jack & Jill (pago solo si hay contratación) ([Jack & Jill](https://www.jackandjill.ai/blog/series-a)). |
| Evidencia | Gusto de los organizadores (edición de octubre). GibberLink ganó el premio global de ElevenLabs ([ElevenLabs](https://elevenlabs.io/blog/announcing-the-winners-of-the-elevenlabs-worldwide-hackathon)). Tobira fue #1 del día en Product Hunt. No se encontró ningún producto que use A2A para presentar personas. |
| Riesgos | Rechazo social: el "tu IA tiene citas con su IA" de Bumble superó los 10M de visualizaciones entre burlas ([Fortune](https://fortune.com/2024/05/10/bumbles-whitney-wolfe-herd-dating-concierge-artificial-intelligence/)). Un usuario de Searchfunder borraría cualquier intro propuesta por un agente. Un acuerdo simulado no es real. Si se presenta como emparejamiento, se acerca a Gravity. |
| Checklist | Demo ✔✔ · Datos ✔ / API ~ · Usuario/pagador ~ · Por qué ahora ✔ · Diferencia ~ · Construible ~ |

### 5. Caminos que olvidaste: lazos dormidos y latentes

| Campo | Contenido |
|---|---|
| Frase | Encuentra en tu historial a excompañeros y contactos con los que ya no hablas, y te da un motivo real para reabrir el lazo antes de necesitar el favor. |
| Usuario y cifra | **Fino.** 43 de 415 lazos están dormidos pero templados, y 68 de 200 personas tienen al menos uno. Solo **12 personas** llegan a un insider de su P26 a través de uno, y solo 4 dependen exclusivamente de él. Hay 57 pares de excompañeros que coincidieron en la misma empresa y no figuran en `relaciones`. Añadirlos abre camino a 7 de los 77 sin ruta. Verificado: **0 de los 143 lazos de más de un año conservan confianza "Sí"** (103 "No", 40 "Quizá"). |
| Momento "wow" | R164 → R163, conocido en un evento sectorial hace 1–3 años, hoy en Grupo Tornal (E029), uno de sus dos objetivos. O R054 → su excompañera R055 (más de 3 años sin hablar) → R075, que trabajó en Indarta (E002). |
| Lo que solo hace un modelo | Cruzar dos historiales y escribir el motivo de reconexión sobre terreno común real. |
| Dataset / Nova | `historial_laboral` + `relaciones` sí. Nova casi nada: las empresas del dataset son ficticias y Nova no tiene grafo. |
| Quién paga | Débil: los CRM personales se consolidaron, como Clay absorbida por Automattic ([Wend](https://www.trywend.io/blog/what-happened-to-clay-crm)). |
| Evidencia | La ciencia más fuerte del informe. Los lazos dormidos dan consejo "igual de útil y a menudo más", y más novedoso (224 ejecutivos, 3 o más años sin contacto) ([MIT SMR](https://sloanreview.mit.edu/?p=8553)). Quien escribe subestima lo bien que se recibe su mensaje, sobre todo si el lazo es débil ([APA](https://www.sciencedaily.com/releases/2022/07/220711095206.htm)). |
| Riesgos | Los datos no sostienen una demo central. Categoría saturada de CRM. |
| Checklist | Demo ~ · Datos ✔ / API ✗ · Usuario/pagador ✗ · Por qué ahora ~ · Diferencia ✔ · Construible ✔ |

### 6. Modo discreto: un intermediario anónimo para cambiar de trabajo

| Campo | Contenido |
|---|---|
| Frase | Tu agente sondea el mercado sin tu nombre, bloquea a tu empresa y a quien trabaja con tu jefe, y solo revela tu identidad cuando el otro lado dice sí. |
| Usuario y cifra | Menos de 20, así que van casos: ≈10 lo citan como frustración en P12 y ≈12 lo piden en P17. Destacan R031 (pagaría más de 30 €/mes: "Pagaría por eso") y R129, cuyo P25 dice "si me escribe alguien que trabaja con mi jefe, me lo pienso mucho". |
| Lo que solo hace un modelo | Anonimizar una trayectoria sin perder señal. |
| Dataset / Nova | P12, P17, P25 y `relaciones` para bloquear la cercanía al jefe. Nova: `excludedCompanies` en la búsqueda y las listas `off_limits`, pensadas para el reclutador. |
| Quién paga | El candidato: el único segmento que ofrece pagar sin que se le pregunte. |
| Evidencia | No se encontró ninguna herramienta que proteja la confidencialidad (Refer, Jobright y Simplify no lo hacen) (startups (notas: `ai_networking_startups.md`)). |
| Riesgos | Segmento minúsculo. Demo de dos lados difícil. Anonimizar mal filtra la identidad. |
| Checklist | Demo ~ · Datos ~ / API ~ · Usuario/pagador ✔ pero pequeño · Por qué ahora ~ · Diferencia ✔✔ · Construible ~ |

### 7. Padrino para reclutadores: camino cálido hasta el candidato

| Campo | Contenido |
|---|---|
| Frase | Para el reclutador en Nova Recruiter: de cada candidato del shortlist, quién de tu red lo conoce y una petición de presentación que el intermediario pueda reenviar. |
| Usuario y cifra | 8 reclutadores (casos) que tocan 90 de las 415 aristas; R198 es la persona más conectada, con 25. R167: "escribo a 50 desarrolladores y me contestan cinco". 32 de 200 contratan, y 18 de esos 32 pagarían ellos mismos. |
| Dataset / Nova | Los perfiles de Nova **no se cruzan** con las personas del dataset, y Nova no tiene grafo de relaciones. El camino cálido solo existe dentro de los 200. |
| Evidencia y riesgos | Es el mecanismo de Village, Wintro y LeadDelta, y el ranking de rutas cálidas ya es lo mínimo. Además compite con el producto del anfitrión: las notas recomiendan que el buscador sea el protagonista y el reclutador el pagador. |
| Checklist | Demo ✔ · Datos ✔ / API ~ · Usuario/pagador ✔✔ · Por qué ahora ~ · Diferencia ✗ · Construible ✔ |

### Resumen frente a la checklist

| Idea | Demo <4 min | Datos + Nova | Usuario + pagador | Por qué ahora | ≠ Gravity / ≠ "IA escribe" | Construible el sábado |
|---|---|---|---|---|---|---|
| 1 Gemelos de trayectoria | ✔ | ✔✔ | ~ | ✔ | ✔ | ✔ (si PAST+CURRENT funciona) |
| 2 Portero "¿te contestaría?" | ✔ | ✔ / ✗ | ✔ | ✔✔ | ~ | ✔✔ |
| 3 Ensayo con el de dentro | ✔ | ✔ / ✗ | ~ | ~ | ✔ | ✔ |
| 4 Agente a agente | ✔✔ | ✔ / ~ | ~ | ✔ | ~ | ~ |
| 5 Lazos dormidos | ~ | ✔ / ✗ | ✗ | ~ | ✔ | ✔ |
| 6 Modo discreto | ~ | ~ | ✔ (pequeño) | ~ | ✔✔ | ~ |
| 7 Padrino para reclutadores | ✔ | ✔ / ~ | ✔✔ | ~ | ✗ | ✔ |

Ninguna idea aprueba la checklist entera por sí sola. La 1 es la única con un papel insustituible para Nova, pero se queda en búsqueda sin acción. La 2 aporta la profundidad verificable y el "por qué ahora", pero no usa la API. Juntas cubren los seis criterios. La 4 aporta el lenguaje de agente a agente que gusta a los organizadores, siempre que se reduzca a un intercambio acotado con doble opt-in.

## Recomendación: Padrino, gemelos de Nova con un portero verificable

### Por qué esta combinación

Padrino une tres mecánicas.

**La columna vertebral es la idea 1 (gemelos de trayectoria)**:
- Es el único hueco donde ni ganadores ni startups aparecen.
- Es la única donde Nova Recruiter hace algo que el dataset no puede hacer: buscar por rol pasado más rol actual.
- Tiene demanda nombrada en los propios datos.

**La capa de profundidad es la idea 2 (el portero)**:
- Es el patrón de verificador contra un estándar que ganó Medkit y Tekton.
- El estándar no lo inventamos nosotros: es el P25 de cada persona, escrito por el jurado que hizo el dataset.
- Responde directamente a Eduardo: un número, y criterios que se pueden comprobar.

**El cierre es la versión acotada de la idea 4**:
- El intercambio "agente de quien pide ↔ portero de quien recibe" es la negociación agente a agente.
- Termina en una tarjeta de doble opt-in que el humano acepta o ignora, sin que nadie vea un no.
- Así evita la reacción contra Bumble y el incidente de Boardy, que envió un correo a un tercero sin la aprobación del texto que se le había pedido ([HackerNoon](https://hackernoon.com/when-boardy-treated-my-trust-as-permission-to-send-an-email)).

Esta combinación encaja con lo que Nova ya defiende ("transparent outreach", intención declarada, humano en el bucle) y le da un argumento de negocio propio.

**El portero no imita a nadie.** No habla como R056 ni predice su personalidad. Aplica lo que ella declaró en la encuesta para esa pregunta exacta. Por eso puede existir para las 200 personas, mientras que una persona simulada solo puede existir para las 80 que aceptaron entrevista.

Dos decisiones de diseño siguen la evidencia:
- **El mensaje final lo escribe el usuario.** Claude razona a quién pedir, qué pedir y qué ofrecer a cambio, porque la autoría de IA percibida o declarada resta confianza ([Schilke & Reimann](https://news.arizona.edu/news/disclosing-ai-use-can-backfire-research-shows)).
- **La nota la calcula el código** a partir de criterios booleanos que Claude extrae y cita: "el código decide, el modelo razona". Así la demo es reproducible.

Lo que queda fuera:
- **El ensayo con persona simulada.** Solo se usa como fallback con receptores que dieron consentimiento: R128 con su gemelo R137, que tiene `p19 = "Sí"` y cuyo P25 dice "Si es alguien del rubro o otro que llegó de afuera, le doy bola sí o sí".
- **Los lazos dormidos.** Se quedan como una frase del pitch (0 de 143), no como función.
- **La versión para reclutadores.** Aparece solo en la diapositiva de negocio.

### Nombre

**Padrino**, con el lema "un padrino para quien no lo tiene". La palabra sale de los propios datos:
- R184: "En España sin padrino no entras".
- R057, la medical manager que contrata en el mundo de R051: "sé lo que es no tener padrino".

Riesgo del nombre: "padrino" suena a enchufe, justo lo contrario de una red basada en el mérito. El pitch lo convierte en tesis: el talento está en todas partes y el padrino no, y Padrino se lo da a quien no lo tenía, en línea con la frase de Nova "talent is everywhere, opportunity is not" ([Nova](https://www.novatalent.com/team)). Si el equipo prefiere evitar el doble sentido, la alternativa limpia es **Salto**.

### Guion de demo de 5 minutos (la prueba de aceptación)

| # | Tiempo | Lo que ve el público | Filas del dataset y llamadas | Estado |
|---|---|---|---|---|
| 1 | 0:00–0:20 | Frase ancla: "Padrino encuentra a quien ya dio tu salto y te ayuda a pedirle 20 minutos de forma que te conteste". En pantalla, la fila de R051: "unos 15 mensajes en LinkedIn a medical advisors, me contestaron 2… el otro me intentó vender un máster de 9.000 euros". | R051 `p13_que_has_probado`, `p17_herramienta_ideal` | Por construir |
| 2 | 0:20–0:50 | Claude lee a R051 y formaliza el salto: "Médico de familia en primaria, formado fuera → MSL / medical advisor en farma". El panel de traza lista las filas leídas. Farmavía (E019): R056, MSL en activo, y R057, visitadora médica allí entre 2001 y 2007 y hoy contratando. Curtasa (E232): R075, que trabajó allí. **"Ningún camino a 2 saltos. Gemelos entre los 200: 0."** | R051, R056, R057, R075; `kit.py paths R051` | La lógica ya existe en `scripts/kit.py` |
| 3 | 0:50–1:50 | Nova Recruiter: se muestra la búsqueda guardada (PAST médico de familia + CURRENT Medical Science Liaison, España) con su `searchId`. El verificador de Claude recorre las experiencias del top 10, **descarta en pantalla** a quien no tuvo ambos roles en ese orden y ordena por cercanía. El shortlist aparece **dentro de la interfaz de Nova** con la puntuación y el razonamiento de Claude. | `search_execute` (en caché), `profile_details`, `shortlist_create`, `shortlist_add_profiles` | Probar PAST+CURRENT el sábado a las 09:00 |
| 4 | 1:50–2:50 | R051 escribe su petición a R056 con sus palabras: un borrador realista y genérico. El portero de R056 la evalúa con criterios extraídos de su P25, cada uno con su cita: "pregunta concreta", "no es 'ayúdame a entrar en farma'", "algo en común (máster o congreso)". **Puntúa bajo y señala la línea.** Claude sugiere una petición pequeña y algo que dar a cambio: R051 mentoriza sobre homologar el título (`p22_tema_mentoria`). R051 reescribe y la nota sube en directo. | R056 `p25_que_te_hace_contestar`; R051 `p22_tema_mentoria`; señales de `p21_detalle` | Por construir; es el núcleo |
| 5 | 2:50–3:30 | Doble opt-in: una tarjeta "por qué vosotros dos" con fuentes (fila, `empresa_id`, perfil de Nova). Para R056, "Aceptar / Ahora no": nadie ve un no. Para el gemelo de Nova, el razonamiento queda guardado como nota del perfil. **Nada se envía**: `campaign_launch` no se llama nunca. | `profile_note_create` (W) | Por construir |
| 6 | 3:30–4:20 | Diapositiva de negocio (abajo). | | Por construir |
| 7 | 4:20–5:00 | El número y el cierre: "77 de 191 tienen a alguien dentro y ningún camino. R051 era uno. Ahora tiene padrino." Cita final de R057: "sé lo que es no tener padrino". | `kit.py stats` | Verificado |

Para las preguntas, llevad preparado el número de evaluación: **acuerdo del verificador de gemelos con las etiquetas a mano** de `twins.py`, que tiene 14 gemelos claros, 10 parciales y los falsos positivos rechazados. Es una evaluación real que se puede escribir el sábado. **No pongáis cifra hasta haberla ejecutado.**

Para la sugerencia de product.md de "entrevistar a tres personas del segmento" esta noche, usad candidatos con `p19 = "Sí"` que cambian de carrera: R051, R021 y R126.

### El número que se enseña

**77 de 191.** De las 191 personas que nombran empresas objetivo, 77 tienen a alguien que trabaja o trabajó allí entre los 200 y ningún camino de dos saltos para llegar. Otras 35 no tienen a nadie dentro en el dataset. En total, **112 de 191 no llegan con su propia red** a la puerta que quieren (recalculado con `python3 scripts/kit.py stats` el 12 dic). R051 es uno de los 77, así que el número y el protagonista cuentan la misma historia.

Decidlo con la advertencia de rigor: son datos simulados sobre trayectorias reales, y el jurado escribió el dataset.

### La diapositiva de negocio

**Quién paga.** Primero Nova, después los reclutadores de Nova Recruiter. El cobro directo al usuario es secundario. La evidencia de las startups es clara: los emparejadores gratuitos de consumo (Lunchclub, Shapr, Bumble Bizz) se estancaron o cerraron, y sobreviven quienes cobran al lado con intención comercial o se apoyan en una comunidad cerrada (startups (notas: `ai_networking_startups.md`)).

**Por qué a Nova.** Padrino ataca dos problemas que ellos mismos han publicado:
- **Liquidez**, en sus dos líneas de ingresos: una membresía de 79 € y Recruiter, con Starter a 49 €/mes y Growth a 199 €/mes en créditos por uso.
- **Spam de juniors a seniors**: hoy lo contienen con un tope fijo de 5 conexiones al mes. Padrino lo convierte en **un filtro de calidad**: puedes pedir si tu petición pasa las reglas del receptor.

**Lógica de precio (hipótesis):**
- Incluido en la membresía para miembros.
- En Recruiter, créditos por intro aceptada, en la línea de los "Qualified Meetings" de Boardy y del pago por contratación de Jack & Jill.
- Pago directo del usuario como opción marginal: 81 de 200 pagarían ellos mismos, pero 40 de esos 81 solo hasta 10 €/mes, 100 de 200 no pagarían y los 7 desempleados tampoco.

**Por qué ahora, en tres motores:**
1. La avalancha de IA. 91 de 200 reciben a menudo o casi siempre mensajes que parecen de IA. Los lectores no distinguen un texto escrito por IA mejor que al azar ([Jakesch et al., PNAS](https://pmc.ncbi.nlm.nih.gov/articles/PMC10089155)), pero castigan la sospecha. Lo único escaso es la relevancia para *ese* receptor.
2. Búsqueda temporal sobre 800M de perfiles accesible para un agente vía MCP, y modelos capaces de leer y verificar una carrera.
3. Desde el 2 de agosto de 2026, la IA de selección es de alto riesgo bajo la Ley de IA de la UE, lo que premia el outreach explicable y aprobado por un humano ([novarecruiter.ai](https://www.novarecruiter.ai/blog/ai-recruiting-software-in-2026-what-it-actually-does-and-what-it-doesnt/)).

### Sábado: qué construir y qué cortar

| Bloque | Construir (hito) | Cortar explícitamente |
|---|---|---|
| Pista A: datos + Claude | Formalizador del salto. Buscador de insiders y gemelos internos (reutilizar `kit.py` y `twins.py`). Extracción de rúbricas de P25 para los 200, **precalculada y en caché**. Nota calculada en código a partir de criterios citados. Evaluación del verificador contra las etiquetas de `twins.py`. Núcleo con filas reales antes de las 13:30. | Persona simulada del receptor (salvo el fallback con R128/R137). Motor de lazos dormidos. Voz. |
| Pista B: Nova + interfaz | 09:00: probar PAST+CURRENT y `taxonomy_get experience/roles`. Precalcular búsquedas y el `profile_details` del top 10 para R051, R054 (enfermera → salud digital) y R128, guardados en JSON. Escribir el shortlist con razonamiento. Una sola página con panel de traza y tarjeta de doble opt-in. Demo completa antes de las 22:00. | Campañas, `campaign_launch`, `contact_reveal`, cualquier envío. Cuentas o login. Lado del reclutador. WhatsApp o móvil. Integración con Gravity. |
| Domingo | Congelar funciones a las 12:00. Vídeo de respaldo antes de las 13:30. Ensayar tres veces con cronómetro. Preparar las respuestas a "qué se rompe primero", "quién paga" y "qué construisteis aquí y qué os dio Nova". | Todo lo que no esté en el guion. |

### Riesgos de la demo y fallbacks

| Riesgo | Fallback |
|---|---|
| `search_execute` bloquea 70–100 s | Precalcular las búsquedas el sábado, guardar resultados y `profile_details` en disco y reproducirlos. En escena se enseña el `searchId` real y el shortlist real dentro de Nova. |
| El MCP solo acepta el token OAuth del "Allow"; `NOVA_API_KEY` da 401 | El backend no llama a Nova en vivo. Se precalcula con el conector desde Claude Code. Opcionalmente, una única llamada en vivo desde Claude con el conector. |
| PAST+CURRENT no exige ambos roles ni su orden | Buscar CURRENT "Medical Science Liaison" con palabras clave como "medicina familiar" o "atención primaria", y dejar el orden al verificador de Claude. En escena se convierte en el momento "lo descartó". |
| Títulos en español que no casan con la taxonomía | Usar los valores que devuelva `taxonomy_get` y los equivalentes en inglés (General practitioner). |
| `shortlist_add_profiles` arranca campañas que leen ese shortlist | Shortlist nuevo sin campaña asociada. Nunca crear ni lanzar campañas. |
| Consentimiento del receptor | Ninguna persona simulada de quien tenga `p19 = "No"`. El portero solo aplica reglas declaradas y lo dice en pantalla. |
| Latencia de la API de Claude o Wi-Fi | Respuestas en caché para el protagonista con un interruptor "en vivo", y la red del móvil como respaldo. Protagonista de reserva sin Nova: R128 → R137. |
| Lectura como "IA que te escribe mensajes" | El usuario escribe. El portero solo puntúa y señala. Hay que decirlo en voz alta. |
| Cifras de temas de una sola persona codificando | En diapositivas solo cifras de `kit.py` y del análisis en código. Los "≈" se quedan en las notas. |

## Munición para el pitch: ocho hallazgos que el jurado puede comprobar

| # | Hallazgo | Fuente |
|---|---|---|
| 1 | Un experimento aleatorizado en LinkedIn con **más de 20M de personas** durante 5 años (600.000 empleos nuevos) encontró que los lazos **moderadamente débiles** son los que más movilidad laboral generan. | [Rajkumar et al., *Science* 2022](https://ide.mit.edu/wp-content/uploads/2022/09/abl4476.pdf?x19295) |
| 2 | Quien pide ayuda **subestima hasta en un 50%** la probabilidad de que le digan que sí. | [Flynn & Lake 2008, PubMed](https://pubmed.ncbi.nlm.nih.gov/18605856/) |
| 3 | Los lazos dormidos (3 años o más sin contacto) dan consejo **igual de útil y a menudo más**, y más novedoso (224 ejecutivos). | [Levin, Walter & Murnighan, MIT SMR](https://sloanreview.mit.edu/?p=8553) |
| 4 | La sinceridad percibida cae del **83% al 40–52%** cuando el mensaje está muy asistido por IA (1.100 profesionales). Y nadie distingue un texto de IA mejor que al azar (4.600 participantes). | [Cardon & Coman 2025](https://news.ufl.edu/2025/08/writing-ai-work/); [Jakesch et al., PNAS 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10089155) |
| 5 | **77 de 191** tienen a alguien dentro de su empresa objetivo y ningún camino a dos saltos; 112 de 191 no llegan con su propia red. | `python3 scripts/kit.py stats`, recalculado el 12 dic |
| 6 | **0 de los 143** lazos sin contacto desde hace más de un año conservan confianza "Sí" para pedir ayuda. | Recalculado sobre `relaciones.json` el 12 dic |
| 7 | **91 de 200** reciben a menudo o casi siempre mensajes que parecen de IA, y en el recuento a mano casi todos vienen de vendedores y reclutadores, no de colegas pidiendo consejo. | `kit.py stats`; dataset_hooks (notas: `dataset_hooks.md`) |
| 8 | En palabras de Nova, su Recruiter "does not build the relationship", y su código pide declarar el motivo de cada petición de conexión. | [novarecruiter.ai](https://www.novarecruiter.ai/blog/ai-recruiting-software-in-2026-what-it-actually-does-and-what-it-doesnt/); [Nova](https://www.novatalent.com/team) |

La cifra de respuesta de los mensajes en frío de P13 (≈67 de ≈495 en 27 personas, unas 13,5%) es útil para hablar, pero mezcla canales y rangos autodeclarados. Lo mismo vale para el ≈143 de 200 que en P25 nombra una condición relacional, que viene de una sola persona codificando. Usadlas de palabra, no en una diapositiva.

## Conclusión

Esta investigación cambia la pregunta. Ya no es "¿a quién conoces?", que en 2026 está resuelto y comercializado, sino "¿te contestaría esta persona, y por qué?". El dataset de Nova es raro precisamente porque responde a esa segunda pregunta persona a persona: cada uno de los 200 dejó escrita su regla de respuesta. Un producto que la trata como el estándar contra el que se verifica cada petición tiene la profundidad que premian los hackathons de Claude, y usa los datos de un modo que el jurado reconocerá como suyo.

La consecuencia para el equipo es concreta. El riesgo técnico está en una sola llamada sin probar, la búsqueda PAST+CURRENT de Nova, y se resuelve el sábado a las 09:00 con un fallback ya diseñado. El riesgo de pitch está en parecer "IA que escribe mensajes", y se neutraliza mostrando que aquí la IA puntúa y el humano escribe. Si ambos se gestionan, Padrino es la única de las siete candidatas que da a Nova un argumento de negocio propio: cambiar su tope de cinco conexiones por un filtro de calidad. Y ese es el tipo de frase que un jurado repite a otro una hora después.
