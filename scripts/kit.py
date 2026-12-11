#!/usr/bin/env python3
"""Query helper for the hackathon dataset. Standard library only.

    python3 scripts/kit.py stats            # headline numbers cited in docs/insights.md
    python3 scripts/kit.py person R129      # survey row + work history + relations for one person
    python3 scripts/kit.py paths R007       # warm paths to insiders at the person's P26 target companies
    python3 scripts/kit.py interview R129   # interview prompt with the person's row filled in

The same functions can be imported: `from scripts.kit import load, paths_for`.
"""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

KIT = Path(__file__).resolve().parent.parent / "kit_hackathon_networking"
TABLES = ("respuestas", "historial_laboral", "empresas", "relaciones", "cuestionario")


def load():
    """Return the five tables as lists of dicts, keyed by table name."""
    return {t: json.loads((KIT / "json" / f"{t}.json").read_text(encoding="utf-8-sig")) for t in TABLES}


def multi(value):
    """Split a multiple-choice cell ("a; b; c") into a list."""
    return [x.strip() for x in str(value or "").split(";") if x.strip()]


def target_ids(row):
    """Company ids (E###) a person listed in P26."""
    return re.findall(r"E\d{3}", str(row.get("p26_empresas_objetivo") or ""))


def index(db):
    people = {r["id"]: r for r in db["respuestas"]}
    companies = {e["empresa_id"]: e for e in db["empresas"]}
    history = defaultdict(list)
    for h in db["historial_laboral"]:
        history[h["persona_id"]].append(h)
    edges = defaultdict(dict)  # relations are undirected
    for rel in db["relaciones"]:
        edges[rel["persona_a"]][rel["persona_b"]] = rel
        edges[rel["persona_b"]][rel["persona_a"]] = rel
    staff = defaultdict(dict)  # empresa_id -> {persona_id: history row}, latest stage wins
    for h in sorted(db["historial_laboral"], key=lambda h: h["orden"]):
        if h.get("empresa_id"):
            staff[h["empresa_id"]][h["persona_id"]] = h
    return people, companies, history, edges, staff


def label(people, pid):
    p = people[pid]
    return f"{pid} {p['nombre_ficticio']} ({p['rol_actual']}, {p['ciudad']})"


def edge_text(rel):
    return (f"{rel['tipo_relacion']}; cercanía {rel['cercania']}; "
            f"pediría ayuda: {rel['confianza_para_pedir_ayuda']}; último contacto: {rel['ultimo_contacto']}")


def paths_for(pid, idx):
    """For each P26 target company: insiders among the 200 and how `pid` can reach them (0, 1 or 2 hops)."""
    people, companies, _, edges, staff = idx
    out = []
    for cid in target_ids(people[pid]):
        insiders = []
        for other, stage in staff.get(cid, {}).items():
            if other == pid:
                continue
            direct = edges[pid].get(other)
            via = [m for m in edges[pid] if other in edges[m]] if not direct else []
            insiders.append({"id": other, "stage": stage, "direct": direct, "via": via})
        out.append({"company": companies.get(cid, {"empresa_id": cid, "nombre": "?"}), "insiders": insiders})
    return out


def cmd_person(pid, idx):
    people, _, history, edges, _ = idx
    print("# Fila de la encuesta")
    for k, v in people[pid].items():
        print(f"{k}: {v}")
    print("\n# Historial laboral")
    for h in sorted(history[pid], key=lambda h: h["orden"]):
        print(f"{h['inicio']}–{h['fin'] or 'hoy'} · {h['puesto']} · {h['empresa']} ({h['empresa_id'] or 'por cuenta propia'}) · {h['ciudad']}")
    print(f"\n# Relaciones ({len(edges[pid])})")
    for other, rel in edges[pid].items():
        print(f"{label(people, other)} — {edge_text(rel)}")


def cmd_paths(pid, idx):
    people = idx[0]
    print(f"Warm paths for {label(people, pid)}")
    for item in paths_for(pid, idx):
        c = item["company"]
        print(f"\n## {c['nombre']} ({c['empresa_id']}) — {len(item['insiders'])} insider(s) among the 200")
        for ins in item["insiders"]:
            when = "current" if ins["stage"]["actual"] == "Sí" else f"until {ins['stage']['fin']}"
            print(f"- {label(people, ins['id'])} · {ins['stage']['puesto']} ({when})")
            if ins["direct"]:
                print(f"    direct contact — {edge_text(ins['direct'])}")
            for m in ins["via"]:
                print(f"    via {label(people, m)}")
            if not ins["direct"] and not ins["via"]:
                print("    no path within 2 hops")


def cmd_interview(pid, idx):
    people = idx[0]
    if people[pid]["p19_acepta_entrevista"] != "Sí":
        print(f"Note: {pid} answered P19 = No (did not accept an interview).\n", file=sys.stderr)
    prompt = (KIT / "prompt_entrevista.txt").read_text(encoding="utf-8")
    row = "\n".join(f"{k}: {v}" for k, v in people[pid].items())
    print(prompt.replace("[pega aquí la fila completa, con los nombres de las columnas]", row))


def cmd_stats(db, idx):
    people, _, _, edges, staff = idx
    rows = db["respuestas"]
    n = len(rows)
    print(f"rows: respuestas={n} historial={len(db['historial_laboral'])} empresas={len(db['empresas'])} relaciones={len(db['relaciones'])}")

    def count(col, split=False):
        c = Counter()
        for r in rows:
            for v in (multi(r[col]) if split else [r[col]]):
                c[v] += 1
        return c

    for title, col, split in [
        ("P1 situación laboral", "p01_situacion_laboral", False),
        ("P10 objetivos (hasta 3)", "p10_objetivos", True),
        ("P5 canales usados", "p05_canales", True),
        ("P6 canal más útil", "p06_canal_mas_util", False),
        ("P14 satisfacción con su red (1-5)", "p14_satisfaccion_red", False),
        ("P15 comodidad haciendo networking (1-5)", "p15_comodidad_networking", False),
        ("P18 pagaría", "p18_pagaria", False),
        ("P19 acepta entrevista", "p19_acepta_entrevista", False),
        ("P20 usa IA", "p20_usa_ia", False),
        ("P21 recibe mensajes de IA", "p21_mensajes_ia", False),
        ("P22 puede ayudar en", "p22_puede_ayudar", True),
        ("P23 contratando", "p23_contratando", False),
        ("P24 mensajes de desconocidos al mes", "p24_mensajes_mes", False),
    ]:
        print(f"\n{title}")
        for value, k in count(col, split).most_common():
            print(f"  {k:3d} of {n}  {value}")

    rels = db["relaciones"]
    print(f"\nRelaciones ({len(rels)} edges, undirected)")
    for col in ("tipo_relacion", "cercania", "confianza_para_pedir_ayuda", "ultimo_contacto"):
        print(f"  {col}: " + ", ".join(f"{v} {k}" for v, k in Counter(r[col] for r in rels).most_common()))
    degrees = [len(edges[p]) for p in people]
    print(f"  people with no relation: {degrees.count(0)}; with exactly 1: {degrees.count(1)}; mean degree {sum(degrees) / n:.2f}")

    with_targets = has_insider = direct = two_hop = 0
    for pid in people:
        found = paths_for(pid, idx)
        if not found:
            continue
        with_targets += 1
        insiders = [i for item in found for i in item["insiders"]]
        has_insider += bool(insiders)
        if any(i["direct"] for i in insiders):
            direct += 1
        elif any(i["via"] for i in insiders):
            two_hop += 1
    print("\nP26 target companies vs. the network")
    print(f"  {with_targets} of {n} name at least one target company")
    print(f"  {has_insider} of {with_targets} have an insider (past or present employee) among the 200")
    print(f"  {direct} of {with_targets} already know an insider directly")
    print(f"  {two_hop} of {with_targets} more can reach one through a single mutual contact")
    print(f"  {has_insider - direct - two_hop} of {with_targets} have an insider in the dataset but no path within 2 hops")


def main(argv):
    if len(argv) < 2 or argv[1] not in ("stats", "person", "paths", "interview"):
        print(__doc__)
        return 2
    db = load()
    idx = index(db)
    if argv[1] == "stats":
        cmd_stats(db, idx)
        return 0
    if len(argv) < 3 or argv[2] not in idx[0]:
        print("Give a person id between R001 and R200.", file=sys.stderr)
        return 2
    {"person": cmd_person, "paths": cmd_paths, "interview": cmd_interview}[argv[1]](argv[2], idx)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
