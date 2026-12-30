"""PreToolUse hook for Write, Edit and Bash: refuses a script that drives a browser, written, changed or run anywhere but
in the project's own tooling/ and tests/. The refusal carries docs/guides/browser.md, so that whoever tried has read it.
Seen are the ways a browser is started and driven, and not a word such as `playwright`, which may stand in any text."""

import json, os, re, sys
from pathlib import Path
from typing import Optional

ROOT = Path(__file__).resolve().parents[2]
GUIDE = ROOT / "docs/guides/browser.md"
OURS = [ROOT / "tooling", ROOT / "tests", ROOT / ".claude/hooks", ROOT / "node_modules"]
SCRIPTS = {".mjs", ".js", ".cjs", ".ts", ".mts", ".py", ".sh", ".bash"}
DRIVES = re.compile(
    r"""from\s+['"](playwright|puppeteer)|(require|import)\(\s*['"](playwright|puppeteer)|\)\(\s*['"]playwright"""
    r"""|(from|import)\s+(playwright|selenium|pyppeteer)\b|chromium\.launch|puppeteer\.launch|launchPersistentContext"""
    r"""|newCDPSession|--remote-debugging-p|from\s+['"][^'"\n]*look/(browser|Camera|Finger|SampleApp)\.mjs['"]""")
# They only look at a file, or put it away.
READS = {"cat", "head", "tail", "less", "ls", "wc", "grep", "rg", "diff", "stat", "file", "find", "rm", "git", "cp", "mv", "du"}
HEREDOC = re.compile(r"([^\n]*)<<-?\s*(['\"]?)(\w+)\2([^\n]*)\n(.*?)^\s*\3\s*$", re.S | re.M)
INLINE = re.compile(r"\b(node|python3?|deno|bun)\b[^\n|;&]*\s(-e|-c|--eval)\s")
# A shell script that starts another one that starts another one.
DEPTH = 3


####################################################################################################
####################################################################################################
def is_ours(file: Path) -> bool:
    return any(file.is_relative_to(place) for place in OURS)


####################################################################################################
####################################################################################################
def resolved(name: str, folder: Path) -> Path:
    return Path(os.path.realpath(folder / os.path.expanduser(name)))


####################################################################################################
####################################################################################################
def text_of(file: Path) -> str:
    try:
        return file.read_text(errors="ignore")
    except OSError:
        return ""


####################################################################################################
####################################################################################################
def files_in(text: str, folder: Path) -> list[Path]:
    words = {word.strip("'\"`;,()") for word in re.split(r"[\s=]+", text)}
    files = [resolved(word, folder) for word in words if Path(word).suffix in SCRIPTS]
    return [file for file in files if file.is_file() and not is_ours(file)]


####################################################################################################
####################################################################################################
def runs_one(text: str, folder: Path, depth: int = DEPTH) -> bool:
    for file in files_in(text, folder):
        content = text_of(file)
        if DRIVES.search(content):
            return True
        if depth and file.suffix in {".sh", ".bash"} and runs_one(content, file.parent, depth - 1):
            return True
    return False


####################################################################################################
####################################################################################################
def writes_one(command: str, folder: Path) -> bool:
    for before, _, _, after, body in HEREDOC.findall(command):
        if not DRIVES.search(body):
            continue
        target = re.search(r">>?\s*(['\"]?)([^\s'\";&|]+)\1", before + after)
        file = resolved(target.group(2), folder) if target else None
        if not file or not (is_ours(file) or file.suffix == ".md"):
            return True
    return bool(INLINE.search(command) and DRIVES.search(HEREDOC.sub("", command)))


####################################################################################################
####################################################################################################
def is_refused(call: dict) -> bool:
    given = call.get("tool_input") or {}
    folder = Path(call.get("cwd") or ROOT)
    if call.get("tool_name") in {"Write", "Edit"}:
        file = resolved(given.get("file_path") or "", folder)
        if is_ours(file) or file.suffix not in SCRIPTS:
            return False
        return bool(DRIVES.search((given.get("content") or given.get("new_string") or "") + text_of(file)))
    command = given.get("command") or ""
    if writes_one(command, folder):
        return True
    parts = re.split(r"\n|;|&&|\|\|?|&", HEREDOC.sub("", command))
    # `cd` counts for what comes after it
    for part in parts:
        words = part.split()
        if words[:1] == ["cd"] and len(words) > 1:
            folder = resolved(words[1].strip("'\""), folder)
        elif words and words[0] not in READS and runs_one(part, folder):
            return True
    return False


####################################################################################################
####################################################################################################
def decide(call: dict) -> Optional[dict]:
    if not is_refused(call):
        return None
    reason = (
        "Refused: this is a script of its own that drives a browser. Do not write it another way. Use "
        "`node tooling/look/drive.mjs`; if a step is missing, add it to that tool. Read this first, all of it:\n\n"
        + text_of(GUIDE))
    return {"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny", "permissionDecisionReason": reason}}


if __name__ == "__main__":
    decision = decide(json.load(sys.stdin))
    if decision:
        print(json.dumps(decision))
