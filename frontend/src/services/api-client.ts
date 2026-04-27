import type { Summary, CustomerWithStats, EventItem, PaginatedResponse, CustomerDetail, TrendData, CustomerStatus, StatusDistribution, TopPage } from '../types/api-types';
import type { Campaign, CampaignCreatePayload, EmailTemplate, RecipientPayload, CampaignStats, RecipientWithStats, CustomerCampaignHistoryItem } from '../types/campaign-types';

const BASE_URL = '/api';
const TOKEN_KEY = 'bas_auth_token';

function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${url}`, { ...options, headers });

  if (res.status === 401) {
    window.dispatchEvent(new Event('auth:logout'));
    throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
  }

  if (!res.ok) throw new Error(`Lỗi API: ${res.status}`);
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const apiClient = {
  // Auth
  login: async (username: string, password: string): Promise<{ data: { token: string } }> => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.error?.message || 'Sai tên đăng nhập hoặc mật khẩu');
    }
    return res.json();
  },
  changePassword: async (currentPassword: string, newPassword: string): Promise<{ data: { message: string } }> => {
    const token = getToken();
    const res = await fetch(`${BASE_URL}/auth/change-password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.error?.message || 'Đổi mật khẩu thất bại');
    }
    return res.json();
  },
  // Reports
  getSummary: () => fetchJson<{ data: Summary }>('/reports/summary'),
  getTrends: (period = '30d') => fetchJson<{ data: TrendData }>(`/reports/trends?period=${period}`),
  getStatuses: () => fetchJson<{ data: CustomerStatus[] }>('/reports/statuses'),
  getStatusDistribution: () => fetchJson<{ data: StatusDistribution[] }>('/reports/status-distribution'),
  getTopPages: (limit = 10) => fetchJson<{ data: TopPage[] }>(`/reports/top-pages?limit=${limit}`),
  getCustomers: (page = 1, limit = 20, email?: string, name?: string, dateFrom?: string, dateTo?: string, status?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (email) params.set('email', email);
    if (name) params.set('name', name);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    if (status) params.set('status', status);
    return fetchJson<PaginatedResponse<CustomerWithStats>>(`/reports/customers?${params}`);
  },

  // Events
  getEvents: (page = 1, limit = 20, action?: string, email?: string, dateFrom?: string, dateTo?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (action) params.set('action', action);
    if (email) params.set('email', email);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    return fetchJson<PaginatedResponse<EventItem>>(`/events?${params}`);
  },

  // Customer Detail
  getCustomerDetail: (email: string, page = 1, limit = 20) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    return fetchJson<{ data: CustomerDetail }>(`/reports/customers/${encodeURIComponent(email)}?${params}`);
  },

  // Customer Management
  updateCustomer: (email: string, data: { fullName?: string; phone?: string; status?: string; note?: string }) =>
    fetchJson<{ data: { email: string; fullName: string | null; phone: string | null; status: string; note: string | null } }>(
      `/reports/customers/${encodeURIComponent(email)}`,
      { method: 'PUT', body: JSON.stringify(data) },
    ),
  deleteCustomer: (email: string) =>
    fetchJson<{ data: { message: string } }>(`/reports/customers/${encodeURIComponent(email)}`, { method: 'DELETE' }),

  // Campaigns
  getCampaigns: (page = 1, limit = 20) =>
    fetchJson<PaginatedResponse<Campaign>>(`/campaigns?page=${page}&limit=${limit}`),
  getCampaign: (id: number) =>
    fetchJson<{ data: Campaign }>(`/campaigns/${id}`),
  createCampaign: (body: CampaignCreatePayload) =>
    fetchJson<{ data: Campaign }>('/campaigns', { method: 'POST', body: JSON.stringify(body) }),
  updateCampaign: (id: number, body: Partial<CampaignCreatePayload>) =>
    fetchJson<{ data: Campaign }>(`/campaigns/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCampaign: (id: number) =>
    fetchJson<void>(`/campaigns/${id}`, { method: 'DELETE' }),
  addRecipients: (id: number, body: RecipientPayload) =>
    fetchJson<{ data: { added: number } }>(`/campaigns/${id}/recipients`, { method: 'POST', body: JSON.stringify(body) }),
  sendCampaign: (id: number) =>
    fetchJson<{ data: { message: string } }>(`/campaigns/${id}/send`, { method: 'POST' }),
  resendCampaign: (id: number) =>
    fetchJson<{ data: { resent: number } }>(`/campaigns/${id}/resend`, { method: 'POST' }),
  scheduleCampaign: (id: number, scheduledAt: string) =>
    fetchJson<{ data: Campaign }>(`/campaigns/${id}/schedule`, { method: 'POST', body: JSON.stringify({ scheduledAt }) }),

  // Templates
  getTemplates: () =>
    fetchJson<PaginatedResponse<EmailTemplate>>('/templates?limit=100'),
  createTemplate: (body: { name: string; subject: string; htmlContent: string }) =>
    fetchJson<{ data: EmailTemplate }>('/templates', { method: 'POST', body: JSON.stringify(body) }),
  updateTemplate: (id: number, body: Partial<{ name: string; subject: string; htmlContent: string }>) =>
    fetchJson<{ data: EmailTemplate }>(`/templates/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteTemplate: (id: number) =>
    fetchJson<void>(`/templates/${id}`, { method: 'DELETE' }),

  // Campaign Analytics
  getCampaignStats: (id: number) =>
    fetchJson<{ data: CampaignStats }>(`/campaigns/${id}/stats`),
  getCampaignRecipients: (id: number, page = 1, limit = 20, status?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) params.set('status', status);
    return fetchJson<PaginatedResponse<RecipientWithStats>>(`/campaigns/${id}/recipients?${params}`);
  },

  // Customer Campaign History
  getCustomerCampaignHistory: (email: string) =>
    fetchJson<{ data: CustomerCampaignHistoryItem[] }>(`/campaigns/customer-history/${encodeURIComponent(email)}`),

  // Export / Download (with filters)
  exportCustomers: async (filters?: { email?: string; name?: string; dateFrom?: string; dateTo?: string }) => {
    const token = getToken();
    const params = new URLSearchParams();
    if (filters?.email) params.set('email', filters.email);
    if (filters?.name) params.set('name', filters.name);
    if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters?.dateTo) params.set('dateTo', filters.dateTo);
    const qs = params.toString();
    const res = await fetch(`${BASE_URL}/export/customers${qs ? `?${qs}` : ''}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error(`Lỗi xuất báo cáo: ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `customers-${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  },

  exportEvents: async (filters?: { action?: string; email?: string; dateFrom?: string; dateTo?: string }) => {
    const token = getToken();
    const params = new URLSearchParams();
    if (filters?.action) params.set('action', filters.action);
    if (filters?.email) params.set('email', filters.email);
    if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters?.dateTo) params.set('dateTo', filters.dateTo);
    const qs = params.toString();
    const res = await fetch(`${BASE_URL}/export/events${qs ? `?${qs}` : ''}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error(`Lỗi xuất báo cáo: ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `events-${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
