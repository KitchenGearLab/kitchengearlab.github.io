"""Bilingual validation of the actual production artifact, using the shared contract."""
from pathlib import Path
import subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
args=sys.argv[1:]
if '--site-dir' not in args: args=['--site-dir',str(ROOT/'_site')]+args
raise SystemExit(subprocess.run(['node',str(ROOT/'_qa/validate-site.mjs'),*args],cwd=ROOT).returncode)
