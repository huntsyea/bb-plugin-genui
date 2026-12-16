// A bb.sdk.plugins for tests: answers by RPC method and checks each answer
// against the schema the caller passed, as BB does.
import type { z } from "zod";

export function fakeCallRpc(answers: Record<string, (input: unknown) => unknown>) {
  return {
    callRpc: async ({ method, input, outputSchema }: { method: string; input: unknown; outputSchema: z.ZodType }) => {
      const answer = answers[method];
      if (answer === undefined) throw new Error(`No fake for ${method}`);
      return outputSchema.parse(answer(input));
    },
  };
}
