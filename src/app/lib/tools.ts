// Client-side tool dispatcher for the Anam persona brain.
//
// Anam emits tool-call events; AnamLiveSession forwards each one to callTool,
// which proxies to the Supabase edge function. Secrets (CRM, calendar, Slack,
// PDL/Clearbit) live in the edge function — nothing here needs an API key.

import { edgePost } from "./api";
import type { AvaToolName } from "./ava-persona";

export type ToolResult = Record<string, unknown> | { error: string };

export async function callTool(
  name: AvaToolName | string,
  args: Record<string, unknown>,
): Promise<ToolResult> {
  try {
    return await edgePost<Record<string, unknown>, ToolResult>(
      `/make-server-ded60d15/ava/tools/${name}`,
      args,
    );
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
