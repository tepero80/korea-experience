import type { Locale } from '@/lib/i18n';
import { messageReader } from '@/lib/message-reader';

// English, Korean, Japanese, simplified and traditional Chinese, Vietnamese, Indonesian, Thai.
const messages = {
  preferences: ['Analytics preferences', '방문 통계 설정', 'アクセス解析の設定', '访问统计设置', '瀏覽統計設定', 'Tùy chọn phân tích', 'Preferensi analitik', 'การตั้งค่าการวิเคราะห์'],
  title: ['Analytics choices', '방문 통계 수집 선택', 'アクセス解析の選択', '访问统计选项', '瀏覽統計選項', 'Lựa chọn về phân tích', 'Pilihan analitik', 'ตัวเลือกการวิเคราะห์'],
  notice: ['Google Analytics receives page views without analytics cookies until you choose. Allow cookies to measure how you use the site or choose Essential only to stop Google Analytics.', '선택하기 전까지는 분석 쿠키 없이 페이지 조회 정보가 Google Analytics로 전송됩니다. 이용 방식 분석을 위한 쿠키를 허용하거나 ‘필수 항목만’을 눌러 Google Analytics를 중지할 수 있습니다.', '選択するまでは、解析用Cookieを使わずにページ閲覧情報をGoogle Analyticsへ送信します。利用状況を測定するCookieを許可するか、「必須のみ」を選んでGoogle Analyticsを停止できます。', '做出选择前，页面浏览信息会在不使用分析 Cookie 的情况下发送给 Google Analytics。可允许使用 Cookie 分析访问行为，或选择“仅必要项”停止 Google Analytics。', '做出選擇前，網頁瀏覽資訊會在不使用分析 Cookie 的情況下傳送給 Google Analytics。可允許使用 Cookie 分析瀏覽行為，或選擇「僅必要項目」停用 Google Analytics。', 'Trước khi bạn chọn, lượt xem trang được gửi tới Google Analytics mà không dùng cookie phân tích. Cho phép cookie để đo cách sử dụng trang hoặc chọn “Chỉ thiết yếu” để tắt Google Analytics.', 'Sebelum Anda memilih, tampilan halaman dikirim ke Google Analytics tanpa cookie analitik. Izinkan cookie untuk mengukur penggunaan situs atau pilih “Hanya yang penting” untuk menghentikan Google Analytics.', 'ก่อนเลือก ระบบส่งข้อมูลการดูหน้าไปยัง Google Analytics โดยไม่ใช้คุกกี้วิเคราะห์ คุณอนุญาตคุกกี้เพื่อวัดการใช้งาน หรือเลือก “เฉพาะที่จำเป็น” เพื่อหยุด Google Analytics ได้'],
  privacy: ['Privacy details', '개인정보 처리방침', 'プライバシーの詳細', '隐私详情', '隱私權說明', 'Chi tiết quyền riêng tư', 'Rincian privasi', 'รายละเอียดความเป็นส่วนตัว'],
  essential: ['Essential only', '필수 항목만', '必須のみ', '仅必要项', '僅必要項目', 'Chỉ thiết yếu', 'Hanya yang penting', 'เฉพาะที่จำเป็น'],
  allow: ['Allow analytics', '분석 허용', '解析を許可', '允许分析', '允許分析', 'Cho phép phân tích', 'Izinkan analitik', 'อนุญาตการวิเคราะห์'],
  dismiss: ['Dismiss', '닫기', '閉じる', '关闭', '關閉', 'Đóng', 'Tutup', 'ปิด'],
  error: ['Your browser could not save this choice. Google Analytics is off for this page but may resume on reload or on a new page.', '브라우저에 선택을 저장하지 못했습니다. 이 페이지에서는 Google Analytics가 꺼졌지만 새로고침하거나 다른 페이지를 열면 다시 시작될 수 있습니다.', '選択を保存できませんでした。このページではGoogle Analyticsは停止中ですが、再読み込み時や新しいページで再開する場合があります。', '浏览器无法保存选择。Google Analytics 在本页已关闭，但刷新或打开新页面后可能恢复。', '瀏覽器無法儲存選擇。Google Analytics 在本頁已停用，但重新整理或開啟新頁面後可能恢復。', 'Trình duyệt không lưu được lựa chọn. Google Analytics đã tắt ở trang này nhưng có thể bật lại khi tải lại hoặc mở trang mới.', 'Peramban gagal menyimpan pilihan Anda. Google Analytics nonaktif di halaman ini, tetapi dapat aktif kembali saat dimuat ulang atau membuka halaman baru.', 'เบราว์เซอร์บันทึกตัวเลือกไม่ได้ Google Analytics ปิดอยู่ในหน้านี้ แต่อาจกลับมาทำงานเมื่อโหลดใหม่หรือเปิดหน้าอื่น'],
  advertisement: ['Advertisement', '광고', '広告', '广告', '廣告', 'Quảng cáo', 'Iklan', 'โฆษณา'],
  manageAdPrivacy: ['Manage advertising privacy choices', '광고 관련 개인정보 설정 변경', '広告のプライバシー設定を管理', '管理广告隐私设置', '管理廣告隱私設定', 'Quản lý quyền riêng tư trong quảng cáo', 'Kelola privasi iklan', 'จัดการความเป็นส่วนตัวด้านโฆษณา'],
  adPrivacyHelp: [
    'Google offers the choices applicable to your region. If this control is unavailable, check your browser’s blocking settings or try again later. Reading and planning remain available.',
    'Google에서 제공하는 선택 항목은 지역에 따라 다릅니다. 이 버튼을 사용할 수 없으면 브라우저의 차단 설정을 확인하거나 나중에 다시 시도해 주세요. 계속해서 가이드를 읽고 여행 계획을 세울 수 있습니다.',
    'Googleが提供する選択肢は地域によって異なります。このボタンが使えない場合は、ブラウザのブロック設定を確認するか、しばらくしてからもう一度お試しください。引き続きガイドを読んだり、旅行の計画を立てたりできます。',
    'Google 提供的选项因地区而异。如果此按钮不可用，请检查浏览器的拦截设置或稍后重试。您仍可阅读指南和规划行程。',
    'Google 提供的選項因地區而異。如果無法使用此按鈕，請檢查瀏覽器的封鎖設定或稍後再試。您仍可閱讀指南和規劃行程。',
    'Google cung cấp các lựa chọn phù hợp với khu vực của bạn. Nếu không dùng được nút này, hãy kiểm tra chế độ chặn của trình duyệt hoặc thử lại sau. Bạn vẫn có thể đọc cẩm nang và lên kế hoạch cho chuyến đi.',
    'Pilihan yang tersedia dari Google bergantung pada wilayah Anda. Jika tombol ini tidak dapat digunakan, periksa pengaturan pemblokiran di peramban atau coba lagi nanti. Anda tetap bisa membaca panduan dan merencanakan perjalanan.',
    'ตัวเลือกที่ Google มีให้จะแตกต่างกันไปตามภูมิภาค หากใช้ปุ่มนี้ไม่ได้ โปรดตรวจสอบการตั้งค่าการบล็อกของเบราว์เซอร์หรือลองอีกครั้งในภายหลัง คุณยังอ่านคู่มือและวางแผนการเดินทางได้ตามปกติ',
  ],
} as const;

export function consentCopy(locale: Locale) {
  return messageReader(messages, locale);
}
