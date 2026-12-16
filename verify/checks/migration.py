#!/usr/bin/env python3
"""Property check for the offline Excel migration/master scripts (synthetic data only)."""
import csv
import hashlib
import importlib.util
import os
import sys
import tempfile
from datetime import datetime

sys.path.insert(0, "/tmp/baitani-owner-goal/python-deps")
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def check(label, cond, detail=""):
    if not cond:
        raise AssertionError(f"FAIL {label} {detail}")
    print(f"pass {label}")


mig = load("mig", "scripts/migrate_excel_to_sheets.py")
master = load("master", "scripts/create_master_sheets_excel.py")

# Pure helpers
check("phone +62 -> 0", mig.normalize_phone("+62 812-3456-7890") == "081234567890")
check("phone 62 -> 0", mig.normalize_phone("628123456789") == "08123456789")
check("phone first of list", mig.normalize_phone("08120001, 08120002") == "08120001")
check("phone empty", mig.normalize_phone("") == "" and mig.normalize_phone(None) == "")
check("dob datetime", mig.parse_dob(datetime(1990, 1, 15)) == "1990-01-15")
check("dob format d/m/Y", mig.parse_dob("15/01/1990") == "1990-01-15")
check("dob passthrough", mig.parse_dob("1990-01-15") == "1990-01-15")
check("pin from dob ddmmyy", mig.format_pin_from_dob("1990-01-15") == "150190")
check("pin fallback short", mig.format_pin_from_dob("") == "123456")
check("pin hash sha256", mig.hash_pin("150190") == hashlib.sha256(b"150190").hexdigest())
name, wali = mig.clean_name_and_wali("  Anak Sintetis ", "0812 (Ibu)")
check("wali note Ibu", wali == "Ibu" and name == "Anak Sintetis")

# End-to-end migration on a synthetic workbook
import openpyxl

tmp = tempfile.mkdtemp(prefix="baitani-migration-")
wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Dewasa"
rows = [
    (5, "Sintetis Satu", datetime(1990, 1, 15), "+62 812-0000-0001"),
    (6, "Sintetis Dua", datetime(1985, 5, 20), "081200000001"),  # duplicate WA
    (7, "GURU", None, None),
    (8, "Pdt. Sintetis Guru", datetime(1970, 3, 3), "08120000002"),
]
for r, n, dob, ph in rows:
    ws.cell(row=r, column=4, value=n)
    if dob is not None:
        ws.cell(row=r, column=5, value=dob)
    if ph is not None:
        ws.cell(row=r, column=6, value=ph)
xlsx = os.path.join(tmp, "synthetic.xlsx")
wb.save(xlsx)
mig.EXCEL_PATH = xlsx
mig.OUTPUT_DIR = tmp
mig.run_migration()

with open(os.path.join(tmp, "jemaat_master.csv"), newline="") as f:
    jemaat = list(csv.DictReader(f))
with open(os.path.join(tmp, "users_master.csv"), newline="") as f:
    users = list(csv.DictReader(f))

check("jemaat rows = 3 synthetic", len(jemaat) == 3, str(len(jemaat)))
check("duplicate WA user deduped", len(users) == 2, str(len(users)))
guru_user = [u for u in users if u["nama"].startswith("Pdt.")][0]
check("guru section role Gembala", guru_user["role"] == "Gembala", guru_user["role"])
first = [u for u in users if u["no_whatsapp"] == "081200000001"][0]
check("user pin = sha256(ddmmyy)",
      first["pin_hash"] == hashlib.sha256(b"150190").hexdigest())
check("adult row has own phone, no wali", jemaat[0]["no_hp"] == "081200000001" and jemaat[0]["hp_wali"] == "")

# create_master helpers
master.SEEDS_DIR = tmp
with open(os.path.join(tmp, "t.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["a", "b"])
    w.writerow(["1", "2"])
check("master read_csv rows", master.read_csv("t.csv") == [["a", "b"], ["1", "2"]])
check("master read_csv missing -> []", master.read_csv("missing.csv") == [])
wb2 = openpyxl.Workbook()
master.style_sheet(wb2.active, "Jemaat", ["ID", "Nama"], [["1", "x"], ["2", "yy"]])
sheet = wb2.active
check("master style title", sheet.title == "Jemaat")
fill = sheet["A1"].fill.start_color.rgb or ""
check("master header fill gold", "785600" in str(fill), str(fill))

print("PASS migration property check (bounded, synthetic fixtures only)")
