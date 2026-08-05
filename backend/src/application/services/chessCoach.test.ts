import { describe, expect, it, vi } from 'vitest';
import { ChessCoachService, CoachReviewInput } from './chessCoach.service';
import { GeminiClient } from '../../infrastructure/ai/GeminiClient';
import { AnalysedMove, GameAnalysis } from './gameAnalysis.service';

function stubAnalysis(): GameAnalysis {
  const side = {
    accuracy: 70,
    averageCentipawnLoss: 60,
    best: 2,
    good: 4,
    inaccuracies: 2,
    mistakes: 1,
    blunders: 1,
  };
  return {
    moves: [],
    white: side,
    black: side,
    criticalMoments: [],
    opening: 'Italian Game',
    finalPhase: 'middlegame',
  };
}

function moment(ply: number, san: string): AnalysedMove {
  return {
    ply,
    moveNumber: Math.floor(ply / 2) + 1,
    color: ply % 2 === 0 ? 'white' : 'black',
    san,
    from: 'e2',
    to: 'e4',
    evalAfter: -250,
    centipawnLoss: 320,
    quality: 'blunder',
    bestMoveSan: 'Nf3',
    fenBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  };
}

function input(overrides: Partial<CoachReviewInput> = {}): CoachReviewInput {
  return {
    analysis: stubAnalysis(),
    criticalMoments: [moment(4, 'Bc4'), moment(6, 'Qh5')],
    playerColor: 'white',
    opponentIsAI: true,
    aiDifficulty: 4,
    result: 'black',
    resultReason: 'checkmate',
    totalMoves: 20,
    locale: 'en',
    ...overrides,
  };
}

/** A client whose JSON response is fixed, capturing the prompt it was given. */
function stubClient(response: unknown): { client: GeminiClient; prompts: string[] } {
  const prompts: string[] = [];
  const client = {
    isConfigured: () => true,
    generateJSON: vi.fn((prompt: string) => {
      prompts.push(prompt);
      return Promise.resolve(response);
    }),
  } as unknown as GeminiClient;
  return { client, prompts };
}

const validResponse = {
  summary: 'A sharp game that turned on one tactical slip.',
  strengths: ['You developed quickly.', '  '],
  weaknesses: ['You left the f7 square loose.'],
  recommendations: ['Practise basic mating patterns.', 'Check your opponent’s threats each move.'],
  estimatedLevel: 'around 900 Elo',
  openingAdvice: 'Aim to castle earlier in the Italian.',
  moveComments: [{ ply: 4, comment: 'This lets the queen in.' }],
};

describe('ChessCoachService', () => {
  it('maps a well-formed response onto the review result', async () => {
    const { client } = stubClient(validResponse);
    const result = await new ChessCoachService(client).review(input());

    expect(result.summary).toBe(validResponse.summary);
    expect(result.estimatedLevel).toBe('around 900 Elo');
    expect(result.openingAdvice).toBe('Aim to castle earlier in the Italian.');
    expect(result.recommendations).toHaveLength(2);
  });

  it('drops blank entries from the list fields', async () => {
    const { client } = stubClient(validResponse);
    const result = await new ChessCoachService(client).review(input());

    // The second "strength" is whitespace only and must not render as a bullet.
    expect(result.strengths).toEqual(['You developed quickly.']);
  });

  it('keeps comments only for plies that were actually sent', async () => {
    const { client } = stubClient({
      ...validResponse,
      moveComments: [
        { ply: 4, comment: 'Legitimate note.' },
        { ply: 99, comment: 'Invented moment.' },
      ],
    });

    const result = await new ChessCoachService(client).review(input());

    // A hallucinated ply must never attach commentary to an unrelated move.
    expect(result.moveComments.get(4)).toBe('Legitimate note.');
    expect(result.moveComments.has(99)).toBe(false);
  });

  it('rejects a response with no summary', async () => {
    const { client } = stubClient({ ...validResponse, summary: '   ' });
    await expect(new ChessCoachService(client).review(input())).rejects.toThrow(/no summary/);
  });

  it('tolerates missing optional fields', async () => {
    const { client } = stubClient({ summary: 'Short but valid.' });
    const result = await new ChessCoachService(client).review(input());

    expect(result.summary).toBe('Short but valid.');
    expect(result.strengths).toEqual([]);
    expect(result.estimatedLevel).toBeUndefined();
    expect(result.moveComments.size).toBe(0);
  });

  it('gives the model the engine facts and the requested language', async () => {
    const { client, prompts } = stubClient(validResponse);
    await new ChessCoachService(client).review(input({ locale: 'ru' }));

    const prompt = prompts[0];
    expect(prompt).toContain('Russian');
    expect(prompt).toContain('Italian Game');
    // The critical moments must be stated as facts for the model to explain.
    expect(prompt).toContain('ply 4');
    expect(prompt).toContain('engine preferred Nf3');
  });

  it('tells the model when the student made no significant errors', async () => {
    const { client, prompts } = stubClient(validResponse);
    await new ChessCoachService(client).review(input({ criticalMoments: [] }));

    expect(prompts[0]).toContain('no significant errors');
  });

  it('describes an AI opponent with its difficulty', async () => {
    const { client, prompts } = stubClient(validResponse);
    await new ChessCoachService(client).review(input({ opponentIsAI: true, aiDifficulty: 7 }));

    expect(prompts[0]).toContain('difficulty 7');
  });

  it('reports availability from the underlying client', () => {
    const unconfigured = { isConfigured: () => false } as unknown as GeminiClient;
    expect(new ChessCoachService(unconfigured).isAvailable()).toBe(false);
  });
});
