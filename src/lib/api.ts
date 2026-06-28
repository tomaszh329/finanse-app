// API base URL - automatically switches between local dev and Vercel production
const API_BASE = import.meta.env.PROD
    ? '/api'  // On Vercel, API is served from the same domain under /api
    : 'http://localhost:3001/api';

function getToken(): string | null {
    return localStorage.getItem('finora_token');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = getToken();
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string> || {}),
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
    });

    if (!res.ok) {
        const error = await res.json().catch(() => ({ error: 'Network error' }));
        throw new Error(error.error || `HTTP ${res.status}`);
    }

    // Handle binary responses (CSV/Excel)
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('text/csv') || contentType.includes('ms-excel')) {
        return res.blob() as any;
    }

    return res.json();
}

export const api = {
    // Auth
    auth: {
        login: (email: string, password: string) =>
            request<{ token: string; user: any }>('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            }),
        register: (email: string, name: string, password: string) =>
            request<{ token: string; user: any }>('/auth/register', {
                method: 'POST',
                body: JSON.stringify({ email, name, password }),
            }),
        me: () => request<{ user: any }>('/auth/me'),
        updateProfile: (data: { name?: string; currency?: string }) =>
            request<{ user: any }>('/auth/profile', {
                method: 'PUT',
                body: JSON.stringify(data),
            }),
    },

    // Categories
    categories: {
        list: () => request<{ categories: any[] }>('/categories'),
        create: (data: any) =>
            request<{ category: any }>('/categories', {
                method: 'POST',
                body: JSON.stringify(data),
            }),
        update: (id: string, data: any) =>
            request<{ category: any }>(`/categories/${id}`, {
                method: 'PUT',
                body: JSON.stringify(data),
            }),
        delete: (id: string) =>
            request<{ success: boolean }>(`/categories/${id}`, {
                method: 'DELETE',
            }),
    },

    // Transactions
    transactions: {
        list: (params?: Record<string, string>) => {
            const query = params ? '?' + new URLSearchParams(params).toString() : '';
            return request<{ transactions: any[] }>(`/transactions${query}`);
        },
        stats: (period?: string) =>
            request<any>(`/transactions/stats${period ? `?period=${period}` : ''}`),
        create: (data: any) =>
            request<{ transaction: any }>('/transactions', {
                method: 'POST',
                body: JSON.stringify(data),
            }),
        update: (id: string, data: any) =>
            request<{ transaction: any }>(`/transactions/${id}`, {
                method: 'PUT',
                body: JSON.stringify(data),
            }),
        delete: (id: string) =>
            request<{ success: boolean }>(`/transactions/${id}`, {
                method: 'DELETE',
            }),
    },

    // Budgets
    budgets: {
        list: () => request<{ budgets: any[] }>('/budgets'),
        withProgress: () => request<{ budgets: any[] }>('/budgets/with-progress'),
        create: (data: any) =>
            request<{ budget: any }>('/budgets', {
                method: 'POST',
                body: JSON.stringify(data),
            }),
        update: (id: string, data: any) =>
            request<{ budget: any }>(`/budgets/${id}`, {
                method: 'PUT',
                body: JSON.stringify(data),
            }),
        delete: (id: string) =>
            request<{ success: boolean }>(`/budgets/${id}`, {
                method: 'DELETE',
            }),
    },

    // Subscriptions
    subscriptions: {
        list: () => request<{ subscriptions: any[] }>('/subscriptions'),
        upcoming: () => request<{ subscriptions: any[]; totalUpcoming: number }>('/subscriptions/upcoming'),
        create: (data: any) =>
            request<{ subscription: any }>('/subscriptions', {
                method: 'POST',
                body: JSON.stringify(data),
            }),
        update: (id: string, data: any) =>
            request<{ subscription: any }>(`/subscriptions/${id}`, {
                method: 'PUT',
                body: JSON.stringify(data),
            }),
        delete: (id: string) =>
            request<{ success: boolean }>(`/subscriptions/${id}`, {
                method: 'DELETE',
            }),
    },

    // Goals
    goals: {
        list: () => request<{ goals: any[] }>('/goals'),
        netWorth: () => request<any>('/goals/net-worth'),
        create: (data: any) =>
            request<{ goal: any }>('/goals', {
                method: 'POST',
                body: JSON.stringify(data),
            }),
        update: (id: string, data: any) =>
            request<{ goal: any }>(`/goals/${id}`, {
                method: 'PUT',
                body: JSON.stringify(data),
            }),
        contribute: (id: string, amount: number) =>
            request<{ goal: any }>(`/goals/${id}/contribute`, {
                method: 'POST',
                body: JSON.stringify({ amount }),
            }),
        delete: (id: string) =>
            request<{ success: boolean }>(`/goals/${id}`, {
                method: 'DELETE',
            }),
    },

    // Analytics
    analytics: {
        overview: () => request<any>('/analytics/overview'),
        trends: (period?: string) =>
            request<any>(`/analytics/trends${period ? `?period=${period}` : ''}`),
    },

    // Export
    export: {
        csv: (params?: Record<string, string>) => {
            const query = params ? '?' + new URLSearchParams(params).toString() : '';
            return request<Blob>(`/export/csv${query}`);
        },
        excel: (params?: Record<string, string>) => {
            const query = params ? '?' + new URLSearchParams(params).toString() : '';
            return request<Blob>(`/export/excel${query}`);
        },
    },
};