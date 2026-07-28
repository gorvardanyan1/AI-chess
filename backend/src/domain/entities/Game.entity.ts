import { Chess } from 'chess.js';

export type GameStatus = 'waiting' | 'active' | 'completed' | 'abandoned';
export type GameResult = 'white' | 'black' | 'draw';
export type PlayerColor = 'white' | 'black';

export interface GameMove {
  from: string;
  to: string;
  piece: string;
  captured?: string;
  promotion?: string;
  san: string;
  timestamp: Date;
}

export interface TimeControl {
  initial: number;
  increment: number;
}

export interface GameProps {
  id?: string;
  whitePlayerId?: string;
  blackPlayerId?: string;
  isWhiteAI: boolean;
  isBlackAI: boolean;
  aiDifficulty?: number;
  status: GameStatus;
  result?: GameResult;
  resultReason?: string;
  moves: GameMove[];
  fen: string;
  pgn: string;
  timeControl?: TimeControl;
  whiteTimeRemaining?: number;
  blackTimeRemaining?: number;
  /** When the side to move's clock started running — either game start or the last move. */
  turnStartedAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export class Game {
  private props: GameProps;

  private constructor(props: GameProps) {
    this.props = props;
  }

  static createNew(params: {
    whitePlayerId?: string;
    blackPlayerId?: string;
    isWhiteAI?: boolean;
    isBlackAI?: boolean;
    aiDifficulty?: number;
    timeControl?: TimeControl;
  }): Game {
    if (!params.whitePlayerId && !params.isWhiteAI) {
      throw new Error('White side must be a player or AI');
    }
    if (!params.blackPlayerId && !params.isBlackAI) {
      throw new Error('Black side must be a player or AI');
    }
    if ((params.isWhiteAI || params.isBlackAI) && params.aiDifficulty === undefined) {
      throw new Error('aiDifficulty is required when a side is AI-controlled');
    }

    const now = new Date();
    return new Game({
      whitePlayerId: params.whitePlayerId,
      blackPlayerId: params.blackPlayerId,
      isWhiteAI: params.isWhiteAI ?? false,
      isBlackAI: params.isBlackAI ?? false,
      aiDifficulty: params.aiDifficulty,
      status: 'active',
      moves: [],
      fen: STARTING_FEN,
      pgn: '',
      timeControl: params.timeControl,
      whiteTimeRemaining: params.timeControl?.initial,
      blackTimeRemaining: params.timeControl?.initial,
      turnStartedAt: params.timeControl ? now : undefined,
      startedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Creates a game with one human side filled and the other left open,
   * awaiting a second player to join via an invite link. Never AI-backed —
   * AI games start immediately via createNew instead. */
  static createInvite(params: { hostUserId: string; hostColor: 'white' | 'black'; timeControl?: TimeControl }): Game {
    const now = new Date();
    return new Game({
      whitePlayerId: params.hostColor === 'white' ? params.hostUserId : undefined,
      blackPlayerId: params.hostColor === 'black' ? params.hostUserId : undefined,
      isWhiteAI: false,
      isBlackAI: false,
      status: 'waiting',
      moves: [],
      fen: STARTING_FEN,
      pgn: '',
      timeControl: params.timeControl,
      whiteTimeRemaining: params.timeControl?.initial,
      blackTimeRemaining: params.timeControl?.initial,
      createdAt: now,
      updatedAt: now,
    });
  }

  /** Fills the open side of a pending invite with the joining player and
   * starts the game. Throws if the invite isn't awaiting a second player or
   * the joiner is already the host. */
  joinInvite(joinerUserId: string): void {
    if (this.props.status !== 'waiting') {
      throw new Error('This invite is no longer open');
    }
    if (this.props.whitePlayerId === joinerUserId || this.props.blackPlayerId === joinerUserId) {
      throw new Error('You cannot join your own invite');
    }

    if (!this.props.whitePlayerId) {
      this.props.whitePlayerId = joinerUserId;
    } else if (!this.props.blackPlayerId) {
      this.props.blackPlayerId = joinerUserId;
    } else {
      throw new Error('This invite is already full');
    }

    const now = new Date();
    this.props.status = 'active';
    this.props.startedAt = now;
    this.props.turnStartedAt = this.props.timeControl ? now : undefined;
    this.props.updatedAt = now;
  }

  static fromPersistence(props: GameProps): Game {
    return new Game(props);
  }

  get id(): string | undefined {
    return this.props.id;
  }

  get whitePlayerId(): string | undefined {
    return this.props.whitePlayerId;
  }

  get blackPlayerId(): string | undefined {
    return this.props.blackPlayerId;
  }

  get isWhiteAI(): boolean {
    return this.props.isWhiteAI;
  }

  get isBlackAI(): boolean {
    return this.props.isBlackAI;
  }

  get aiDifficulty(): number | undefined {
    return this.props.aiDifficulty;
  }

  get status(): GameStatus {
    return this.props.status;
  }

  get result(): GameResult | undefined {
    return this.props.result;
  }

  get resultReason(): string | undefined {
    return this.props.resultReason;
  }

  get moves(): GameMove[] {
    return this.props.moves;
  }

  get fen(): string {
    return this.props.fen;
  }

  get pgn(): string {
    return this.props.pgn;
  }

  get timeControl(): TimeControl | undefined {
    return this.props.timeControl;
  }

  get whiteTimeRemaining(): number | undefined {
    return this.props.whiteTimeRemaining;
  }

  get blackTimeRemaining(): number | undefined {
    return this.props.blackTimeRemaining;
  }

  get turnStartedAt(): Date | undefined {
    return this.props.turnStartedAt;
  }

  get startedAt(): Date | undefined {
    return this.props.startedAt;
  }

  get completedAt(): Date | undefined {
    return this.props.completedAt;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  get currentTurn(): PlayerColor {
    return this.chessInstance().turn() === 'w' ? 'white' : 'black';
  }

  private chessInstance(): Chess {
    return new Chess(this.props.fen);
  }

  playerColor(userId: string): PlayerColor | null {
    if (this.props.whitePlayerId === userId) return 'white';
    if (this.props.blackPlayerId === userId) return 'black';
    return null;
  }

  isParticipant(userId: string): boolean {
    return this.playerColor(userId) !== null;
  }

  legalMoves(square?: string): string[] {
    const chess = this.chessInstance();
    return chess.moves({ square: square as never, verbose: false });
  }

  /**
   * Applies a move by the given user. Throws if it's not that user's turn,
   * the game isn't active, or the move is illegal per chess rules.
   */
  applyMove(userId: string, from: string, to: string, promotion?: string): GameMove {
    if (this.props.status !== 'active') {
      throw new Error('Game is not active');
    }

    const color = this.playerColor(userId);
    if (!color) {
      throw new Error('You are not a participant in this game');
    }
    if (color !== this.currentTurn) {
      throw new Error('It is not your turn');
    }

    return this.applyMoveUnchecked(from, to, promotion);
  }

  /**
   * Applies a move without ownership/turn checks against the acting user —
   * used for AI-driven moves, which have no human userId to verify against.
   */
  applyMoveUnchecked(from: string, to: string, promotion?: string): GameMove {
    if (this.props.status !== 'active') {
      throw new Error('Game is not active');
    }

    const moverColor = this.currentTurn;
    const chess = this.chessInstance();
    let result;
    try {
      result = chess.move({ from, to, promotion });
    } catch {
      result = null;
    }

    if (!result) {
      throw new Error('Illegal move');
    }

    const move: GameMove = {
      from: result.from,
      to: result.to,
      piece: result.piece,
      captured: result.captured,
      promotion: result.promotion,
      san: result.san,
      timestamp: new Date(),
    };

    this.props.moves.push(move);
    this.props.fen = chess.fen();
    this.props.pgn = chess.pgn();
    this.props.updatedAt = new Date();

    this.deductElapsedTurnTime(moverColor);

    this.syncGameOverState(chess);

    return move;
  }

  /** Deducts however long the mover just took from their clock (plus
   * increment), and starts the next player's clock. A no-op for games with
   * no time control. Called automatically by applyMoveUnchecked so every
   * move path (human, AI, socket, HTTP) accounts for time consistently. */
  private deductElapsedTurnTime(moverColor: PlayerColor): void {
    if (!this.props.timeControl || !this.props.turnStartedAt) return;

    const secondsSpent = (Date.now() - this.props.turnStartedAt.getTime()) / 1000;
    this.applyTimeSpent(moverColor, secondsSpent);
    this.props.turnStartedAt = new Date();
  }

  private syncGameOverState(chess: Chess): void {
    if (!chess.isGameOver()) {
      return;
    }

    this.props.status = 'completed';
    this.props.completedAt = new Date();

    if (chess.isCheckmate()) {
      // The side to move is in checkmate, so the other side won.
      this.props.result = chess.turn() === 'w' ? 'black' : 'white';
      this.props.resultReason = 'checkmate';
    } else if (chess.isStalemate()) {
      this.props.result = 'draw';
      this.props.resultReason = 'stalemate';
    } else if (chess.isThreefoldRepetition()) {
      this.props.result = 'draw';
      this.props.resultReason = 'threefold_repetition';
    } else if (chess.isInsufficientMaterial()) {
      this.props.result = 'draw';
      this.props.resultReason = 'insufficient_material';
    } else if (chess.isDraw()) {
      this.props.result = 'draw';
      this.props.resultReason = 'fifty_move_rule';
    }
  }

  resign(userId: string): void {
    const color = this.playerColor(userId);
    if (!color) {
      throw new Error('You are not a participant in this game');
    }
    this.endByForfeit(color, 'resignation');
  }

  /** Ends the game as a loss for whichever color failed to reconnect within
   * the grace period after a disconnect. Distinct from resign() so the
   * persisted result honestly reflects what happened. */
  forfeitByDisconnect(disconnectedColor: PlayerColor): void {
    this.endByForfeit(disconnectedColor, 'disconnect_timeout');
  }

  private endByForfeit(forfeitingColor: PlayerColor, reason: string): void {
    if (this.props.status !== 'active') {
      throw new Error('Game is not active');
    }

    this.props.status = 'completed';
    this.props.result = forfeitingColor === 'white' ? 'black' : 'white';
    this.props.resultReason = reason;
    this.props.completedAt = new Date();
    this.props.updatedAt = new Date();
  }

  abandon(): void {
    if (this.props.status === 'completed') {
      throw new Error('Game already completed');
    }
    this.props.status = 'abandoned';
    this.props.completedAt = new Date();
    this.props.updatedAt = new Date();
  }

  isCheck(): boolean {
    return this.chessInstance().isCheck();
  }

  isGameOver(): boolean {
    return this.chessInstance().isGameOver();
  }

  applyTimeSpent(color: PlayerColor, secondsSpent: number): void {
    if (this.props.timeControl === undefined) return;

    const increment = this.props.timeControl.increment;
    if (color === 'white' && this.props.whiteTimeRemaining !== undefined) {
      this.props.whiteTimeRemaining = Math.max(0, this.props.whiteTimeRemaining - secondsSpent + increment);
      if (this.props.whiteTimeRemaining <= 0) {
        this.timeOut('white');
      }
    } else if (color === 'black' && this.props.blackTimeRemaining !== undefined) {
      this.props.blackTimeRemaining = Math.max(0, this.props.blackTimeRemaining - secondsSpent + increment);
      if (this.props.blackTimeRemaining <= 0) {
        this.timeOut('black');
      }
    }
    this.props.updatedAt = new Date();
  }

  private timeOut(color: PlayerColor): void {
    this.props.status = 'completed';
    this.props.result = color === 'white' ? 'black' : 'white';
    this.props.resultReason = 'timeout';
    this.props.completedAt = new Date();
  }

  toJSON(): GameProps {
    return { ...this.props };
  }
}
