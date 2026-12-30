"""Stop hook: work does not end while `npm run check` finds something. What it finds goes back to Claude, to be fixed
before anything else. If the check still fails after that, the owner is told, so that nobody goes round in circles.
Nothing runs when no file differs from the last commit, or from when the check last passed."""

import json, os, subprocess, sys
from pathlib import Path

ROOT = Path(os.environ.get("CLAUDE_PROJECT_DIR") or Path(__file__).resolve().parents[2])
# Characters of what was found; the rest is one command away.
MOST = 6000


####################################################################################################
####################################################################################################
def run(*command: str) -> subprocess.CompletedProcess:
    return subprocess.run(command, cwd=ROOT, capture_output=True, text=True)


####################################################################################################
####################################################################################################
def main() -> None:
    call = json.load(sys.stdin)
    if not run("git", "status", "--porcelain").stdout.strip():
        return
    result = run("node", "tooling/check.mjs")
    if result.returncode == 0:
        return
    if call.get("stop_hook_active"):
        print(json.dumps({"systemMessage": "npm run check still finds something to fix."}))
        return
    found = (result.stdout + result.stderr)[:MOST]
    print(json.dumps({"decision": "block", "reason": f"npm run check is not clean. Fix this now, before any other work:\n{found}"}))


main()
