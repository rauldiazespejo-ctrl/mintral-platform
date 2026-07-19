import { afterEach, describe, expect, it, vi } from "vitest";
import { chatCompletion, getAIProviderStatus, hasAIKey } from "../lib/ai";

const managedVariables = [
  "AI_PROVIDER",
  "AI_FALLBACK_PROVIDERS",
  "ZAI_API_KEY",
  "ZAI_API_BASE",
  "ZAI_MODEL",
  "KIMI_API_KEY",
  "KIMI_API_BASE",
  "KIMI_MODEL",
  "OPENAI_API_KEY",
] as const;

afterEach(() => {
  for (const variable of managedVariables) delete process.env[variable];
  vi.unstubAllGlobals();
});

describe("AI provider selection", () => {
  it("selects Z.AI without requiring an OpenAI-style key prefix", () => {
    process.env.AI_PROVIDER = "zai";
    process.env.ZAI_API_KEY = "id.secret";
    expect(hasAIKey()).toBe(true);
    expect(getAIProviderStatus()).toEqual({ configured: true, primary: "zai", fallbacks: [] });
  });

  it("uses the official Z.AI endpoint and configured model", async () => {
    process.env.AI_PROVIDER = "zai";
    process.env.ZAI_API_KEY = "id.secret";
    process.env.ZAI_MODEL = "glm-5.1";
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: "OK" } }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(chatCompletion("system", "user")).resolves.toBe("OK");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.z.ai/api/paas/v4/chat/completions",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"model":"glm-5.1"'),
      }),
    );
  });

  it("falls back to Moonshot when Z.AI is unavailable", async () => {
    process.env.AI_PROVIDER = "zai";
    process.env.AI_FALLBACK_PROVIDERS = "kimi";
    process.env.ZAI_API_KEY = "id.secret";
    process.env.KIMI_API_KEY = "sk-kimi";
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "balance" }), { status: 429 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: "fallback" } }] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(chatCompletion("system", "user")).resolves.toBe("fallback");
    expect(fetchMock).toHaveBeenNthCalledWith(2, "https://api.moonshot.ai/v1/chat/completions", expect.any(Object));
  });

  it("reports no provider when no credentials exist", () => {
    expect(getAIProviderStatus()).toEqual({ configured: false, primary: null, fallbacks: [] });
  });
});
