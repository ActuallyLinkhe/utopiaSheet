import re
import sys
from pathlib import Path

version = sys.argv[1]
if not re.fullmatch(r'(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)', version):
    raise SystemExit('Invalid website version.')
path = Path('public/index.html')
source = path.read_text(encoding='utf-8')
source, count = re.subn(r'(<span id="sheet-version">)[^<]*(</span>)', lambda m: m[1] + version + m[2], source)
if count != 1:
    raise SystemExit('Expected exactly one website version element.')
path.write_text(source, encoding='utf-8')
