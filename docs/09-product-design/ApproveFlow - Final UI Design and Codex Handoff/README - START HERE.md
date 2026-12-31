# ApproveFlow — Approved UI Design Package

> **System Explorer superseded · 17 December 2026 ICT.** The design archive retains its Explorer references. Grafana OSS local is the selected direction, with implementation awaiting review. [Impact assessment](../../10-implementation/j1-observability-impact-assessment.md)

**Design lock:** 16 December 2026 (ICT).  
**Repo:** existing `approveflow-subscription-spec` / `feat/live-demo`.

This archive is the final design handoff for cross-page UI implementation. It supersedes the earlier combined UI review and old interaction handoffs. Do not provide the older variant-gallery designs to Codex.

## Package contents

| File | Use |
|---|---|
| ApproveFlow - Customer App UI Baseline.pdf | 62 design boards; one actual condition or screen per board, NOT 62 routes. |
| ApproveFlow - System Explorer UI.pdf | **Superseded.** Historical design of the standalone operator frontend. |
| ApproveFlow - Split App Design Handoff.md | Approved layout, shared UI contract, interaction rules, state-to-board map (39 subscription states), architectural boundaries. |
| ApproveFlow - AP Support Launcher.png | Closed-state global bottom-right headset. |
| ApproveFlow - AP Support Open Panel.png | Open chat panel example; globally mounted on the Customer App. |
| ApproveFlow - Codex UI Implementation Prompt.md | Full implementation task and acceptance checklist. |

## How to use

1. Extract this archive into a folder accessible to Codex (e.g., `docs/09-product-design/approved-ui/` in the existing repo if consistent with its structure).
2. Open the existing local repository in Codex and verify the current branch is `feat/live-demo`. Preserve all local changes.
3. Copy the prompt from the included Markdown prompt file into the Codex task. Point Codex to the extracted folder if needed. Use only this package for final UI decisions.
4. Review Customer App changes on the local Customer App before committing, pushing or deploying.

## Precedence and scope

The visual PDFs and interaction handoff govern the approved UI. The existing canonical BA specifications, repo source, authoritative API/catalogue/runtime data govern business behavior. The original two client design boards are retained unchanged as references; apply the new global shell and AP Support launcher in implementation. Visual values are illustrative. There is no new authorization to implement out-of-scope CRUD, Reports/Analytics, settings, AI mutations or extra telemetry. Actual backend/AI/auth integration gaps must be reported, not hidden by mock success.

This package is static design + implementation instructions, not source code, deployed apps, or test evidence.
