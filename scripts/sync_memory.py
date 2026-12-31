"""Refresh only the public, machine-owned section from committed Git data."""
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = "mindynguyen-ba/approveflow-subscription-spec"
REGISTER = "docs/07-governance-and-decisions/architecture-decisions.md"
START = "<!-- approveflow:sync:start -->"
END = "<!-- approveflow:sync:end -->"
AREAS = {
    "handoff": (("AGENTS.md", "CLAUDE.md", ".agents/", ".codex/", ".claude/",
                 ".github/workflows/memory.yml", "scripts/memory_", "scripts/sync_memory",
                 "tests/test_memory"), "check the memory run and hook output"),
    "governance": (("docs/07-",), "compare changed decisions with affected rules and acceptance criteria"),
    "specs": (("spec-cards/", "docs/0"), "trace the affected stories to rules, exceptions and UAT"),
    "app": (("apps/",), "check impacted UI and API tests against the story"),
    "data": (("supabase/",), "verify tenant boundaries and SQL invariants with synthetic fixtures"),
    "evidence": (("docs/11-", "observability/"), "review the environment and scope of the evidence"),
    "checks": (("tests/", "scripts/"), "review repository validation and test results"),
    "docs": (("README.md", "docs/"), "compare the documented scope with release evidence"),
}


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT).decode("utf-8", "replace")


def area(path):
    return next((label for label, (prefixes, _) in AREAS.items()
                 if path.startswith(prefixes)), "other")


def updates():
    history = git("log", "--first-parent", "-4", "--format=%H %cs", "--", ".",
                  ":(exclude)MEMORY.md").splitlines()
    if not history:
        raise ValueError("No project history")
    checks = []
    for entry in history:
        sha, day = entry.split()
        paths = git("show", "--format=", "--first-parent", "--no-renames",
                    "--name-only", "-z", sha).split("\0")
        touched = {area(path) for path in paths if path and path != "MEMORY.md"}
        if not checks:
            checks = [hint for label, (_, hint) in AREAS.items() if label in touched][:2]
            checks = checks or ["inspect the commit diff and affected checks"]
        title = plain(git("show", "-s", "--format=%s", sha).strip())[:100]
        yield (f"- {day} [{sha[:8]}](https://github.com/{REPO}/commit/{sha})"
               f" · {', '.join(sorted(touched)) or 'repository'} · {title or 'Project update'}")
    yield "\n**Suggested checks for the latest change** — " + ". Then ".join(checks) + "."


def decisions(source):
    """Use only statement and rationale from the tracked decision table."""
    result = {}
    for row in source.splitlines():
        if not row.startswith("|"):
            continue
        fields = [cell.strip().strip(chr(96)) for cell in row.split("|")[1:-1]]
        if len(fields) >= 3 and re.fullmatch(r"DEC-[A-Z0-9-]+", fields[0]):
            result[fields[0]] = fields[1:3]
    return result


def plain(value):
    # Keep arbitrary Markdown links, HTML and mentions out of generated context.
    text = re.sub(r"[^\w .,;:()’'/%+–—-]", "", value)
    return text if len(text) <= 280 else text[:277] + "…"


def decision_summary():
    source = git("show", "HEAD:" + REGISTER)
    current = decisions(source)
    if not current:
        raise ValueError("Decision register format changed")
    history = git("log", "--first-parent", "-6", "--format=%H", "--", REGISTER).splitlines()
    recent = []
    after = current
    for sha in history[1:]:
        before = decisions(git("show", sha + ":" + REGISTER))
        recent.extend(key for key in after if after[key] != before.get(key)
                      and key in current and key not in recent)
        after = before
        if len(recent) >= 2:
            break
    defaults = [key for key in ("DEC-UPG-01", "DEC-UPG-02") if key in current]
    chosen = (recent or defaults or list(current))[:2]
    yield f"\n**[Decision register]({REGISTER})** · {len(current)} entries. Selected statements and reasons\n"
    for key in chosen:
        statement, reason = current[key]
        yield f"- {key} — {plain(statement)} **Reason** — {plain(reason)}"


def public_notes():
    # Only explicitly labelled lines from the latest published project commit.
    msg = git("log", "--first-parent", "-1", "--format=%B", "--", ".", ":(exclude)MEMORY.md")
    labels = {"why": "Reason", "rationale": "Reason", "lý do": "Reason",
              "trade-off": "Trade-off", "tradeoff": "Trade-off", "đánh đổi": "Trade-off",
              "next": "Next", "next action": "Next", "tiếp theo": "Next",
              "decision": "Decision", "quyết định": "Decision"}
    notes = {}
    for line in msg.splitlines():
        label, sep, value = line.strip(" -").partition(":")
        key = labels.get(label.lower())
        if sep and key and value.strip():
            notes[key] = plain(value.strip())[:180]
    if notes:
        yield "\n**Latest commit notes** · For review only\n"
        for key, text in notes.items():
            yield f"- {key} — {text}"


def render(body):
    if body.count(START) != 1 or body.count(END) != 1:
        raise ValueError("Expected one memory marker pair")
    head, rest = body.split(START)
    old, tail = rest.split(END)
    if "\n## " in old or len(old) > 6000:
        raise ValueError("Unexpected content inside generated block")
    block = "\n".join([START, "", *updates(), *public_notes(), *decision_summary(), "", END])
    return head + block + tail


def main():
    path = ROOT / "MEMORY.md"
    if path.is_symlink() or not path.is_file():
        raise ValueError("Expected tracked MEMORY.md")
    body = path.read_bytes().decode("utf-8")
    result = render(body)
    if result != body:
        path.write_bytes(result.encode("utf-8"))
    print("Memory refreshed" if result != body else "Memory already current")


if __name__ == "__main__":
    main()
