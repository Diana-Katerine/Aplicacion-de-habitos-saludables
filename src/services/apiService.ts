import { Habit, HabitLog, User, Category, DayOfWeek } from '../types';

export const AUTH_TOKEN_KEY = 'impulso_auth_token';

class ApiService {
  private token: string | null = null;

  constructor() {
    try {
      this.token = localStorage.getItem(AUTH_TOKEN_KEY);
    } catch {
      this.token = null;
    }
  }

  public setToken(token: string | null) {
    this.token = token;
    try {
      if (token) {
        localStorage.setItem(AUTH_TOKEN_KEY, token);
      } else {
        localStorage.removeItem(AUTH_TOKEN_KEY);
      }
    } catch (e) {
      console.warn('Could not store auth token in localStorage', e);
    }
  }

  public getToken(): string | null {
    if (!this.token) {
      try {
        this.token = localStorage.getItem(AUTH_TOKEN_KEY);
      } catch {
        this.token = null;
      }
    }
    return this.token;
  }

  public isAuthenticated(): boolean {
    return Boolean(this.getToken());
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await fetch(`/api${path}`, {
        ...options,
        headers,
      });
    } catch {
      throw new Error(
        'No se pudo conectar con el servidor local (http://localhost:3000). Verifica que el aplicativo esté encendido.'
      );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg = data?.error || data?.message || `Error del servidor (${response.status})`;
      throw new Error(errorMsg);
    }

    return data as T;
  }

  // --- Autenticación ---

  public async register(payload: {
    email: string;
    password: string;
    fullName: string;
    timezone?: string;
    themePreference?: 'LIGHT' | 'DARK';
  }): Promise<{ message: string; token: string; user: User }> {
    const res = await this.request<{ message: string; token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.token) {
      this.setToken(res.token);
    }
    return res;
  }

  public async login(payload: {
    email: string;
    password: string;
  }): Promise<{ message: string; token: string; user: User }> {
    const res = await this.request<{ message: string; token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (res.token) {
      this.setToken(res.token);
    }
    return res;
  }

  public async getMe(): Promise<{ user: User }> {
    return this.request<{ user: User }>('/auth/me');
  }

  public async updateMe(payload: {
    fullName?: string;
    timezone?: string;
    themePreference?: 'DARK' | 'LIGHT';
  }): Promise<{ message: string; user: User }> {
    return this.request<{ message: string; user: User }>('/auth/me', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  public async resetPassword(payload: {
    email: string;
    newPassword: string;
  }): Promise<{ message: string }> {
    return this.request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public logout() {
    this.setToken(null);
  }

  // --- Categorías ---

  public async getCategories(): Promise<{ categories: Category[] }> {
    return this.request<{ categories: Category[] }>('/categories');
  }

  public async createCategory(payload: {
    name: string;
    iconName?: string;
    colorHex?: string;
  }): Promise<{ message: string; category: Category }> {
    return this.request<{ message: string; category: Category }>('/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // --- Hábitos ---

  public async getHabits(activeOnly = false): Promise<{ habits: Habit[] }> {
    return this.request<{ habits: Habit[] }>(`/habits${activeOnly ? '?activeOnly=true' : ''}`);
  }

  public async getHabit(id: string): Promise<{ habit: Habit }> {
    return this.request<{ habit: Habit }>(`/habits/${id}`);
  }

  public async createHabit(habitData: {
    title: string;
    categoryId: number;
    targetValue?: number;
    unitLabel?: string;
    scheduledDays?: DayOfWeek[];
    reminderTime?: string | null;
    notes?: string | null;
  }): Promise<{ message: string; habit: Habit }> {
    return this.request<{ message: string; habit: Habit }>('/habits', {
      method: 'POST',
      body: JSON.stringify(habitData),
    });
  }

  public async updateHabit(
    id: string,
    habitData: Partial<Habit>
  ): Promise<{ message: string; habit: Habit }> {
    return this.request<{ message: string; habit: Habit }>(`/habits/${id}`, {
      method: 'PUT',
      body: JSON.stringify(habitData),
    });
  }

  public async deleteHabit(id: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/habits/${id}`, {
      method: 'DELETE',
    });
  }

  // --- Registros de seguimiento (Logs / Check-in) ---

  public async getLogs(params?: {
    habitId?: string;
    startDate?: string;
    endDate?: string;
    date?: string;
  }): Promise<{ logs: HabitLog[] }> {
    const query = new URLSearchParams();
    if (params?.habitId) query.append('habitId', params.habitId);
    if (params?.startDate) query.append('startDate', params.startDate);
    if (params?.endDate) query.append('endDate', params.endDate);
    if (params?.date) query.append('date', params.date);
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return this.request<{ logs: HabitLog[] }>(`/logs${queryString}`);
  }

  public async logHabit(payload: {
    habitId: string;
    logDate: string;
    completedValue?: number;
    isCompleted?: boolean;
    energyLevel?: number | null;
    moodTag?: string | null;
    journalEntry?: string | null;
  }): Promise<{ message: string; log: HabitLog }> {
    return this.request<{ message: string; log: HabitLog }>('/logs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public async deleteLog(id: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/logs/${id}`, {
      method: 'DELETE',
    });
  }
}

export const apiService = new ApiService();
