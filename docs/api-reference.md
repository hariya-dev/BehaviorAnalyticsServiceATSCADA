# API Reference — Behavior Analytics Service AT SCADA

**Base URL:** `/api`  
**Auth:** JWT Bearer token (header `Authorization: Bearer <token>`)  
**Response format:** JSON `{ data, meta?, error? }`

---

## 1. Authentication

### POST `/api/auth/login`
Đăng nhập, trả về JWT token.

| Field | Type | Required | Note |
|-------|------|----------|------|
| `username` | string | ✅ | |
| `password` | string | ✅ | |

**Response 200:**
```json
{ "data": { "token": "eyJhbG..." } }
```

**Response 401:**
```json
{ "error": { "message": "Invalid credentials", "code": "UNAUTHORIZED" } }
```

---

## 2. Events (Sự kiện hành vi)

### POST `/api/events` 🔓 Public
Ghi nhận sự kiện hành vi khách hàng. User-Agent tự động lấy từ request header.

| Field | Type | Required | Note |
|-------|------|----------|------|
| `email` | string (email) | ✅ | Email khách hàng |
| `action` | string | ✅ | Loại hành động (vd: `view_page`, `click_button`) |
| `full_name` | string | | Tên khách hàng |
| `phone` | string | | Số điện thoại |
| `click_url` | string | | URL được click |
| `page_title` | string | | Tiêu đề trang |
| `timestamp` | string (ISO 8601) | | Thời điểm sự kiện, mặc định = now |
| `ip` | string | | IP client do service trung gian truyền. Nếu không có, dùng IP từ request |

**Response 201:**
```json
{
  "data": {
    "id": 1,
    "action": "view_page",
    "clickUrl": null,
    "pageTitle": "Trang chủ",
    "createdAt": "2026-04-10T03:00:00.000Z",
    "customer": { "email": "user@example.com", "fullName": "Nguyễn Văn A" }
  }
}
```

### GET `/api/events` 🔒 Auth Required
Danh sách events với phân trang và bộ lọc.

| Query Param | Type | Default | Note |
|-------------|------|---------|------|
| `page` | int | 1 | Trang hiện tại |
| `limit` | int | 20 | Số lượng/trang (max 100) |
| `action` | string | | Lọc theo action (contains) |
| `email` | string | | Lọc theo email khách hàng (contains) |
| `dateFrom` | string | | Từ ngày (YYYY-MM-DD) |
| `dateTo` | string | | Đến ngày (YYYY-MM-DD) |

**Response 200:**
```json
{
  "data": [
    {
      "id": 1,
      "customerId": 1,
      "action": "view_page",
      "clickUrl": null,
      "pageTitle": "Trang chủ",
      "ipAddress": "192.168.1.1",
      "userAgent": "Mozilla/5.0...",
      "createdAt": "2026-04-10T03:00:00.000Z",
      "customer": { "email": "user@example.com", "fullName": "Nguyễn Văn A", "phone": null }
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 150 }
}
```

---

## 3. Reports (Báo cáo) 🔒 Auth Required

### GET `/api/reports/summary`
Thống kê tổng quan.

**Response 200:**
```json
{
  "data": {
    "totalEvents": 1500,
    "totalCustomers": 320,
    "actionsByType": { "view_page": 800, "click_button": 400, "submit_form": 300 }
  }
}
```

### GET `/api/reports/trends`
Dữ liệu xu hướng theo thời gian.

| Query Param | Type | Default | Note |
|-------------|------|---------|------|
| `period` | string | `30d` | Khoảng thời gian |

**Response 200:**
```json
{
  "data": {
    "daily": [{ "date": "2026-04-01", "count": 45 }],
    "hourly": [{ "hour": 9, "count": 12 }],
    "todayEvents": 23,
    "weekNewCustomers": 15
  }
}
```

### GET `/api/reports/customers`
Danh sách khách hàng với thống kê.

| Query Param | Type | Default | Note |
|-------------|------|---------|------|
| `page` | int | 1 | |
| `limit` | int | 20 | |
| `email` | string | | Lọc theo email |
| `name` | string | | Lọc theo tên |
| `dateFrom` | string | | Từ ngày |
| `dateTo` | string | | Đến ngày |

**Response 200:**
```json
{
  "data": [
    {
      "id": 1,
      "email": "user@example.com",
      "fullName": "Nguyễn Văn A",
      "phone": "0901234567",
      "createdAt": "2026-03-15T...",
      "eventCount": 42,
      "lastAction": "view_page",
      "lastActivity": "2026-04-10T..."
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 320 }
}
```

### GET `/api/reports/customers/:email`
Chi tiết khách hàng + sự kiện.

| Query Param | Type | Default |
|-------------|------|---------|
| `page` | int | 1 |
| `limit` | int | 20 |

**Response 200:**
```json
{
  "data": {
    "customer": {
      "email": "user@example.com",
      "fullName": "Nguyễn Văn A",
      "phone": null,
      "createdAt": "2026-03-15T..."
    },
    "stats": {
      "totalEvents": 42,
      "firstActivity": "2026-03-15T...",
      "lastActivity": "2026-04-10T...",
      "topAction": "view_page"
    },
    "events": {
      "data": [
        { "id": 1, "action": "view_page", "clickUrl": null, "pageTitle": "Trang chủ", "ipAddress": "192.168.1.1", "createdAt": "..." }
      ],
      "meta": { "page": 1, "limit": 20, "total": 42 }
    }
  }
}
```

**Response 404:** `{ "error": { "message": "Customer not found", "code": "NOT_FOUND" } }`

---

## 4. Campaigns (Chiến dịch Email) 🔒 Auth Required

### GET `/api/campaigns`
Danh sách chiến dịch.

| Query Param | Type | Default |
|-------------|------|---------|
| `page` | int | 1 |
| `limit` | int | 20 |

**Response 200:**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Welcome Campaign",
      "subject": "Chào mừng bạn!",
      "status": "sent",
      "totalRecipients": 100,
      "sentCount": 98,
      "openCount": 45,
      "clickCount": 12,
      "createdAt": "..."
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 5 }
}
```

### GET `/api/campaigns/:id`
Chi tiết chiến dịch.

### POST `/api/campaigns`
Tạo chiến dịch mới (status = draft).

| Field | Type | Required | Note |
|-------|------|----------|------|
| `name` | string | ✅ | Tên chiến dịch |
| `subject` | string | ✅ | Tiêu đề email |
| `htmlContent` | string | ✅ | Nội dung HTML |
| `templateId` | int \| null | | ID template sử dụng |

**Response 201:** `{ "data": { ... campaign object } }`

### PUT `/api/campaigns/:id`
Cập nhật chiến dịch (chỉ khi status = draft).

Các field giống POST, đều optional.

### DELETE `/api/campaigns/:id`
Xóa chiến dịch (chỉ khi status = draft).

**Response 204:** No content

### POST `/api/campaigns/:id/recipients`
Thêm người nhận vào chiến dịch.

| Field | Type | Required | Note |
|-------|------|----------|------|
| `mode` | `all` \| `filtered` \| `manual` | ✅ | Cách chọn người nhận |
| `customerIds` | int[] | | Bắt buộc khi mode = `manual` |
| `filters` | object | | Bắt buộc khi mode = `filtered` |

**Response 200:** `{ "data": { "added": 50 } }`

### POST `/api/campaigns/:id/send`
Gửi chiến dịch ngay lập tức.

**Response 200:** `{ "data": { "message": "Campaign sending initiated" } }`

### POST `/api/campaigns/:id/schedule`
Lên lịch gửi chiến dịch.

| Field | Type | Required | Note |
|-------|------|----------|------|
| `scheduledAt` | string (ISO 8601) | ✅ | Thời điểm gửi (phải > now) |

**Response 200:** `{ "data": { ... campaign object } }`

### GET `/api/campaigns/:id/stats`
Thống kê analytics chiến dịch.

**Response 200:**
```json
{
  "data": {
    "totalRecipients": 100,
    "sent": 98,
    "opened": 45,
    "clicked": 12,
    "failed": 2,
    "openRate": 45.9,
    "clickRate": 12.2,
    "timeline": [{ "date": "2026-04-10", "opens": 10, "clicks": 3 }]
  }
}
```

### GET `/api/campaigns/:id/recipients`
Danh sách người nhận của chiến dịch.

| Query Param | Type | Default | Note |
|-------------|------|---------|------|
| `page` | int | 1 | |
| `limit` | int | 20 | max 100 |
| `status` | string | | Lọc theo status: `pending`, `sent`, `opened`, `clicked`, `failed`, `skipped` |

### GET `/api/campaigns/customer-history/:email`
Lịch sử chiến dịch mà khách hàng đã nhận.

**Response 200:** `{ "data": [ { ...campaign history items } ] }`

---

## 5. Templates (Mẫu Email) 🔒 Auth Required

### GET `/api/templates`
Danh sách mẫu email.

| Query Param | Type | Default |
|-------------|------|---------|
| `page` | int | 1 |
| `limit` | int | 20 |

### POST `/api/templates`
Tạo mẫu email.

| Field | Type | Required |
|-------|------|----------|
| `name` | string | ✅ |
| `subject` | string | ✅ |
| `htmlContent` | string | ✅ |

**Response 201:** `{ "data": { ... template object } }`

### PUT `/api/templates/:id`
Cập nhật mẫu email. Các field giống POST, đều optional.

### DELETE `/api/templates/:id`
Xóa mẫu email.

**Response 204:** No content  
**Response 404:** `{ "error": { "message": "Template not found", "code": "NOT_FOUND" } }`

---

## 6. Tracking (Theo dõi Email) 🔓 Public

### GET `/api/tracking/pixel/:recipientId`
Tracking pixel 1x1 GIF — ghi nhận email đã mở.

**Response:** `image/gif` (1x1 transparent GIF)

### GET `/api/tracking/click/:recipientId?url=<encoded_url>`
Click tracking redirect — ghi nhận click rồi redirect đến URL gốc.

| Query Param | Type | Required | Note |
|-------------|------|----------|------|
| `url` | string | ✅ | URL đích (chỉ http/https) |

**Response 302:** Redirect đến `url`

---

## 7. Unsubscribe 🔓 Public

### GET `/api/unsubscribe/:token`
Trang hủy đăng ký nhận email.

**Response 200:** HTML page xác nhận unsubscribe  
**Response 404:** HTML page "Not Found"

---

## 8. Export (Xuất dữ liệu) 🔒 Auth Required

### GET `/api/export/events`
Tải xuống danh sách events dạng file Excel (.xlsx).

**Response:** File `events-YYYY-MM-DD.xlsx`  
**Content-Type:** `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`

### GET `/api/export/customers`
Tải xuống danh sách khách hàng dạng file Excel (.xlsx).

**Response:** File `customers-YYYY-MM-DD.xlsx`

---

## 9. Health Check 🔓 Public

### GET `/api/health`
Kiểm tra server status.

**Response 200:**
```json
{ "status": "ok", "timestamp": "2026-04-10T03:00:00.000Z" }
```

---

## 10. Tracker Script 🔓 Public

### GET `/tracker.js`
Script tracking nhúng vào trang khách hàng.

**Cách sử dụng:**
```html
<script src="https://your-domain.com/tracker.js" data-api-url="https://your-domain.com"></script>
```

**JS API:**
```javascript
// Theo dõi sự kiện
BAS.track('view_page', { custom_key: 'value' });

// Nhận diện khách hàng
BAS.identify('email@example.com', 'Nguyễn Văn A', '0901234567');

// Lấy session ID
BAS.getSessionId();
```

---

## Error Format

Tất cả lỗi trả về theo format:

```json
{
  "error": {
    "message": "Mô tả lỗi",
    "code": "ERROR_CODE"
  }
}
```

| Code | HTTP Status | Mô tả |
|------|-------------|-------|
| `UNAUTHORIZED` | 401 | Token hết hạn hoặc sai credentials |
| `NOT_FOUND` | 404 | Resource không tồn tại |
| `CONFLICT` | 409 | Trạng thái không cho phép thao tác |
| `VALIDATION_ERROR` | 400 | Dữ liệu đầu vào không hợp lệ |
| `BAD_REQUEST` | 400 | Request sai format |
