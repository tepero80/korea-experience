import type { Locale } from '@/lib/i18n';
import { messageReader } from '@/lib/message-reader';

const messages = {
  openMenu: ['Open menu', '메뉴 열기', 'メニューを開く', '打开菜单', '開啟選單', 'Mở menu', 'Buka menu', 'เปิดเมนู'],
  closeMenu: ['Close menu', '메뉴 닫기', 'メニューを閉じる', '关闭菜单', '關閉選單', 'Đóng menu', 'Tutup menu', 'ปิดเมนู'],
  where: ['Where do you want to go?', '어디로 떠나세요?', 'どこへ行きたいですか？', '想去哪里？', '想去哪裡？', 'Bạn muốn đi đâu?', 'Mau ke mana?', 'อยากไปที่ไหน'],
  searchHeading: ['What are you planning?', '어떤 여행 정보를 찾으세요?', '何を調べますか？', '想了解哪些旅行信息？', '想找哪些旅遊資訊？', 'Bạn muốn tìm thông tin gì?', 'Apa yang ingin Anda cari?', 'อยากค้นหาข้อมูลอะไร'],
  closeSearch: ['Close search', '검색 닫기', '検索を閉じる', '关闭搜索', '關閉搜尋', 'Đóng tìm kiếm', 'Tutup pencarian', 'ปิดการค้นหา'],
  loading: ['Loading guides…', '가이드를 불러오는 중…', 'ガイドを読み込んでいます…', '正在加载指南…', '正在載入指南…', 'Đang tải cẩm nang…', 'Memuat panduan…', 'กำลังโหลดคู่มือ…'],
  finding: ['Finding matching guides…', '가이드를 찾는 중…', 'ガイドを検索しています…', '正在搜索指南…', '正在搜尋指南…', 'Đang tìm cẩm nang…', 'Mencari panduan…', 'กำลังค้นหาคู่มือ…'],
  unavailable: ['Search could not load.', '검색을 불러오지 못했습니다.', '検索を読み込めませんでした。', '无法加载搜索功能。', '無法載入搜尋功能。', 'Không thể tải chức năng tìm kiếm.', 'Pencarian gagal dimuat.', 'โหลดระบบค้นหาไม่ได้'],
  retry: ['Try again', '다시 시도', '再試行', '重试', '重試', 'Thử lại', 'Coba lagi', 'ลองอีกครั้ง'],
  escape: ['Press Esc to close.', 'Esc 키를 눌러 닫으세요.', 'Esc キーで閉じます。', '按 Esc 键关闭。', '按 Esc 鍵關閉。', 'Nhấn Esc để đóng.', 'Tekan Esc untuk menutup.', 'กด Esc เพื่อปิด'],
  noMatches: ['No matching guides yet.', '검색어와 일치하는 가이드가 없습니다.', '条件に合うガイドがありません。', '没有找到符合条件的指南。', '找不到符合條件的指南。', 'Không tìm thấy cẩm nang phù hợp.', 'Tidak ada panduan yang cocok.', 'ไม่พบคู่มือที่ตรงกับคำค้น'],
  browse: ['Explore by category', '주제별로 둘러보기', 'テーマから探す', '按主题浏览', '依主題瀏覽', 'Xem theo chủ đề', 'Jelajahi berdasarkan topik', 'เลือกดูตามหัวข้อ'],
  reviewed: ['Reviewed guide', '검토한 가이드', '確認済みガイド', '已审核的指南', '已審核的指南', 'Cẩm nang đã kiểm tra', 'Panduan yang sudah ditinjau', 'คู่มือที่ตรวจสอบแล้ว'],
  archive: [
    'Archive — recheck important conditions', '이전 가이드 · 중요한 조건은 다시 확인하세요',
    '過去の記事です。重要な条件は再確認してください', '往期指南，请重新确认重要条件', '舊版指南，請重新確認重要條件',
    'Bài lưu trữ · Hãy kiểm tra lại các điều kiện quan trọng', 'Arsip · Periksa kembali ketentuan penting',
    'บทความเก่า โปรดตรวจสอบเงื่อนไขสำคัญอีกครั้ง',
  ],
  research: [
    'How we research our guides', '가이드를 작성하고 검토하는 방법', 'ガイドの調査方法', '我们如何查证指南内容',
    '我們如何查證指南內容', 'Cách chúng tôi kiểm chứng thông tin', 'Cara kami meneliti panduan', 'วิธีตรวจสอบข้อมูลในคู่มือของเรา',
  ],
  follow: [
    'Follow Korea Experience', 'Korea Experience 팔로우', 'Korea Experience をフォロー', '关注 Korea Experience',
    '追蹤 Korea Experience', 'Theo dõi Korea Experience', 'Ikuti Korea Experience', 'ติดตาม Korea Experience',
  ],
  topics: ['Find your way', '주제별 가이드', 'テーマ別ガイド', '按主题查找', '依主題查找', 'Cẩm nang theo chủ đề', 'Panduan per topik', 'คู่มือตามหัวข้อ'],
  resources: ['Keep planning', '여행에 필요한 정보', '旅の情報', '实用信息', '實用資訊', 'Thông tin hữu ích', 'Informasi praktis', 'ข้อมูลที่เป็นประโยชน์'],
  policies: ['Policies', '이용 정책', '各種ポリシー', '网站政策', '網站政策', 'Chính sách', 'Kebijakan', 'นโยบาย'],
  allGuides: ['All guides', '전체 가이드', 'すべてのガイド', '全部指南', '全部指南', 'Tất cả cẩm nang', 'Semua panduan', 'คู่มือทั้งหมด'],
  about: ['About us', '사이트 소개', 'このサイトについて', '关于我们', '關於我們', 'Giới thiệu', 'Tentang kami', 'เกี่ยวกับเรา'],
  contact: ['Contact & corrections', '문의 및 정정 요청', 'お問い合わせ・訂正依頼', '联系与纠错', '聯絡與更正', 'Liên hệ và đính chính', 'Kontak dan koreksi', 'ติดต่อและแจ้งแก้ไขข้อมูล'],
  advertise: ['Advertise with us', '광고 문의', '広告掲載について', '广告合作', '廣告合作', 'Liên hệ quảng cáo', 'Pasang iklan', 'ติดต่อโฆษณา'],
  feed: ['RSS feed', 'RSS 피드', 'RSS フィード', 'RSS 订阅', 'RSS 訂閱', 'Nguồn cấp RSS', 'Umpan RSS', 'ฟีด RSS'],
  terms: ['Terms', '이용약관', '利用規約', '使用条款', '使用條款', 'Điều khoản', 'Ketentuan', 'ข้อกำหนดการใช้งาน'],
  disclaimer: ['Safety & medical information', '안전 및 의료 정보', '安全・医療情報', '安全与医疗信息', '安全與醫療資訊', 'Thông tin an toàn và y tế', 'Informasi keselamatan dan medis', 'ข้อมูลความปลอดภัยและการแพทย์'],
  cookies: ['Cookie settings', '쿠키 설정', 'Cookie 設定', 'Cookie 设置', 'Cookie 設定', 'Cài đặt cookie', 'Pengaturan cookie', 'การตั้งค่าคุกกี้'],
  adPrivacy: ['Advertising privacy', '광고 개인정보 보호', '広告とプライバシー', '广告隐私设置', '廣告隱私設定', 'Quyền riêng tư trong quảng cáo', 'Privasi iklan', 'ความเป็นส่วนตัวด้านโฆษณา'],
  disclosure: [
    'Planning information can change. Confirm important details with the official operator before you book. Paid links, when present, are labeled.',
    '여행 정보는 바뀔 수 있습니다. 예약 전에 운영사에 중요한 사항을 확인하세요. 유료 링크는 별도로 표시합니다.',
    '旅行情報は変更されることがあります。予約前に重要な点を運営元にご確認ください。広告リンクにはその旨を表示しています。',
    '旅行信息可能变更。预订前请向运营方确认重要细节。付费链接均有标注。',
    '旅遊資訊可能變更。預訂前請向營運單位確認重要細節。付費連結均有標示。',
    'Thông tin du lịch có thể thay đổi. Hãy xác nhận các chi tiết quan trọng với đơn vị vận hành trước khi đặt chỗ. Liên kết trả phí được ghi rõ.',
    'Informasi perjalanan dapat berubah. Konfirmasikan hal penting kepada pengelola sebelum memesan. Tautan berbayar diberi label.',
    'ข้อมูลการเดินทางอาจเปลี่ยนแปลง โปรดตรวจสอบรายละเอียดสำคัญกับผู้ให้บริการก่อนจอง เราระบุลิงก์ที่ได้รับค่าตอบแทนไว้ชัดเจน',
  ],
} as const;

export function headerCopy(locale: Locale) {
  return messageReader(messages, locale);
}
