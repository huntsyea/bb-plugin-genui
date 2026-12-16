import { describe, expect, it } from "vitest";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { branchPullRequest, gitPatches } from "./bb-plugins";
import { fakeCallRpc } from "./bb-plugins.testing";

function sdk(answers: Parameters<typeof fakeCallRpc>[0]) {
  return { plugins: fakeCallRpc(answers) } as unknown as BbPluginApi["sdk"];
}

const key = (path: string) => JSON.stringify(["env_a", { type: "all", mergeBaseBranch: "main" }, false, path, "current"]);
const row = (path: string) => ({ outcome: "available", patch: { path, patch: `@@ ${path}`, truncated: false } });

describe("gitPatches", () => {
  const target = { type: "all", mergeBaseBranch: "main" } as const;

  it("asks for one key per file and answers in the order asked, leaving out files BB has no row for", async () => {
    let asked: unknown;
    const bb = sdk({ patches: (input) => ((asked = input), { [key("b.ts")]: row("b.ts"), [key("a.ts")]: row("a.ts") }) });
    const answer = await gitPatches(bb, "env_a", target, ["a.ts", "gone.ts", "b.ts"]);
    expect(asked).toEqual({ keys: [key("a.ts"), key("gone.ts"), key("b.ts")] });
    expect(answer).toMatchObject({ outcome: "available", patches: [{ path: "a.ts" }, { path: "b.ts" }] });
  });

  it("answers with the failure when a file couldn't be read", async () => {
    const failed = { outcome: "unavailable", failure: { code: "unknown", message: "No git", workspacePath: "/w" } };
    const bb = sdk({ patches: () => ({ [key("a.ts")]: row("a.ts"), [key("b.ts")]: failed }) });
    expect(await gitPatches(bb, "env_a", target, ["a.ts", "b.ts"])).toEqual(failed);
  });
});

describe("branchPullRequest", () => {
  it("is unavailable when BB leaves the environment out", async () => {
    expect(await branchPullRequest(sdk({ pullRequests: () => ({}) }), "env_a")).toMatchObject({ outcome: "unavailable" });
  });
});
