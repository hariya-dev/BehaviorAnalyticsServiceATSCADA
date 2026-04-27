/**
 * seed-sample-data.ts
 * Đẩy dữ liệu mẫu vào hệ thống BAS qua POST /api/events (public API).
 *
 * Chạy: npx ts-node scripts/seed-sample-data.ts
 * Tùy chỉnh: đổi API_URL hoặc số lượng events bên dưới.
 */

const API_URL = process.env.API_URL || 'http://localhost:3001';

// --- Dữ liệu mẫu ---

const CUSTOMERS = [
  { email: 'nguyenvana@gmail.com', full_name: 'Nguyễn Văn A', phone: '0901234567' },
  { email: 'tranthib@gmail.com', full_name: 'Trần Thị B', phone: '0912345678' },
  { email: 'levanc@company.vn', full_name: 'Lê Văn C', phone: '0923456789' },
  { email: 'phamthid@outlook.com', full_name: 'Phạm Thị D', phone: '0934567890' },
  { email: 'hoange@atpro.com.vn', full_name: 'Hoàng E', phone: '0945678901' },
  { email: 'dangvanf@gmail.com', full_name: 'Đặng Văn F', phone: '0956789012' },
  { email: 'vuthig@yahoo.com', full_name: 'Vũ Thị G', phone: '0967890123' },
  { email: 'buivanh@atpro.com.vn', full_name: 'Bùi Văn H', phone: '0978901234' },
  { email: 'ngothii@gmail.com', full_name: 'Ngô Thị I', phone: '0989012345' },
  { email: 'dovank@company.vn', full_name: 'Đỗ Văn K', phone: '0990123456' },
  { email: 'lythil@gmail.com', full_name: 'Lý Thị L', phone: '0911223344' },
  { email: 'truongvanm@outlook.com', full_name: 'Trương Văn M', phone: '0922334455' },
];

const PAGES = [
  { page_title: 'Trang chủ', click_url: '/' },
  { page_title: 'Sản phẩm SCADA', click_url: '/san-pham/scada' },
  { page_title: 'Giải pháp tự động hóa', click_url: '/giai-phap/tu-dong-hoa' },
  { page_title: 'Dịch vụ bảo trì', click_url: '/dich-vu/bao-tri' },
  { page_title: 'Liên hệ', click_url: '/lien-he' },
  { page_title: 'Bảng giá', click_url: '/bang-gia' },
  { page_title: 'Blog - Xu hướng IoT 2026', click_url: '/blog/xu-huong-iot-2026' },
  { page_title: 'Blog - SCADA cho nhà máy', click_url: '/blog/scada-nha-may' },
  { page_title: 'Về chúng tôi', click_url: '/ve-chung-toi' },
  { page_title: 'Tuyển dụng', click_url: '/tuyen-dung' },
  { page_title: 'Sản phẩm PLC', click_url: '/san-pham/plc' },
  { page_title: 'Sản phẩm HMI', click_url: '/san-pham/hmi' },
];

const ACTIONS = [
  'view_page',
  'view_page',
  'view_page',       // weighted: page views most common
  'click_link',
  'click_link',
  'click_button',
  'submit_contact',
  'download_brochure',
  'view_pricing',
  'scroll_to_bottom',
  'watch_video',
  'share_page',
];

// --- Helpers ---

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Random date within last N days */
function randomDate(daysBack: number): string {
  const now = Date.now();
  const offset = Math.random() * daysBack * 24 * 60 * 60 * 1000;
  return new Date(now - offset).toISOString();
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

// --- Main ---

async function sendEvent(event: Record<string, string | undefined>) {
  const res = await fetch(`${API_URL}/api/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  return res.json();
}

async function main() {
  const TOTAL_EVENTS = 200;
  console.log(`\n🚀 Đẩy ${TOTAL_EVENTS} events vào ${API_URL}/api/events ...\n`);

  let success = 0;
  let failed = 0;

  for (let i = 0; i < TOTAL_EVENTS; i++) {
    const customer = randomItem(CUSTOMERS);
    const page = randomItem(PAGES);
    const action = randomItem(ACTIONS);

    const event: Record<string, string | undefined> = {
      email: customer.email,
      full_name: customer.full_name,
      phone: customer.phone,
      action,
      page_title: page.page_title,
      click_url: page.click_url,
      timestamp: randomDate(30), // 30 ngày gần đây
    };

    // submit_contact không cần click_url
    if (action === 'submit_contact') {
      delete event.click_url;
      event.page_title = 'Liên hệ';
    }

    try {
      await sendEvent(event);
      success++;
    } catch (err) {
      failed++;
      console.error(`  ✗ Event ${i + 1}: ${(err as Error).message}`);
    }

    // Progress log mỗi 50 events
    if ((i + 1) % 50 === 0) {
      console.log(`  ✓ ${i + 1}/${TOTAL_EVENTS} events đã gửi`);
    }

    // Nhẹ nhàng, không spam server
    if (i % 10 === 0) await sleep(50);
  }

  console.log(`\n✅ Hoàn thành: ${success} thành công, ${failed} thất bại`);
  console.log(`📊 Mở http://localhost:5173 để xem dashboard\n`);
}

main().catch(console.error);
