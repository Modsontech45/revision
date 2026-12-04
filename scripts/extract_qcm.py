"""
Extracts QCM questions from existing HTML files in C:\School and
produces public/data/ues.json for the MyLearning React app.

HTML files store a const QUIZ = { ... }; object on a single line.
The correct answer is always index 0 of the "o" array; the rest are distractors.
"""

import json, re, os, sys, hashlib
from pathlib import Path

SCHOOL = Path(r"C:\School")
OUT    = Path(__file__).parent.parent / "public" / "data"
OUT.mkdir(parents=True, exist_ok=True)

# ── UE catalogue ──────────────────────────────────────────────────────────────
UES = {
    "CSC300": {
        "id": "CSC300",
        "code": "CSC 300",
        "nom": "Structure des Données avec Java I",
        "description": "Structures de contrôle, tableaux, collections, algorithmes fondamentaux en Java.",
        "couleur": "#3b82f6",
        "icone": "☕",
        "dossier": "CSC 300 - Structure des Donnees avec Java I",
    },
    "CSC381": {
        "id": "CSC381",
        "code": "CSC 381",
        "nom": "Introduction au Traitement Numérique d'Images",
        "description": "Représentation des images, filtrage, segmentation, apprentissage profond, Python/OpenCV.",
        "couleur": "#8b5cf6",
        "icone": "🖼️",
        "dossier": "CSC 381 - Introduction to Digital Image Processing",
    },
    "CSC384": {
        "id": "CSC384",
        "code": "CSC 384",
        "nom": "Éthique en Intelligence Artificielle",
        "description": "Enjeux éthiques, biais algorithmiques, gouvernance de l'IA, cadres réglementaires.",
        "couleur": "#f59e0b",
        "icone": "⚖️",
        "dossier": "CSC 384 - Ethics in Artificial Intelligence",
    },
    "CSC397": {
        "id": "CSC397",
        "code": "CSC 397",
        "nom": "Sujets Spéciaux en Informatique",
        "description": "Machine Learning, Deep Learning, NLP, Computer Vision, Cloud Computing.",
        "couleur": "#10b981",
        "icone": "🤖",
        "dossier": "CSC 397 - Topics in Computer Science",
    },
    "CSEC340": {
        "id": "CSEC340",
        "code": "CSEC 340",
        "nom": "Introduction à la Sécurité Informatique",
        "description": "Menaces, cryptographie, authentification, sécurité réseau — CompTIA Security+ 7e édition.",
        "couleur": "#ef4444",
        "icone": "🔒",
        "dossier": "CSEC 340 - Introduction a la Securite Informatique",
    },
    "DSC423": {
        "id": "DSC423",
        "code": "DSC 423",
        "nom": "Analyse des Données et Régression",
        "description": "Régression linéaire, ANOVA, régularisation, validation croisée, Python/scikit-learn.",
        "couleur": "#06b6d4",
        "icone": "📊",
        "dossier": "DSC 423 - Analyse des donnees et regression",
    },
    "IT231": {
        "id": "IT231",
        "code": "IT 231",
        "nom": "Développement Web I",
        "description": "HTML, CSS, PHP, développement full-stack côté serveur, gestion des données.",
        "couleur": "#f97316",
        "icone": "🌐",
        "dossier": "IT 231 - Developpement Web I",
    },
    "NET365": {
        "id": "NET365",
        "code": "NET 365",
        "nom": "Technologies d'Interconnexion Réseaux (TCP/IP)",
        "description": "Routage statique/dynamique, OSPF, EIGRP, BGP, IPv6, SD-WAN — CCNP Enterprise.",
        "couleur": "#64748b",
        "icone": "🔗",
        "dossier": "NET 365 - Technologies d'Interconnexion Reseaux (TCP-IP)",
    },
}

# ── helpers ───────────────────────────────────────────────────────────────────
DIFF_MAP = {"easy": "Facile", "intermediate": "Intermédiaire", "advanced": "Avancé"}

def qid(ue_id, text):
    h = hashlib.md5((ue_id + text).encode()).hexdigest()[:8]
    return f"{ue_id.lower()}-{h}"

def infer_difficulty(idx, total):
    p = idx / max(total - 1, 1)
    if p < 0.4:
        return "Facile"
    elif p < 0.75:
        return "Intermédiaire"
    return "Avancé"

def parse_html_qcm(path: Path, ue_id: str, session_label: str) -> list[dict]:
    """Parse a QCM HTML file and return a list of question dicts."""
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except Exception as e:
        print(f"  ✗ Cannot read {path.name}: {e}", file=sys.stderr)
        return []

    # Find the QUIZ const (may span a large line)
    m = re.search(r'const\s+QUIZ\s*=\s*(\{.*?\});', text, re.DOTALL)
    if not m:
        # Try multiline version
        m = re.search(r'const\s+QUIZ\s*=\s*(\{[\s\S]*?\});(?:\s*\n)', text)
    if not m:
        print(f"  ✗ No QUIZ object in {path.name}", file=sys.stderr)
        return []

    try:
        quiz = json.loads(m.group(1))
    except json.JSONDecodeError as e:
        print(f"  ✗ JSON error in {path.name}: {e}", file=sys.stderr)
        return []

    raw_questions = quiz.get("questions", [])
    themes = quiz.get("themes", {})
    titre = quiz.get("titre", session_label)
    total = len(raw_questions)
    out = []

    for idx, q in enumerate(raw_questions):
        options = q.get("o", [])
        if len(options) < 4:
            options = (options + ["", "", "", ""])[:4]

        out.append({
            "id": qid(ue_id, q.get("q", "") + str(idx)),
            "ue": ue_id,
            "lecon": f"{session_label} — {titre}",
            "lecon_id": session_label.replace(" ", "_").lower(),
            "theme": themes.get(q.get("t", ""), q.get("t", "")),
            "question": q.get("q", ""),
            "options": options,
            "bonne_reponse": 0,
            "explication": q.get("e", ""),
            "difficulte": infer_difficulty(idx, total),
            "source": path.name,
            "type": "QCM",
        })
    return out


# ── scan school directory for HTML QCM files ──────────────────────────────────
def find_html_qcm_files():
    results = []
    for ue_id, ue in UES.items():
        ue_dir = SCHOOL / ue["dossier"]
        if not ue_dir.exists():
            print(f"  ⚠ Dossier introuvable : {ue_dir}", file=sys.stderr)
            continue
        for html_file in ue_dir.rglob("QCM_*.html"):
            # Extract session label from filename, e.g. QCM_CSC381_S01.html → S01
            m = re.search(r'[_-]S(\d+)', html_file.stem, re.IGNORECASE)
            if m:
                session = f"Séance {int(m.group(1)):02d}"
            else:
                # Try extracting a free label
                session = html_file.stem.replace("QCM_", "").replace(ue_id, "").strip("_- ")
                if not session:
                    session = html_file.stem
            results.append((ue_id, html_file, session))
    return results


# ── main ──────────────────────────────────────────────────────────────────────
def main():
    print("Extraction des QCM depuis C:\\School …")
    all_questions = []
    file_entries = find_html_qcm_files()

    if not file_entries:
        print("Aucun fichier HTML QCM trouvé.", file=sys.stderr)

    for ue_id, path, session in sorted(file_entries, key=lambda x: (x[0], x[2])):
        qs = parse_html_qcm(path, ue_id, session)
        print(f"  ✓ {path.name:50s}  → {len(qs)} questions")
        all_questions.extend(qs)

    # Build UE metadata with computed stats
    ue_list = []
    for ue_id, ue in UES.items():
        ue_qs = [q for q in all_questions if q["ue"] == ue_id]
        lecons = {}
        for q in ue_qs:
            lid = q["lecon_id"]
            if lid not in lecons:
                lecons[lid] = {"id": lid, "nom": q["lecon"], "nb_questions": 0}
            lecons[lid]["nb_questions"] += 1
        ue_list.append({
            **ue,
            "nb_questions": len(ue_qs),
            "nb_lecons": len(lecons),
            "lecons": sorted(lecons.values(), key=lambda l: l["id"]),
        })

    output = {
        "version": 1,
        "ues": ue_list,
        "questions": all_questions,
    }

    out_path = OUT / "ues.json"
    out_path.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\n✅ {len(all_questions)} questions extraites → {out_path}")
    print(f"   UEs : {len(ue_list)}  ·  Leçons : {sum(u['nb_lecons'] for u in ue_list)}")


if __name__ == "__main__":
    main()
