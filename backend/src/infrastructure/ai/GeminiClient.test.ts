import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiClient, GeminiError } from './GeminiClient';

/** Builds a successful generateContent payload wrapping `text`. */
function candidateResponse(text: string): Response {
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function errorResponse(status: number, message = 'upstream failure'): Response {
  return new Response(JSON.stringify({ error: { message } }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function client(): GeminiClient {
  // Short timeout keeps the timeout test fast; retries are what the delays
  // would otherwise cost.
  return new GeminiClient('test-key', 'gemini-2.5-flash', 200);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GeminiClient', () => {
  it('reports whether a key is configured', () => {
    expect(new GeminiClient('', 'm', 1000).isConfigured()).toBe(false);
    expect(new GeminiClient('key', 'm', 1000).isConfigured()).toBe(true);
  });

  it('refuses to call the API without a key', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await expect(new GeminiClient('', 'm', 1000).generateText('hi')).rejects.toThrow(GeminiError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('sends the key as a header rather than in the URL', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(candidateResponse('hello'));

    await client().generateText('prompt');

    const [url, init] = fetchSpy.mock.calls[0];
    // A key in the query string would leak into proxy and access logs.
    expect(String(url)).not.toContain('test-key');
    expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
  });

  it('returns the concatenated text of the first candidate', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: 'a' }, { text: 'b' }] } }] }),
        { status: 200 }
      )
    );

    await expect(client().generateText('prompt')).resolves.toBe('ab');
  });

  it('parses JSON wrapped in a markdown code fence', async () => {
    // Gemini still emits fences occasionally even in JSON mode, which is what
    // broke naive parsing in the original implementation this replaces.
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      candidateResponse('```json\n{"summary":"well played"}\n```')
    );

    await expect(client().generateJSON('prompt')).resolves.toEqual({ summary: 'well played' });
  });

  it('parses bare JSON without a fence', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(candidateResponse('{"ok":true}'));
    await expect(client().generateJSON('prompt')).resolves.toEqual({ ok: true });
  });

  it('raises a clear error when the response is not JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(candidateResponse('not json at all'));
    await expect(client().generateJSON('prompt')).rejects.toThrow(/not valid JSON/);
  });

  it('retries a retryable status and succeeds on a later attempt', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(errorResponse(503))
      .mockResolvedValueOnce(candidateResponse('recovered'));

    await expect(client().generateText('prompt')).resolves.toBe('recovered');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('does not retry a client error', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(errorResponse(400, 'bad key'));

    await expect(client().generateText('prompt')).rejects.toThrow(/bad key/);
    // Retrying a rejected request would just burn quota.
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('gives up after the retry budget is exhausted', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(errorResponse(500));

    await expect(client().generateText('prompt')).rejects.toThrow(GeminiError);
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('surfaces a blocked prompt without retrying', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ promptFeedback: { blockReason: 'SAFETY' } }), { status: 200 })
    );

    await expect(client().generateText('prompt')).rejects.toThrow(/SAFETY/);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('treats an empty candidate as a failure', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(candidateResponse('   '));
    await expect(client().generateText('prompt')).rejects.toThrow(/no text/);
  });

  it('requests JSON mode when a schema is supplied', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(candidateResponse('{"ok":true}'));

    await client().generateJSON('prompt', {
      responseSchema: { type: 'object' },
      systemInstruction: 'be terse',
    });

    const body = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body)) as {
      generationConfig: { responseMimeType?: string };
      systemInstruction?: { parts: { text: string }[] };
    };
    expect(body.generationConfig.responseMimeType).toBe('application/json');
    expect(body.systemInstruction?.parts[0].text).toBe('be terse');
  });
});
