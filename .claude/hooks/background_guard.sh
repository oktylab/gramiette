#!/usr/bin/env bash
# Runs one command for the Bash hook, sourced in the shell Claude Code prepared for it:
#   source background_guard.sh COMMAND [SECONDS]
# so that once SECONDS have passed (none for a background command; a foreground command's timeout, after
# which Claude Code moves it to the background) a failure ends it at once with its reason instead of
# leaving it running or reporting success. Before that it runs exactly as it would without the guard.
# What ends it:
# - an unset variable, or a command that fails outside a condition, ends it (nounset, errexit), unless its
#   code is an answer, as a search that found nothing (see __guard_answered);
# - a step of a pipe that fails before the last step ends it, conditions of `until`, `while` and `if`
#   included, where errexit does not reach: the steps after it judged only what it printed before
#   failing, so a wait loop would read a broken check as "not ready yet" forever (141, a step whose
#   reader stopped early, as `grep -q` does on a match, is no failure, nor is 1 from the grep family,
#   which selected no line, or from diff and cmp, whose files differ, run alone or through a program
#   that runs another and exits with its code: env, command, nice, nohup, sudo, stdbuf, timeout);
# - a command that could not be found or run (126, 127) ends it, conditions included;
# - all of this inside the command's functions and subshells too: `( )`, `$( )`, `<( )` and a `( ) &`
#   or `{ } &` running in the background, a failure there ending the whole command even when nothing
#   waits for it;
# - a command it started in the background that has ended in failure by the time it ends fails it.
# The earlier steps of a pipe sent to the background as it is (`a | b &`) are beyond it: bash runs them
# without the trap and keeps only the last step's code.
#
# How it sees them: a DEBUG trap runs before every command, with the exit codes of each step of the
# pipe before it, and names those steps from the commands it saw last; a line of the guard's own after
# the command lets it see the last pipe too. Some traps see codes it checked already, as nothing ended
# since: before a later step of a pipe (bash prints a pipe's steps as the trap sees them, `declare -f`,
# so `b` is a later step when the command printed that way holds `a | b`), as a function or a subshell
# starts, and after `exit`; it does not check those again. A `for`, `select`, `case` or `(( ))` line
# finishes no step of a pipe, so it is not kept among the commands that name them. functrace lets the
# trap run in functions and subshells; as a RETURN trap is set, bash runs it once more before a function
# returns, seeing the codes of the function's last command (the RETURN trap takes back that second
# record of the command), and, as an EXIT trap is set in each subshell, once more as a subshell ends,
# seeing its last pipe's codes; a failure in a subshell signals the guard's own shell, which ends with it.

# Sourced by the hook: runs the command in a bash of its own, since bash ignores errexit in a command it
# runs as part of an && list, which is how Claude Code runs each command. That bash gets this shell's
# functions, aliases and options (Claude Code's own grep and find among them) and its level ($SHLVL),
# and runs the command on its first line, as Claude Code does. When the command ran to its end, this
# shell moves to the folder it ended in and goes on, as it would have without the guard; when it called
# exit or was ended, this shell exits with it.
if [ "${1:-}" != --child ]; then
    __guard_folder=$(mktemp) || return 1
    SHLVL=$(( ${SHLVL:-1} - 1 )) bash -c 'source "$1" --child "$2" "$3" "$4" "$5"; set --; __guard_start; eval "$__guard_run"; pwd -P > "$__guard_folder" || true; exit "$__guard_status"' \
        "$0" "${BASH_SOURCE[0]}" "$1" "${2:-0}" "$__guard_folder" "$(declare -f; alias -p; shopt -p; set +o)"
    __guard_status=$?
    if [ -s "$__guard_folder" ]; then
        cd -- "$(< "$__guard_folder")" || true
        rm -f -- "$__guard_folder"
        return "$__guard_status"
    fi
    rm -f -- "$__guard_folder"
    exit "$__guard_status"
fi

# Sourced by that bash: takes over the shell's state, then defines the guard, which __guard_start sets.
__guard_command=$2
__guard_after=$3
__guard_folder=$4
eval "$5" 2>/dev/null
# The guard writes its reasons to the stderr the command was given, which a failing command's own
# redirect (`2>/dev/null`) still holds when the guard ends it.
exec {__guard_stderr}>&2
__guard_run=$__guard_command$'\n''__guard_status=$?'
__guard_armed=
__guard_resume=
__guard_lastarg=
__guard_main=${BASHPID:-}
__guard_subshell=
__guard_recent=()
__guard_previous=
__guard_depth=0
__guard_called=
__guard_window=$(( $(printf '%s' "$__guard_command" | tr -cd '|' | wc -c) + 2 ))
__guard_printed=$(eval "__guard_body() {
$__guard_command
}" 2>/dev/null && declare -f __guard_body) || __guard_printed=

####################################################################################################
####################################################################################################
# Ends the command with its reason; from a subshell, ends the guard's own shell too.
__guard_stop() {
    trap - DEBUG EXIT RETURN
    printf '\n[background guard] %s\n' "$1" >&"$__guard_stderr"
    if [ -n "$__guard_main" ] && [ "$BASHPID" != "$__guard_main" ]; then
        kill -USR1 "$__guard_main" 2>/dev/null || true
    fi
    exit 1
}


####################################################################################################
####################################################################################################
# Whether an exit code is an answer, not a failure: the grep family (git grep among it) exits 1 when it
# selects no line, and diff and cmp (git diff among them) when the files differ, 2 and above being their
# error; so a filter that kept nothing passed everything it read to the steps after it, and a search
# that found nothing let the command go on. A program that runs another and exits with its code stands
# for the one it runs: its options, the value an option takes, and timeout's duration are skipped, and
# `exec -a NAME` runs the program as NAME (Claude Code's grep function runs ugrep that way).
__guard_answered() {
    local words program wrapper= skip= named=
    [ "$2" = 1 ] || return 1
    read -r -a words <<< "$1"
    for program in "${words[@]}"; do
        program=${program#\(}
        if [ -z "$program" ]; then
            continue
        fi
        if [ -n "$skip" ]; then
            skip=
            continue
        fi
        if [ -n "$named" ]; then
            named=
            wrapper=
        else
            case $program in
                *=*) continue ;;
            esac
        fi
        if [ -n "$wrapper" ]; then
            case $program in
                -*)
                    case "$wrapper $program" in
                        "exec -a") named=1 ;;
                        "nice -n"|"timeout -s"|"timeout -k"|"env -u"|"env -C"|"stdbuf -i"|"stdbuf -o"|"stdbuf -e"|"git -C"|"git -c") skip=1 ;;
                        "sudo -u"|"sudo -g"|"sudo -h"|"sudo -p"|"sudo -C"|"sudo -U"|"sudo -D"|"sudo -r"|"sudo -t"|"sudo -T") skip=1 ;;
                    esac
                    continue ;;
            esac
            case $wrapper in
                timeout) wrapper=ran; continue ;;
                git) case $program in grep|diff) return 0 ;; esac; return 1 ;;
            esac
        fi
        case ${program##*/} in
            env|command|exec|nice|nohup|sudo|stdbuf|timeout|git) wrapper=${program##*/}; continue ;;
            grep|egrep|fgrep|zgrep|rg|ugrep|diff|cmp) return 0 ;;
        esac
        return 1
    done
    return 1
}


####################################################################################################
####################################################################################################
# A command failed where errexit ends the command (bash runs the ERR trap just before): when its code is
# an answer, given by the command or by the function it ran in, errexit is off until the next command,
# so the command goes on. A command that turned errexit off itself (set +e) goes on in any case.
__guard_failed() {
    local code=$1
    case $- in
        *e*) ;;
        *) return 0 ;;
    esac
    if __guard_answered "$2" "$code" || __guard_answered "${FUNCNAME[1]:-}" "$code"; then
        set +e
        __guard_resume=1
    fi
}


####################################################################################################
####################################################################################################
# Checks the exit codes of a pipe's steps, named from the commands seen last.
__guard_check() {
    local steps=$# step=0 code stage index
    [ -n "$__guard_armed" ] || return 0
    for code in "$@"; do
        step=$((step + 1))
        index=$(( ${#__guard_recent[@]} - steps + step - 1 ))
        stage=
        if [ "$index" -ge 0 ]; then
            stage=${__guard_recent[$index]}
        fi
        if [ "$code" = 126 ] || [ "$code" = 127 ]; then
            __guard_stop "\`$stage\` could not run (exit $code)."
        fi
        if [ "$step" -lt "$steps" ] && [ "$code" != 0 ] && [ "$code" != 141 ] && ! __guard_answered "$stage" "$code"; then
            __guard_stop "\`$stage\`, step $step of $steps of a pipe, exited $code; the steps after it judged only what it printed before failing."
        fi
    done
    return 0
}


####################################################################################################
####################################################################################################
# From now on a failure ends the command: the time its caller gave has passed.
__guard_arm() {
    __guard_armed=1
    set -euE
    trap '__guard_failed $? "$BASH_COMMAND"' ERR
}


####################################################################################################
####################################################################################################
# The last command seen, or nothing.
__guard_last() {
    if [ ${#__guard_recent[@]} -gt 0 ]; then
        printf '%s' "${__guard_recent[$(( ${#__guard_recent[@]} - 1 ))]}"
    fi
}


####################################################################################################
####################################################################################################
# As the command ends: checks its last pipe and the background commands it started that have ended,
# then exits with its status.
__guard_exit() {
    local status=$1 last pid code running
    shift
    trap - DEBUG RETURN
    if [ -z "$__guard_armed" ]; then
        exit "$status"
    fi
    last=$(__guard_last)
    # After exit, the exit codes are still those of the command before it, checked before exit ran.
    case $last in
        exit|exit\ *) ;;
        *) __guard_check "$@" ;;
    esac
    running=" $(jobs -rp | tr '\n' ' ') "
    for pid in $(jobs -p); do
        case $running in
            *" $pid "*) continue ;;
        esac
        code=0
        wait "$pid" || code=$?
        if [ "$code" != 0 ]; then
            printf '\n[background guard] a command it started in the background (pid %s) exited %s\n' "$pid" "$code" >&"$__guard_stderr"
            status=1
        fi
    done
    # A command that stopped before its end without calling exit failed, whatever status the shell
    # reports: bash 3.2 (macOS's) reports 0 after an unset variable.
    case $last in
        exit|exit\ *) ;;
        *) if [ -z "${__guard_status+set}" ] && [ "$status" = 0 ]; then status=1; fi ;;
    esac
    if [ "$status" != 0 ]; then
        printf '\n[background guard] exited %s at `%s`\n' "$status" "$last" >&"$__guard_stderr"
    fi
    exit "$status"
}


####################################################################################################
####################################################################################################
# As a subshell of the command ends: nothing left to check, as the trap run just before this one checked
# its last pipe; it is set only so that bash runs that trap.
__guard_subshell_ended() {
    :
}


####################################################################################################
####################################################################################################
# A subshell's failure, which it reported: the command ends with it.
__guard_signalled() {
    trap - DEBUG EXIT RETURN USR1
    exit 1
}


####################################################################################################
####################################################################################################
# Before each command: checks the exit codes of the command before, unless it checked them already,
# then keeps this command among the ones that name a pipe's steps.
__guard_debug() {
    __guard_lastarg=$1
    local command=$2 seen= depth entering=
    shift 2
    # The guard's own lines are not the command's: with functrace the trap also runs inside the guard's
    # functions, and before its exit handler, which checks the last codes itself.
    case " ${FUNCNAME[*]:1} " in
        *" __guard_"*) return 0 ;;
    esac
    if [ -n "$__guard_resume" ]; then
        __guard_resume=
        set -e
    fi
    case $command in
        __guard_exit*) return 0 ;;
    esac
    case $__guard_previous in
        exit|exit\ *) return 0 ;;
    esac
    if [ -z "$__guard_armed" ] && [ "$SECONDS" -gt "$__guard_after" ]; then
        __guard_arm
    fi
    # A subshell starting: its first trap still sees the codes from before it, so nothing is checked
    # yet. An EXIT trap set in it makes bash run this trap once more as it ends (for the command that
    # opened it, or its own last command again), seeing its last pipe's codes, which that run checks.
    if [ -n "$__guard_main" ] && [ "$BASHPID" != "$__guard_main" ] && [ "$BASHPID" != "$__guard_subshell" ]; then
        __guard_subshell=$BASHPID
        trap '__guard_subshell_ended' EXIT
        seen=1
    fi
    # A function starting: the trap runs again for its call, one level deeper, then for the function's
    # first command, both still seeing the codes the call was checked with.
    depth=$(( ${#FUNCNAME[@]} - 1 ))
    if [ "$depth" -gt "$__guard_depth" ] && [ "$command" = "$__guard_previous" ]; then
        entering=1
    fi
    __guard_depth=$depth
    if [ -n "$entering" ]; then
        __guard_called=1
        return 0
    fi
    if [ -n "$__guard_called" ]; then
        __guard_called=
        seen=1
    fi
    if [ -n "$__guard_previous" ]; then
        case $__guard_printed in
            *"$__guard_previous | $command"*) seen=1 ;;
        esac
    fi
    [ -n "$seen" ] || __guard_check "$@"
    case $command in
        *__guard_*|"for "*|"select "*|"case "*|"(("*) return 0 ;;
    esac
    __guard_previous=$command
    __guard_recent+=("$command")
    if [ ${#__guard_recent[@]} -gt $__guard_window ]; then
        __guard_recent=("${__guard_recent[@]:1}")
    fi
}


####################################################################################################
####################################################################################################
# As one of the command's functions returns: takes back the record the trap made before this one, of
# the function's last command again, so that command stands once among the recent commands.
__guard_returned() {
    __guard_lastarg=$1
    case " ${FUNCNAME[*]:1} " in
        *" __guard_"*) return 0 ;;
    esac
    if [ ${#__guard_recent[@]} -gt 0 ]; then
        __guard_recent=("${__guard_recent[@]:0:$(( ${#__guard_recent[@]} - 1 ))}")
    fi
    __guard_previous=$(__guard_last)
}

####################################################################################################
####################################################################################################
# Sets the traps, from a function of the guard's so that the trap skips its own lines. Each trap ends by
# naming the last argument of the command before it again: `$_` stays as that command left it.
__guard_start() {
    set -T
    trap '__guard_signalled' USR1
    trap '__guard_exit $? "${PIPESTATUS[@]}"' EXIT
    trap '__guard_debug "$_" "$BASH_COMMAND" "${PIPESTATUS[@]}"; : "$__guard_lastarg"' DEBUG
    trap '__guard_returned "$_"; : "$__guard_lastarg"' RETURN
    if [ "$__guard_after" = 0 ]; then
        __guard_arm
    fi
}
