import { config } from '../../config/env';

const API_ROOT = 'https://generativelanguage.googleapis.com/v1beta/models';

/** Thrown for any failure to obtain a usable completion. `retryable` marks
 * upstream conditions (429/5xx/timeout) that a caller may sensibly retry
 * later, as opposed to a malformed prompt or a bad API key. */
export class GeminiError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
    readonly status?: number
  ) {
    super(message);
    this.name = 'GeminiError';
  }
}

export interface GenerateOptions {
  /** Steers instruction-following without competing with the user turn. */
  systemInstruction?: string;
  /** Low values keep coaching feedback consistent between runs. */
  temperature?: number;
  maxOutputTokens?: number;
  /** Enables JSON mode. Supplying a schema makes the shape contractual
   * rather than something we hope the model honours. */
  responseSchema?: Record<string, unknown>;
  signal?: AbortSignal;
}

interface GeminiCandidate {
  content?: { parts?: { text?: string }[] };
  finishReason?: string;
}

interface GeminiResponse {
  candidates?: GeminiCandidate[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string; code?: number };
}

/** Transient upstream conditions worth a second attempt. 429 included: the
 * free tier rate-limits aggressively and recovers within a second or two. */
const RETRYABLE_STATUSES = new Set([408, 429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 3;

function backoffDelay(attempt: number): number {
  // 500ms, 1000ms … with jitter so concurrent reviews don't retry in lockstep.
  return 500 * 2 ** (attempt - 1) + Math.random() * 250;
}

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Thin transport around Gemini's generateContent endpoint.
 *
 * Deliberately knows nothing about chess — it takes a prompt and returns text
 * or parsed JSON, so any future AI feature (coach chat, puzzle explanations)
 * reuses it without inheriting review-specific assumptions.
 */
export class GeminiClient {
  constructor(
    private readonly apiKey: string = config.gemini.apiKey,
    private readonly model: string = config.gemini.model,
    private readonly timeoutMs: number = config.gemini.timeoutMs
  ) {}

  /** Whether a key is configured. Callers use this to return a clean
   * "unavailable" response instead of surfacing an upstream auth error. */
  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  async generateText(prompt: string, options: GenerateOptions = {}): Promise<string> {
    if (!this.isConfigured()) {
      throw new GeminiError('AI features are not configured on this server');
    }

    let lastError: GeminiError | undefined;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      try {
        return await this.requestOnce(prompt, options);
      } catch (error) {
        const geminiError =
          error instanceof GeminiError ? error : new GeminiError(errorMessage(error), true);

        if (!geminiError.retryable || attempt === MAX_ATTEMPTS) {
          throw geminiError;
        }
        lastError = geminiError;
        await sleep(backoffDelay(attempt));
      }
    }

    throw lastError ?? new GeminiError('Gemini request failed');
  }

  /**
   * Requests JSON mode and returns the parsed object. The model is asked for
   * `application/json`, but a stray ```json fence still shows up occasionally,
   * so the text is stripped before parsing.
   */
  async generateJSON<T>(prompt: string, options: GenerateOptions = {}): Promise<T> {
    const raw = await this.generateText(prompt, {
      ...options,
      responseSchema: options.responseSchema,
    });

    const cleaned = stripCodeFences(raw);

    try {
      return JSON.parse(cleaned) as T;
    } catch {
      throw new GeminiError('Gemini returned a response that was not valid JSON');
    }
  }

  private async requestOnce(prompt: string, options: GenerateOptions): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    // Honour a caller-supplied cancellation (e.g. the client hung up) in
    // addition to our own timeout.
    const onExternalAbort = (): void => controller.abort();
    options.signal?.addEventListener('abort', onExternalAbort);

    try {
      const response = await fetch(
        `${API_ROOT}/${encodeURIComponent(this.model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            // Passed as a header rather than a query string so the key can't
            // leak through proxy or access logs that record full URLs.
            'x-goog-api-key': this.apiKey,
          },
          body: JSON.stringify(this.buildBody(prompt, options)),
          signal: controller.signal,
        }
      );

      return await this.readResponse(response);
    } catch (error) {
      if (error instanceof GeminiError) throw error;
      if (isAbortError(error)) {
        throw new GeminiError(`Gemini request timed out after ${this.timeoutMs}ms`, true);
      }
      throw new GeminiError(`Could not reach Gemini: ${errorMessage(error)}`, true);
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  private buildBody(prompt: string, options: GenerateOptions): Record<string, unknown> {
    const generationConfig: Record<string, unknown> = {
      temperature: options.temperature ?? 0.4,
      maxOutputTokens: options.maxOutputTokens ?? 2048,
    };

    if (options.responseSchema) {
      generationConfig.responseMimeType = 'application/json';
      generationConfig.responseSchema = options.responseSchema;
    }

    return {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      ...(options.systemInstruction
        ? { systemInstruction: { parts: [{ text: options.systemInstruction }] } }
        : {}),
      generationConfig,
    };
  }

  private async readResponse(response: Response): Promise<string> {
    const data = (await response.json().catch(() => null)) as GeminiResponse | null;

    if (!response.ok) {
      const message = data?.error?.message ?? `Gemini responded ${response.status}`;
      throw new GeminiError(message, RETRYABLE_STATUSES.has(response.status), response.status);
    }

    if (!data) {
      throw new GeminiError('Gemini returned an unreadable response', true);
    }

    if (data.error) {
      throw new GeminiError(data.error.message ?? 'Gemini returned an error');
    }

    if (data.promptFeedback?.blockReason) {
      throw new GeminiError(`Gemini blocked the prompt: ${data.promptFeedback.blockReason}`);
    }

    const candidate = data.candidates?.[0];
    const text = candidate?.content?.parts?.map((part) => part.text ?? '').join('') ?? '';

    if (!text.trim()) {
      // MAX_TOKENS mid-JSON is worth retrying; a safety stop is not.
      const finish = candidate?.finishReason;
      throw new GeminiError(
        `Gemini returned no text${finish ? ` (finishReason: ${finish})` : ''}`,
        finish === 'MAX_TOKENS'
      );
    }

    return text;
  }
}

/** Removes ```json … ``` wrappers the model sometimes adds despite JSON mode. */
function stripCodeFences(text: string): string {
  return text
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/, '')
    .trim();
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export const geminiClient = new GeminiClient();
