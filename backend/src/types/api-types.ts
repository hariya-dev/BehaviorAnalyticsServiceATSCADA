/** Input body for POST /api/events — matches external JSON format. */
export interface CreateEventBody {
  full_name?: string;
  email: string;
  phone?: string;
  action: string;
  click_url?: string;
  page_title?: string;
  timestamp?: string;
  /** IP client do service trung gian truyền vào. Nếu không có, dùng req.ip. */
  ip?: string;
}

export interface EventQuery {
  page?: string;
  limit?: string;
  action?: string;
}

export interface ApiResponse<T> {
  data: T;
  meta?: { page: number; limit: number; total: number };
}

export interface ApiError {
  error: { message: string; code: string };
}
