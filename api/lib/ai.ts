type AIProviderName = "zai" | "kimi" | "openai";

type AIProvider = {
  name: AIProviderName;
  apiKey: string;
  baseUrl: string;
  model: string;
};

const PROVIDER_NAMES: AIProviderName[] = ["zai", "kimi", "openai"];

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, "");
}

function providerConfig(name: AIProviderName): AIProvider | null {
  const configs: Record<AIProviderName, AIProvider> = {
    zai: {
      name: "zai",
      apiKey: process.env.ZAI_API_KEY ?? "",
      baseUrl: normalizeBaseUrl(process.env.ZAI_API_BASE ?? "https://api.z.ai/api/paas/v4"),
      model: process.env.ZAI_MODEL ?? "glm-5.1",
    },
    kimi: {
      name: "kimi",
      apiKey: process.env.KIMI_API_KEY ?? "",
      baseUrl: normalizeBaseUrl(process.env.KIMI_API_BASE ?? "https://api.moonshot.ai/v1"),
      model: process.env.KIMI_MODEL ?? "moonshot-v1-8k",
    },
    openai: {
      name: "openai",
      apiKey: process.env.OPENAI_API_KEY ?? "",
      baseUrl: normalizeBaseUrl(process.env.OPENAI_API_BASE ?? "https://api.openai.com/v1"),
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    },
  };
  return configs[name].apiKey ? configs[name] : null;
}

function parseProviderName(value: string | undefined): AIProviderName | null {
  const normalized = value?.trim().toLowerCase();
  return PROVIDER_NAMES.find((name) => name === normalized) ?? null;
}

function configuredProviders(): AIProvider[] {
  const available = PROVIDER_NAMES.filter((name) => providerConfig(name));
  const requestedPrimary = parseProviderName(process.env.AI_PROVIDER);
  const primary = requestedPrimary && available.includes(requestedPrimary)
    ? requestedPrimary
    : available[0];
  if (!primary) return [];

  const requestedFallbacks = (process.env.AI_FALLBACK_PROVIDERS ?? "")
    .split(",")
    .map((name) => parseProviderName(name))
    .filter((name): name is AIProviderName => Boolean(name));
  const order = [primary, ...requestedFallbacks.filter((name) => name !== primary)];
  return order.flatMap((name) => {
    const config = providerConfig(name);
    return config ? [config] : [];
  });
}

export function getAIProviderStatus() {
  const providers = configuredProviders();
  return {
    configured: providers.length > 0,
    primary: providers[0]?.name ?? null,
    fallbacks: providers.slice(1).map((provider) => provider.name),
  };
}

export function hasAIKey(): boolean {
  return getAIProviderStatus().configured;
}

async function requestCompletion(
  provider: AIProvider,
  systemPrompt: string,
  userPrompt: string,
  temperature: number,
): Promise<string> {
  const response = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept-Language": "en-US,en",
      Authorization: `Bearer ${provider.apiKey}`,
    },
    body: JSON.stringify({
      model: provider.model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature,
      max_tokens: 4000,
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!response.ok) {
    throw new Error(`${provider.name} API request failed (${response.status})`);
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error(`${provider.name} API returned an empty response`);
  return content;
}

export async function chatCompletion(
  systemPrompt: string,
  userPrompt: string,
  temperature: number = 0.3,
): Promise<string> {
  const providers = configuredProviders();
  if (providers.length === 0) throw new Error("AI provider is not configured");

  let lastError: unknown;
  for (const provider of providers) {
    try {
      return await requestCompletion(provider, systemPrompt, userPrompt, temperature);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("AI provider request failed");
}
