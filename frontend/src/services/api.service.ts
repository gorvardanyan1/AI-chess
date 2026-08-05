import type { User, SiteSettings, AuthResponse, ApiResponse, PaginatedResponse, DashboardStats, PublicStats, BlockedEmail, BlockedEmailList } from '../types/admin.types';
import type { Game, CreateGameRequest, GameStatus, GameReview } from '../types/game.types';
import type { Puzzle, PuzzleList, SavePuzzleRequest, CheckMoveResult, PuzzleDifficulty, Level, SaveLevelRequest, TutorialPath, TutorialMoveResult, LocalizedText } from '../types/puzzle.types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export class UnauthorizedError extends Error {
  constructor(message = 'Session expired, please sign in again') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

/** Why the server declined to produce an AI review. Lets the UI explain the
 * situation ("game too short", "AI is offline") instead of showing a generic
 * failure for a state the user can understand and act on. */
export type ReviewUnavailableReason = 'not_configured' | 'not_finished' | 'too_short' | 'upstream';

export class ReviewUnavailableError extends Error {
  constructor(
    message: string,
    readonly reason: ReviewUnavailableReason
  ) {
    super(message);
    this.name = 'ReviewUnavailableError';
  }
}

class ApiService {
  private refreshPromise: Promise<string> | null = null;

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('accessToken');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  private async refreshAccessToken(): Promise<string> {
    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new UnauthorizedError();
        }

        const response = await fetch(`${API_BASE_URL}/auth/refresh-token`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken })
        });

        if (!response.ok) {
          throw new UnauthorizedError();
        }

        const result: ApiResponse<{ accessToken: string; refreshToken: string }> = await response.json();
        if (!result.success || !result.data) {
          throw new UnauthorizedError();
        }

        localStorage.setItem('accessToken', result.data.accessToken);
        localStorage.setItem('refreshToken', result.data.refreshToken);
        return result.data.accessToken;
      })().finally(() => {
        this.refreshPromise = null;
      });
    }

    return this.refreshPromise;
  }

  /**
   * Performs an authenticated request, transparently refreshing the access
   * token and retrying once if the server responds 401.
   */
  private async authedFetch(path: string, init: RequestInit = {}): Promise<Response> {
    const doFetch = () => fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: { ...this.getAuthHeaders(), ...init.headers }
    });

    let response = await doFetch();

    if (response.status === 401) {
      try {
        await this.refreshAccessToken();
      } catch {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        throw new UnauthorizedError();
      }
      response = await doFetch();
    }

    return response;
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      if (response.status === 401) {
        throw new UnauthorizedError();
      }
      const error = await response.json().catch(() => ({ message: 'An error occurred' }));
      throw new Error(error.message || 'Request failed');
    }
    return response.json();
  }

  // Auth
  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return this.handleResponse<AuthResponse>(response);
  }

  async register(username: string, email: string, password: string): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });
    return this.handleResponse<AuthResponse>(response);
  }

  async getProfile(): Promise<ApiResponse<User>> {
    const response = await this.authedFetch('/auth/profile');
    return this.handleResponse<ApiResponse<User>>(response);
  }

  async updateProfile(updates: { username: string }): Promise<ApiResponse<User>> {
    const response = await this.authedFetch('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    return this.handleResponse<ApiResponse<User>>(response);
  }

  // Users
  async getUsers(page = 1, limit = 10): Promise<ApiResponse<PaginatedResponse<User>>> {
    const response = await this.authedFetch(`/users?page=${page}&limit=${limit}`);
    return this.handleResponse<ApiResponse<PaginatedResponse<User>>>(response);
  }

  async getUserById(id: string): Promise<ApiResponse<User>> {
    const response = await this.authedFetch(`/users/${id}`);
    return this.handleResponse<ApiResponse<User>>(response);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<ApiResponse<User>> {
    const response = await this.authedFetch(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    return this.handleResponse<ApiResponse<User>>(response);
  }

  async deleteUser(id: string): Promise<ApiResponse> {
    const response = await this.authedFetch(`/users/${id}`, {
      method: 'DELETE'
    });
    return this.handleResponse<ApiResponse>(response);
  }

  // Blocked emails
  async getBlockedEmails(page = 1, limit = 10): Promise<ApiResponse<BlockedEmailList>> {
    const response = await this.authedFetch(`/blocked-emails?page=${page}&limit=${limit}`);
    return this.handleResponse<ApiResponse<BlockedEmailList>>(response);
  }

  async blockEmail(
    email: string,
    reason?: string,
    deactivateExistingUser?: boolean
  ): Promise<ApiResponse<BlockedEmail>> {
    const response = await this.authedFetch('/blocked-emails', {
      method: 'POST',
      body: JSON.stringify({ email, reason, deactivateExistingUser })
    });
    return this.handleResponse<ApiResponse<BlockedEmail>>(response);
  }

  async unblockEmail(id: string): Promise<ApiResponse> {
    const response = await this.authedFetch(`/blocked-emails/${id}`, {
      method: 'DELETE'
    });
    return this.handleResponse<ApiResponse>(response);
  }

  // Puzzles (admin)
  async getPuzzles(
    page = 1,
    limit = 10,
    filter: { difficulty?: PuzzleDifficulty; published?: boolean; search?: string; levelId?: string } = {}
  ): Promise<ApiResponse<PuzzleList>> {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (filter.difficulty) params.set('difficulty', filter.difficulty);
    if (filter.published !== undefined) params.set('published', String(filter.published));
    if (filter.search) params.set('search', filter.search);
    if (filter.levelId !== undefined) params.set('levelId', filter.levelId);

    const response = await this.authedFetch(`/puzzles?${params.toString()}`);
    return this.handleResponse<ApiResponse<PuzzleList>>(response);
  }

  async getPuzzle(id: string): Promise<ApiResponse<Puzzle>> {
    const response = await this.authedFetch(`/puzzles/${id}`);
    return this.handleResponse<ApiResponse<Puzzle>>(response);
  }

  async createPuzzle(puzzle: SavePuzzleRequest): Promise<ApiResponse<Puzzle>> {
    const response = await this.authedFetch('/puzzles', {
      method: 'POST',
      body: JSON.stringify(puzzle)
    });
    return this.handleResponse<ApiResponse<Puzzle>>(response);
  }

  async updatePuzzle(id: string, puzzle: Partial<SavePuzzleRequest>): Promise<ApiResponse<Puzzle>> {
    const response = await this.authedFetch(`/puzzles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(puzzle)
    });
    return this.handleResponse<ApiResponse<Puzzle>>(response);
  }

  async deletePuzzle(id: string): Promise<ApiResponse> {
    const response = await this.authedFetch(`/puzzles/${id}`, { method: 'DELETE' });
    return this.handleResponse<ApiResponse>(response);
  }

  /** Validates one solver move against the stored line, server-side. */
  async checkPuzzleMove(
    id: string,
    plyIndex: number,
    from: string,
    to: string,
    promotion?: string
  ): Promise<ApiResponse<CheckMoveResult>> {
    const response = await this.authedFetch(`/puzzles/${id}/check-move`, {
      method: 'POST',
      body: JSON.stringify({ plyIndex, from, to, promotion })
    });
    return this.handleResponse<ApiResponse<CheckMoveResult>>(response);
  }

  // Levels (admin)
  async getLevels(): Promise<ApiResponse<Level[]>> {
    const response = await this.authedFetch('/levels');
    return this.handleResponse<ApiResponse<Level[]>>(response);
  }

  async createLevel(level: SaveLevelRequest): Promise<ApiResponse<Level>> {
    const response = await this.authedFetch('/levels', {
      method: 'POST',
      body: JSON.stringify(level)
    });
    return this.handleResponse<ApiResponse<Level>>(response);
  }

  async updateLevel(id: string, level: Partial<SaveLevelRequest>): Promise<ApiResponse<Level>> {
    const response = await this.authedFetch(`/levels/${id}`, {
      method: 'PUT',
      body: JSON.stringify(level)
    });
    return this.handleResponse<ApiResponse<Level>>(response);
  }

  async deleteLevel(id: string): Promise<ApiResponse> {
    const response = await this.authedFetch(`/levels/${id}`, { method: 'DELETE' });
    return this.handleResponse<ApiResponse>(response);
  }

  // Tutorial (learner-facing)
  async getTutorialPath(): Promise<ApiResponse<TutorialPath>> {
    const response = await this.authedFetch('/tutorial/path');
    return this.handleResponse<ApiResponse<TutorialPath>>(response);
  }

  /** Submits one solver move; the server validates it against the stored line. */
  async submitTutorialMove(
    puzzleId: string,
    plyIndex: number,
    from: string,
    to: string,
    promotion?: string,
    hintUsed?: boolean
  ): Promise<ApiResponse<TutorialMoveResult>> {
    const response = await this.authedFetch(`/tutorial/puzzles/${puzzleId}/move`, {
      method: 'POST',
      body: JSON.stringify({ plyIndex, from, to, promotion, hintUsed })
    });
    return this.handleResponse<ApiResponse<TutorialMoveResult>>(response);
  }

  /** Hints are fetched on demand so they never ship with the puzzle list. */
  async getTutorialHint(puzzleId: string): Promise<ApiResponse<{ hint: LocalizedText }>> {
    const response = await this.authedFetch(`/tutorial/puzzles/${puzzleId}/hint`);
    return this.handleResponse<ApiResponse<{ hint: LocalizedText }>>(response);
  }

  async resetTutorialProgress(): Promise<ApiResponse<{ removed: number }>> {
    const response = await this.authedFetch('/tutorial/reset', { method: 'POST' });
    return this.handleResponse<ApiResponse<{ removed: number }>>(response);
  }

  // Settings
  async getSettings(): Promise<ApiResponse<SiteSettings>> {
    const response = await fetch(`${API_BASE_URL}/settings`);
    return this.handleResponse<ApiResponse<SiteSettings>>(response);
  }

  async updateSettings(settings: Partial<SiteSettings>): Promise<ApiResponse<SiteSettings>> {
    const response = await this.authedFetch('/settings', {
      method: 'PUT',
      body: JSON.stringify(settings)
    });
    return this.handleResponse<ApiResponse<SiteSettings>>(response);
  }

  // Dashboard stats
  async getDashboardStats(): Promise<DashboardStats> {
    const response = await this.authedFetch('/users/stats/dashboard');
    const result = await this.handleResponse<ApiResponse<DashboardStats>>(response);
    if (!result.success || !result.data) {
      throw new Error(result.message || 'Failed to load dashboard stats');
    }
    return result.data;
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<ApiResponse> {
    const response = await this.authedFetch('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ oldPassword, newPassword })
    });
    return this.handleResponse<ApiResponse>(response);
  }

  // Games
  async createGame(request: CreateGameRequest): Promise<ApiResponse<Game>> {
    const response = await this.authedFetch('/games', {
      method: 'POST',
      body: JSON.stringify(request)
    });
    return this.handleResponse<ApiResponse<Game>>(response);
  }

  async getGame(id: string): Promise<ApiResponse<Game>> {
    const response = await this.authedFetch(`/games/${id}`);
    return this.handleResponse<ApiResponse<Game>>(response);
  }

  async makeMove(gameId: string, from: string, to: string, promotion?: string): Promise<ApiResponse<Game>> {
    const response = await this.authedFetch(`/games/${gameId}/moves`, {
      method: 'POST',
      body: JSON.stringify({ from, to, promotion })
    });
    return this.handleResponse<ApiResponse<Game>>(response);
  }

  async resignGame(gameId: string): Promise<ApiResponse<Game>> {
    const response = await this.authedFetch(`/games/${gameId}/resign`, {
      method: 'POST'
    });
    return this.handleResponse<ApiResponse<Game>>(response);
  }

  async getMyGames(status?: GameStatus): Promise<ApiResponse<Game[]>> {
    const query = status ? `?status=${status}` : '';
    const response = await this.authedFetch(`/games/mine${query}`);
    return this.handleResponse<ApiResponse<Game[]>>(response);
  }

  // AI game review
  /**
   * Asks the server to review a finished game. Generation runs in the
   * background, so this usually returns a `pending` review to poll.
   */
  async requestGameReview(gameId: string, locale: string): Promise<ApiResponse<GameReview>> {
    const response = await this.authedFetch(
      `/games/${gameId}/review?locale=${encodeURIComponent(locale)}`,
      { method: 'POST' }
    );
    return this.handleReviewResponse(response);
  }

  /** Turns the server's "cannot review" replies into a typed error carrying
   * the reason, so callers can explain the situation precisely. */
  private async handleReviewResponse(response: Response): Promise<ApiResponse<GameReview>> {
    if (response.status === 409 || response.status === 503 || response.status === 502) {
      const body = await response
        .json()
        .catch(() => ({ message: 'AI review is unavailable', reason: 'upstream' }));
      throw new ReviewUnavailableError(
        body.message || 'AI review is unavailable',
        (body.reason as ReviewUnavailableReason) || 'upstream'
      );
    }
    return this.handleResponse<ApiResponse<GameReview>>(response);
  }

  /**
   * Polls a review. Resolves to null when none has been requested yet, which
   * is an ordinary state rather than an error worth throwing on.
   */
  async getGameReview(gameId: string, locale: string): Promise<GameReview | null> {
    const response = await this.authedFetch(
      `/games/${gameId}/review?locale=${encodeURIComponent(locale)}`
    );
    if (response.status === 404) {
      return null;
    }
    const result = await this.handleResponse<ApiResponse<GameReview>>(response);
    return result.data ?? null;
  }

  /** Clears a failed review and starts a fresh attempt. */
  async retryGameReview(gameId: string, locale: string): Promise<ApiResponse<GameReview>> {
    const response = await this.authedFetch(
      `/games/${gameId}/review/retry?locale=${encodeURIComponent(locale)}`,
      { method: 'POST' }
    );
    return this.handleReviewResponse(response);
  }

  // Public
  async getPublicStats(): Promise<ApiResponse<PublicStats>> {
    const response = await fetch(`${API_BASE_URL}/stats/public`);
    return this.handleResponse<ApiResponse<PublicStats>>(response);
  }
}

export const apiService = new ApiService();
