const KIMI_API_BASE = process.env.KIMI_OPEN_URL || 'https://api.moonshot.cn';
const KIMI_API_KEY = process.env.KIMI_API_KEY || process.env.OPENAI_API_KEY || '';
const KIMI_MODEL = process.env.KIMI_MODEL || 'moonshot-v1-8k';

export function hasAIKey(): boolean {
  return !!KIMI_API_KEY && KIMI_API_KEY.startsWith('sk-');
}

export async function chatCompletion(
  systemPrompt: string,
  userPrompt: string,
  temperature: number = 0.3
): Promise<string> {
  const url = `${KIMI_API_BASE}/v1/chat/completions`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${KIMI_API_KEY}`,
    },
    body: JSON.stringify({
      model: KIMI_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Kimi API error (${response.status}): ${text}`);
  }

  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content || '';
}
