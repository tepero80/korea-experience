import type { Locale } from '@/lib/i18n';
import { messageReader } from '@/lib/message-reader';

// English, Korean, Japanese, simplified and traditional Chinese, Vietnamese, Indonesian, Thai.
const messages = {
  cityGuides: ['{city} guides', '{city} 여행 가이드', '{city}のガイド', '{city}旅游指南', '{city}旅遊指南', 'Cẩm nang {city}', 'Panduan {city}', 'คู่มือเที่ยว{city}'],
  gettingHere: ['Getting here', '가는 방법', 'アクセス', '如何前往', '如何前往', 'Cách đi', 'Cara ke sini', 'วิธีเดินทาง'],
  planVisit: ['Plan your visit', '방문 계획', '訪問を計画', '规划游览', '規劃行程', 'Lên kế hoạch tham quan', 'Rencanakan kunjungan', 'วางแผนเที่ยว'],
  trip: ['Planning a trip to {city}', '{city} 여행 준비', '{city}旅行の準備', '规划{city}之旅', '規劃{city}之旅', 'Lên kế hoạch đến {city}', 'Rencana ke {city}', 'วางแผนไป{city}'],
  more: ['Explore {count} more reviewed guides for {city}', '{city} 가이드 {count}편 더 보기', '{city}の確認済みガイドをあと{count}件見る', '查看另外 {count} 篇已核实的{city}指南', '查看另外 {count} 篇已查核的{city}指南', 'Xem thêm {count} cẩm nang đã kiểm tra về {city}', 'Lihat {count} panduan lain tentang {city} yang telah ditinjau', 'ดูคู่มือ{city}ที่ตรวจสอบแล้วอีก {count} บทความ'],
  next: ['Plan your next stop', '다음 여행지 정하기', '次の目的地を選ぶ', '规划下一站', '規劃下一站', 'Chọn điểm dừng tiếp theo', 'Pilih tujuan selanjutnya', 'วางแผนจุดถัดไป'],
  credits: ['Destination photo credits', '여행지 사진 출처', '旅先の写真の出典', '目的地图片来源', '目的地照片來源', 'Nguồn ảnh điểm đến', 'Kredit foto destinasi', 'เครดิตภาพจุดหมาย'],
  library: ['Korea travel guides', '한국 여행 가이드', '韓国旅行ガイド', '韩国旅行指南', '韓國旅遊指南', 'Cẩm nang du lịch Hàn Quốc', 'Panduan wisata Korea', 'คู่มือเที่ยวเกาหลี'],
  libraryIntro: ['Choose a topic or browse the latest guides. Reviewed guides include sources and a check date.', '주제를 고르거나 최신 글을 살펴보세요. 검토한 가이드에는 출처와 확인일을 표시합니다.', 'テーマを選ぶか、新着ガイドをご覧ください。確認済みの記事には出典と確認日があります。', '选择主题或浏览最新指南。已核实的指南会列出来源和核实日期。', '選擇主題或瀏覽最新指南。已查核的指南會列出來源和查核日期。', 'Chọn chủ đề hoặc xem bài mới. Bài đã kiểm tra có nguồn và ngày đối chiếu.', 'Pilih topik atau lihat panduan terbaru. Panduan yang telah ditinjau memuat sumber dan tanggal pemeriksaan.', 'เลือกหัวข้อหรือดูคู่มือล่าสุด บทความที่ตรวจสอบแล้วมีแหล่งข้อมูลและวันที่ตรวจสอบ'],
  allGuides: ['All guides', '전체 가이드', 'すべてのガイド', '全部指南', '所有指南', 'Tất cả cẩm nang', 'Semua panduan', 'คู่มือทั้งหมด'],
  topics: ['Guide categories', '가이드 주제', 'ガイドのテーマ', '指南分类', '指南分類', 'Chủ đề cẩm nang', 'Kategori panduan', 'หมวดหมู่คู่มือ'],
  browse: ['Browse all collections', '모든 주제 보기', '全テーマを見る', '查看全部主题', '查看所有主題', 'Xem tất cả chủ đề', 'Lihat semua topik', 'ดูทุกหัวข้อ'],
  review: ['What “reviewed” means', '검토 기준 보기', '確認基準を見る', '查看审核标准', '查看審核標準', 'Xem tiêu chí kiểm tra', 'Lihat kriteria pemeriksaan', 'ดูเกณฑ์การตรวจสอบ'],
  page: ['Page {n} of {total}', '총 {total}쪽 중 {n}쪽', '全{total}ページ中{n}ページ', '第 {n} 页，共 {total} 页', '第 {n} 頁，共 {total} 頁', 'Trang {n}/{total}', 'Halaman {n} dari {total}', 'หน้า {n} จาก {total}'],
  pageNo: ['Page {n}', '{n}쪽', '{n}ページ', '第 {n} 页', '第 {n} 頁', 'Trang {n}', 'Halaman {n}', 'หน้า {n}'],
  published: ['{count} published guides', '발행한 가이드 {count}편', '公開中のガイド{count}件', '已发布 {count} 篇指南', '已發布 {count} 篇指南', '{count} cẩm nang đã đăng', '{count} panduan terbit', 'คู่มือที่เผยแพร่ {count} บทความ'],
  jump: ['Jump to a page', '페이지 이동', 'ページに移動', '跳转到页面', '跳到頁面', 'Đến trang', 'Ke halaman', 'ไปยังหน้า'],
  choose: ['Choose a guide page', '가이드 페이지 선택', 'ガイドのページを選ぶ', '选择指南页码', '選擇指南頁碼', 'Chọn trang cẩm nang', 'Pilih halaman panduan', 'เลือกหน้าคู่มือ'],
  results: ['Guide results', '가이드 목록', 'ガイド一覧', '指南列表', '指南清單', 'Danh sách cẩm nang', 'Daftar panduan', 'รายการคู่มือ'],
  pages: ['Guide pages', '가이드 페이지', 'ガイドのページ', '指南页码', '指南頁碼', 'Các trang cẩm nang', 'Halaman panduan', 'หน้าคู่มือ'],
  previous: ['Previous', '이전', '前へ', '上一页', '上一頁', 'Trang trước', 'Sebelumnya', 'ก่อนหน้า'],
  nextPage: ['Next', '다음', '次へ', '下一页', '下一頁', 'Trang sau', 'Berikutnya', 'ถัดไป'],
  older: ['Earlier collections', '이전 모음집', '過去のテーマ', '往期合集', '過往合輯', 'Các bộ sưu tập cũ', 'Koleksi terdahulu', 'บทความชุดก่อน'],
  olderGuides: ['More from the archive', '이전 가이드 더 보기', '過去のガイドをもっと見る', '更多往期指南', '更多過往指南', 'Xem thêm bài cũ', 'Lihat arsip lainnya', 'ดูบทความเก่าเพิ่มเติม'],
  olderTitle: ['Browse {count} earlier guides', '이전 글 {count}편 보기', '過去の記事{count}件を見る', '查看 {count} 篇往期指南', '查看 {count} 篇過往指南', 'Xem {count} bài cũ', 'Lihat {count} panduan lama', 'ดูคู่มือเก่า {count} บทความ'],
  question: ['Choose your question', '궁금한 주제 선택', '知りたいテーマを選ぶ', '选择感兴趣的话题', '選擇感興趣的主題', 'Chọn chủ đề bạn quan tâm', 'Pilih topik yang diminati', 'เลือกเรื่องที่อยากรู้'],
  backTools: ['Back to Tools', '여행 도구로 돌아가기', '旅行ツールに戻る', '返回旅行工具', '返回旅行工具', 'Quay lại công cụ', 'Kembali ke alat perjalanan', 'กลับไปยังเครื่องมือวางแผน'],
  allTools: ['Explore All Tools', '여행 도구 전체 보기', '旅行ツールをすべて見る', '查看全部旅行工具', '查看所有旅行工具', 'Xem tất cả công cụ', 'Lihat semua alat perjalanan', 'ดูเครื่องมือวางแผนทั้งหมด'],
  moreTools: ['More Tools', '다른 여행 도구 더 보기', 'ほかの旅行ツール', '更多旅行工具', '更多旅行工具', 'Công cụ khác', 'Alat perjalanan lain', 'เครื่องมืออื่น ๆ'],
  readGuides: ['Read Guides', '가이드 읽기', 'ガイドを読む', '阅读指南', '閱讀指南', 'Đọc cẩm nang', 'Baca panduan', 'อ่านคู่มือ'],
  findTrip: ['Find my day in Korea', '나에게 맞는 여행 찾기', '自分に合うコースを探す', '寻找适合我的行程', '尋找適合我的行程', 'Tìm hành trình phù hợp', 'Temukan perjalanan yang cocok', 'หาทริปที่เหมาะกับฉัน'],
  questions: ['Frequently Asked Questions', '자주 묻는 질문', 'よくある質問', '常见问题', '常見問題', 'Câu hỏi thường gặp', 'Pertanyaan umum', 'คำถามที่พบบ่อย'],
  moreQuestions: ['Have more questions?', '더 궁금한 점이 있나요?', 'ほかに質問はありますか？', '还有疑问吗？', '還有其他問題嗎？', 'Bạn còn câu hỏi nào không?', 'Masih ada pertanyaan?', 'มีคำถามเพิ่มเติมไหม'],
  contact: ['Contact us', '문의하기', 'お問い合わせ', '联系我们', '聯絡我們', 'Liên hệ', 'Hubungi kami', 'ติดต่อเรา'],
} as const;

export function controlsCopy(locale: Locale) {
  return messageReader(messages, locale);
}
