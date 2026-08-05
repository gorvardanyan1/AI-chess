import { GeminiClient, GeminiError, geminiClient } from '../../infrastructure/ai/GeminiClient';
import { config } from '../../config/env';
import { PlayerColor } from '../../domain/entities/Game.entity';
import { PuzzleLocale } from '../../domain/entities/LocalizedText';
import { AnalysedMove, GameAnalysis, SideAccuracy } from './gameAnalysis.service';

const LANGUAGE_NAMES: Record<PuzzleLocale, string> = {
  en: 'English',
  ru: 'Russian',
  hy: 'Armenian',
};

/** Shape requested from the model. Constraining the output makes the response
 * directly renderable instead of prose we would have to parse loosely. */
const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    strengths: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 4 },
    weaknesses: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 4 },
    recommendations: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 4 },
    estimatedLevel: { type: 'string' },
    openingAdvice: { type: 'string' },
    moveComments: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          ply: { type: 'integer' },
          comment: { type: 'string' },
        },
        required: ['ply', 'comment'],
      },
    },
  },
  required: ['summary', 'strengths', 'weaknesses', 'recommendations', 'moveComments'],
} as const;

export interface CoachReviewResult {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  estimatedLevel?: string;
  openingAdvice?: string;
  /** Comment per critical move, keyed by ply so it can be matched back to the
   * engine's finding rather than trusting the model to restate the position. */
  moveComments: Map<number, string>;
}

export interface CoachReviewInput {
  analysis: GameAnalysis;
  criticalMoments: AnalysedMove[];
  playerColor: PlayerColor;
  opponentIsAI: boolean;
  aiDifficulty?: number;
  /** 'white' | 'black' | 'draw' */
  result?: string;
  resultReason?: string;
  totalMoves: number;
  locale: PuzzleLocale;
}

const SYSTEM_INSTRUCTION = `You are a warm, encouraging chess coach reviewing a student's finished game.

Ground rules:
- The engine analysis you are given is authoritative. Never contradict it, never invent moves, evaluations or positions that are not in the data.
- You are explaining the "why", not recalculating. Do not claim a move is good or bad against what the data says.
- Address the student directly as "you". Be specific and constructive, never harsh or sarcastic.
- Even in a badly played game, find something genuine to encourage.
- Explain ideas in plain language a club player understands. Avoid engine jargon like "centipawn"; say "you lost roughly a pawn's worth of position" instead.
- Keep every item to one or two sentences.`;

function describeSide(label: string, stats: SideAccuracy): string {
  return [
    `${label}: accuracy ${stats.accuracy}%`,
    `average loss per move ${stats.averageCentipawnLoss} centipawns`,
    `${stats.blunders} blunders`,
    `${stats.mistakes} mistakes`,
    `${stats.inaccuracies} inaccuracies`,
  ].join(', ');
}

function describeMoment(moment: AnalysedMove, playerColor: PlayerColor): string {
  const notation = moment.color === 'white' ? `${moment.moveNumber}.` : `${moment.moveNumber}...`;
  const parts = [
    `ply ${moment.ply}`,
    `move ${notation} ${moment.san}`,
    `classified as ${moment.quality}`,
    `cost about ${moment.centipawnLoss} centipawns`,
  ];
  if (moment.bestMoveSan) {
    parts.push(`engine preferred ${moment.bestMoveSan}`);
  }
  parts.push(`position before the move (FEN): ${moment.fenBefore}`);
  parts.push(`evaluation after the move: ${formatEval(moment.evalAfter, playerColor)}`);
  return `- ${parts.join('; ')}`;
}

/** Presents the evaluation from the reviewed player's point of view, which is
 * how a coach would state it ("you were a pawn down"). */
function formatEval(evalAfter: number, playerColor: PlayerColor): string {
  const fromPlayer = playerColor === 'white' ? evalAfter : -evalAfter;
  const pawns = (fromPlayer / 100).toFixed(1);
  if (fromPlayer > 50) return `+${pawns} in your favour`;
  if (fromPlayer < -50) return `${pawns} against you`;
  return 'roughly level';
}

function describeOutcome(input: CoachReviewInput): string {
  const { result, resultReason, playerColor } = input;
  if (!result) return 'The game did not reach a normal conclusion.';
  if (result === 'draw') return `The game was drawn (${resultReason ?? 'draw'}).`;
  const won = result === playerColor;
  return won
    ? `You won by ${resultReason ?? 'the opponent losing'}.`
    : `You lost by ${resultReason ?? 'the opponent winning'}.`;
}

function buildPrompt(input: CoachReviewInput): string {
  const { analysis, criticalMoments, playerColor, locale } = input;
  const playerStats = playerColor === 'white' ? analysis.white : analysis.black;
  const opponentStats = playerColor === 'white' ? analysis.black : analysis.white;

  const opponent = input.opponentIsAI
    ? `the computer at difficulty ${input.aiDifficulty ?? 5} out of 10`
    : 'another human player';

  const moments = criticalMoments.length
    ? criticalMoments.map((moment) => describeMoment(moment, playerColor)).join('\n')
    : '- None. The student made no significant errors in this game.';

  return `Review this chess game for the student.

CONTEXT
- The student played as ${playerColor} against ${opponent}.
- ${describeOutcome(input)}
- The game lasted ${input.totalMoves} moves and ended in the ${analysis.finalPhase}.
${analysis.opening ? `- Opening played: ${analysis.opening}.` : '- Opening was not a recognised book line.'}

ENGINE ANALYSIS (authoritative)
- ${describeSide('Student', playerStats)}
- ${describeSide('Opponent', opponentStats)}

THE STUDENT'S CRITICAL MOMENTS
${moments}

TASK
Write a review in ${LANGUAGE_NAMES[locale]}. Return JSON only, with these fields:
- "summary": one short paragraph on how the game went overall and the single most important takeaway.
- "strengths": 1-4 specific things the student did well, grounded in the data above.
- "weaknesses": 1-4 specific problems to fix. If there were no significant errors, note the subtler areas to sharpen instead of inventing faults.
- "recommendations": 2-4 concrete next steps (what to practise, what to watch for).
- "estimatedLevel": a rough playing strength read, e.g. "around 900 Elo (beginner)". Base it on the accuracy figures.
- "openingAdvice": one sentence of guidance on the opening they played${analysis.opening ? '' : ' (they left book lines early, so advise on opening principles)'}.
- "moveComments": one entry per critical moment listed above, each with the exact "ply" number given and a "comment" explaining in plain language what went wrong and what the better move achieves. Return an empty array if there were no critical moments.

Every field must be written in ${LANGUAGE_NAMES[locale]}.`;
}

interface RawCoachResponse {
  summary?: string;
  strengths?: string[];
  weaknesses?: string[];
  recommendations?: string[];
  estimatedLevel?: string;
  openingAdvice?: string;
  moveComments?: { ply?: number; comment?: string }[];
}

function cleanStringList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
    .map((entry) => entry.trim())
    .slice(0, limit);
}

/**
 * Turns engine findings into coaching prose.
 *
 * The model never sees the board and is never asked to judge a move — it
 * receives the engine's verdicts as facts and explains them, which is the part
 * language models are actually good at.
 */
export class ChessCoachService {
  constructor(private readonly client: GeminiClient = geminiClient) {}

  isAvailable(): boolean {
    return this.client.isConfigured();
  }

  get modelName(): string {
    return config.gemini.model;
  }

  async review(input: CoachReviewInput): Promise<CoachReviewResult> {
    const raw = await this.client.generateJSON<RawCoachResponse>(buildPrompt(input), {
      systemInstruction: SYSTEM_INSTRUCTION,
      // Low but not zero: consistent verdicts, while avoiding identikit phrasing
      // for a player reviewing several games in a row.
      temperature: 0.35,
      maxOutputTokens: 2048,
      responseSchema: RESPONSE_SCHEMA as unknown as Record<string, unknown>,
    });

    const summary = typeof raw.summary === 'string' ? raw.summary.trim() : '';
    if (!summary) {
      throw new GeminiError('The coach returned a review with no summary');
    }

    const moveComments = new Map<number, string>();
    // Only keep comments that map to a moment we actually asked about, so a
    // hallucinated ply cannot attach commentary to an unrelated move.
    const validPlies = new Set(input.criticalMoments.map((moment) => moment.ply));
    for (const entry of raw.moveComments ?? []) {
      if (
        typeof entry?.ply === 'number' &&
        typeof entry.comment === 'string' &&
        entry.comment.trim() &&
        validPlies.has(entry.ply)
      ) {
        moveComments.set(entry.ply, entry.comment.trim());
      }
    }

    return {
      summary,
      strengths: cleanStringList(raw.strengths, 4),
      weaknesses: cleanStringList(raw.weaknesses, 4),
      recommendations: cleanStringList(raw.recommendations, 4),
      estimatedLevel:
        typeof raw.estimatedLevel === 'string' && raw.estimatedLevel.trim()
          ? raw.estimatedLevel.trim()
          : undefined,
      openingAdvice:
        typeof raw.openingAdvice === 'string' && raw.openingAdvice.trim()
          ? raw.openingAdvice.trim()
          : undefined,
      moveComments,
    };
  }
}

export const chessCoachService = new ChessCoachService();
