import OpenAI from 'openai';
import { aiLogger } from './logger';

// Lazy initialization: the OpenAI constructor throws when the API key is
// empty, so a module-level instance would crash the whole backend on import
// in local development where OPENAI_API_KEY may be unset.
let client: OpenAI | null = null;

export function getOpenAI(): OpenAI {
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });
  }
  return client;
}

export function hasOpenAIKey(): boolean {
  return !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.startsWith('sk-');
}

export async function chatCompletion(
  systemPrompt: string,
  userPrompt: string,
  temperature: number = 0.3
): Promise<string> {
  try {
    const response = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature,
      max_tokens: 4000,
    });
    return response.choices[0]?.message?.content || '';
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    aiLogger.error({ msg: 'OpenAI API error', error: errMsg });
    throw new Error('Failed to get AI response');
  }
}
