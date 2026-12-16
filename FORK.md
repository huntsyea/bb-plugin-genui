# Fork notes

Local fork of [ComicBit/bb-plugin-genui](https://github.com/ComicBit/bb-plugin-genui).
`local/lean-skill` is our branch, pushed to `origin` (`huntsyea/bb-plugin-genui`). The `upstream` remote is fetch-only.

- **Base:** upstream `v0.3.2` (`d8cac8d`)
- **Installed in BB from:** this checkout (`bb plugin install <path>`). BB won't replace a Git install with a path: it has to be removed first, which deletes the plugin's stored data.

## Fork changes

- **Lean skill:** ordinary chats get only the bundled `genui` skill (`skills/genui/`), with no instructions or tools loaded up front. `bb genui ask` threads still get the full instructions.
- **CLI instead of tools:** `check_ui` and `ui_examples` are now `bb genui check` and `bb genui examples`.

## SDK pin

Pinned to `0.6.54`. Moving to `0.6.255` is a migration, not a repin: the type check fails because `environments.status`, `pullRequest`, `diffPatch` and `diffFiles` (`project/source.ts`, `project/environments.ts`) and `experimental_threadHeaderAction` (`app.tsx`) are gone from the typings. BB's replacements are the `bb--git` and `bb--github-pr-status` plugin RPCs and `experimental_threadAction` with `placement: "header"`. The tests alone don't catch this. Run `npm install` after `bb plugin types`, or the type check still reads the old SDK.
