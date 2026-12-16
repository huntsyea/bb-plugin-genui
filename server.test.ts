import type { PluginAgentConfigurationContext } from "@get-bb/plugin-sdk";
import { createFakePluginHost } from "@get-bb/plugin-sdk/testing";
import { describe, expect, it } from "vitest";
import plugin from "./server";

function makeContext(overrides?: {
  threadId?: string;
  parentThreadId?: string | null;
  providerId?: string;
  originPluginId?: string | null;
  audience?: string;
}): PluginAgentConfigurationContext {
  return {
    pluginMetadata: overrides?.audience !== undefined ? { audience: overrides.audience } : {},
    thread: {
      id: overrides?.threadId ?? "thr_test",
      title: null,
      parentThreadId: overrides?.parentThreadId ?? null,
      sourceThreadId: null,
    },
    project: {
      id: "proj_test",
      kind: "standard",
      name: "Test",
      gitRemoteUrl: null,
    },
    environment: {
      id: "env_test",
      name: null,
      path: "/tmp/test",
      branchName: null,
      workspaceProvisionType: null,
    },
    host: { id: "host_test", name: "local" },
    provider: {
      id: overrides?.providerId ?? "pi",
      model: "inkling-2-small",
      capabilities: { supportsNativeUserQuestion: false },
    },
    origin: {
      kind: overrides?.originPluginId ? "fork" : null,
      pluginId: overrides?.originPluginId ?? null,
    },
  };
}

describe("the plugin's settings and lean skill mode", () => {
  it("lists Animations, on by default, beside Web lookups", async () => {
    const host = createFakePluginHost({ pluginId: "genui", agentSkillIds: ["genui"] });
    await plugin(host.bb);
    expect(host.harness.registrations.settingsDescriptors).toMatchObject({
      animations: { type: "boolean", label: "Animations", default: true },
      webLookups: { type: "boolean", label: "Web lookups", default: true },
    });
  });

  it("registers zero eager agent tools and exposes only the genui skill to normal user threads", async () => {
    const host = createFakePluginHost({ pluginId: "genui", agentSkillIds: ["genui"] });
    await plugin(host.bb);
    expect(host.harness.registrations.agentTools).toEqual([]);
    const contribute = host.harness.registrations.instructionProvider!;

    // Normal top-level thread: skill only, zero eager instructions or tools.
    const normal = await host.harness.resolveAgentConfiguration(makeContext({ threadId: "thr_pi", providerId: "pi" }));
    expect(normal.tools).toEqual([]);
    expect(normal.skills).toEqual(["genui"]);
    expect(normal.instructions).toBeNull();
    expect(contribute({ threadId: "thr_pi", projectId: "proj_test" })).toBeNull();

    // Side chat also gets the skill only.
    const side = await host.harness.resolveAgentConfiguration(
      makeContext({ threadId: "thr_side", originPluginId: "side-chat" }),
    );
    expect(side.tools).toEqual([]);
    expect(side.skills).toEqual(["genui"]);
    expect(side.instructions).toBeNull();

    // Worker subthread gets nothing.
    const worker = await host.harness.resolveAgentConfiguration(
      makeContext({ threadId: "thr_worker", parentThreadId: "thr_pi" }),
    );
    expect(worker.tools).toEqual([]);
    expect(worker.skills).toEqual([]);
    expect(worker.instructions).toBeNull();

    // Explicit `bb genui ask` subthread still gets eager instructions.
    const ask = await host.harness.resolveAgentConfiguration(
      makeContext({ threadId: "thr_ask", parentThreadId: "thr_pi", audience: "person" }),
    );
    expect(ask.tools).toEqual([]);
    expect(ask.skills).toEqual(["genui"]);
    expect(ask.instructions).toBeTruthy();
    expect(contribute({ threadId: "thr_ask", projectId: "proj_test" })).toBeTruthy();
  });

  it("exposes check and examples on the bb genui CLI", async () => {
    const host = createFakePluginHost({ pluginId: "genui", agentSkillIds: ["genui"] });
    await plugin(host.bb);

    const ex = await host.harness.runCli(["examples", "Chart"]);
    expect(ex.exitCode).toBe(0);
    expect(ex.stdout).toContain("Chart(");

    const okCheck = await host.harness.runCli(["check", 'Card("Status", [Metric("Latency", "12ms", source: "illustrative")])']);
    expect(okCheck.exitCode).toBe(0);

    const badCheck = await host.harness.runCli(["check", "Card("]);
    expect(badCheck.exitCode).toBe(1);
  });
});
