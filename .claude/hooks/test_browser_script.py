"""Tries browser_script.py on what it has to refuse and on what it has to let through:
    python3 .claude/hooks/test_browser_script.py
It ends with 1 when one of them went the wrong way."""

import sys, tempfile
from pathlib import Path

from browser_script import ROOT, decide

IMPORT = "import { chromium } from 'playwright-core'"
HELPER = "import { App } from '/home/somebody/gramiette/tooling/look/browser.mjs'"


####################################################################################################
####################################################################################################
def cases(folder: Path) -> list[tuple[bool, str, str, dict]]:
    old, starter, plain = folder / "old.mjs", folder / "start.sh", folder / "plain.sh"
    old.write_text(IMPORT)
    starter.write_text(f"cd /\nFILE={old} node $FILE")
    plain.write_text("npm run build")
    return [
        (True, "write one", "Write", {"file_path": f"{folder}/new.mjs", "content": IMPORT}),
        (True, "write one with our helper", "Write", {"file_path": f"{folder}/new.mjs", "content": HELPER}),
        (True, "change an old one", "Edit", {"file_path": str(old), "old_string": "a", "new_string": "b"}),
        (True, "write one from the shell", "Bash", {"command": f"cat > {folder}/new.mjs <<'E'\n{IMPORT}\nE"}),
        (True, "Python from the shell", "Bash", {"command": "python3 - <<'E'\nfrom playwright.sync_api import x\nE"}),
        (True, "in one line", "Bash", {"command": "node -e \"require('playwright-core').chromium.launch()\""}),
        (True, "run an old one", "Bash", {"command": f"cd {folder} && node old.mjs"}),
        (True, "run it by another script", "Bash", {"command": f"bash {starter}"}),
        (False, "the tool", "Bash", {"command": "node tooling/look/drive.mjs /tmp/out tap:=Activity"}),
        (False, "a step for the tool", "Edit", {"file_path": f"{ROOT}/tooling/look/drive.mjs", "new_string": IMPORT}),
        (False, "the name of the tool in a command", "Bash",
         {"command": "python3 - <<'E'\nchange('tooling/look/Finger.mjs')\nE"}),
        (False, "read an old one", "Bash", {"command": f"cat {old} | head -5"}),
        (False, "a commit message", "Bash", {"command": 'git commit -m "playwright is locked"'}),
        (False, "a page about it", "Write", {"file_path": f"{ROOT}/docs/x.md", "content": IMPORT}),
        (False, "another script", "Bash", {"command": f"bash {plain}"}),
    ]


####################################################################################################
####################################################################################################
def main() -> int:
    wrong = 0
    with tempfile.TemporaryDirectory() as folder:
        for is_refused, name, tool, given in cases(Path(folder)):
            got = decide({"tool_name": tool, "tool_input": given, "cwd": str(ROOT)}) is not None
            wrong += got != is_refused
            print("ok   " if got == is_refused else "WRONG", name, "-> refused" if got else "-> let through")
    print(f"{wrong} wrong")
    return 1 if wrong else 0


sys.exit(main())
