import OpenAI from 'openai';
import { aiLogger } from './logger';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || '',
});

export { openai };

export function hasOpenAIKey(): boolean {
  return !!process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.startsWith('sk-');
}

export async function chatCompletion(
  systemPrompt: string,
  userPrompt: string,
  temperature: number = 0.3
): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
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
    aiLogger.error('OpenAI API error:', error);
    throw new Error('Failed to get AI response');
  }
}
