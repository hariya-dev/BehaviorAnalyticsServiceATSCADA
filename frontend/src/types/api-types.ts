export interface EventItem {
  id: number;
  customerId: number;
  action: string;
  clickUrl: string | null;
  pageTitle: string | null;
  ipAddress: string | null;
  createdAt: string;
  customer: { email: string; fullName: string | null; phone: string | null };
}

export interface Summary {
  totalEvents: number;
  totalCustomers: number;
  actionsByType: Record<string, number>;
}

export interface PeriodComparison {
  current: number;
  previous: number;
  changePercent: number | null;
}

export interface CustomerWithStats {
  id: number;
  email: string;
  fullName: string | null;
  phone: string | null;
  status: string;
  note: string | null;
  createdAt: string;
  eventCount: number;
  lastAction: string | null;
  lastActivity: string | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: { page: number; limit: number; total: number };
}

export interface TrendData {
  daily: Array<{ date: string; count: number }>;
  hourly: Array<{ hour: number; count: number }>;
  todayEvents: number;
  weekNewCustomers: number;
  comparison: {
    events: PeriodComparison;
    customers: PeriodComparison;
    activeCustomers: PeriodComparison;
  };
}

export interface CustomerDetailEvent {
  id: number;
  action: string;
  clickUrl: string | null;
  pageTitle: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface CustomerDetail {
  customer: {
    email: string;
    fullName: string | null;
    phone: string | null;
    status: string;
    note: string | null;
    createdAt: string;
  };
  stats: {
    totalEvents: number;
    firstActivity: string | null;
    lastActivity: string | null;
    topAction: string | null;
  };
  events: PaginatedResponse<CustomerDetailEvent>;
}

export interface CustomerStatus {
  value: string;
  label: string;
  color: string;
  icon: string;
}

export interface StatusDistribution {
  status: string;
  label: string;
  count: number;
  color: string;
  icon: string;
}

export interface TopPage {
  pageTitle: string;
  count: number;
}
