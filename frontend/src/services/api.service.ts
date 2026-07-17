import type { User, SiteSettings, AuthResponse, ApiResponse, PaginatedResponse, DashboardStats } from '../types/admin.types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

class ApiService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('accessToken');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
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
    const response = await fetch(`${API_BASE_URL}/auth/profile`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse<ApiResponse<User>>(response);
  }

  // Users
  async getUsers(page = 1, limit = 10): Promise<ApiResponse<PaginatedResponse<User>>> {
    const response = await fetch(`${API_BASE_URL}/users?page=${page}&limit=${limit}`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse<ApiResponse<PaginatedResponse<User>>>(response);
  }

  async getUserById(id: string): Promise<ApiResponse<User>> {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      headers: this.getAuthHeaders()
    });
    return this.handleResponse<ApiResponse<User>>(response);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<ApiResponse<User>> {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(updates)
    });
    return this.handleResponse<ApiResponse<User>>(response);
  }

  async deleteUser(id: string): Promise<ApiResponse> {
    const response = await fetch(`${API_BASE_URL}/users/${id}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders()
    });
    return this.handleResponse<ApiResponse>(response);
  }

  // Settings
  async getSettings(): Promise<ApiResponse<SiteSettings>> {
    const response = await fetch(`${API_BASE_URL}/settings`);
    return this.handleResponse<ApiResponse<SiteSettings>>(response);
  }

  async updateSettings(settings: Partial<SiteSettings>): Promise<ApiResponse<SiteSettings>> {
    const response = await fetch(`${API_BASE_URL}/settings`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(settings)
    });
    return this.handleResponse<ApiResponse<SiteSettings>>(response);
  }

  // Dashboard stats (mock for now - implement backend endpoint if needed)
  async getDashboardStats(): Promise<DashboardStats> {
    // This would be a real API call in production
    const usersResponse = await this.getUsers(1, 1);
    return {
      totalUsers: usersResponse.data?.total || 0,
      activeUsers: 0,
      totalGames: 0,
      activeGames: 0,
      avgRating: 1200,
      newUsersToday: 0
    };
  }
}

export const apiService = new ApiService();
