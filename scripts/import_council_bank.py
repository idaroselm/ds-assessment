"""Copy the student council's interview question bank (.xlsx) into the app.

Usage: python3 scripts/import_council_bank.py "<path to MSDS SC - Async Tech Interview Question Bank.xlsx>"

Writes src/data/council-bank.json. Each question gets a stable id derived from its text, so links
from test questions (src/lib/council-links.ts) survive re-imports as long as the wording is unchanged.
Expected columns: Question Type | Role | Year | Question | Expected Answer.
"""
import hashlib, json, pathlib, re, sys
import openpyxl

ROLE = {"data analyst/ analytics & bi": "analyst", "data scientist/ ml": "scientist", "data scientist/ml": "scientist",
        "data engineer": "engineer", "all roles": "all"}

def year(v):
    v = (v or "").strip().lower()
    if v.startswith("1st"): return "1st year"
    if v.startswith("2nd"): return "2nd year"
    return ""

def clean(s):
    return re.sub(r"[ \t]+", " ", str(s or "")).strip()

src, out = sys.argv[1], pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "council-bank.json"
ws = openpyxl.load_workbook(src, read_only=True, data_only=True).worksheets[0]
rows = [r for r in ws.iter_rows(values_only=True) if any(c not in (None, "") for c in r)]
header = [clean(c).lower() for c in rows[0][:5]]
assert header == ["question type", "role", "year", "question", "expected answer"], f"unexpected columns: {header}"
bank, seen = [], set()
for r in rows[1:]:
    q = clean(r[3])
    if not q: continue
    qid = "cb-" + hashlib.sha1(q.lower().encode()).hexdigest()[:8]
    assert qid not in seen, f"duplicate question: {q}"
    seen.add(qid)
    role_raw = clean(r[1])
    bank.append({"id": qid, "type": clean(r[0]), "role": ROLE.get(role_raw.lower(), "all"), "roleLabel": role_raw,
                 "year": year(r[2]), "question": q, "expectedAnswer": clean(r[4])})
out.write_text(json.dumps({"source": pathlib.Path(src).name, "questions": bank}, indent=2, ensure_ascii=False) + "\n")
print(f"wrote {len(bank)} questions to {out.relative_to(out.parent.parent.parent)}")
for k in ["analyst", "scientist", "engineer", "all"]:
    print(f"  {k:<10} {sum(b['role'] == k for b in bank)}")
