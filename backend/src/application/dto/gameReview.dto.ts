import { MoveQuality } from '../services/gameAnalysis.service';

export interface ReviewMoveHighlightDTO {
  moveNumber: number;
  color: 'white' | 'black';
  san: string;
  quality: MoveQuality;
  centipawnLoss: number;
  bestMoveSan?: string;
  fenBefore: string;
  /** Plain-language explanation of what went wrong and what to play instead. */
  comment: string;
}

export interface ReviewAccuracyDTO {
  accuracy: number;
  averageCentipawnLoss: number;
  best: number;
  good: number;
  inaccuracies: number;
  mistakes: number;
  blunders: number;
}

/** Generation runs in the background, so a client may see a review before its
 * content exists. `pending` means keep polling. */
export type ReviewStatus = 'pending' | 'ready' | 'failed';

export interface GameReviewDTO {
  gameId: string;
  /** Colour the review was written for — advice is addressed to this player. */
  playerColor: 'white' | 'black';
  locale: string;
  status: ReviewStatus;
  /** Set when status is 'failed', so the UI can explain what went wrong. */
  failureReason?: string;
  /** One-paragraph verdict on how the game went. Empty while pending. */
  summary: string;
  /** What the player genuinely did well. Never empty — a losing game still
   * has something worth reinforcing. */
  strengths: string[];
  /** Concrete errors, phrased as things to fix rather than scolding. */
  weaknesses: string[];
  /** Actionable next steps: what to practise before the next game. */
  recommendations: string[];
  /** Rough playing-strength read, e.g. "around 900 Elo". Advisory only. */
  estimatedLevel?: string;
  opening?: string;
  openingAdvice?: string;
  /** Undefined until analysis completes. */
  accuracy?: ReviewAccuracyDTO;
  opponentAccuracy?: ReviewAccuracyDTO;
  keyMoments: ReviewMoveHighlightDTO[];
  createdAt: Date;
}
