<p align="center">
  <img src="images/icon.png" alt="CTT logo" width="128" />
</p>

<h1 align="center">Copilot Tool Toggle</h1>

**Control your AI agent's context.** Choose which built-in tools Copilot Agent Host can use, without editing `settings.json` by hand. Switch between presets from the VS Code status bar, or toggle individual tools in a theme-aware editor.

Built-in Copilot tools currently appear as **Always Available** in **Chat: Open Customizations → Tools → Copilot**. CTT lets you manage their exclusions while [native controls are being requested](https://github.com/microsoft/vscode/issues/333134).

<p align="center">
  <img src="assets/status-bar.png" alt="Status bar" width="800">
</p>

## Features

- **Quick presets:** Lean disables subagent and canvas tools; Full clears all user-defined tool exclusions.
- **Custom presets:** Choose tools with switches, save a named preset, and select it later from the status bar.
- **Tool editor:** See grouped tools, descriptions, and approximate token counts. Essential tools require confirmation before being disabled.
- **Careful configuration updates:** Preserve other model settings and unrelated fields in `modelCapabilityOverrides`.

<p align="center">
  <img src="assets/settings-page.png" alt="Settings page" width="800">
</p>

## Install

CTT requires VS Code **1.148.0 or later**. **The Marketplace listing is not live yet.** Once the first release is published, search for **Copilot Tool Toggle** (`dekimiq.copilot-tool-toggle`) in VS Code Extensions, or install it from the [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=dekimiq.copilot-tool-toggle).

To try it before publication, build a local VSIX:

```bash
npm ci
npm test
npm run package
```

In VS Code, run **Extensions: Install from VSIX…**, choose `copilot-tool-toggle-0.1.0.vsix` (or the filename for the current version), and reload the window.

## Publishing a release

One-time setup (repository owner):

1. Create a [VS Code Marketplace publisher](https://marketplace.visualstudio.com/manage) with ID **`dekimiq`**, matching `package.json`'s `publisher`. If that ID is unavailable, choose a new ID **before the first publication** and update `package.json`, the Marketplace link above, and the Trusted Publishing policy accordingly. The extension ID is `dekimiq.copilot-tool-toggle` as long as those fields stay unchanged.
2. In GitHub repository settings, create an environment named **`marketplace`**. Set deployment branches and tags to **Selected branches and tags** and allow only `v*` tags; optionally enable required reviewers for manual approval. Restrict who can create/update `v*` tags with a [tag ruleset](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets). Environment restrictions alone do not control who can push tags.
3. In the publisher's **Trusted Publishing** settings, create a policy for GitHub owner `dekimiq`, repository `ctt`, workflow **`release.yml`**, environment **`marketplace`**. No Personal Access Token or GitHub secret is needed. See the [official publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#publish-with-github-actions-and-trusted-publishing).

For each release, update the version in `package.json` and `package-lock.json` (for example with `npm version patch --no-git-tag-version`), commit and push the change to `main`, then tag the commit with the exact version:

```bash
git tag v0.1.0 # replace with the version in package.json
git push origin v0.1.0
```

The [release workflow](.github/workflows/release.yml) accepts only `vMAJOR.MINOR.PATCH` tags matching `package.json` and pointing to a commit on `main`. It runs tests, builds the VSIX, lists its packaged files, publishes that VSIX to Marketplace via OIDC, then creates a GitHub Release with the same VSIX. Check `vsce ls` output before tagging if you add new files; do not include secrets in the package. If publication succeeds but GitHub Release creation fails, rerun **only the failed job** in GitHub Actions; rerunning the publish job for an already published version will fail.

## Use

1. Click **Copilot Tool Toggle** on the right side of the status bar. Choose **Lean**, **Full**, a saved preset, or **Customize presets**.
2. In the editor, **On means enabled**. Switches modify a draft; **Apply** writes it to your user settings. **Save as preset** stores the draft without applying it. **Reset to Full** turns everything on in the draft; click **Apply** to save the change.
3. Start a chat with **New chat** or `+` in Chat. **Changes affect only chats created afterward.** Even an empty chat created before the switch keeps its original tools; restarting VS Code is unnecessary.

Lean excludes `task`, `read_agent`, `write_agent`, `list_agents`, `list_canvas_capabilities`, `open_canvas`, and `invoke_canvas_action`. It leaves `ask_user` and `session_store_sql` enabled. Full removes every entry from `excludedTools`.


### Commands and settings

Find commands under **Copilot Tool Toggle:** in the Command Palette: pick or apply a preset, open the editor, add a tool by name, or open user settings JSON. For a keybinding, call `copilotToolToggle.applyPreset` with the preset name as its argument.

| Setting | Purpose |
| --- | --- |
| `copilotToolToggle.sortBy` | Tool order: `group` (default), `tokens`, or `name`. |
| `copilotToolToggle.presets` | Define named presets in settings, e.g. `{ "withoutCanvas": ["open_canvas"] }`. |
| `copilotToolToggle.showStatusBar` | Show or hide the status-bar item (default: `true`). |

Presets saved from the editor take precedence over settings-defined presets of the same name. Lean and Full are reserved names.

## How it works and limitations

CTT updates only `chat.agentHost.copilot.modelCapabilityOverrides["*"].excludedTools` in the **user settings of the active VS Code profile**. Lean and custom presets preserve exclusions for names outside the catalog; Full and Reset to Full clear them. Other models and fields, including `availableTools`, are left intact. If `availableTools` is set, CTT displays a warning; its precedence over exclusions in Agent Host has not been verified.

The editor shows **approximate**, dated tool-definition token counts from a user measurement on **October 29, 2026** (for example, `task` ≈ 6,360 tokens). Where no measurement exists, it tries VS Code's public tool metadata and model tokenizer, then a character-count estimate if available. Counts vary by model and runtime; they are **not a promise of tokens saved per request**. Sources are shown in the editor and the **Copilot Tool Toggle** output channel.

The catalog is intentionally limited: it does not enumerate every browser, session, MCP, or extension-provided tool. In the tested configuration, `write_bash` and `apply_patch` were not offered, so they appear without switches; another model might offer them. Aliases such as `powershell` and `rg` are not disabled automatically. Disabling essential tools can make the agent unable to read files or execute commands.

Updating this setting can remove comments **inside** its JSON object; comments elsewhere in `settings.json` were preserved in testing. CTT runs as a UI extension. Remote SSH/WSL behavior has not been tested. It does not send telemetry or make network requests.
