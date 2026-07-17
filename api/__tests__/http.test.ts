import { afterEach, describe, expect, it, vi } from 'vitest';
import { HttpClient } from '../lib/http';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('HTTP client', () => {
  it('sends JSON requests with query parameters', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } }));
    vi.stubGlobal('fetch', fetchMock);
    const client = new HttpClient('https://api.example.test', { headers: { authorization: 'Bearer token' } });
    await expect(client.post('/items', { name: 'Acero' }, { params: { page: 2 } })).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/items?page=2', expect.objectContaining({
      method: 'POST', body: JSON.stringify({ name: 'Acero' }), headers: expect.objectContaining({ authorization: 'Bearer token' }),
    }));
  });

  it('uses the server error message when available', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: 'Invalid input' }), { status: 400 })));
    await expect(new HttpClient('https://api.example.test').get('/items')).rejects.toThrow('Invalid input');
  });

  it('aborts requests after the configured timeout', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    })));
    const request = new HttpClient('https://api.example.test').get('/slow', undefined, { timeout: 50 });
    const result = expect(request).rejects.toThrow('Request timeout');
    await vi.advanceTimersByTimeAsync(50);
    await result;
  });
});
