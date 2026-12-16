# Fork notes

Local fork of [ComicBit/bb-plugin-genui](https://github.com/ComicBit/bb-plugin-genui).
`local/lean-skill` is our branch, pushed to `origin` (`huntsyea/bb-plugin-genui`). The `upstream` remote is fetch-only.

- **Base:** upstream `v0.3.2` (`d8cac8d`)
- **Installed in BB from:** this checkout (`bb plugin install <path>`). BB won't replace a Git install with a path: it has to be removed first, which deletes the plugin's stored data.

## Fork changes

- **Lean skill:** ordinary chats get only the bundled `genui` skill (`skills/genui/`), with no instructions or tools loaded up front. `bb genui ask` threads still get the full instructions.
- **CLI instead of tools:** `check_ui` and `ui_examples` are now `bb genui check` and `bb genui examples`.
- **Plugin SDK 0.6.255 (BBP-94):** Git status, changed files, patches and pull requests come from BB's `bb--git` and `bb--github-pr-status` plugins (`project/bb-plugins.ts`) instead of the retired `bb.sdk.environments` calls. Needs BB 0.51, so the DOM overlay for BB without the code-fence slot (`ui/FenceOverlay.tsx`) is gone. If upstream changes those files, keep ours.

## Updating the SDK

Run `bb plugin types`, then `npm install`, then `npm run typecheck`. Without the install the type check reads the old SDK, and the tests pass either way.
