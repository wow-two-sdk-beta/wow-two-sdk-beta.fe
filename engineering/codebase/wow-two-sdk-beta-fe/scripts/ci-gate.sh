#!/usr/bin/env bash
# Pre-push gate: runs the release-fe validation (Install .. Packed consumer) as CI does, inside Docker.
# Usage and behavior: `pnpm gate --help`. Written for macOS bash 3.2 (no `timeout`, `flock`, assoc arrays, `wait -n`).
set -euo pipefail

IMAGE=${GATE_IMAGE:-mcr.microsoft.com/playwright:v1.62.1-noble}
CPUS=${GATE_CPUS:-4}
TMP_BASE=${TMPDIR:-/tmp}
TMP_BASE=${TMP_BASE%/}
OUT=${GATE_OUT:-$TMP_BASE/fe-gate}
LOCK_DIR=$TMP_BASE/fe-gate.lock
CONTAINER=fe-gate-$$
ALL_STEPS="install typecheck lint format test build playground smoke package"
PARALLEL_STEPS="typecheck lint format" # run at once in the one container; each keeps its END line and log section
TAIL_LINES=60
NL=$'\n'

STEPS=
STEPS_GIVEN=0
REF=
SINCE=
FULL_TESTS=0
PLAN_ONLY=0
ARCH=${GATE_ARCH:-}
ARCH_SET=
LOG=
CURRENT=setup
LOCK_HELD=0
CONTAINER_STARTED=0
SUMMARY_DONE=0
PAR_PIDS=
PAR_DIR=
TESTS_MODE=
TESTS_WHY=
TEST_CMD='pnpm test'
TEST_FILES=
FS_TESTS=
BASE=
BASE_DESC=
CHANGED=

usage() {
  cat <<'EOF'
Usage: pnpm gate [--steps a,b,c] [--arch amd64|arm64] [--since <ref>] [--full-tests] [--ref <git-ref>] [--plan]
Runs the release-fe CI checks in Docker (Playwright image, 4 CPUs, CI=true) so a push is red-free.
  Steps, CI order: install typecheck lint format test build playground smoke package (default all)
  --steps       a subset; install always runs first, build is added ahead of playground, smoke and package
                typecheck, lint and format run at once; each prints its own END line and keeps its log section
  --arch        container platform linux/<arch>; default the host's own (arm64 on Apple Silicon, native)
                amd64 is CI's exact platform, under Rosetta and slower: use it to reproduce a red CI run (--ref)
  Tests         default: only the affected tests, `vitest related --run <files>` across all projects
                changed = committed, uncommitted and untracked files under the package vs the base
                base = `git merge-base HEAD origin/main`; --since <ref> sets another base
                a src/ change also runs the tests that read src/ through node:fs (RenameDamage, FragmentRoots, ...)
                no changed src or test file: the test step prints `skipped (no affected tests)`
                the full suite runs when a changed file is an install, config or global test input:
                any package.json, pnpm-lock.yaml, pnpm-workspace.yaml, vite/vitest/tsconfig/eslint/prettier
                configs, apps/lib-source-alias.mjs, tests/** except *.test.ts, src/index.css and the token files
                src/foundation/themes/Tokens.ts, src/foundation/styles/enums/StyleTokens.ts;
                a package.json change to "version" alone (CI's release bump) does not force it
  --full-tests  the full suite (`pnpm test`), as CI runs it; --ref always runs the full suite
  --ref         validate the package dir at a git ref (git archive) instead of the working tree
  --plan        print the steps, arch, image state, changed files and test command, then exit; no lock, no run
  Source        working tree, uncommitted and untracked files included, minus node_modules/dist/.git
  Stops at the first failing step; a failing `test` still runs to completion. No bump, publish, tag or notes.
  Env           GATE_ARCH (host's)   GATE_CPUS (4)   GATE_OUT (log dir, default ${TMPDIR:-/tmp}/fe-gate)
                GATE_IMAGE (mcr.microsoft.com/playwright:v1.62.1-noble, its version must equal the lockfile's)
  Image         one pull per arch: docker pull --platform linux/<arch> <image>; Docker's classic image store
                keeps one platform per tag, so switching arch needs that pull again (layers stay cached)
  Cache         pnpm store in docker volume fe-gate-pnpm-store-<arch>; container fe-gate-<pid>, removed on exit
  Lock          one gate per host: ${TMPDIR:-/tmp}/fe-gate.lock holds the pid; a second run prints it and exits 3
  Log           $GATE_OUT/gate-<timestamp>.log has all output; stdout has step start/end lines with seconds
  Result        last line `GATE PASS|FAIL step=<name> log=<path> tests=affected|full|none arch=<arch>`
                `GATE PASS step=all` with any tests= value is the push signal; a subset adds `partial=yes`, no signal
                Exit 0 PASS, 1 FAIL, 2 usage or preflight, 3 lock. On FAIL the last 60 lines of each failing step
  Who           a checker runs it once before any push touching the package; a red log goes to ONE agent.
EOF
}

emit_summary() { # result step [extra]
  SUMMARY_DONE=1
  printf 'GATE %s step=%s log=%s%s%s%s\n' "$1" "$2" "${LOG:--}" "${3:+ $3}" \
    "${TESTS_MODE:+ tests=$TESTS_MODE}" "${ARCH_SET:+ arch=$ARCH}"
}

die() { # exit-code step message...
  local code=$1 step=$2
  shift 2
  printf '[gate] %s\n' "$*"
  if [ -n "$LOG" ]; then printf '[gate] %s\n' "$*" >>"$LOG"; fi
  emit_summary FAIL "$step"
  exit "$code"
}

mark() {
  if [ -n "$LOG" ]; then
    printf '[gate] %s %s\n' "$(date +%H:%M:%S)" "$*" | tee -a "$LOG"
  else
    printf '[gate] %s %s\n' "$(date +%H:%M:%S)" "$*"
  fi
}

on_exit() {
  local rc=$?
  trap - EXIT INT TERM HUP
  # shellcheck disable=SC2086 # a pid list
  if [ -n "$PAR_PIDS" ]; then kill $PAR_PIDS 2>/dev/null || true; fi
  if [ "$CONTAINER_STARTED" = 1 ]; then docker rm -f "$CONTAINER" >/dev/null 2>&1 || true; fi
  if [ -n "$PAR_DIR" ]; then rm -rf "$PAR_DIR"; fi
  if [ "$LOCK_HELD" = 1 ]; then rm -rf "$LOCK_DIR"; fi
  if [ "$SUMMARY_DONE" = 0 ]; then
    [ "$rc" -ne 0 ] || rc=1
    emit_summary FAIL "$CURRENT" "(interrupted or crashed, rc=$rc)"
  fi
  exit "$rc"
}
trap on_exit EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP

# --- arguments ---------------------------------------------------------------------------------
while [ $# -gt 0 ]; do
  case $1 in
    -h | --help) usage; SUMMARY_DONE=1; exit 0 ;;
    --steps) [ $# -ge 2 ] || die 2 usage "--steps needs a value"; STEPS=$2; STEPS_GIVEN=1; shift 2 ;;
    --steps=*) STEPS=${1#*=}; STEPS_GIVEN=1; shift ;;
    --ref) [ $# -ge 2 ] || die 2 usage "--ref needs a value"; REF=$2; shift 2 ;;
    --ref=*) REF=${1#*=}; shift ;;
    --arch) [ $# -ge 2 ] || die 2 usage "--arch needs a value"; ARCH=$2; shift 2 ;;
    --arch=*) ARCH=${1#*=}; shift ;;
    --since) [ $# -ge 2 ] || die 2 usage "--since needs a value"; SINCE=$2; shift 2 ;;
    --since=*) SINCE=${1#*=}; shift ;;
    --full-tests) FULL_TESTS=1; shift ;;
    --plan) PLAN_ONLY=1; shift ;;
    *) die 2 usage "unknown argument '$1' (see --help)" ;;
  esac
done

in_list() { case " $1 " in *" $2 "*) return 0 ;; *) return 1 ;; esac; }

WANT=
if [ "$STEPS_GIVEN" = 1 ]; then
  [ -n "$STEPS" ] || die 2 usage "--steps is empty (see --help)"
  for s in ${STEPS//,/ }; do
    in_list "$ALL_STEPS" "$s" || die 2 usage "unknown step '$s' (steps: $ALL_STEPS)"
    WANT="$WANT $s"
  done
else
  WANT=$ALL_STEPS
fi
# install first, build before its consumers, playground before smoke
if in_list "$WANT" smoke; then WANT="$WANT playground"; fi
if in_list "$WANT" playground || in_list "$WANT" smoke || in_list "$WANT" package; then WANT="$WANT build"; fi
WANT="$WANT install"
RUN_STEPS=
for s in $ALL_STEPS; do
  if in_list "$WANT" "$s"; then RUN_STEPS="$RUN_STEPS $s"; fi
done
RUN_STEPS=${RUN_STEPS# }
PARTIAL=0
for s in $ALL_STEPS; do
  in_list "$RUN_STEPS" "$s" || PARTIAL=1
done
PAR_RUN=
for s in $PARALLEL_STEPS; do
  if in_list "$RUN_STEPS" "$s"; then PAR_RUN="$PAR_RUN $s"; fi
done
PAR_RUN=${PAR_RUN# }

case $CPUS in '' | *[!0-9]* | 0) die 2 usage "GATE_CPUS must be a positive integer, got '$CPUS'" ;; esac

# --- arch: the host's own platform by default; amd64 reproduces CI exactly -----------------------
native_arch() { # hw.optional.arm64 stays 1 on Apple Silicon even when this shell runs under Rosetta
  if [ "$(sysctl -n hw.optional.arm64 2>/dev/null || true)" = 1 ]; then echo arm64; return 0; fi
  case $(uname -m) in arm64 | aarch64) echo arm64 ;; *) echo amd64 ;; esac
}
[ -n "$ARCH" ] || ARCH=$(native_arch)
case $ARCH in
  amd64 | x86_64) ARCH=amd64 ;;
  arm64 | aarch64) ARCH=arm64 ;;
  *) die 2 usage "--arch / GATE_ARCH must be amd64 or arm64, got '$ARCH'" ;;
esac
ARCH_SET=1
PLATFORM=linux/$ARCH
VOLUME=fe-gate-pnpm-store-$ARCH # keyed by arch: the two platforms never share native binaries

PKG=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)

# --- test plan: affected tests, computed on the host (the container copy has no .git) -------------
is_full_input() { # package-relative path; an install, config or global test input forces the full suite
  case $1 in
    pnpm-lock.yaml | pnpm-workspace.yaml) return 0 ;;
    apps/lib-source-alias.mjs) return 0 ;; # vitest.config.ts imports it
    src/index.css | src/foundation/themes/Tokens.ts | src/foundation/styles/enums/StyleTokens.ts) return 0 ;;
    tests/*.test.ts) return 1 ;;
    tests/*) return 0 ;; # setup files, the sequencer, harnesses, case lists, fixtures, types
  esac
  case ${1##*/} in
    package.json | vitest.config.* | vitest.workspace.* | vite.config.* | tsconfig*.json) return 0 ;;
    eslint.config.* | .eslintrc* | .prettierrc* | prettier.config.* | .prettierignore) return 0 ;;
  esac
  return 1
}
is_test_file() { case $1 in tests/*.test.ts) return 0 ;; *) return 1 ;; esac; }
is_src_file() { # code the tests import: the package source and the apps' sources (playground fixtures, atlas content)
  case $1 in src/* | apps/*/src/*) ;; *) return 1 ;; esac
  case $1 in *.ts | *.tsx | *.mts | *.cts | *.vue | *.js | *.mjs | *.cjs | *.css | *.json) return 0 ;; esac
  return 1
}
version_only() { # a package.json whose only change vs the base is "version": the CI release bump
  local lines
  lines=$(git -C "$PKG" diff -U0 --no-color --no-ext-diff "$BASE" -- "$1" 2>/dev/null | grep -E '^[+-]' |
    grep -vE '^(\+\+\+|---) ') || return 1
  ! printf '%s\n' "$lines" | grep -vE '^[+-][[:space:]]*"version":[[:space:]]*"[^"]*",?[[:space:]]*$' >/dev/null
}
classify() { # package-relative path -> full | version | related | deleted | ignored
  if is_full_input "$1"; then
    if [ "${1##*/}" = package.json ] && version_only "$1"; then echo version; else echo full; fi
  elif is_test_file "$1" || is_src_file "$1"; then
    if [ -e "$PKG/$1" ]; then echo related; else echo deleted; fi
  else
    echo ignored
  fi
}
count_lines() { if [ -n "$1" ]; then printf '%s\n' "$1" | wc -l | tr -d ' '; else echo 0; fi; }

plan_tests() { # sets TESTS_MODE TESTS_WHY TEST_CMD TEST_FILES FS_TESTS BASE BASE_DESC CHANGED
  local p kind related='' hits='' src_changed=0 short
  if ! in_list "$RUN_STEPS" test; then TESTS_MODE=none; TESTS_WHY="the test step is not selected"; return 0; fi
  if [ -n "$REF" ]; then TESTS_MODE=full; TESTS_WHY="--ref runs the full suite"; return 0; fi
  if [ "$FULL_TESTS" = 1 ]; then TESTS_MODE=full; TESTS_WHY="--full-tests"; return 0; fi
  if [ -n "$SINCE" ]; then
    BASE=$(git -C "$PKG" rev-parse --verify --quiet "$SINCE^{commit}" 2>/dev/null) ||
      die 2 usage "unknown --since ref '$SINCE'"
    BASE_DESC="--since $SINCE"
  elif BASE=$(git -C "$PKG" merge-base HEAD origin/main 2>/dev/null); then
    BASE_DESC="merge-base HEAD origin/main"
  else
    BASE=
    TESTS_MODE=full; TESTS_WHY="no merge-base with origin/main; --since <ref> sets a base"; return 0
  fi
  short=$(git -C "$PKG" rev-parse --short "$BASE")
  if ! CHANGED=$({ git -C "$PKG" -c core.quotePath=false diff --name-only --no-renames --relative "$BASE" &&
    git -C "$PKG" -c core.quotePath=false ls-files --others --exclude-standard; } | sort -u); then
    TESTS_MODE=full; TESTS_WHY="git could not list the changed files"; return 0
  fi
  while IFS= read -r p; do
    [ -n "$p" ] || continue
    kind=$(classify "$p")
    case $kind in
      full) hits="$hits $p" ;;
      related) related="$related$p$NL" ;;
    esac
    case $kind:$p in related:src/* | deleted:src/*) src_changed=1 ;; esac
  done <<EOF
$CHANGED
EOF
  if [ -n "$hits" ]; then
    TESTS_MODE=full; TESTS_WHY="full-suite input changed:$hits"; return 0
  fi
  if [ "$src_changed" = 1 ]; then # the import graph does not show these tests reading src/ through node:fs
    FS_TESTS=$(cd "$PKG" && grep -rlE "['\"](node:)?fs(/promises)?['\"]" tests --include='*.test.ts' | sort || true)
  fi
  TEST_FILES=$(printf '%s\n%s\n' "$related" "$FS_TESTS" | sed '/^$/d' | sort -u)
  if [ -z "$TEST_FILES" ]; then
    TESTS_MODE=none; TESTS_WHY="no changed src or test file vs $short ($BASE_DESC)"; return 0
  fi
  TESTS_MODE=affected
  TESTS_WHY="vitest related over $(count_lines "$TEST_FILES") files, changes vs $short ($BASE_DESC)"
  TEST_CMD='pnpm exec vitest related --run --passWithNoTests'
  while IFS= read -r p; do TEST_CMD="$TEST_CMD $(printf '%q' "$p")"; done <<EOF
$TEST_FILES
EOF
}

plan_report() { # the test plan in detail: for the log, and for --plan
  local p
  if [ -n "$CHANGED" ]; then
    printf '[gate] changed under the package vs %s (%s): %s file(s)\n' "$(git -C "$PKG" rev-parse --short "$BASE")" \
      "$BASE_DESC" "$(count_lines "$CHANGED")"
    while IFS= read -r p; do
      printf '  %-8s %s\n' "$(classify "$p")" "$p"
    done <<EOF
$CHANGED
EOF
  fi
  if [ -n "$FS_TESTS" ]; then
    printf '[gate] added for the src/ change, tests reading src/ through node:fs:\n'
    printf '%s\n' "$FS_TESTS" | sed 's/^/  /'
  fi
  if [ "$TESTS_MODE" != none ]; then printf '[gate] test command: %s\n' "$TEST_CMD"; fi
}

image_ok() { # the tag's image is the chosen platform; --platform also finds one platform of a multi-platform store
  local got
  got=$(docker image inspect --format '{{.Os}}/{{.Architecture}}' "$IMAGE" 2>/dev/null) || return 1
  [ "$got" = "$PLATFORM" ] && return 0
  docker image inspect --platform "$PLATFORM" "$IMAGE" >/dev/null 2>&1
}
PULL_FIX="docker pull --platform $PLATFORM $IMAGE"

plan_tests

if [ "$PLAN_ONLY" = 1 ]; then
  printf '[gate] steps: %s (at once: %s)\n' "$RUN_STEPS" "${PAR_RUN:-none}"
  printf '[gate] pkg: %s\n' "$PKG"
  printf '[gate] arch: %s  platform: %s  volume: %s  cpus: %s\n' "$ARCH" "$PLATFORM" "$VOLUME" "$CPUS"
  if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    if image_ok; then img=present; else img="missing, run: $PULL_FIX"; fi
  else
    img="unknown (Docker is not responding)"
  fi
  printf '[gate] image: %s for %s: %s\n' "$IMAGE" "$PLATFORM" "$img"
  printf '[gate] tests=%s: %s\n' "$TESTS_MODE" "$TESTS_WHY"
  plan_report
  SUMMARY_DONE=1
  printf 'GATE PLAN steps=%s%s tests=%s arch=%s\n' "${RUN_STEPS// /,}" "${REF:+ src=$REF}" "$TESTS_MODE" "$ARCH"
  exit 0
fi

# --- host lock: one gate at a time ---------------------------------------------------------------
pid_alive() { kill -0 "$1" 2>/dev/null || ps -p "$1" >/dev/null 2>&1; }
pid_is_gate() { # a live pid that is not a gate (pid reuse after a crash) is a stale holder
  local cmd
  cmd=$(ps -p "$1" -o command= 2>/dev/null || true)
  if [ -z "$cmd" ]; then return 0; fi
  case $cmd in *ci-gate.sh*) return 0 ;; *) return 1 ;; esac
}

refuse() {
  printf '[gate] %s\n' "$*"
  emit_summary FAIL lock "(another gate holds the host)"
  exit 3
}

acquire_lock() {
  local holder hlog
  for _ in 1 2 3; do
    if mkdir "$LOCK_DIR" 2>/dev/null; then
      printf '%s\n' "$$" >"$LOCK_DIR/pid"
      LOCK_HELD=1
      return 0
    fi
    holder=$(cat "$LOCK_DIR/pid" 2>/dev/null || true)
    if [ -z "$holder" ]; then sleep 1; holder=$(cat "$LOCK_DIR/pid" 2>/dev/null || true); fi
    if [ -n "$holder" ] && pid_alive "$holder" && pid_is_gate "$holder"; then
      hlog=$(cat "$LOCK_DIR/log" 2>/dev/null || echo unknown)
      refuse "another gate is running: pid $holder, log $hlog. One full suite at a time on this host; wait for it. If pid $holder is not a gate: rm -rf $LOCK_DIR"
    fi
    mv "$LOCK_DIR" "$LOCK_DIR.stale.$$" 2>/dev/null && rm -rf "$LOCK_DIR.stale.$$" || true
  done
  refuse "could not take the lock $LOCK_DIR"
}
acquire_lock

# --- log -----------------------------------------------------------------------------------------
mkdir -p "$OUT" || die 2 preflight "cannot create GATE_OUT $OUT"
OUT=$(cd "$OUT" && pwd -P)
LOG=$OUT/gate-$(date +%Y%m%d-%H%M%S).log
: >"$LOG"
printf '%s\n' "$LOG" >"$LOCK_DIR/log"
{
  printf '[gate] steps: %s (at once: %s)\n' "$RUN_STEPS" "${PAR_RUN:-none}"
  printf '[gate] pkg: %s\n' "$PKG"
  printf '[gate] image: %s  platform: %s  cpus: %s  container: %s  volume: %s\n' "$IMAGE" "$PLATFORM" "$CPUS" \
    "$CONTAINER" "$VOLUME"
} | tee -a "$LOG"
plan_report >>"$LOG"
mark "tests=$TESTS_MODE: $TESTS_WHY"
if [ "$PARTIAL" = 1 ]; then mark "partial run: a PASS here is not a push signal"; fi

# --- preflight -----------------------------------------------------------------------------------
CURRENT=preflight
command -v docker >/dev/null 2>&1 || die 2 preflight "docker CLI not found"
docker info >/dev/null 2>&1 || die 2 preflight "Docker is not responding: start Docker Desktop and rerun"
ncpu=$(docker info --format '{{.NCPU}}' 2>/dev/null || echo 0)
[ "$ncpu" -ge "$CPUS" ] 2>/dev/null || die 2 preflight "the Docker VM has $ncpu CPUs, GATE_CPUS=$CPUS needs more: raise CPUs in Docker Desktop or lower GATE_CPUS"
image_ok || die 2 preflight "image $IMAGE is not local for $PLATFORM; run: $PULL_FIX"

REPO_ROOT=
REL=
if [ -n "$REF" ]; then
  REPO_ROOT=$(git -C "$PKG" rev-parse --show-toplevel 2>/dev/null) || die 2 preflight "--ref needs a git checkout"
  REL=$(git -C "$PKG" rev-parse --show-prefix)
  git -C "$REPO_ROOT" rev-parse --verify --quiet "$REF^{commit}" >/dev/null || die 2 preflight "unknown git ref '$REF'"
  lock_text() { git -C "$REPO_ROOT" show "$REF:${REL}pnpm-lock.yaml"; }
else
  lock_text() { cat "$PKG/pnpm-lock.yaml"; }
fi
lock_pw=$(lock_text | sed -nE 's/^  playwright@([0-9][0-9.]*):.*/\1/p' | sort -u | tr '\n' ' ')
lock_pw=${lock_pw% }
img_pw=$(printf '%s' "${IMAGE##*:}" | sed -nE 's/^v?([0-9]+\.[0-9]+\.[0-9]+).*/\1/p')
[ -n "$lock_pw" ] || die 2 preflight "no playwright@<version> entry in pnpm-lock.yaml; cannot match the image"
[ -n "$img_pw" ] || die 2 preflight "cannot read a playwright version from GATE_IMAGE tag '${IMAGE##*:}' (expected v<x.y.z>-<distro>)"
if [ "$lock_pw" != "$img_pw" ]; then
  die 2 preflight "playwright mismatch: pnpm-lock.yaml pins $lock_pw, image tag is $img_pw. Fix: docker pull --platform $PLATFORM mcr.microsoft.com/playwright:v$lock_pw-noble, then GATE_IMAGE=mcr.microsoft.com/playwright:v$lock_pw-noble pnpm gate, and update the default in scripts/ci-gate.sh"
fi

for name in $(docker ps --filter 'name=^fe-gate-' --format '{{.Names}}' 2>/dev/null || true); do
  [ "$name" = "$CONTAINER" ] || refuse "container $name is still running (pid ${name#fe-gate-}): another gate, or a crashed one. If its gate is gone: docker rm -f $name"
done

# --- run helpers ---------------------------------------------------------------------------------
bg() { # run "$@" with output into the log; waiting on a background job keeps signals deliverable
  "$@" >>"$LOG" 2>&1 &
  local pid=$!
  if wait "$pid"; then return 0; else return $?; fi
}

copy_worktree() {
  COPYFILE_DISABLE=1 tar -C "$PKG" -cf - --no-xattrs \
    --exclude node_modules --exclude dist --exclude .git --exclude coverage --exclude .turbo --exclude .cache \
    --exclude .vitest-attachments --exclude __screenshots__ --exclude .DS_Store . |
    docker exec -i "$CONTAINER" tar -xf - -C /work --no-same-owner
}

copy_ref() {
  local strip
  strip=$(printf '%s' "$REL" | tr -cd '/' | wc -c | tr -d ' ')
  git -C "$REPO_ROOT" archive --format=tar "$REF" -- "${REL:-.}" |
    docker exec -i "$CONTAINER" tar -xf - -C /work --strip-components="$strip" --no-same-owner
}

in_container() { docker exec -w /work "$CONTAINER" bash -c "$1"; }

fail_step() { # step first-log-line
  local step=$1 first=$2
  {
    printf '[gate] last %s lines of %s:\n' "$TAIL_LINES" "$step"
    tail -n +"$first" "$LOG" | tail -n "$TAIL_LINES"
    printf '[gate] full log: %s\n' "$LOG"
  }
  emit_summary FAIL "$step"
  exit 1
}

step_cmd() {
  case $1 in
    install) echo 'pnpm install --frozen-lockfile' ;;
    typecheck) echo 'pnpm typecheck' ;;
    lint) echo 'pnpm lint' ;;
    format) echo 'pnpm format:check' ;;
    test) printf '%s\n' "$TEST_CMD" ;;
    build) echo 'pnpm build' ;;
    playground) echo 'pnpm --filter playground build' ;;
    smoke) echo 'node apps/playground/tests/gallery-smoke.mjs' ;;
    package) echo 'pnpm check:package --install --output /tmp/fe.tgz' ;;
  esac
}

run_parallel() { # steps... — all at once; each writes its own section, appended to the log in order when all end
  local s sp failed='' pids=''
  PAR_DIR=$(mktemp -d "$TMP_BASE/fe-gate-par.XXXXXX")
  printf '[gate] %s at once: %s; each section follows when all end\n' "$(date +%H:%M:%S)" "$*" >>"$LOG"
  for s in "$@"; do
    printf '[gate] %s START %s: %s\n' "$(date +%H:%M:%S)" "$s" "$(step_cmd "$s")" | tee "$PAR_DIR/$s.log"
    (
      trap - EXIT INT TERM HUP
      t0=$(date +%s)
      if in_container "$(step_cmd "$s")" >>"$PAR_DIR/$s.log" 2>&1; then rc=0; else rc=$?; fi
      if [ "$rc" = 0 ]; then result=ok; else result="fail rc=$rc"; fi
      printf '[gate] %s END   %s %s %ss\n' "$(date +%H:%M:%S)" "$s" "$result" "$(($(date +%s) - t0))" |
        tee -a "$PAR_DIR/$s.log"
      exit "$rc"
    ) &
    PAR_PIDS="$PAR_PIDS $!"
    pids="$pids $s:$!"
  done
  for sp in $pids; do
    if wait "${sp#*:}"; then :; else failed="$failed ${sp%%:*}"; fi
  done
  PAR_PIDS=
  for s in "$@"; do cat "$PAR_DIR/$s.log" >>"$LOG"; done
  if [ -n "$failed" ]; then
    for s in $failed; do
      printf '[gate] last %s lines of %s:\n' "$TAIL_LINES" "$s"
      tail -n "$TAIL_LINES" "$PAR_DIR/$s.log"
    done
    printf '[gate] full log: %s\n' "$LOG"
    rm -rf "$PAR_DIR"
    PAR_DIR=
    failed=${failed# }
    emit_summary FAIL "${failed// /,}"
    exit 1
  fi
  rm -rf "$PAR_DIR"
  PAR_DIR=
}

# --- setup: container, source, tools -------------------------------------------------------------
CURRENT=setup
first=$(($(wc -l <"$LOG") + 1))
t0=$(date +%s)
mark "START setup (container $CONTAINER, $PLATFORM, source ${REF:-working tree})"
docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
CONTAINER_STARTED=1
bg docker run -d --name "$CONTAINER" --platform "$PLATFORM" --cpuset-cpus="0-$((CPUS - 1))" --init --shm-size=1g \
  -v "$VOLUME:/store" -e CI=true -e NO_COLOR=1 -e COREPACK_HOME=/store/corepack \
  -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 -e npm_config_store_dir=/store/pnpm \
  --entrypoint sleep "$IMAGE" infinity || fail_step setup "$first"
bg docker exec "$CONTAINER" mkdir -p /work || fail_step setup "$first"
if [ -n "$REF" ]; then bg copy_ref || fail_step setup "$first"; else bg copy_worktree || fail_step setup "$first"; fi
# check-capabilities reads `git ls-files`, so the copy needs a git index; pnpm comes from packageManager via corepack
# shellcheck disable=SC2016
bg in_container 'git init -q && git add -A && corepack enable && echo "node $(node -v) pnpm $(pnpm -v) arch $(uname -m) nproc $(nproc) store $(pnpm store path)" && ls /work | head -40' || fail_step setup "$first"
mark "END   setup ok $(($(date +%s) - t0))s"

# --- steps ---------------------------------------------------------------------------------------
PAR_DONE=0
for step in $RUN_STEPS; do
  CURRENT=$step
  if in_list "$PARALLEL_STEPS" "$step"; then
    if [ "$PAR_DONE" = 0 ]; then
      PAR_DONE=1
      CURRENT=${PAR_RUN// /,}
      # shellcheck disable=SC2086 # a step list
      run_parallel $PAR_RUN
    fi
    continue
  fi
  if [ "$step" = test ] && [ "$TESTS_MODE" = none ]; then
    mark "END   test skipped (no affected tests) 0s"
    continue
  fi
  t0=$(date +%s)
  if [ "$step" = test ] && [ "$TESTS_MODE" = affected ]; then
    mark "START test: vitest related over $(count_lines "$TEST_FILES") files (tests=affected, command in the log)"
    printf '[gate] %s\n' "$TEST_CMD" >>"$LOG"
  else
    mark "START $step: $(step_cmd "$step")"
  fi
  first=$(($(wc -l <"$LOG") + 1))
  if bg in_container "$(step_cmd "$step")"; then
    mark "END   $step ok $(($(date +%s) - t0))s"
  else
    rc=$?
    mark "END   $step fail rc=$rc $(($(date +%s) - t0))s"
    fail_step "$step" "$first"
  fi
done

if [ "$PARTIAL" = 1 ]; then
  emit_summary PASS "${RUN_STEPS// /,}" "partial=yes${REF:+ src=$REF}"
else
  emit_summary PASS all "${REF:+src=$REF}"
fi
