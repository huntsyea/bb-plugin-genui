---
name: genui
description: "Render interactive inline UI (```ui) or sandboxed mini-apps (```app) in BB chat: charts, diagrams, live calculators, interactive forms/choices that write answers to the user's composer, and live BB project diffs/PRs/test reports. Read before writing a ```ui or ```app block."
---

# Generative UI (`genui`)

Use ` ```ui ` (declarative components) or ` ```app ` (sandboxed HTML/JS mini-app) only when a visual, live calculator, interactive decision/form, or structured tool report adds value beyond prose. Write the answer as prose first; introduce the block and keep the conclusion in prose.

- Only the final message of your turn may hold a ` ```ui ` or ` ```app ` block.
- Wrap each ` ```ui ` block in one `Card(...)`.
- Read [references/reference.md](references/reference.md) for the complete 88-component catalog and code-work `Load(...)` recipes.
- Run `bb genui examples Chart,Map` (or `bb genui examples app`) for full working examples before using an unfamiliar component.
- Run `bb genui check --file <path>` (or pass a short spec directly) to validate files, images, or inputs before replying.

## Core ` ```ui ` syntax

One statement per line. `$x = 8` declares reactive state for inputs; `name = expr` names a value; `f = (a, b) => expr` defines a helper; bare expressions render. Named args go last: `Slider($n, 0, 10, label: "N")`.

Helpers: `round(x, d)`, `fmt(x, d)`, `sum`, `min`, `max`, `abs`, `entries`, `Load(path)`, `sqrt`, `floor`, `ceil`, `clamp`, `range(a, b, step?)`.

Data rule: `Load("path")`, `Snippet(path, from?, to?)`, and `Image(src)` read from the workspace, `$BB_THREAD_STORAGE`, or `/tmp`. Copy external tool screenshots there first. Never retype numbers a file holds; for manual numbers in `Table`/`Chart`/`Metric`, pass `source: "illustrative"|"user-provided"|URL`.

## Everyday components

- **Layout:** `Card(title, children)`, `Row(children)`, `Stack(children)`, `Grid(children, columns?)`, `Tabs(labels, children)`, `Details(title, children, open?)`
- **Data & code:** `Metric(label, value, note?, tone?)`, `Table(columns, rows)`, `Chart(type, labels, series, unit?, stacked?)`, `Diagram(mermaid, details?)`, `Snippet(path, from?, to?)`, `Diff(patch)`, `Json(value, label?)`
- **Live BB & engineering:** `Changes(target?, paths?)`, `Commits(limit?)`, `PullRequest()`, `Threads(ids?)`, `Environments()`, `Tests(results, title?)`, `Logs(text, command?, exitCode?)`, `Findings(items)`
- **Decisions & inputs (write picks to the user's composer):** `Plan(steps)`, `Decision(options, criteria)`, `Form(children)`, `Choice($v, options, label?)`, `Radio($v, options, label?)`, `Checklist($v, options, label?)`, `Slider($v, min, max, label?)`, `Button(label, action?)`, `FollowUps(questions)`

## Working examples

```ui
$seats = 10
$plan = "Pro"
price = $plan == "Pro" ? 29 : 12
Card("Estimate", [
  Row([Choice($plan, ["Basic", "Pro"]), Slider($seats, 1, 50, label: "Seats")]),
  Metric("Total a month", "$" + fmt(price * $seats))
])
```

```ui
$formats = []
$scope = ""
Card("Export options", [Form([
  Checklist($formats, ["CSV", "JSON", "XLSX"], label: "Formats"),
  Radio($scope, [{value: "Current view", detail: "Filtered rows"}, {value: "Everything"}], label: "Scope")
])])
```

```ui
Card("Which queue?", [Decision([
  {name: "pg-boss", scores: [4, 5], pros: ["Uses Postgres"]},
  {name: "BullMQ", scores: [5, 2], cons: ["Needs Redis"]}
], ["Throughput", "Ops cost"])])
```
