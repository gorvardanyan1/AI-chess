import type { User, SiteSettings, AuthResponse, ApiResponse, PaginatedResponse, DashboardStats, PublicStats } from '../types/admin.types';
import type { Game, CreateGameRequest, GameStatus } from '../types/game.types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export class UnauthorizedError extends Error {
  constructor(message = 'Session expired, please sign in again') {
    super(message);
    this.name = 'UnauthorizedError';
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

  // Public
  async getPublicStats(): Promise<ApiResponse<PublicStats>> {
    const response = await fetch(`${API_BASE_URL}/stats/public`);
    return this.handleResponse<ApiResponse<PublicStats>>(response);
  }
}

export const apiService = new ApiService();
