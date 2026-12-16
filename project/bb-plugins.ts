// Git status, changed files and patches from BB's Git plugin, and pull requests
// from its GitHub PR Status plugin. Both own this data since bb.sdk.environments
// stopped reading it. Each schema keeps only the fields the project components
// read; `bb plugin rpc inspect bb--git` prints the full contracts.
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { z } from "zod";

type Sdk = BbPluginApi["sdk"];

const GIT = "bb--git";
const PULL_REQUESTS = "bb--github-pr-status";

const notApplicable = z.object({ outcome: z.literal("not_applicable"), message: z.string() });
const unavailable = z.object({
  outcome: z.literal("unavailable"),
  failure: z.object({ code: z.string(), message: z.string(), workspacePath: z.string() }),
});

const status = z.discriminatedUnion("outcome", [
  z.object({
    outcome: z.literal("available"),
    workspace: z.object({
      branch: z.object({ defaultBranch: z.string() }),
      checkout: z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("branch"), branchName: z.string(), headSha: z.string().nullable() }),
        z.object({ kind: z.literal("detached"), headSha: z.string().nullable() }),
        z.object({ kind: z.literal("unborn"), branchName: z.string().nullable() }),
        z.object({ kind: z.literal("unknown"), reason: z.string() }),
      ]),
      mergeBase: z
        .object({
          aheadCount: z.number(),
          behindCount: z.number(),
          commits: z.array(
            z.object({ sha: z.string(), shortSha: z.string(), subject: z.string(), authorName: z.string(), authoredAt: z.number() }),
          ),
        })
        .nullable(),
      workingTree: z.object({
        files: z.array(z.unknown()),
        insertions: z.number(),
        deletions: z.number(),
        lineStatsComplete: z.boolean(),
      }),
    }),
  }),
  notApplicable,
  unavailable,
]);

const patch = z.object({ path: z.string(), patch: z.string(), truncated: z.boolean() });

const files = z.discriminatedUnion("outcome", [
  z.object({
    outcome: z.literal("available"),
    files: z.array(
      z.object({
        path: z.string(),
        previousPath: z.string().nullable(),
        changeKind: z.enum(["added", "copied", "deleted", "modified", "renamed", "type_changed"]),
        additions: z.number(),
        deletions: z.number(),
        binary: z.boolean(),
        loadMode: z.enum(["auto", "on_demand", "too_large"]),
        origin: z.enum(["tracked", "untracked"]),
      }),
    ),
    initialPatches: z.array(patch),
    truncated: z.boolean(),
  }),
  notApplicable,
  unavailable,
]);

const patchRows = z.record(
  z.string(),
  z.discriminatedUnion("outcome", [z.object({ outcome: z.literal("available"), patch }), notApplicable, unavailable]),
);

const pullRequestRows = z.record(
  z.string(),
  z.discriminatedUnion("outcome", [
    z.object({
      outcome: z.literal("available"),
      pullRequest: z.object({
        number: z.number(),
        title: z.string(),
        url: z.string(),
        state: z.enum(["open", "draft", "merged", "closed"]),
        baseRefName: z.string(),
        headRefName: z.string(),
        checks: z.object({
          state: z.enum(["passing", "failing", "pending", "no_checks", "unknown"]),
          passedCount: z.number(),
          failedCount: z.number(),
          pendingCount: z.number(),
          totalCount: z.number(),
        }),
        review: z.object({
          state: z.enum(["approved", "changes_requested", "review_requested", "review_required", "none"]),
          reviewRequestCount: z.number(),
        }),
        mergeability: z.object({ state: z.enum(["mergeable", "conflicts", "blocked", "draft", "unknown"]) }),
        attention: z.enum([
          "blocked",
          "changes_requested",
          "checks_failed",
          "checks_pending",
          "closed",
          "conflicts",
          "draft",
          "merged",
          "none",
          "queued",
          "ready_to_merge",
          "review_requested",
        ]),
        autoMerge: z.boolean(),
        inMergeQueue: z.boolean().nullable(),
        updatedAt: z.string(),
      }),
    }),
    z.object({ outcome: z.literal("absent") }),
    z.object({ outcome: z.literal("unavailable"), message: z.string() }),
  ]),
);

/** What a diff is measured against, as the Git plugin takes it. */
export type DiffTarget =
  | { readonly type: "uncommitted" }
  | { readonly type: "all"; readonly mergeBaseBranch: string }
  | { readonly type: "commit"; readonly sha: string };

/** The checkout's status, measured against `base` (its merge-base branch) when there is one. */
export function gitStatus(sdk: Sdk, environmentId: string, base: string | null) {
  return sdk.plugins.callRpc({
    pluginId: GIT,
    method: "workspaceStatus",
    input: { environmentId, ...(base === null ? {} : { mergeBaseBranch: base }) },
    outputSchema: status,
  });
}

/** The changed files, with the patches of small ones. */
export function gitFiles(sdk: Sdk, environmentId: string, target: DiffTarget) {
  return sdk.plugins.callRpc({
    pluginId: GIT,
    method: "files",
    input: { environmentId, target, ignoreWhitespace: false },
    outputSchema: files,
  });
}

/**
 * The patches of `paths` (at most 50), in order. The Git plugin takes one key
 * per file, whose last part is the revision `files` gave it; "current" reads
 * the file as it is now, like BB's own stand-in for the old diffPatch call.
 */
export async function gitPatches(sdk: Sdk, environmentId: string, target: DiffTarget, paths: readonly string[]) {
  const keys = paths.map((path) => JSON.stringify([environmentId, target, false, path, "current"]));
  const rows = await sdk.plugins.callRpc({ pluginId: GIT, method: "patches", input: { keys }, outputSchema: patchRows });
  const patches: z.infer<typeof patch>[] = [];
  for (const key of keys) {
    const row = rows[key];
    if (row === undefined) continue;
    if (row.outcome !== "available") return row;
    patches.push(row.patch);
  }
  return { outcome: "available" as const, patches };
}

/** The pull request of the environment's branch. */
export async function branchPullRequest(sdk: Sdk, environmentId: string) {
  const rows = await sdk.plugins.callRpc({
    pluginId: PULL_REQUESTS,
    method: "pullRequests",
    input: { keys: [environmentId] },
    outputSchema: pullRequestRows,
  });
  return rows[environmentId] ?? { outcome: "unavailable" as const, message: "BB returned no pull request status" };
}
