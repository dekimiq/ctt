# New Chat Feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement task-by-task. Track work in SQL todos, not checkboxes.

**Goal:** Show accurately when changed tool exclusions take effect, provide convenient new-chat action and annotate tools not offered in the user's measured runtime.

**Architecture:** Keep pure catalog and HTML rendering in `src/catalog.ts` / `src/editor.ts`; keep VS Code commands, notifications and webview message handling in `src/extension.ts`. Preserve existing preset and configuration behavior. The verified built-in new-chat command in installed Code 1.148.0 is `workbench.action.chat.newChat`, but it is not a stable extension API: check command availability and show a helpful fallback if absent.

**Tech Stack:** VS Code extension API, TypeScript strict, esbuild, node:test.

**Spec:** User's manual measurements and approved discussion in this conversation; previous behavior documented in `README.md`.

## Constraints / decisions

- `excludedTools` takes effect for chats created **after** configuration changes, including when an older chat is still empty. No restart required. Do not claim to know the current chat's tool set.
- Preserve Lean (7 exclusions), Full (empty) and preset handling; no toast for each switch.
- After QuickPick preset selection, show `vscode.window.setStatusBarMessage('CTT: <name> applied · new chats only', 5000)`; status-bar tooltip permanently states new-chats-only.
- On first successful change, show one-time explanatory toast with Got it and Don't show again; store acknowledgment in `globalState` and do not show it on subsequent changes. Clarify whether dismissal counts as seen in implementation; default: persist as seen on first appearance to avoid repetitive prompts, and Don't show again explicitly confirms.
- After Apply in editor, display `Applied · new chats only` near buttons until a slider changes; button `New chat` executes verified command, with fallback to telling user to press `+` if unavailable. Also put `Changes apply to new chats only.` near Apply even before first change.
- `write_bash`/`apply_patch`: `notOffered: true` means **not offered in measured Claude configuration**, not universally unavailable. Render subdued without toggle, but keep existing excluded entries intact; do not add exclusions for unavailable tools. Essential safeguard remains for other tools.
- Remove inaccurate `read_agent`/`write_agent` descriptions. No token-estimate changes. No new-chat inference in status bar.
- Use `feat: ...` / `fix: ...` conventional commit messages with existing Co-authored-by trailer; no push.

## Tasks

### Task 1: Catalog annotations and editor display

**Files:** `src/catalog.ts`, `src/editor.ts`, `src/editor.test.ts`, `src/core.test.ts` (if needed).

**Interfaces:** Extend `Tool` with `notOffered?: boolean`; `renderEditor(data, nonce)` consumes it. Keep `draftExcluded(current, changes)` preserving unknown and existing excluded entries.

1. Write failing editor tests asserting absent switch for `write_bash` and `apply_patch`, visible `Not offered in this configuration` text, and unchanged switches for `bash`/`create`; test escape and existing exclusions where useful.
2. Run `node --import tsx --test src/editor.test.ts` and observe failure on missing behavior.
3. Set flags and correct both agent descriptions; render subdued noninteractive rows for flagged tools (ARIA description and contrast-conscious theme colors). Avoid dynamic unavailable toggle in messaging/HTML.
4. Run focused test, `npm test`, `npm run check`. Commit task.

### Task 2: New-chat-only feedback and command

**Files:** `src/editor.ts`, `src/editor.test.ts`, `src/extension.ts`; optionally `src/feedback.ts` and `src/feedback.test.ts` for a pure feedback state/message reducer.

**Interfaces:** Webview messages `apply`, `newChat`; extension sends `{type:'applied'}` on successful apply (not on failure) and never replaces a dirty draft when updating estimates; `vscode.commands.getCommands()` checks `workbench.action.chat.newChat` before execution. Existing `globalState` persists first-use reminder flag.

1. Write failing editor tests for visible static hint, New chat button/message, and success state that persists until next toggle. Add focused state tests if extracted to pure helper.
2. Run test RED; implement editor text/state and host message handling. Remove `repaint()` on apply if it wipes success state; provide explicit message and state synchronization instead. On `applyPreset`, transient status-bar message; on first successful change, one-time reminder, with no repeated popup. Handle command unavailable/failure with informative fallback.
3. Run focused test, `npm test`, `npm run check`, `npm run build`; commit task.

### Task 3: Documentation, packaging and validation

**Files:** `README.md`, `package.json` (version bump if needed for VSIX update).

1. Record manual measurements: Full 58, Lean 51, 5-tool preset 53; 23 exclusions remove only 21; confirmed names; new chat boundary including empty chat; unavailable two for tested configuration. Explain MCP tools variability, command version-dependence and no current-chat indication. Replace older `Not verified` claims only where manual evidence exists, keep untested remote/token measurements as unverified. Document one-time notice and new chat UI.
2. Verify `npm test && npm run package`, inspect VSIX version and bundled files, `git diff --check`; commit docs and generated manifest/lock if updated. Manual editor testing remains with the user, no changes to their real settings.

## Review focus

- A changed slider after Apply must replace success status with unsaved-changes status; no lingering false success.
- A failed or canceled Apply must not mark applied or open new chat automatically.
- Missing new-chat command must not crash/leave the user without a way forward.
- `write_bash`/`apply_patch` may be excluded in old settings: hiding toggles must not erase those exclusions.
- Toast must never repeat for every QuickPick or Apply.
