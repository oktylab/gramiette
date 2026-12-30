"""PreToolUse hook for Bash commands:
- refuses killing processes by a pattern (`pkill -f`, `killall`) where the command runs it: the pattern can
  match the shell running the command itself. The command is split like the shell splits it, so a word
  inside quotes (a grep pattern, a commit message) is not a command; a command the shell cannot split,
  such as a heredoc holding an apostrophe, is let through;
- gives every foreground command a 10 second timeout: Claude Code moves a command that reaches its timeout
  to the background and notifies Claude when it ends, so a long command never holds the session;
- runs every command through background_guard.sh beside this file, so that a failure in a background
  command, or in a foreground one once it has passed its timeout and moved to the background, ends it at
  once with its reason; before that a foreground command runs as it would without the guard.
A rewritten call skips the permission rules and prompt, so the command is rewritten only when the session
bypasses them already; otherwise a sleep loop in the foreground is refused, as the session would sit idle
until it ends."""

import json, re, shlex, sys
from pathlib import Path
from typing import Optional

GUARD = Path(__file__).resolve().parent / "background_guard.sh"
SEPARATORS = {";", "&", "&&", "|", "||", "|&", "(", ")", "\n", ";;"}
PREFIXES = {"sudo", "exec", "nohup", "xargs", "env", "command", "time", "do", "then", "else", "{", "!"}
FOREGROUND_WAIT = re.compile(r"\b(until|while)\b[\s\S]*\bsleep\b")
FOREGROUND_TIMEOUT_MS = 10_000


####################################################################################################
####################################################################################################
def kills_by_pattern(command: str) -> bool:
    lexer = shlex.shlex(command, posix=True, punctuation_chars=";&|()\n")
    lexer.whitespace = " \t\r"
    try:
        tokens = list(lexer)
    except ValueError:
        return False
    at_command = True
    for index, token in enumerate(tokens):
        if token in SEPARATORS:
            at_command = True
            continue
        if at_command and token in PREFIXES:
            continue
        if at_command and token == "killall":
            return True
        if at_command and token == "pkill":
            for argument in tokens[index + 1:]:
                if argument in SEPARATORS:
                    break
                if argument == "--full" or re.fullmatch(r"-[A-Za-z0-9]*f[A-Za-z0-9]*", argument):
                    return True
        at_command = False
    return False


####################################################################################################
####################################################################################################
def deny(reason: str) -> dict:
    return {"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny", "permissionDecisionReason": reason}}


####################################################################################################
####################################################################################################
def decide(call: dict) -> Optional[dict]:
    tool_input = call.get("tool_input") or {}
    command = tool_input.get("command") or ""
    if kills_by_pattern(command):
        return deny("Killing by a pattern can match the shell running this command. Stop a background command with TaskStop, or kill a process by its id.")
    bypassing = call.get("permission_mode") == "bypassPermissions"
    background = bool(tool_input.get("run_in_background"))
    if not bypassing:
        if not background and FOREGROUND_WAIT.search(command):
            return deny("This command waits in a sleep loop in the foreground. Run it in the background, keep working, and read its result when you are notified it ended.")
        return None
    seconds = 0 if background else FOREGROUND_TIMEOUT_MS // 1000
    rewritten = {**tool_input, "command": f"source {shlex.quote(str(GUARD))} {shlex.quote(command)} {seconds}"}
    if not background:
        rewritten["timeout"] = FOREGROUND_TIMEOUT_MS
    return {"hookSpecificOutput": {"hookEventName": "PreToolUse", "updatedInput": rewritten}}


if __name__ == "__main__":
    decision = decide(json.load(sys.stdin))
    if decision:
        print(json.dumps(decision))
