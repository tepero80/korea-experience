import type { LocalizedLocale } from '@/lib/i18n';

type Seven = readonly [string, string, string, string, string, string, string];
export function inSeven([ko, ja, hans, hant, vi, id, th]: Seven): Record<LocalizedLocale, string> {
  return { ko, ja, 'zh-hans': hans, 'zh-hant': hant, vi, id, th };
}

const labels = {
  home: ['홈', 'ホーム', '首页', '首頁', 'Trang chủ', 'Beranda', 'หน้าหลัก'],
  guides: ['가이드', 'ガイド', '旅游指南', '旅遊指南', 'Cẩm nang', 'Panduan', 'คู่มือ'],
  destinations: ['여행지', '旅先', '目的地', '目的地', 'Điểm đến', 'Destinasi', 'จุดหมาย'],
  tools: ['여행 도구', '旅行ツール', '旅行工具', '旅行工具', 'Công cụ', 'Alat perjalanan', 'เครื่องมือวางแผน'],
  community: ['커뮤니티', 'コミュニティ', '社区', '社群', 'Cộng đồng', 'Komunitas', 'ชุมชน'],
  language: ['언어', '言語', '语言', '語言', 'Ngôn ngữ', 'Bahasa', 'ภาษา'],
  english: ['영어', '英語', '英语', '英語', 'tiếng Anh', 'bahasa Inggris', 'ภาษาอังกฤษ'],
  localeHome: ['언어별 홈', '各言語のホーム', '语言首页', '語言首頁', 'Trang chủ theo ngôn ngữ', 'Beranda bahasa', 'หน้าหลักของภาษา'],
  skip: ['본문으로 건너뛰기', '本文へ移動', '跳转至正文', '跳至正文', 'Đến nội dung chính', 'Lewati ke konten utama', 'ข้ามไปยังเนื้อหาหลัก'],
  navigation: ['주 메뉴', 'メインメニュー', '主菜单', '主選單', 'Điều hướng chính', 'Navigasi utama', 'เมนูหลัก'],
  headline: ['나만의 한국 여행을 찾아보세요', '自分らしい韓国旅を見つけよう', '找到自己的韩国旅行方式', '找到自己的韓國旅行方式', 'Khám phá Hàn Quốc theo cách của bạn', 'Temukan cara Anda menjelajahi Korea', 'ค้นหาเส้นทางเที่ยวเกาหลีในแบบของคุณ'],
  intro: ['도착부터 마지막 날까지 한국 여행을 계획할 수 있는 독립 가이드, 지도와 여행 도구를 제공합니다.', '到着から最終日まで、ガイド、地図、旅行ツールで韓国の旅を計画できます。', '使用独立旅行指南、地图和实用工具，从抵达到最后一天规划韩国行程。', '用獨立旅遊指南、地圖與實用工具，從抵達到最後一天規劃韓國行程。', 'Cẩm nang độc lập, bản đồ và công cụ giúp bạn lên kế hoạch du lịch Hàn Quốc từ khi đến đến ngày cuối.', 'Panduan independen, peta, dan alat untuk merencanakan perjalanan Korea dari saat tiba hingga hari terakhir.', 'คู่มืออิสระ แผนที่ และเครื่องมือวางแผนเที่ยวเกาหลี ตั้งแต่วันเดินทางถึงจนถึงวันสุดท้าย'],
  firstTrip: ['첫 여행 계획하기', '初めての旅を計画する', '规划初次旅行', '規劃初次旅行', 'Lên kế hoạch chuyến đầu tiên', 'Rencanakan perjalanan pertama', 'วางแผนเที่ยวครั้งแรก'],
  explore: ['여행지 둘러보기', '旅先を探す', '探索目的地', '探索目的地', 'Khám phá điểm đến', 'Jelajahi destinasi', 'สำรวจจุดหมาย'],
  featurePlace: ['경주 동궁과 월지', '慶州・東宮と月池', '庆州东宫与月池', '慶州東宮與月池', 'Đông Cung và hồ Wolji, Gyeongju', 'Donggung dan Kolam Wolji, Gyeongju', 'พระราชวังทงกุงและสระวอลจี คยองจู'],
  featureTitle: ['경주의 저녁을 걸어 보세요', '慶州の夕暮れを歩く', '在庆州度过一个夜晚', '在慶州度過一個夜晚', 'Dạo một buổi tối ở Gyeongju', 'Jalan-jalan malam di Gyeongju', 'เดินเที่ยวคยองจูยามเย็น'],
  featureSummary: ['낮에는 신라 유적, 해가 지면 물에 비친 야경을 만나보세요.', '昼は新羅の史跡、夜は水面に映る景色を楽しめます。', '白天探访新罗遗迹，入夜欣赏水面倒影。', '白天走訪新羅遺跡，入夜欣賞水面倒影。', 'Thăm di tích Silla ban ngày, ngắm bóng đèn trên mặt nước khi trời tối.', 'Kunjungi situs Silla pada siang hari dan nikmati pantulan cahaya di air saat malam.', 'ชมโบราณสถานชิลลาในตอนกลางวัน แล้วดูแสงสะท้อนผิวน้ำหลังฟ้ามืด'],
  featured: ['먼저 읽어 볼 가이드', 'まず読んでおきたいガイド', '出发前值得阅读的指南', '出發前值得閱讀的指南', 'Cẩm nang nên đọc trước', 'Panduan untuk memulai', 'คู่มือที่ควรอ่านก่อนเดินทาง'],
  seasonal: ['한국의 겨울 여행', '韓国の冬旅', '韩国冬季旅行', '韓國冬季旅行', 'Du lịch Hàn Quốc mùa đông', 'Wisata musim dingin di Korea', 'เที่ยวเกาหลีในฤดูหนาว'],
  seasonalIntro: ['서울의 겨울 저녁이나 왕복하기 편한 스키 일정을 계획하세요.', 'ソウルの冬の夜や、往復しやすいスキー旅行を計画しましょう。', '安排首尔的冬夜活动，或选择方便往返的滑雪行程。', '安排首爾的冬夜活動，或選擇方便往返的滑雪行程。', 'Lên lịch một tối mùa đông ở Seoul hoặc một chuyến đi trượt tuyết tiện cả hai chiều.', 'Rencanakan malam musim dingin di Seoul atau perjalanan ski yang mudah untuk pulang-pergi.', 'วางแผนเที่ยวโซลยามค่ำในฤดูหนาว หรือเลือกทริปสกีที่เดินทางไปกลับสะดวก'],
  toolsIntro: ['비용과 이동 방법을 비교하고, 하루 일정을 한곳에서 정리하세요.', '費用と移動手段を比べ、毎日の予定をまとめましょう。', '比较费用和交通方案，把每日行程整理在一起。', '比較費用與交通方案，把每日行程整理在一起。', 'So sánh chi phí, cách di chuyển và sắp xếp lịch từng ngày ở cùng một nơi.', 'Bandingkan biaya dan pilihan transportasi, lalu susun jadwal harian di satu tempat.', 'เปรียบเทียบค่าใช้จ่ายและวิธีเดินทาง แล้วจัดแผนรายวันไว้ในที่เดียว'],
  searchLabel: ['가이드 검색', 'ガイドを検索', '搜索指南', '搜尋指南', 'Tìm cẩm nang', 'Cari panduan', 'ค้นหาคู่มือ'],
  searchPlaceholder: ['공항, 겨울, 서울 등', '空港、冬、ソウルなど', '例如：机场、冬季、首尔', '例如：機場、冬季、首爾', 'Ví dụ: sân bay, mùa đông, Seoul', 'Contoh: bandara, musim dingin, Seoul', 'เช่น สนามบิน ฤดูหนาว โซล'],
  searchPrompt: ['여행지나 궁금한 내용을 검색해 보세요.', '旅先や知りたいことを検索できます。', '可以按目的地或旅行问题搜索。', '可以按目的地或旅遊問題搜尋。', 'Tìm theo địa điểm hoặc điều bạn cần biết.', 'Cari berdasarkan tempat atau pertanyaan perjalanan.', 'ค้นหาตามสถานที่หรือสิ่งที่อยากรู้เกี่ยวกับการเดินทาง'],
  listAll: ['가이드 모두 보기', 'すべてのガイドを見る', '查看全部指南', '查看全部指南', 'Xem tất cả cẩm nang', 'Lihat semua panduan', 'ดูคู่มือทั้งหมด'],
  listFewer: ['간단히 보기', '表示を減らす', '收起列表', '收合清單', 'Thu gọn danh sách', 'Ringkas daftar', 'ย่อรายการ'],
  searchResults: ['가이드 {count}편', 'ガイド{count}件', '{count} 篇指南', '{count} 篇指南', '{count} cẩm nang', '{count} panduan', 'คู่มือ {count} รายการ'],
  noResults: ['일치하는 번역 가이드를 찾지 못했습니다.', '一致する翻訳ガイドが見つかりませんでした。', '未找到匹配的已翻译指南。', '找不到相符的已翻譯指南。', 'Không tìm thấy cẩm nang đã dịch phù hợp.', 'Tidak ada panduan terjemahan yang cocok.', 'ไม่พบคู่มือฉบับแปลที่ตรงกับคำค้น'],
  browseEnglish: ['영어 가이드 둘러보기', '英語のガイドを見る', '浏览英文指南', '瀏覽英文指南', 'Xem cẩm nang tiếng Anh', 'Lihat panduan bahasa Inggris', 'ดูคู่มือภาษาอังกฤษ'],
  photoCredit: ['사진 출처', '写真クレジット', '照片来源', '照片來源', 'Nguồn ảnh', 'Kredit foto', 'เครดิตภาพ'],
  destinationIntro: ['여행지를 고른 뒤 도착 방법과 하루 동선을 계획하세요.', '旅先を選び、到着方法と1日の動き方を計画しましょう。', '选好目的地，再规划如何抵达以及一天的行程。', '選好目的地，再規劃如何抵達以及一天的行程。', 'Chọn điểm đến, rồi tính cách đến nơi và sắp xếp hành trình trong ngày.', 'Pilih destinasi, lalu rencanakan cara tiba dan rute yang pas untuk sehari.', 'เลือกจุดหมาย แล้ววางแผนการเดินทางไปถึงและเส้นทางเที่ยวในหนึ่งวัน'],
  travelTips: ['여행 계획', '旅の計画', '行程规划', '行程規劃', 'Lên kế hoạch', 'Rencana perjalanan', 'วางแผนการเดินทาง'],
  onward: ['다음 여행지', '次の旅先', '下一站', '下一站', 'Điểm đến tiếp theo', 'Destinasi berikutnya', 'จุดหมายถัดไป'],
  editorial: ['편집 기준', '編集方針', '编辑标准', '編輯標準', 'Tiêu chuẩn biên tập', 'Standar editorial', 'มาตรฐานบรรณาธิการ'],
  privacy: ['개인정보', 'プライバシー', '隐私政策', '隱私政策', 'Quyền riêng tư', 'Privasi', 'ความเป็นส่วนตัว'],
  contact: ['연락처', 'お問い合わせ', '联系我们', '聯絡我們', 'Liên hệ', 'Kontak', 'ติดต่อเรา'],
  informationChecked: ['정보 확인일', '情報確認日', '资料核对日期', '資料核對日期', 'Ngày kiểm tra thông tin', 'Tanggal pemeriksaan informasi', 'วันที่ตรวจสอบข้อมูล'],
  translationUpdating: ['번역을 업데이트하고 있습니다. 현재 정보는 영어 원문에서 확인하세요.', '翻訳を更新中です。最新情報は英語の原文をご確認ください。', '译文正在更新。请查看英文原文了解当前信息。', '譯文正在更新。請查看英文原文瞭解目前資訊。', 'Bản dịch đang được cập nhật. Hãy xem bài gốc tiếng Anh để biết thông tin hiện tại.', 'Terjemahan sedang diperbarui. Lihat artikel asli bahasa Inggris untuk informasi terkini.', 'กำลังอัปเดตฉบับแปล โปรดดูข้อมูลปัจจุบันจากต้นฉบับภาษาอังกฤษ'],
  readEnglish: ['영어 원문 읽기', '英語の原文を読む', '阅读英文原文', '閱讀英文原文', 'Đọc bài gốc tiếng Anh', 'Baca artikel asli bahasa Inggris', 'อ่านต้นฉบับภาษาอังกฤษ'],
  places: ['장소와 주소', '場所と住所', '地点和地址', '地點與地址', 'Địa điểm và địa chỉ', 'Tempat dan alamat', 'สถานที่และที่อยู่'],
  map: ['지도', '地図', '地图', '地圖', 'Bản đồ', 'Peta', 'แผนที่'],
  standards: ['출처와 확인 날짜를 살펴보고, 변경될 수 있는 조건은 운영사에서 확인하세요.', '出典と確認日を見て、変わり得る条件は公式の案内で確かめてください。', '请查阅来源和核对日期，并向运营方确认可能变化的条件。', '請查閱來源與核對日期，並向營運方確認可能變動的條件。', 'Xem nguồn và ngày kiểm tra, rồi xác nhận những điều có thể thay đổi với đơn vị vận hành.', 'Periksa sumber dan tanggal pemeriksaan, lalu konfirmasikan kondisi yang bisa berubah kepada pengelola.', 'ดูแหล่งข้อมูลและวันที่ตรวจสอบ แล้วตรวจเงื่อนไขที่อาจเปลี่ยนแปลงกับผู้ให้บริการ'],
} satisfies Record<string, Seven>;

type UiCopy = Record<keyof typeof labels, string>;

function copyFor(locale: LocalizedLocale): UiCopy {
  return Object.fromEntries(
    Object.entries(labels).map(([key, translations]) => [key, inSeven(translations)[locale]]),
  ) as UiCopy;
}

export const uiCopy = {
  ko: copyFor('ko'),
  ja: copyFor('ja'),
  'zh-hans': copyFor('zh-hans'),
  'zh-hant': copyFor('zh-hant'),
  vi: copyFor('vi'),
  id: copyFor('id'),
  th: copyFor('th'),
};

type HomeGuideRow = readonly [slug: string, photoId: string | undefined, title: Seven, summary: Seven];
const guideRows: readonly HomeGuideRow[] = [
  ['first-trip-to-korea-planning-guide', 'archive-namsan-dusk-panorama-2011',
    ['첫 한국 여행 계획', '初めての韓国旅行', '第一次去韩国', '第一次去韓國', 'Chuyến đi Hàn Quốc đầu tiên', 'Perjalanan pertama ke Korea', 'เที่ยวเกาหลีครั้งแรก'],
    ['여행 동선을 정하고 우선 예약할 것을 확인하세요.', '旅行ルートを決め、先に予約するものを確認しましょう。', '选好路线，确认哪些项目应提前预订。', '選好路線，確認哪些項目應提前預訂。', 'Chọn tuyến đi và xem nên đặt trước gì.', 'Pilih rute dan tentukan apa yang perlu dipesan terlebih dahulu.', 'เลือกเส้นทางและดูว่าควรจองอะไรก่อน']],
  ['airport-limousine-bus-vs-arex-express-train', 'airport-concourse',
    ['인천공항에서 숙소까지', '仁川空港からホテルへ', '从仁川机场到酒店', '從仁川機場到飯店', 'Từ sân bay Incheon đến khách sạn', 'Dari Bandara Incheon ke hotel', 'จากสนามบินอินชอนไปโรงแรม'],
    ['공항철도·버스·택시 중 도착 후 이용할 교통수단을 선택하세요.', '到着後に使う鉄道、バス、タクシーを比較しましょう。', '抵达后，在机场铁路、巴士和出租车之间做选择。', '抵達後，在機場鐵路、巴士和計程車之間做選擇。', 'Chọn tàu, xe buýt hoặc taxi sau khi đến.', 'Pilih kereta, bus, atau taksi untuk perjalanan setelah tiba.', 'เลือกเดินทางด้วยรถไฟ รถบัส หรือแท็กซี่เมื่อมาถึง']],
  ['seoul-neighborhood-chooser-for-first-time-visitors-where-to-stay-by-trip-style', 'hotel-hongdae-street',
    ['서울 숙소는 어디에 잡을까', 'ソウルではどこに泊まる？', '首尔住哪里合适', '首爾住哪裡合適', 'Nên ở khu nào tại Seoul?', 'Di mana sebaiknya menginap di Seoul?', 'พักย่านไหนดีในโซล'],
    ['예약 전에 네 개 지역의 장단점을 비교하세요.', '予約前に4つのエリアを比較しましょう。', '预订前比较四个住宿片区。', '訂房前比較四個住宿區域。', 'So sánh bốn khu vực trước khi đặt phòng.', 'Bandingkan empat kawasan sebelum memesan.', 'เปรียบเทียบสี่ย่านก่อนจองที่พัก']],
  ['seoul-3-day-itinerary-perfect-first-time-visitor-guide-2026', 'seoul-geunjeongjeon',
    ['서울 3일 일정', 'ソウル3日間の旅程', '首尔三日行程', '首爾三日行程', 'Ba ngày ở Seoul', 'Tiga hari di Seoul', 'เที่ยวโซลสามวัน'],
    ['궁궐·시장·동네 산책을 하루 동선으로 묶으세요.', '宮殿、市場、街歩きを日ごとにまとめましょう。', '按天串联宫殿、市场和街区。', '按天串聯宮殿、市場和街區。', 'Gom cung điện, chợ và các khu phố theo từng ngày.', 'Kelompokkan istana, pasar, dan kawasan untuk tiap hari.', 'จัดเส้นทางพระราชวัง ตลาด และย่านเดินเล่นแยกตามวัน']],
  ['gwangjang-market-complete-food-guide', 'archive-gwangjang-jeon-counter-2026',
    ['광장시장에서 무엇을 먹을까', '広蔵市場で何を食べる？', '广藏市场吃什么', '廣藏市場吃什麼', 'Ăn gì ở chợ Gwangjang?', 'Apa yang bisa dicoba di Pasar Gwangjang?', 'กินอะไรดีที่ตลาดควังจัง'],
    ['먹자골목을 찾고 첫 메뉴를 골라 보세요.', '食べ物横丁を見つけ、最初の一品を選びましょう。', '找到美食街，选好第一道想尝的菜。', '找到美食巷，選好第一道想吃的菜。', 'Tìm khu hàng ăn và chọn món đầu tiên.', 'Temukan lorong makanan dan pilih pesanan pertama.', 'หาทางเข้าตรอกอาหารแล้วเลือกเมนูแรก']],
  ['hanbok-rental-complete-guide-styles-and-pricing', 'exp-c-hanbok-palace-pond',
    ['궁궐 방문을 위한 한복 대여', '宮殿見学のための韓服レンタル', '租韩服参观宫殿', '租韓服逛宮殿', 'Thuê hanbok để thăm cung điện', 'Sewa hanbok untuk berkunjung ke istana', 'เช่าฮันบกไปเที่ยวพระราชวัง'],
    ['입장 조건을 확인하고 반납 시간을 확보하세요.', '入場条件を確認し、返却までの時間を見込んでおきましょう。', '确认入场条件，为归还服装留足时间。', '確認入場條件，預留歸還服裝的時間。', 'Kiểm tra điều kiện vào cửa và chừa thời gian trả đồ.', 'Periksa syarat masuk dan sisakan waktu untuk mengembalikan pakaian.', 'ตรวจเงื่อนไขเข้าชมและเผื่อเวลาคืนชุด']],
  ['seoul-to-busan-weekend-planner-train-neighborhood-base-and-route-choices', 'busan-dongbaekseom-nurimaru-2024',
    ['차 없이 부산에서 이틀', '車なしで楽しむ釜山2日間', '不开车游釜山两天', '不開車遊釜山兩天', 'Hai ngày ở Busan không cần ô tô', 'Dua hari di Busan tanpa mobil', 'เที่ยวปูซานสองวันโดยไม่ต้องขับรถ'],
    ['옛 항구와 해안 일정을 이틀로 나누세요.', '旧港と海岸を別の日に回りましょう。', '把老港区和海岸分别安排到两天。', '將老港區與海岸分別安排到兩天。', 'Chia khu cảng cũ và vùng biển thành hai ngày.', 'Pisahkan kawasan pelabuhan lama dan pesisir ke dalam dua hari.', 'แบ่งวันเที่ยวเขตท่าเรือเก่าและแนวชายฝั่ง']],
  ['jeju-island-complete-travel-guide-best-time-to-visit-2026', 'jeju-seongsan-town-from-ilchulbong-blue-hour-2024',
    ['제주 3일 여행', '済州3日間の旅程', '济州三日游', '濟州三日遊', 'Ba ngày ở Jeju', 'Tiga hari di Jeju', 'เที่ยวเชจูสามวัน'],
    ['숙소 지역을 고르고 버스로 다녀올 일정을 계획하세요.', '滞在エリアを選び、バスで回る日程を立てましょう。', '选好住宿区域，再安排巴士能往返的行程。', '選好住宿區域，再安排公車能往返的行程。', 'Chọn nơi ở rồi lên lịch đi lại trên đảo bằng xe buýt.', 'Pilih kawasan menginap dan rencanakan kunjungan dengan bus.', 'เลือกย่านที่พักแล้ววางแผนเที่ยวเกาะด้วยรถบัส']],
  ['best-time-to-visit-korea-month-by-month-weather', 'autumn-fortress-walk',
    ['한국은 언제 여행하면 좋을까', '韓国旅行のベストシーズンは？', '什么时候去韩国旅行', '什麼時候去韓國旅行', 'Khi nào nên đi Hàn Quốc?', 'Kapan sebaiknya berwisata ke Korea?', 'เที่ยวเกาหลีช่วงไหนดี'],
    ['월별 날씨와 여행의 장단점을 비교하세요.', '月ごとの天候と旅のしやすさを比べましょう。', '按月份比较天气和旅行条件。', '按月份比較天氣與旅行條件。', 'So sánh thời tiết và điều kiện du lịch theo tháng.', 'Bandingkan cuaca dan kondisi perjalanan menurut bulan.', 'เปรียบเทียบอากาศและเงื่อนไขเที่ยวในแต่ละเดือน']],
  ['korea-travel-problem-solving-guide', undefined,
    ['한국 여행 중 문제가 생겼을 때', '韓国旅行中に困ったとき', '在韩国旅行遇到问题时', '在韓國旅行遇到問題時', 'Khi gặp sự cố trong chuyến đi Hàn Quốc', 'Jika mengalami masalah saat di Korea', 'เมื่อพบปัญหาระหว่างเที่ยวเกาหลี'],
    ['상황에 맞는 공식 연락처와 다음 행동을 찾아보세요.', '状況に合った公式の連絡先と次の対応を確認しましょう。', '按实际情况寻找官方联系渠道和下一步做法。', '按實際情況尋找官方聯絡管道和下一步做法。', 'Tìm nơi liên hệ chính thức và bước tiếp theo phù hợp với tình huống.', 'Temukan kontak resmi dan langkah berikutnya sesuai situasi.', 'หาช่องทางติดต่อทางการและขั้นตอนที่เหมาะกับสถานการณ์']],
  ['seoul-in-winter-complete-guide-ice-skating-and-more-2026', 'seoul-plaza-winter-ice-rink-2007',
    ['서울의 겨울 축제와 스케이트', 'ソウルの冬のイベントとスケート', '首尔冬季节庆与滑冰', '首爾冬季活動與溜冰', 'Lễ hội mùa đông và trượt băng ở Seoul', 'Festival musim dingin dan seluncur es di Seoul', 'เทศกาลฤดูหนาวและสเกตน้ำแข็งในโซล'],
    ['조명과 스케이트장 일정을 확인하고 추운 날 실내 대안을 마련하세요.', 'イルミネーションやリンクの日程を確認し、寒い日に備えて屋内の候補も決めておきましょう。', '查看灯光活动和冰场日期，为寒冷夜晚准备室内选项。', '查看燈光活動與冰場日期，為寒冷夜晚準備室內選項。', 'Xem lịch đèn và sân băng, rồi chuẩn bị phương án trong nhà cho tối lạnh.', 'Periksa jadwal lampu dan arena es, lalu siapkan pilihan dalam ruangan untuk malam yang dingin.', 'ตรวจวันเปิดงานไฟและลานสเกต พร้อมเตรียมที่เที่ยวในร่มสำหรับคืนหนาว']],
  ['winter-ski-resorts-comparison-vivaldi-park-vs-yongpyong-vs-alpensia-2026', 'archive-yongpyong-alpine-center-snow-2018',
    ['당일치기와 숙박 스키장 비교', '日帰り・宿泊で選ぶスキー場', '比较一日游和过夜滑雪场', '比較一日遊與過夜滑雪場', 'So sánh khu trượt tuyết đi trong ngày hoặc qua đêm', 'Bandingkan resor ski untuk sehari atau menginap', 'เปรียบเทียบสกีรีสอร์ตแบบไปเช้าเย็นกลับหรือค้างคืน'],
    ['비발디파크·용평·알펜시아를 귀가 교통과 슬로프 이용 시간으로 비교하세요.', 'ビバルディパーク、龍平、アルペンシアを帰りの交通と滑走時間で比べましょう。', '按返程交通和雪道可用时间，比较维瓦尔第公园、龙平与阿尔卑西亚。', '按回程交通與雪道可用時間，比較維瓦爾第公園、龍平與阿爾卑西亞。', 'So sánh Vivaldi Park, Yongpyong và Alpensia theo chuyến về và thời gian trên dốc.', 'Bandingkan Vivaldi Park, Yongpyong, dan Alpensia menurut transportasi pulang dan waktu di lereng.', 'เปรียบเทียบ Vivaldi Park, Yongpyong และ Alpensia จากการเดินทางขากลับและเวลาบนลานสกี']],
  ['korea-winter-packing-checklist', undefined,
    ['겨울 여행 짐 체크리스트', '冬の旅行持ち物チェックリスト', '冬季行李清单', '冬季行李清單', 'Danh sách đồ mang theo mùa đông', 'Daftar perlengkapan musim dingin', 'เช็กลิสต์จัดกระเป๋าเที่ยวฤดูหนาว'],
    ['여행 날짜와 야외 일정에 맞춰 준비물을 확인하세요.', '旅行の日程と屋外での予定に合わせて持ち物を確認しましょう。', '按旅行日期和户外行程检查所需物品。', '按旅行日期與戶外行程檢查所需物品。', 'Kiểm tra hành lý theo ngày đi và các hoạt động ngoài trời.', 'Periksa barang bawaan sesuai tanggal dan rencana kegiatan di luar ruangan.', 'ตรวจของที่ต้องเตรียมตามวันเดินทางและแผนเที่ยวกลางแจ้ง']],
];

export const homeGuides = guideRows.map(([slug, photoId, title, summary]) => ({
  slug, photoId, title: inSeven(title), summary: inSeven(summary),
}));

const toolRows = [
  ['transit-pass', ['서울 교통패스 비교', 'ソウルの交通パス比較', '首尔交通通票比较', '首爾交通通票比較', 'So sánh thẻ đi lại ở Seoul', 'Perbandingan pas transportasi Seoul', 'เปรียบเทียบบัตรเดินทางในโซล'],
    ['단기 기후동행카드와 이용 건별 요금을 비교하세요.', '短期の気候同行カードと乗車ごとの運賃を比べましょう。', '比较短期气候同行卡与按次付费。', '比較短期氣候同行卡與按次付費。', 'So sánh thẻ Climate Card ngắn ngày với tiền trả theo từng chuyến.', 'Bandingkan Climate Card jangka pendek dengan tarif per perjalanan.', 'เปรียบเทียบ Climate Card ระยะสั้นกับค่าโดยสารรายเที่ยว']],
  ['trip-budget', ['한국 여행 예산', '韓国旅行の予算', '韩国旅行预算', '韓國旅遊預算', 'Ngân sách du lịch Hàn Quốc', 'Anggaran wisata Korea', 'งบเที่ยวเกาหลี'],
    ['여행 선택에 맞춰 예상 비용을 계산하세요.', '旅の選択に合わせて見積もりを作りましょう。', '按你的旅行安排估算花费。', '按你的旅行安排估算花費。', 'Tính chi phí dự kiến theo lịch của bạn.', 'Hitung perkiraan biaya sesuai rencana Anda.', 'ประเมินค่าใช้จ่ายตามแผนของคุณ']],
  ['itinerary', ['하루 단위 여행 일정', '日ごとの旅程表', '每日行程表', '每日行程表', 'Lịch trình từng ngày', 'Jadwal perjalanan harian', 'แผนเที่ยวรายวัน'],
    ['장소와 예약 메모를 날짜별로 정리하세요.', '場所と予約メモを日ごとに整理しましょう。', '按日期整理地点和预订备注。', '按日期整理地點與訂位備註。', 'Sắp xếp địa điểm và ghi chú đặt chỗ theo ngày.', 'Atur tempat dan catatan pemesanan berdasarkan hari.', 'จัดสถานที่และบันทึกการจองตามวัน']],
] as const;

export const homeTools = toolRows.map(([slug, title, summary]) => ({
  slug, title: inSeven(title), summary: inSeven(summary),
}));
