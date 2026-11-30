import type { CategoryId } from '@/lib/taxonomy';
import { inSeven } from './ui';

export const homeSections = {
  allDestinations: inSeven(['한국 여행지 전체 {count}곳', '韓国の全{count}の旅先', '韩国全部 {count} 个目的地', '韓國全部 {count} 個目的地', 'Tất cả {count} điểm đến tại Hàn Quốc', 'Semua {count} destinasi di Korea', 'จุดหมายเที่ยวเกาหลีทั้งหมด {count} แห่ง']),
  quickLinks: inSeven(['자주 찾는 여행 안내', 'よく使う旅の案内', '常用旅行入口', '常用旅遊入口', 'Lối tắt thường dùng', 'Tautan yang sering digunakan', 'ทางลัดที่ใช้บ่อย']),
  help: inSeven(['지금 도움이 필요한가요?', 'すぐに助けが必要ですか？', '现在需要帮助？', '現在需要幫助？', 'Bạn cần trợ giúp ngay?', 'Butuh bantuan sekarang?', 'ต้องการความช่วยเหลือตอนนี้ไหม']),
  gangwon: inSeven(['강원 여행지 둘러보기', '江原道の旅先を探す', '探索江原道', '探索江原道', 'Khám phá Gangwon', 'Jelajahi Gangwon', 'สำรวจคังวอน']),
  browseGuides: inSeven(['한국 여행 가이드 찾아보기', '韓国旅行ガイドを見る', '浏览韩国旅行指南', '瀏覽韓國旅遊指南', 'Xem cẩm nang du lịch Hàn Quốc', 'Lihat panduan wisata Korea', 'ดูคู่มือเที่ยวเกาหลี']),
  allTools: inSeven(['한국 여행 계획 도구 모음', '韓国旅行の計画ツール一覧', '韩国行程规划工具一览', '韓國行程規劃工具一覽', 'Tất cả công cụ lập kế hoạch du lịch Hàn Quốc', 'Semua alat perencanaan wisata Korea', 'ดูเครื่องมือวางแผนเที่ยวเกาหลีทั้งหมด']),
  toolIntro: inSeven([
    '교통과 예산을 비교하고, 내 일정에 맞게 조건을 바꿔 한곳에 정리하세요. 가입 없이 바로 사용할 수 있습니다.',
    '交通手段と予算を比べ、条件を調整して旅の情報をまとめましょう。登録せずに使えます。',
    '比较交通和预算方案，按行程调整条件，集中整理细节。无需注册即可使用。',
    '比較交通和預算方案，依行程調整條件，把細節整理在一起。無須註冊即可使用。',
    'So sánh các phương án, điều chỉnh theo chuyến đi và lưu thông tin ở một nơi. Bạn có thể dùng ngay mà không cần tài khoản.',
    'Bandingkan pilihan, sesuaikan asumsi, dan susun detail di satu tempat. Anda bisa langsung memakai alat ini tanpa akun.',
    'เปรียบเทียบทางเลือก ปรับเงื่อนไขตามทริป แล้วรวมรายละเอียดไว้ที่เดียว เริ่มใช้ได้โดยไม่ต้องสมัครบัญชี',
  ]),
  questions: inSeven(['무엇이 궁금하세요?', '何を知りたいですか？', '想了解什么？', '想了解什麼？', 'Bạn muốn tìm hiểu điều gì?', 'Apa yang ingin Anda ketahui?', 'อยากรู้เรื่องอะไร']),
  trustTitle: inSeven(['여행 결정을 돕는 정보', '旅の判断に役立つ情報', '帮助你做决定的旅行信息', '幫你做決定的旅遊資訊', 'Thông tin giúp bạn quyết định', 'Informasi untuk membantu Anda mengambil keputusan', 'ข้อมูลเพื่อช่วยตัดสินใจเดินทาง']),
  trustText: inSeven([
    '중요한 정보의 출처와 확인 날짜를 표시합니다. 예약 전에 운영사에 다시 확인할 사항도 안내합니다.',
    '大切な情報には、出典、確認日、運営者に改めて確認したい点を示します。',
    '我们列出重要信息的来源、核对日期，以及你还需要向运营方确认的事项。',
    '我們列出重要資訊的來源、核對日期，以及你還需向營運方確認的事項。',
    'Chúng tôi nêu nguồn và ngày kiểm tra thông tin quan trọng, cùng những việc bạn cần xác nhận với đơn vị vận hành.',
    'Kami mencantumkan sumber informasi penting, tanggal pemeriksaan, dan hal yang masih perlu Anda pastikan kepada pengelola.',
    'เราแสดงที่มาของข้อมูลสำคัญ วันที่ตรวจสอบ และสิ่งที่คุณควรยืนยันกับผู้ให้บริการอีกครั้ง',
  ]),
};

export const homeJourney = [
  {
    category: 'plan-your-trip',
    title: inSeven(['출발 전 준비', '出発前の準備', '出发前的准备', '出發前的準備', 'Trước khi đi', 'Sebelum berangkat', 'ก่อนออกเดินทาง']),
    summary: inSeven(['여행 날짜, 예산과 일정', '日程、予算、旅の計画', '选日期、算预算、定行程', '選日期、算預算、排行程', 'Ngày đi, ngân sách và lịch trình', 'Tanggal, anggaran, dan rencana', 'วันเดินทาง งบ และแผนเที่ยว']),
  },
  {
    category: 'airports-transport',
    title: inSeven(['도착하고 자리 잡기', '到着から宿まで', '抵达与安顿', '抵達與安頓', 'Đến nơi và về chỗ ở', 'Tiba dan menuju penginapan', 'เดินทางถึงและเข้าที่พัก']),
    summary: inSeven(['공항, 교통과 숙소 지역', '空港、交通、宿泊エリア', '机场、交通和住宿区域', '機場、交通與住宿區域', 'Sân bay, phương tiện và khu lưu trú', 'Bandara, transportasi, dan area menginap', 'สนามบิน วิธีเดินทาง และย่านที่พัก']),
  },
  {
    category: 'places-itineraries',
    title: inSeven(['취향에 맞게 둘러보기', '自分に合う楽しみ方', '按喜好安排旅程', '依喜好安排行程', 'Khám phá theo sở thích', 'Jelajahi sesuai minat', 'เที่ยวตามความสนใจ']),
    summary: inSeven(['가 볼 곳, 먹을 것과 체험', '観光、食事、体験', '景点、美食和体验', '景點、美食與體驗', 'Điểm đến, ẩm thực và trải nghiệm', 'Tempat, kuliner, dan pengalaman', 'ที่เที่ยว อาหาร และกิจกรรม']),
  },
] as const satisfies ReadonlyArray<{ category: CategoryId; title: ReturnType<typeof inSeven>; summary: ReturnType<typeof inSeven> }>;

export const homeCategories = {
  'plan-your-trip': {
    title: inSeven(['여행 계획', '旅行計画', '行程规划', '行程規劃', 'Lập kế hoạch', 'Rencana perjalanan', 'วางแผนเที่ยว']),
    question: inSeven(['출발 전에 무엇을 준비해야 할까요?', '出発前に何を手配すればいい？', '出发前该准备什么？', '出發前該準備什麼？', 'Nên chuẩn bị gì trước khi đi?', 'Apa yang perlu diurus sebelum berangkat?', 'ควรเตรียมอะไรก่อนออกเดินทาง']),
  },
  'airports-transport': {
    title: inSeven(['공항과 교통', '空港と交通', '机场与交通', '機場與交通', 'Sân bay và đi lại', 'Bandara dan transportasi', 'สนามบินและการเดินทาง']),
    question: inSeven(['목적지까지 어떻게 갈까요?', '目的地までどう行く？', '怎样到达目的地？', '怎麼到目的地？', 'Đi đến đó bằng cách nào?', 'Bagaimana cara ke sana?', 'ไปถึงจุดหมายอย่างไร']),
  },
  'where-to-stay': {
    title: inSeven(['숙소 지역', '宿泊エリア', '住宿区域', '住宿區域', 'Nơi lưu trú', 'Tempat menginap', 'ย่านที่พัก']),
    question: inSeven(['내 일정에는 어느 동네가 편할까요?', '自分の旅に合うエリアは？', '哪个街区适合我的行程？', '哪個區域適合我的行程？', 'Khu nào hợp với lịch của tôi?', 'Kawasan mana yang cocok untuk saya?', 'ย่านไหนเหมาะกับแผนเที่ยวของฉัน']),
  },
  'places-itineraries': {
    title: inSeven(['여행지와 일정', '観光地と旅程', '目的地与路线', '目的地與行程', 'Điểm đến và lịch trình', 'Tempat dan jadwal perjalanan', 'ที่เที่ยวและแผนรายวัน']),
    question: inSeven(['하루에 어디까지 여유 있게 둘러볼 수 있을까요?', '一日で無理なくどこまで回れる？', '一天能从容游览多少地方？', '一天能從容走訪哪些地方？', 'Một ngày có thể đi những đâu mà không vội?', 'Apa yang bisa dilakukan dalam sehari tanpa terburu-buru?', 'หนึ่งวันเที่ยวที่ไหนได้บ้างแบบไม่เร่งรีบ']),
  },
  'food-dining': {
    title: inSeven(['음식과 카페', '食事とカフェ', '美食与咖啡馆', '美食與咖啡館', 'Ẩm thực và quán cà phê', 'Kuliner dan kafe', 'อาหารและคาเฟ่']),
    question: inSeven(['어디에서 무엇을 먹고 어떻게 주문할까요?', 'どこで何を食べ、どう注文する？', '去哪儿吃，怎么点餐？', '去哪裡吃，怎麼點餐？', 'Ăn ở đâu và gọi món thế nào?', 'Di mana sebaiknya makan dan bagaimana cara memesan?', 'กินที่ไหนและสั่งอาหารอย่างไร']),
  },
  'shopping-kbeauty': {
    title: inSeven(['쇼핑과 K-뷰티', '買い物と韓国コスメ', '购物与韩妆', '購物與韓妝', 'Mua sắm và mỹ phẩm Hàn', 'Belanja dan K-Beauty', 'ช้อปปิ้งและเคบิวตี้']),
    question: inSeven(['무엇을 살 만하고, 구매 전에 무엇을 확인할까요?', '何を買い、購入前に何を確認する？', '什么值得买，买前该查什么？', '什麼值得買，購買前要查什麼？', 'Nên mua gì và kiểm tra gì trước khi trả tiền?', 'Apa yang layak dibeli dan perlu diperiksa?', 'อะไรน่าซื้อและควรตรวจอะไรบ้าง']),
  },
  'culture-events': {
    title: inSeven(['문화와 행사', '文化とイベント', '文化与活动', '文化與活動', 'Văn hóa và sự kiện', 'Budaya dan acara', 'วัฒนธรรมและกิจกรรม']),
    question: inSeven(['어떤 행사를 예약하거나 체험할까요?', 'どんな催しを予約し、何を体験する？', '哪些活动值得预约或体验？', '哪些活動值得預約或體驗？', 'Nên đặt chỗ hay trải nghiệm hoạt động nào?', 'Acara apa yang perlu dipesan atau dicoba?', 'ควรจองหรือไปสัมผัสกิจกรรมไหน']),
  },
  'travel-essentials': {
    title: inSeven(['여행 필수 정보', '旅行の実用情報', '旅行实用信息', '旅遊實用資訊', 'Thông tin thiết yếu', 'Informasi penting perjalanan', 'ข้อมูลจำเป็นระหว่างเที่ยว']),
    question: inSeven(['일정대로 되지 않으면 어떻게 할까요?', '予定どおりにいかないときは？', '行程出了状况怎么办？', '行程出了狀況怎麼辦？', 'Nếu chuyến đi không như dự kiến thì sao?', 'Bagaimana jika rencana tidak berjalan lancar?', 'ถ้าการเดินทางไม่เป็นไปตามแผนจะทำอย่างไร']),
  },
} satisfies Record<CategoryId, { title: ReturnType<typeof inSeven>; question: ReturnType<typeof inSeven> }>;

export const homeWinterFeatures = [
  {
    slug: 'seoul-in-winter-complete-guide-ice-skating-and-more-2026',
    location: inSeven(['서울광장 스케이트장 · 2007년 12월', 'ソウル広場スケートリンク・2007年12月', '首尔广场滑冰场 · 2007 年 12 月', '首爾廣場溜冰場 · 2007 年 12 月', 'Sân băng Seoul Plaza · tháng 12 năm 2007', 'Arena es Seoul Plaza · Desember 2007', 'ลานสเกตน้ำแข็งโซลพลาซา · ธันวาคม 2007']),
    action: inSeven(['겨울 저녁 일정 짜기', '冬の夜を計画する', '安排冬夜行程', '安排冬夜行程', 'Lên lịch cho một tối mùa đông', 'Rencanakan malam musim dingin', 'วางแผนเที่ยวช่วงค่ำในฤดูหนาว']),
  },
  {
    slug: 'winter-ski-resorts-comparison-vivaldi-park-vs-yongpyong-vs-alpensia-2026',
    location: inSeven(['용평 알파인센터 · 2018년 2월', '龍平アルパインセンター・2018年2月', '龙平高山滑雪中心 · 2018 年 2 月', '龍平高山滑雪中心 · 2018 年 2 月', 'Trung tâm trượt tuyết Alpine Yongpyong · tháng 2 năm 2018', 'Yongpyong Alpine Center · Februari 2018', 'ยงพยองอัลไพน์เซ็นเตอร์ · กุมภาพันธ์ 2018']),
    action: inSeven(['스키장 세 곳 비교하기', '3つのスキー場を比べる', '比较三家滑雪场', '比較三座滑雪場', 'So sánh ba khu trượt tuyết', 'Bandingkan ketiga resor', 'เปรียบเทียบสกีรีสอร์ตทั้งสาม']),
  },
] as const;

export const homeWinterMonths = inSeven(['월별 한국 날씨 비교', '韓国の天気を月ごとに比べる', '按月比较韩国天气', '按月比較韓國天氣', 'So sánh thời tiết Hàn Quốc theo tháng', 'Bandingkan cuaca Korea per bulan', 'เปรียบเทียบอากาศเกาหลีรายเดือน']);

export const homeToolDetails = {
  'transit-pass': inSeven(['서울 단기 기후동행카드와 카드로 건별 결제하는 대상 구간의 비용을 비교하세요. 서울 교통 기준입니다.', 'ソウルの短期気候同行カードと、対象区間を乗車ごとに支払う場合の費用を比べます。対象はソウルの交通です。', '比较首尔短期气候同行卡与适用行程的按次费用。适用于首尔交通。', '比較首爾短期氣候同行卡與適用行程的按次費用。適用範圍是首爾交通。', 'So sánh thẻ Climate Card ngắn ngày ở Seoul với tiền trả theo từng chuyến đủ điều kiện. Phạm vi là giao thông ở Seoul.', 'Bandingkan Climate Card jangka pendek Seoul dengan tarif per perjalanan yang memenuhi syarat. Perbandingan ini untuk transportasi Seoul.', 'เปรียบเทียบ Climate Card ระยะสั้นกับค่าโดยสารรายเที่ยวที่เข้าเงื่อนไข ใช้สำหรับการเดินทางในโซล']),
  'trip-budget': inSeven(['내 여행에 맞는 비용을 입력하고, 조건이 바뀌면 예상 예산을 수정하세요.', '旅の条件に合う費用を入力し、予定に合わせて見積もりを編集できます。', '按自己的行程输入开支，计划变动时也可以修改估算。', '依自己的行程輸入開支，計畫變動時也能調整估算。', 'Nhập chi phí theo lựa chọn của bạn và chỉnh lại dự toán khi kế hoạch thay đổi.', 'Masukkan biaya sesuai pilihan Anda dan perbarui perkiraan jika rencana berubah.', 'กรอกค่าใช้จ่ายตามแผนของคุณ แล้วแก้ประมาณการได้เมื่อแผนเปลี่ยน']),
  itinerary: inSeven(['장소를 날짜별로 배치하고 예약 메모를 모아 일정을 인쇄하세요.', '場所を日ごとに並べ、予約メモを保存し、旅程表を印刷できます。', '按日期安排地点，保存预订备注，还可以打印行程。', '按日期安排地點，保存訂位備註，也能列印行程。', 'Xếp địa điểm theo ngày, lưu ghi chú đặt chỗ và in lịch trình.', 'Susun tempat per hari, simpan catatan pemesanan, lalu cetak jadwal Anda.', 'จัดสถานที่ตามวัน เก็บบันทึกการจอง และพิมพ์แผนเที่ยวได้']),
};
