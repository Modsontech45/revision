#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import sys; sys.stdout.reconfigure(encoding="utf-8", errors="replace")
"""
extract_qcm.py  —  Comprehensive QCM extractor for Revision IPNET
Handles 3 HTML formats + 2 DOCX formats; outputs public/data/ues.json

HTML Format 1  (const QUIZ = {..., questions:[{q,o,e}]})     → correct = options[0]
HTML Format 2  (const DATA = [{title, questions:[{n,q,o,a:"A",e}]}])  → a = letter
HTML Format 3  (const Q / BANK = [{w|t, q, o, a:0, e}])     → a = numeric index
DOCX Format A  revision_CSC_381  → "Réponse correcte : X"
DOCX Format B  QCM_Module2_Corrige → "Réponse(s) : X"
DOCX Format C  REVISION CSC 384   → no answer key (bonne_reponse = None → skipped)
"""

import json, re, os, sys, pathlib, unicodedata
from datetime import datetime

def _slugify(text):
    """'Séance 01' → 'seance_01', 'Module 3 — Menaces' → 'module_3_menaces'"""
    text = unicodedata.normalize("NFD", str(text))
    text = "".join(c for c in text if unicodedata.category(c) != "Mn")  # strip accents
    text = text.lower()
    text = re.sub(r"[^a-z0-9]+", "_", text)
    return text.strip("_")

# ─── UE configuration ───────────────────────────────────────────────────────
UES = {
    "CSC300":  {"nom": "Structure des Données avec Java",           "couleur": "#3b82f6", "icone": "💻",
                "dossier": r"C:\School\CSC 300 - Structure des Donnees avec Java I"},
    "CSC381":  {"nom": "Introduction au Traitement d'Image",        "couleur": "#a855f7", "icone": "🖼️",
                "dossier": r"C:\School\CSC 381 - Introduction to Digital Image Processing"},
    "CSC384":  {"nom": "Éthique en Intelligence Artificielle",      "couleur": "#ec4899", "icone": "🧠",
                "dossier": r"C:\School\CSC 384 - Ethics in Artificial Intelligence"},
    "CSC397":  {"nom": "Sujets en Informatique",                   "couleur": "#f59e0b", "icone": "🎓",
                "dossier": r"C:\School\CSC 397 - Topics in Computer Science"},
    "CSEC340": {"nom": "Introduction à la Sécurité Informatique",   "couleur": "#ef4444", "icone": "🛡️",
                "dossier": r"C:\School\CSEC 340 - Introduction a la Securite Informatique"},
    "DSC423":  {"nom": "Analyse des Données et Régression",         "couleur": "#10b981", "icone": "📊",
                "dossier": r"C:\School\DSC 423 - Analyse des donnees et regression"},
    "IT231":   {"nom": "Développement Web I",                      "couleur": "#06b6d4", "icone": "🌐",
                "dossier": r"C:\School\IT 231 - Developpement Web I"},
    "NET365":  {"nom": "Technologies Réseaux TCP/IP",              "couleur": "#8b5cf6", "icone": "🔌",
                "dossier": r"C:\School\NET 365 - Technologies d'Interconnexion Reseaux (TCP-IP)"},
}

_id_counter = [0]

def _next_id():
    _id_counter[0] += 1
    return f"q{_id_counter[0]:05d}"

def _diff(idx, total):
    p = idx / max(total - 1, 1)
    return "Facile" if p < 0.4 else "Intermédiaire" if p < 0.75 else "Avancé"

def _pad4(opts):
    opts = list(opts)
    while len(opts) < 4:
        opts.append("")
    return opts[:4]

# ─── HTML Format 1: const QUIZ = {...} ──────────────────────────────────────
def extract_f1(path, ue_id, lecon_label):
    text = open(path, encoding="utf-8", errors="replace").read()
    m = re.search(r'const QUIZ\s*=\s*(\{[\s\S]*?\})\s*;', text)
    if not m:
        return []
    try:
        raw = json.loads(m.group(1))
    except Exception:
        return []
    qs = raw.get("questions", [])
    out = []
    for i, q in enumerate(qs):
        opts = q.get("o", q.get("options", []))
        out.append({
            "id": _next_id(),
            "ue": ue_id,
            "lecon": lecon_label,
            "question": q.get("q", q.get("question", "")),
            "options": _pad4(opts),
            "bonne_reponse": 0,
            "explication": q.get("e", q.get("explication", "")),
            "difficulte": _diff(i, len(qs)),
            "source": f"HTML:{pathlib.Path(path).name}",
            "reponse_verifiee": True,
        })
    return out

# ─── HTML Format 2: const DATA = [{title, questions:[{n,q,o,a:"A",e}]}] ────
def extract_f2(path, ue_id):
    text = open(path, encoding="utf-8", errors="replace").read()
    m = re.search(r'const DATA\s*=\s*(\[[\s\S]*?\])\s*;', text)
    if not m:
        return []
    try:
        data = json.loads(m.group(1))
    except Exception:
        return []
    out = []
    for module in data:
        lecon = module.get("title", module.get("short", "Module"))
        qs = module.get("questions", [])
        for i, q in enumerate(qs):
            opts_raw = q.get("o", [])
            a = q.get("a", "A")
            # Convert letter to index (0-based). With 5 options keep only first 4.
            a_idx = (ord(str(a).upper()[0]) - ord("A")) if a else 0
            # Trim to 4 options; if answer index ≥ 4 it falls outside → keep as-is but cap
            opts = _pad4(opts_raw[:4])
            if a_idx >= 4:
                a_idx = min(a_idx, len(opts_raw) - 1)
                opts = _pad4(opts_raw)  # keep all 5 as 4 by trimming last
                a_idx = min(a_idx, 3)
            out.append({
                "id": _next_id(),
                "ue": ue_id,
                "lecon": lecon,
                "question": q.get("q", ""),
                "options": opts,
                "bonne_reponse": a_idx,
                "explication": q.get("e", ""),
                "difficulte": _diff(i, len(qs)),
                "source": f"HTML:{pathlib.Path(path).name}",
                "reponse_verifiee": True,
            })
    return out

# ─── HTML Format 3: const Q / BANK = [{w|t, q, o, a:NUM, e}] ───────────────
def _js_to_json(text):
    """Convert loose JS object notation to strict JSON."""
    # Remove block comments
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.DOTALL)
    # Remove line comments
    text = re.sub(r"//[^\n]*", "", text)
    # Quote unquoted object keys  ({key: → {"key":)
    text = re.sub(r"(?<=[{,])\s*([A-Za-z_]\w*)\s*:", r'"\1":', text)
    # Remove trailing commas before } or ]
    text = re.sub(r",\s*([}\]])", r"\1", text)
    return text

def _extract_js_objects(array_text):
    """Extract individual {…} objects from a JS array using brace-depth tracking.
    Returns a list of raw string blobs, one per top-level object."""
    objects = []
    depth, start, in_str, i = 0, None, False, 0
    while i < len(array_text):
        c = array_text[i]
        if c == '"' and (i == 0 or array_text[i - 1] != "\\"):
            in_str = not in_str
        if not in_str:
            if c == "{":
                if depth == 0:
                    start = i
                depth += 1
            elif c == "}":
                depth -= 1
                if depth == 0 and start is not None:
                    objects.append(array_text[start : i + 1])
                    start = None
        i += 1
    return objects

def _extract_js_field_str(blob, key):
    """Extract a string field value from a JS object blob. Handles newlines in values."""
    # Match key: "value" (value may span lines)
    m = re.search(rf'"{key}"\s*:\s*"', blob)
    if not m:
        return ""
    start = m.end()
    result, i = [], start
    while i < len(blob):
        c = blob[i]
        if c == "\\" and i + 1 < len(blob):
            result.append(c)
            result.append(blob[i + 1])
            i += 2
            continue
        if c == '"':
            break
        result.append(c if c not in "\n\r\t" else " ")
        i += 1
    return "".join(result).strip()

def _extract_js_field_num(blob, key):
    """Extract a numeric field value (quoted or unquoted key)."""
    m = re.search(rf'[,{{]\s*"?{re.escape(key)}"?\s*:\s*(\d+)', blob)
    return int(m.group(1)) if m else 0

def _extract_js_field_arr(blob, key):
    """Extract a string-array field value (the o:[...] options list)."""
    m = re.search(rf'"{key}"\s*:\s*\[', blob)
    if not m:
        return []
    start = m.end()
    items, current, depth_b, in_s, i = [], [], 0, False, start
    while i < len(blob):
        c = blob[i]
        if c == '"' and (i == 0 or blob[i - 1] != "\\"):
            if not in_s:
                in_s = True
                current = []
            else:
                in_s = False
                items.append("".join(current).strip())
                current = []
        elif in_s:
            current.append(c if c not in "\n\r\t" else " ")
        elif c == "[":
            depth_b += 1
        elif c == "]":
            if depth_b == 0:
                break
            depth_b -= 1
        i += 1
    return items

def extract_f3(path, ue_id, var_name="Q", lecon_field="w", lecon_map=None):
    text = open(path, encoding="utf-8", errors="replace").read()
    m = re.search(rf"const {var_name}\s*=\s*(\[[\s\S]*?\])\s*;", text)
    if not m:
        return []
    array_text = m.group(1)
    # Try strict JSON first (works for DSC423 BANK)
    try:
        qs_raw = json.loads(_js_to_json(array_text))
        qs = [
            {
                "q": q.get("q", ""),
                "o": q.get("o", []),
                "a": q.get("a", 0),
                "e": q.get("e", ""),
                lecon_field: q.get(lecon_field, ""),
            }
            for q in qs_raw
        ]
    except Exception:
        # Fallback: brace-depth object extraction (handles literal newlines in strings)
        blobs = _extract_js_objects(array_text)
        qs = []
        for blob in blobs:
            qs.append({
                "q": _extract_js_field_str(blob, "q"),
                "o": _extract_js_field_arr(blob, "o"),
                "a": _extract_js_field_num(blob, "a"),
                "e": _extract_js_field_str(blob, "e"),
                lecon_field: _extract_js_field_num(blob, lecon_field),
            })
    out = []
    for i, q in enumerate(qs):
        opts = q.get("o", [])
        a = q.get("a", 0)
        if isinstance(a, str):
            a = ord(a.upper()[0]) - ord("A") if a else 0
        a = int(a)
        lecon_key = q.get(lecon_field, "")
        lecon_label = (lecon_map or {}).get(lecon_key, str(lecon_key))
        out.append({
            "id": _next_id(),
            "ue": ue_id,
            "lecon": lecon_label,
            "question": q.get("q", ""),
            "options": _pad4(opts),
            "bonne_reponse": a,
            "explication": q.get("e", ""),
            "difficulte": _diff(i, len(qs)),
            "source": f"HTML:{pathlib.Path(path).name}",
            "reponse_verifiee": True,
        })
    return out

# ─── DOCX Format A: revision_CSC_381 ────────────────────────────────────────
def extract_docx_csc381(path, ue_id):
    import docx as _docx
    doc = _docx.Document(path)
    paras = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    questions, cur, opts = [], {}, []
    for p in paras:
        mq = re.match(r"^(\d{2,3})\.\s+(.+)$", p)
        if mq:
            if cur and opts:
                cur["options"] = _pad4(opts)
                questions.append(cur)
            cur = {"question": mq.group(2), "bonne_reponse": 0, "explication": ""}
            opts = []
            continue
        mo = re.match(r"^([A-E])\.\s+(.+)$", p)
        if mo:
            opts.append(mo.group(2))
            continue
        ma = re.match(r"^Réponse correcte\s*:\s*([A-E])\.?\s*(.*)", p, re.IGNORECASE)
        if ma and cur:
            cur["bonne_reponse"] = ord(ma.group(1).upper()) - ord("A")
            continue
        me = re.match(r"^Explication\s*:\s*(.+)", p, re.IGNORECASE)
        if me and cur:
            cur["explication"] = me.group(1)
    if cur and opts:
        cur["options"] = _pad4(opts)
        questions.append(cur)
    return [
        {
            "id": _next_id(), "ue": ue_id, "lecon": "Révision — CSC381",
            "question": q["question"], "options": q.get("options", _pad4([])),
            "bonne_reponse": q.get("bonne_reponse", 0),
            "explication": q.get("explication", ""),
            "difficulte": _diff(i, len(questions)),
            "source": f"DOCX:{pathlib.Path(path).name}", "reponse_verifiee": True,
        }
        for i, q in enumerate(questions)
    ]

# ─── DOCX Format B: QCM_Module2_Corrige ─────────────────────────────────────
def extract_docx_module2(path, ue_id):
    import docx as _docx
    doc = _docx.Document(path)
    paras = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    questions, cur, opts = [], {}, []
    for p in paras:
        mq = re.match(r"^(\d{1,3})\.\s+(.+)$", p)
        if mq and not re.match(r"^[A-E]\.", p):
            if cur and opts:
                cur["options"] = _pad4(opts)
                questions.append(cur)
            cur = {"question": mq.group(2), "bonne_reponse": 0, "explication": ""}
            opts = []
            continue
        mo = re.match(r"^([A-E])\.\s+(.+)$", p)
        if mo:
            opts.append(mo.group(2))
            continue
        ma = re.match(r"^Réponse[s]?\(?s?\)?\s*:\s*([A-E,\s]+)", p, re.IGNORECASE)
        if ma and cur:
            letter = ma.group(1).strip().split(",")[0].strip()
            if letter and re.match(r"^[A-E]$", letter, re.IGNORECASE):
                cur["bonne_reponse"] = ord(letter.upper()) - ord("A")
    if cur and opts:
        cur["options"] = _pad4(opts)
        questions.append(cur)
    return [
        {
            "id": _next_id(), "ue": ue_id,
            "lecon": "Module 2 — Évaluation des vulnérabilités",
            "question": q["question"], "options": q.get("options", _pad4([])),
            "bonne_reponse": q.get("bonne_reponse", 0),
            "explication": q.get("explication", ""),
            "difficulte": _diff(i, len(questions)),
            "source": f"DOCX:{pathlib.Path(path).name}", "reponse_verifiee": True,
        }
        for i, q in enumerate(questions)
    ]

# ─── DOCX Format C: REVISION CSC 384 (no answer key) ───────────────────────
def extract_docx_csc384(path, ue_id):
    import docx as _docx
    doc = _docx.Document(path)
    paras = [p.text.strip() for p in doc.paragraphs if p.text.strip()]
    questions, cur, week = [], None, "Semaine 1"
    for p in paras:
        mw = re.match(r"(?:SEMAINE|Semaine)\s+(\d+)", p, re.IGNORECASE)
        if mw:
            week = f"Semaine {mw.group(1)}"
            continue
        mq = re.match(r"^Q(\d+)\.\s+(.+)$", p)
        if mq:
            if cur:
                questions.append(cur)
            cur = {"question": mq.group(2), "lecon": week, "options": []}
            continue
        # Options come as a single paragraph with \n separating A. B. C. D.
        if cur is not None and re.match(r"^A\.", p):
            opts = []
            for line in p.split("\n"):
                mo = re.match(r"^([A-D])\.\s+(.+)", line.strip())
                if mo:
                    opts.append(mo.group(2).strip())
            cur["options"] = opts
    if cur:
        questions.append(cur)
    out = []
    for i, q in enumerate(questions):
        opts = _pad4(q.get("options", []))
        if not any(opts):
            continue
        out.append({
            "id": _next_id(), "ue": ue_id, "lecon": q.get("lecon", "CSC384"),
            "question": q["question"], "options": opts,
            "bonne_reponse": None,
            "explication": "",
            "difficulte": _diff(i, len(questions)),
            "source": f"DOCX:{pathlib.Path(path).name}", "reponse_verifiee": False,
        })
    return out

# ─── Main extraction ─────────────────────────────────────────────────────────
def run():
    all_questions = []
    skipped_files = []

    # ── Format 1: const QUIZ files (rglob QCM_*.html), sessions 1–5 only ──
    for ue_id, cfg in UES.items():
        folder = pathlib.Path(cfg["dossier"])
        if not folder.exists():
            continue
        for f in sorted(folder.rglob("QCM_*.html")):
            text = f.read_text(encoding="utf-8", errors="replace")
            if "const QUIZ" not in text:
                continue
            # Derive session number; skip sessions > 5
            m = re.search(r"_S(\d+)", f.stem, re.IGNORECASE)
            if m:
                session_num = int(m.group(1))
                if session_num > 5:
                    print(f"  -- skip S{session_num:02d}  {f.name}")
                    continue
                lecon = f"Séance {session_num:02d}"
            else:
                lecon = f.stem
            qs = extract_f1(str(f), ue_id, lecon)
            all_questions.extend(qs)
            if qs:
                print(f"  F1 +{len(qs):3}  {f.name}")
            else:
                skipped_files.append(str(f))

    # ── Format 2: CSEC340 Tous_modules — modules 1–5 only ──
    f2_path = (pathlib.Path(UES["CSEC340"]["dossier"])
               / "Notes" / "QCM_CSEC340_Tous_modules.html")
    if f2_path.exists():
        qs_all = extract_f2(str(f2_path), "CSEC340")
        # Keep only modules whose title starts with "Module N" where N ≤ 5
        def _module_num(lecon_str):
            mm = re.search(r"Module\s+(\d+)", lecon_str, re.IGNORECASE)
            return int(mm.group(1)) if mm else 99
        qs = [q for q in qs_all if _module_num(q["lecon"]) <= 5]
        skipped_mod = len(qs_all) - len(qs)
        all_questions.extend(qs)
        print(f"  F2 +{len(qs):3}  {f2_path.name}  ({skipped_mod} modules 6-9 skipped)")

    # ── Format 3: CSC397 Semaines 1-5 ──
    f3_csc397 = (pathlib.Path(UES["CSC397"]["dossier"])
                 / "Notes" / "QCM_CSC397_Semaines_1-5.html")
    if f3_csc397.exists():
        week_map = {
            1: "S1 — Panorama de la vision",
            2: "S2 — Lire un article",
            3: "S3 — Formation de l'image et caractéristiques locales",
            4: "S4 — Segmentation, formes, textures",
            5: "S5 — Analyse fréquentielle",
        }
        qs = extract_f3(str(f3_csc397), "CSC397", var_name="Q",
                        lecon_field="w", lecon_map=week_map)
        all_questions.extend(qs)
        print(f"  F3 +{len(qs):3}  {f3_csc397.name}")

    # ── Format 3: DSC423 Regression ──
    f3_dsc = (pathlib.Path(UES["DSC423"]["dossier"])
              / "QCM_DSC423_Regression.html")
    if f3_dsc.exists():
        # Only topics that fall within sessions 1–5; S7+ are excluded
        topic_map = {
            "BASE":  "S1 — Données, variables & statistiques",
            "CORR":  "S3 — Corrélation & multicolinéarité",
            "REG":   "S4 — Régression & hypothèses MCO",
            "VALID": "S4 — Construction & validation",
            "METR":  "S5 — Indicateurs d'évaluation",
            "RES":   "S5 — Analyse des résidus",
            "TEST":  "S5 — Tests statistiques des résidus",
            # ANOVA(S7), AIC(S8), ROB(S9), PY(S10) → excluded (beyond week 5)
        }
        qs_all = extract_f3(str(f3_dsc), "DSC423", var_name="BANK",
                            lecon_field="t", lecon_map=topic_map)
        # Drop questions whose topic wasn't in topic_map (lecon = raw key like "ANOVA")
        qs = [q for q in qs_all if not re.match(r"^(ANOVA|AIC|ROB|PY)$", q["lecon"])]
        skipped_topics = len(qs_all) - len(qs)
        all_questions.extend(qs)
        print(f"  F3 +{len(qs):3}  {f3_dsc.name}  ({skipped_topics} topics S7+ skipped)")

    # ── DOCX Format A: revision_CSC_381 ──
    docx_381 = (pathlib.Path(UES["CSC381"]["dossier"])
                / "Notes" / "revision_CSC_381.docx")
    if docx_381.exists():
        qs = extract_docx_csc381(str(docx_381), "CSC381")
        all_questions.extend(qs)
        print(f"  DA +{len(qs):3}  {docx_381.name}")

    # ── DOCX Format B: QCM_Module2_Corrige ──
    docx_m2 = (pathlib.Path(UES["CSEC340"]["dossier"])
               / "CompTIASec+" / "Traduction FR" / "QCM_Module2_Corrige.docx")
    if docx_m2.exists():
        qs = extract_docx_module2(str(docx_m2), "CSEC340")
        all_questions.extend(qs)
        print(f"  DB +{len(qs):3}  {docx_m2.name}")

    # ── DOCX Format C: REVISION CSC 384 (unverified — included with flag) ──
    docx_384 = (pathlib.Path(UES["CSC384"]["dossier"])
                / "Notes" / "REVISION CSC 384.docx")
    if docx_384.exists():
        qs = extract_docx_csc384(str(docx_384), "CSC384")
        all_questions.extend(qs)
        print(f"  DC +{len(qs):3}  {docx_384.name}  [bonne_reponse=None — non vérifiées]")

    # ── Add lecon_id (slug) to every question ──
    for q in all_questions:
        q.setdefault("lecon_id", _slugify(q.get("lecon", "")))
        q.setdefault("theme", "")
        q.setdefault("type", "single")

    # ── Deduplicate by question text; drop empty questions ──
    seen, unique = set(), []
    for q in all_questions:
        if not q.get("question", "").strip():
            continue
        key = q["question"].strip().lower()[:120]
        if key not in seen:
            seen.add(key)
            unique.append(q)
    duplicates = len(all_questions) - len(unique)
    if duplicates:
        print(f"  Dédupliqué: {duplicates} doublons supprimés")
    all_questions = unique

    # ── Build UE summaries ──
    from collections import defaultdict
    ue_lecons = defaultdict(set)
    ue_counts = defaultdict(int)
    for q in all_questions:
        ue_lecons[q["ue"]].add(q["lecon"])
        ue_counts[q["ue"]] += 1

    ues_out = []
    for ue_id, cfg in UES.items():
        if ue_counts[ue_id] == 0:
            continue
        ues_out.append({
            "id": ue_id,
            "code": ue_id,
            "nom": cfg["nom"],
            "couleur": cfg["couleur"],
            "icone": cfg["icone"],
            "nb_lecons": len(ue_lecons[ue_id]),
            "nb_questions": ue_counts[ue_id],
        })

    output = {
        "version": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "total": len(all_questions),
        "ues": ues_out,
        "questions": all_questions,
    }

    out_path = pathlib.Path(__file__).parent.parent / "public" / "data" / "ues.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as fh:
        json.dump(output, fh, ensure_ascii=False, separators=(",", ":"))

    print(f"\n✓ Wrote {len(all_questions)} questions ({len(ues_out)} UEs) → {out_path}")
    if skipped_files:
        print(f"  Skipped {len(skipped_files)} files (no QUIZ object)")

    # Per-UE summary
    print("\nUE breakdown:")
    for ue in ues_out:
        print(f"  {ue['id']:10}  {ue['nb_questions']:4}q  {ue['nb_lecons']:2} leçons")

    return len(all_questions)

if __name__ == "__main__":
    print("=== Extraction QCM ===")
    run()
