import type { LocalizedLocale } from '@/lib/i18n';
import type { FeaturedCityId } from '@/lib/postcards';
import { destinationCopy, type LocalizedDestinationId } from './destinations';
import { inSeven, uiCopy } from './ui';

const labels = {
  choose: inSeven(['여행지 선택', '旅先を選ぶ', '选择目的地', '選擇目的地', 'Chọn điểm đến', 'Pilih destinasi', 'เลือกจุดหมาย']),
  previousCity: inSeven(['이전 여행지', '前の旅先', '上一个目的地', '上一個目的地', 'Điểm đến trước', 'Destinasi sebelumnya', 'จุดหมายก่อนหน้า']),
  nextCity: inSeven(['다음 여행지', '次の旅先', '下一个目的地', '下一個目的地', 'Điểm đến tiếp theo', 'Destinasi berikutnya', 'จุดหมายถัดไป']),
  allGuides: inSeven(['가이드 전체 보기', 'ガイド一覧', '全部指南', '全部指南', 'Tất cả cẩm nang', 'Semua panduan', 'ดูคู่มือทั้งหมด']),
  back: inSeven(['지도로 돌아가기', '地図に戻る', '返回地图', '返回地圖', 'Về bản đồ', 'Kembali ke peta', 'กลับไปที่แผนที่']),
  previousPhoto: inSeven(['이전 사진', '前の写真', '上一张照片', '上一張照片', 'Ảnh trước', 'Foto sebelumnya', 'ภาพก่อนหน้า']),
  nextPhoto: inSeven(['다음 사진', '次の写真', '下一张照片', '下一張照片', 'Ảnh tiếp theo', 'Foto berikutnya', 'ภาพถัดไป']),
  show: inSeven(['사진 보기', '写真を表示', '查看照片', '查看照片', 'Xem ảnh', 'Lihat foto', 'ดูภาพ']),
  photos: inSeven(['사진', 'の写真', '照片', '照片', '· Bộ ảnh', '· Galeri foto', '· รูปภาพ']),
  taken: inSeven(['촬영', '撮影', '拍摄于', '拍攝於', 'Ảnh chụp', 'Foto', 'ถ่ายเมื่อ']),
  visit: inSeven(['{city} 둘러보기', '{city}を巡る', '探索{city}', '探索{city}', 'Khám phá {city}', 'Jelajahi {city}', 'เที่ยว{city}']),
  guides: inSeven(['{city} 여행 가이드', '{city}の旅ガイド', '{city}旅游指南', '{city}旅遊指南', 'Cẩm nang {city}', 'Panduan {city}', 'คู่มือเที่ยว{city}']),
};

export function atlasLabels(locale: LocalizedLocale) {
  const t = uiCopy[locale];
  return {
    title: t.headline,
    choose: labels.choose[locale],
    previous: labels.previousCity[locale],
    next: labels.nextCity[locale],
    all: labels.allGuides[locale],
    credits: t.photoCredit,
    english: t.english,
  };
}

export function galleryLabels(locale: LocalizedLocale) {
  const t = uiCopy[locale];
  return {
    back: labels.back[locale],
    destinations: t.destinations,
    previous: labels.previousPhoto[locale],
    next: labels.nextPhoto[locale],
    show: labels.show[locale],
    photos: labels.photos[locale],
    taken: labels.taken[locale],
    credit: t.photoCredit,
    english: t.english,
  };
}

const sokchoCityLabel = inSeven(['속초', '束草', '束草', '束草', 'Sokcho', 'Sokcho', 'ซกโช']);
function cityLabel(id: LocalizedDestinationId, locale: LocalizedLocale) {
  return id === 'sokcho' ? sokchoCityLabel[locale] : destinationCopy[id][locale].name;
}

export function cityGuides(city: string, locale: LocalizedLocale) {
  return labels.guides[locale].replace('{city}', city);
}

const notes = {
  busan: inSeven([
    '해운대 해변열차를 타고 바닷가 바위 위의 절도 찾아보세요.',
    '海雲台の海辺を列車で走り、岩場に立つお寺へ。',
    '坐上海云台海岸列车，再去看看礁石上的海边寺庙。',
    '搭上海雲臺海岸列車，再去看看礁岩上的海邊寺廟。',
    'Đi tàu ven biển ở Haeundae rồi ghé ngôi chùa trên ghềnh đá.',
    'Naik kereta pantai di Haeundae lalu kunjungi kuil di atas karang.',
    'นั่งรถไฟเลียบหาดแฮอุนแด แล้วไปชมวัดบนโขดหินริมทะเล',
  ]),
  seoul: inSeven([
    '한옥 처마 아래 골목을 걷고 시장에 들러 한 끼 드세요.',
    '韓屋の軒下を歩いたら、市場の屋台でひと休み。',
    '漫步韩屋小巷，再到市场找个摊位吃午饭。',
    '漫步韓屋小巷，再到市場找個攤位吃午餐。',
    'Dạo những con ngõ dưới mái ngói hanok rồi ghé chợ ăn trưa.',
    'Susuri gang di antara hanok lalu mampir makan siang di pasar.',
    'เดินตามตรอกบ้านฮันอก แล้วแวะกินมื้อกลางวันที่ตลาด',
  ]),
  gyeongju: inSeven([
    '박물관에서 신라의 보물을 보고 저녁에는 월지에 비친 불빛을 감상하세요.',
    '博物館で新羅の宝を見た後は、月池に映る夕べの灯りを。',
    '先去博物馆看新罗珍宝，入夜再赏月池灯影。',
    '先去博物館看新羅珍寶，入夜再賞月池燈影。',
    'Ngắm báu vật Silla ở bảo tàng rồi đón ánh đèn phản chiếu trên hồ Wolji.',
    'Lihat harta peninggalan Silla di museum dan pantulan lampu di Kolam Wolji saat malam.',
    'ชมสมบัติชิลลาที่พิพิธภัณฑ์ แล้วไปดูเงาไฟในสระวอลจียามค่ำ',
  ]),
  jeonju: inSeven([
    '오목대에서 기와지붕을 내려다보고 남부시장까지 걸어가 점심을 드세요.',
    '梧木台から瓦屋根を見渡し、南部市場まで歩いて昼ごはん。',
    '从梧木台俯瞰瓦屋顶，再步行到南部市场吃午饭。',
    '從梧木臺俯瞰瓦屋頂，再步行到南部市場吃午餐。',
    'Ngắm những mái ngói từ Omokdae rồi đi bộ đến chợ Nambu ăn trưa.',
    'Pandang atap hanok dari Omokdae lalu jalan kaki ke Pasar Nambu untuk makan siang.',
    'ชมหลังคากระเบื้องจากโอมกแด แล้วเดินไปกินมื้อกลางวันที่ตลาดนัมบู',
  ]),
  jeju: inSeven([
    '함덕의 얕은 바다부터 성산일출봉 오르막까지, 걷고 싶은 해안을 골라보세요.',
    '咸徳の浅瀬から城山日出峰の坂道まで、歩きたい海辺を選びましょう。',
    '从咸德浅滩到城山日出峰，选一段喜欢的海岸走走。',
    '從咸德淺灘到城山日出峰，選一段喜歡的海岸走走。',
    'Chọn một đoạn bờ biển, từ vùng nước nông Hamdeok đến sườn núi Seongsan.',
    'Pilih jalur pesisir, dari perairan dangkal Hamdeok hingga lereng Seongsan.',
    'เลือกเดินริมทะเลตั้งแต่หาดน้ำตื้นฮัมด็อกไปจนถึงเนินซองซาน',
  ]),
  sokcho: inSeven([
    '아침에는 설악산에 오르고 오후에는 항구를 걸어보세요.',
    '朝は雪岳山へ。午後は港を散歩しましょう。',
    '上午去雪岳山，下午沿着港口散步。',
    '上午去雪嶽山，下午沿著港口散步。',
    'Lên núi Seoraksan vào buổi sáng rồi dạo bến cảng buổi chiều.',
    'Nikmati pagi di Seoraksan dan sore di tepi pelabuhan.',
    'ขึ้นเขาซอรัคซานตอนเช้า แล้วเดินเล่นริมท่าเรือช่วงบ่าย',
  ]),
} satisfies Record<FeaturedCityId, ReturnType<typeof inSeven>>;

export function postcardCopy(id: FeaturedCityId, locale: LocalizedLocale) {
  const label = cityLabel(id, locale);
  return {
    label,
    visit: labels.visit[locale].replace('{city}', label),
    guidesTitle: cityGuides(label, locale),
    note: notes[id][locale],
  };
}

type Seven = Parameters<typeof inSeven>[0];

function scene(place: Seven, alt: Seven, route?: Seven) {
  return { place: inSeven(place), alt: inSeven(alt), route: route && inSeven(route) };
}

const copyByPhotoId: Record<string, ReturnType<typeof scene>> = {
  'busan-base-haeundae-panorama': scene(
    ['해운대해수욕장', '海雲台海水浴場', '海云台海水浴场', '海雲臺海水浴場', 'Bãi biển Haeundae', 'Pantai Haeundae', 'หาดแฮอุนแด'],
    ['해운대 모래사장을 따라 늘어선 고층 건물', '海雲台の砂浜に沿って並ぶ高層ビル', '海云台沙滩沿岸的高楼', '海雲臺沙灘沿岸的高樓', 'Các tòa nhà cao tầng dọc bãi cát Haeundae', 'Gedung tinggi di sepanjang pantai berpasir Haeundae', 'อาคารสูงเรียงรายริมหาดทรายแฮอุนแด'],
  ),
  'busan-dadaepo-beach-sunset': scene(
    ['다대포해수욕장', '多大浦海水浴場', '多大浦海水浴场', '多大浦海水浴場', 'Bãi biển Dadaepo', 'Pantai Dadaepo', 'หาดทาแดโพ'],
    ['다대포 모래사장과 얕은 물에 비친 금빛 노을', '多大浦の砂浜と浅瀬に映る金色の夕日', '多大浦沙滩和浅水中的金色晚霞', '多大浦沙灘和淺水中的金色晚霞', 'Nắng chiều vàng trên bờ cát và mặt nước nông Dadaepo', 'Cahaya keemasan di pasir dan air dangkal Dadaepo', 'แสงสีทองยามเย็นบนทรายและน้ำตื้นที่ทาแดโพ'],
    ['지하철로 다대포에 가서 노을 보기', '地下鉄で多大浦へ、砂浜で夕日を眺める', '坐地铁到多大浦看日落', '搭地鐵到多大浦看夕陽', 'Đi tàu điện ngầm đến Dadaepo ngắm hoàng hôn', 'Naik metro ke Dadaepo untuk melihat matahari terbenam', 'นั่งรถไฟใต้ดินไปชมพระอาทิตย์ตกที่ทาแดโพ'],
  ),
  'busan-haedong-yonggungsa-coast': scene(
    ['해동용궁사', '海東龍宮寺', '海东龙宫寺', '海東龍宮寺', 'Chùa Haedong Yonggungsa', 'Kuil Haedong Yonggungsa', 'วัดแฮดงยงกุงซา'],
    ['해안 바위 위에 자리한 해동용궁사', '海辺の岩場に立つ海東龍宮寺', '海边礁石上的海东龙宫寺', '海邊礁岩上的海東龍宮寺', 'Chùa Haedong Yonggungsa trên ghềnh đá ven biển', 'Kuil Haedong Yonggungsa di atas karang tepi laut', 'วัดแฮดงยงกุงซาบนโขดหินริมทะเล'],
  ),
  'busan-haeundae-sky-capsule': scene(
    ['해운대 스카이캡슐', '海雲台スカイカプセル', '海云台天空胶囊', '海雲臺天空膠囊', 'Sky Capsule Haeundae', 'Sky Capsule Haeundae', 'สกายแคปซูลแฮอุนแด'],
    ['해운대 해안을 따라 달리는 노란 스카이캡슐', '海雲台の海岸を走る黄色いスカイカプセル', '沿海云台海岸行驶的黄色天空胶囊', '沿海雲臺海岸行駛的黃色天空膠囊', 'Các cabin Sky Capsule màu vàng dọc bờ biển Haeundae', 'Kabin Sky Capsule kuning di atas pesisir Haeundae', 'สกายแคปซูลสีเหลืองเหนือชายฝั่งแฮอุนแด'],
  ),
  'seoul-eunpyeong-hanok-and-bukhansan-2020': scene(
    ['은평한옥마을', '恩平韓屋村', '恩平韩屋村', '恩平韓屋村', 'Làng hanok Eunpyeong', 'Desa Hanok Eunpyeong', 'หมู่บ้านฮันอกอึนพยอง'],
    ['북한산 능선 아래 은평한옥마을의 기와지붕', '北漢山の稜線の下に広がる恩平韓屋村の瓦屋根', '北汉山山脊下恩平韩屋村的瓦屋顶', '北漢山山脊下恩平韓屋村的瓦屋頂', 'Mái ngói làng hanok Eunpyeong dưới dãy Bukhansan', 'Atap genting Desa Hanok Eunpyeong di bawah punggung Bukhansan', 'หลังคากระเบื้องหมู่บ้านฮันอกอึนพยองใต้แนวเขาพุกฮันซาน'],
  ),
  'bukchon-evening': scene(
    ['북촌한옥마을', '北村韓屋村', '北村韩屋村', '北村韓屋村', 'Làng hanok Bukchon', 'Desa Hanok Bukchon', 'หมู่บ้านฮันอกพุกชอน'],
    ['해 질 무렵 북촌로11길 양쪽에 늘어선 한옥', '夕暮れの北村路11キルに並ぶ韓屋', '暮色中北村路11街两侧的韩屋', '暮色中北村路11街兩側的韓屋', 'Những ngôi nhà hanok trên phố Bukchon-ro 11-gil lúc chạng vạng', 'Deretan hanok di Bukchon-ro 11-gil saat senja', 'บ้านฮันอกเรียงรายสองฝั่งถนนพุกชอนโร 11 กิลยามโพล้เพล้'],
  ),
  'exp-c-hanbok-palace-pond': scene(
    ['경복궁', '景福宮', '景福宫', '景福宮', 'Cung Gyeongbokgung', 'Istana Gyeongbokgung', 'พระราชวังคยองบกกุง'],
    ['경복궁 연못과 누각 옆에 한복을 입고 서 있는 두 사람', '景福宮の池と楼閣のそばに立つ韓服姿の二人', '景福宫池塘和楼阁旁两位穿韩服的游客', '景福宮池塘和樓閣旁兩位穿韓服的遊客', 'Hai người mặc hanbok bên hồ và lầu ở cung Gyeongbokgung', 'Dua orang berhanbok di tepi kolam dekat paviliun Gyeongbokgung', 'คนสองคนสวมฮันบกข้างสระและศาลาในพระราชวังคยองบกกุง'],
  ),
  'market-food': scene(
    ['광장시장', '広蔵市場', '广藏市场', '廣藏市場', 'Chợ Gwangjang', 'Pasar Gwangjang', 'ตลาดควังจัง'],
    ['광장시장에서 음식을 내는 상인', '広蔵市場で料理を出す店主', '广藏市场里端上食物的摊主', '廣藏市場裡端上食物的攤主', 'Người bán hàng dọn món ở chợ Gwangjang', 'Pedagang menyajikan makanan di Pasar Gwangjang', 'พ่อค้าแม่ค้ากำลังเสิร์ฟอาหารที่ตลาดควังจัง'],
  ),
  'exp-c-insadong-tea-tray': scene(
    ['인사동 찻집', '仁寺洞の茶屋', '仁寺洞茶馆', '仁寺洞茶館', 'Quán trà Insadong', 'Kedai teh Insadong', 'ร้านชาอินซาดง'],
    ['인사동 찻집의 쟁반에 담긴 찻잔 두 개와 다과', '仁寺洞の茶屋のお盆に並ぶ二つの茶碗とお菓子', '仁寺洞茶馆托盘上的两杯茶和点心', '仁寺洞茶館托盤上的兩杯茶和點心', 'Hai chén trà và bánh ngọt trên khay ở Insadong', 'Dua cangkir teh dan kudapan manis di atas baki di Insadong', 'ชาสองถ้วยและขนมบนถาดที่ร้านชาอินซาดง'],
    ['인사동 겨울 먹거리와 찻집 산책', '冬の仁寺洞、食べ歩きと茶屋巡り', '冬日仁寺洞美食与茶馆漫步', '冬日仁寺洞美食與茶館漫步', 'Dạo Insadong mùa đông, thưởng thức món ăn và trà', 'Wisata kuliner dan teh musim dingin di Insadong', 'เดินชิมอาหารและจิบชาในอินซาดงช่วงฤดูหนาว'],
  ),
  'gyeongju-donggung-wolji-twilight': scene(
    ['월지', '月池', '月池', '月池', 'Hồ Wolji', 'Kolam Wolji', 'สระวอลจี'],
    ['월지 수면에 비친 누각의 황금빛 불빛', '月池に映る楼閣の金色の灯り', '月池水面上楼阁的金色倒影', '月池水面上樓閣的金色倒影', 'Ánh đèn vàng từ lầu soi bóng trên hồ Wolji', 'Pantulan cahaya emas paviliun di Kolam Wolji', 'แสงสีทองจากศาลาสะท้อนในสระวอลจี'],
  ),
  'gyeongju-bulguksa-temple': scene(
    ['불국사', '仏国寺', '佛国寺', '佛國寺', 'Chùa Bulguksa', 'Kuil Bulguksa', 'วัดพุลกุกซา'],
    ['경주 불국사의 마당과 목조 전각', '慶州・仏国寺の中庭と木造のお堂', '庆州佛国寺的庭院和木制殿堂', '慶州佛國寺的庭院和木造殿堂', 'Sân và điện bằng gỗ ở chùa Bulguksa', 'Halaman dan aula kayu Kuil Bulguksa', 'ลานและวิหารไม้ในวัดพุลกุกซา'],
  ),
  'gyeongju-museum-silla-history-gallery-exterior': scene(
    ['국립경주박물관', '国立慶州博物館', '国立庆州博物馆', '國立慶州博物館', 'Bảo tàng Quốc gia Gyeongju', 'Museum Nasional Gyeongju', 'พิพิธภัณฑสถานแห่งชาติคยองจู'],
    ['국립경주박물관 신라역사관의 흰 기둥과 앞 광장', '国立慶州博物館の新羅歴史館の白い柱と広場', '国立庆州博物馆新罗历史馆的白柱和广场', '國立慶州博物館新羅歷史館的白柱和廣場', 'Các cột trắng và quảng trường trước khu lịch sử Silla ở Gyeongju', 'Pilar putih dan pelataran Galeri Sejarah Silla di Gyeongju', 'เสาสีขาวและลานหน้าอาคารประวัติศาสตร์ชิลลาในคยองจู'],
    ['신라역사관과 월지관의 유물 둘러보기', '新羅歴史館と月池館の出土品を巡る', '参观新罗历史馆和月池馆的文物', '參觀新羅歷史館和月池館的文物', 'Xem cổ vật ở khu lịch sử Silla và phòng trưng bày Wolji', 'Jelajahi koleksi Galeri Sejarah Silla dan Galeri Wolji', 'ชมโบราณวัตถุในอาคารประวัติศาสตร์ชิลลาและอาคารวอลจี'],
  ),
  'gyeongju-woljeonggyo-evening': scene(
    ['월정교', '月精橋', '月精桥', '月精橋', 'Cầu Woljeonggyo', 'Jembatan Woljeonggyo', 'สะพานวอลจองกโย'],
    ['해 질 무렵 강물에 비친 월정교와 양쪽 문루', '夕暮れの川に映る月精橋と両端の門楼', '黄昏时倒映在河中的月精桥和两端门楼', '黃昏時倒映在河中的月精橋和兩端門樓', 'Bóng cầu Woljeonggyo và hai cổng trên sông lúc chiều tối', 'Pantulan Jembatan Woljeonggyo dan kedua gerbangnya saat senja', 'เงาสะพานวอลจองกโยและซุ้มประตูสองด้านบนผิวน้ำยามเย็น'],
  ),
  'jeonju-hanok-rooftops-overview': scene(
    ['전주한옥마을', '全州韓屋村', '全州韩屋村', '全州韓屋村', 'Làng hanok Jeonju', 'Desa Hanok Jeonju', 'หมู่บ้านฮันอกชอนจู'],
    ['위에서 내려다본 전주한옥마을의 기와지붕', '高台から見下ろす全州韓屋村の瓦屋根', '俯瞰全州韩屋村成排的瓦屋顶', '俯瞰全州韓屋村成排的瓦屋頂', 'Những dãy mái ngói làng hanok Jeonju nhìn từ trên cao', 'Deretan atap genting Desa Hanok Jeonju dilihat dari atas', 'หลังคากระเบื้องในหมู่บ้านฮันอกชอนจูเมื่อมองจากที่สูง'],
  ),
  'jeonju-nambu-pisundae-jjw-2024': scene(
    ['남부시장', '南部市場', '南部市场', '南部市場', 'Chợ Nambu', 'Pasar Nambu', 'ตลาดนัมบู'],
    ['전주 남부시장의 피순대 한 접시와 곁들임 반찬', '全州の南部市場で出されたピスンデの薄切りとおかず', '全州南部市场的切片血肠和小菜', '全州南部市場的切片血腸和小菜', 'Đĩa dồi pisundae cắt lát và món ăn kèm ở chợ Nambu', 'Irisan pisundae dan lauk pendamping di Pasar Nambu', 'พีซุนแดหั่นชิ้นกับเครื่องเคียงที่ตลาดนัมบู'],
  ),
  'jeonju-gyeonggijeon-courtyard': scene(
    ['경기전', '慶基殿', '庆基殿', '慶基殿', 'Điện Gyeonggijeon', 'Kuil Gyeonggijeon', 'ศาลเจ้าคยองกีจอน'],
    ['전주 경기전 정전의 기와지붕', '全州・慶基殿の正殿の瓦屋根', '全州庆基殿正殿的瓦屋顶', '全州慶基殿正殿的瓦屋頂', 'Mái ngói chính điện Gyeonggijeon ở Jeonju', 'Atap genting aula utama Gyeonggijeon di Jeonju', 'หลังคากระเบื้องของอาคารหลักศาลเจ้าคยองกีจอนที่ชอนจู'],
  ),
  'jeonju-rail-station-hanok-transfer': scene(
    ['전주역', '全州駅', '全州站', '全州站', 'Ga Jeonju', 'Stasiun Jeonju', 'สถานีชอนจู'],
    ['2014년 12월 전주역 정면', '2014年12月の全州駅正面', '2014年12月的全州站正面', '2014年12月的全州站正面', 'Mặt tiền ga Jeonju tháng 12 năm 2014', 'Tampak depan Stasiun Jeonju pada Desember 2014', 'ด้านหน้าสถานีชอนจูเมื่อเดือนธันวาคม 2014'],
  ),
  'jeju-hamdeok-beach-2025': scene(
    ['함덕해수욕장', '咸徳海水浴場', '咸德海水浴场', '咸德海水浴場', 'Bãi biển Hamdeok', 'Pantai Hamdeok', 'หาดฮัมด็อก'],
    ['함덕해수욕장의 야자수와 푸른 바다', '咸徳海水浴場のヤシの木と青い海', '咸德海水浴场的棕榈树和蓝色海水', '咸德海水浴場的棕櫚樹和藍色海水', 'Hàng cọ và nước biển xanh ở Hamdeok', 'Pohon palem dan laut biru di Pantai Hamdeok', 'ต้นปาล์มกับทะเลสีฟ้าที่หาดฮัมด็อก'],
  ),
  'archive-jeju-hamdeok-coastal-view-2026': scene(
    ['함덕해수욕장', '咸徳海水浴場', '咸德海水浴场', '咸德海水浴場', 'Bãi biển Hamdeok', 'Pantai Hamdeok', 'หาดฮัมด็อก'],
    ['함덕해수욕장의 검은 바위와 청록색 바다 너머로 보이는 언덕', '咸徳海水浴場の黒い岩と青緑の海、その先の丘', '咸德海岸的黑色礁石、碧海和远处的山丘', '咸德海岸的黑色礁岩、碧海和遠處的山丘', 'Đá đen, biển xanh ngọc và đồi xa ở Hamdeok', 'Batu hitam, laut biru kehijauan, dan bukit di kejauhan di Hamdeok', 'โขดหินดำ ทะเลสีเขียวอมฟ้าและเนินไกล ๆ ที่ฮัมด็อก'],
    ['제주공항에서 버스로 함덕해수욕장 가기', '済州空港からバスで咸徳海水浴場へ', '从济州机场坐公交车到咸德海水浴场', '從濟州機場搭公車到咸德海水浴場', 'Đi xe buýt từ sân bay Jeju đến biển Hamdeok', 'Naik bus dari Bandara Jeju ke Pantai Hamdeok', 'นั่งรถบัสจากสนามบินเชจูไปหาดฮัมด็อก'],
  ),
  'jeju-seongsan-town-from-ilchulbong-blue-hour-2024': scene(
    ['성산일출봉', '城山日出峰', '城山日出峰', '城山日出峰', 'Đỉnh Seongsan Ilchulbong', 'Puncak Seongsan Ilchulbong', 'ยอดเขาซองซานอิลชุลบง'],
    ['동트기 전 성산일출봉에서 바라본 성산리의 불빛과 해안', '夜明け前の城山日出峰から見た城山里の灯りと海岸', '黎明前从城山日出峰远眺城山里灯火与海岸', '黎明前從城山日出峰遠眺城山里燈火與海岸', 'Ánh đèn và bờ biển Seongsan-ri trước bình minh nhìn từ đỉnh Seongsan Ilchulbong', 'Lampu dan pesisir Seongsan-ri sebelum fajar dilihat dari Seongsan Ilchulbong', 'แสงไฟและชายฝั่งซองซานรีก่อนรุ่งสางเมื่อมองจากยอดเขาซองซานอิลชุลบง'],
  ),
  'jeju-seongsan-ilchulbong-visitor-approach-2022': scene(
    ['성산일출봉', '城山日出峰', '城山日出峰', '城山日出峰', 'Đỉnh Seongsan Ilchulbong', 'Puncak Seongsan Ilchulbong', 'ยอดเขาซองซานอิลชุลบง'],
    ['성산일출봉으로 향하는 풀밭 길과 그 너머로 솟은 바위 봉우리', '草地の遊歩道の先にそびえる城山日出峰', '草地步道尽头耸立的城山日出峰', '草地步道盡頭聳立的城山日出峰', 'Đỉnh Seongsan Ilchulbong nhô cao sau lối đi qua bãi cỏ', 'Seongsan Ilchulbong menjulang di balik jalur berumput', 'ยอดเขาซองซานอิลชุลบงตั้งสูงเหนือทางเดินกลางทุ่งหญ้า'],
  ),
  'archive-jeju-black-pork-charcoal-2015': scene(
    ['제주 흑돼지', '済州の黒豚', '济州黑猪肉', '濟州黑豬肉', 'Thịt lợn đen Jeju', 'Babi hitam Jeju', 'หมูดำเชจู'],
    ['숯불 위에 놓인 두툼한 돼지고기와 작은 소스 그릇', '炭火の上の厚切り豚肉と小さなたれの器', '炭火上的厚切猪肉和一小碟蘸料', '炭火上的厚切豬肉和一小碟沾醬', 'Thịt lợn thái dày nướng trên than bên chén nước chấm', 'Potongan tebal daging babi di atas bara dengan cawan saus', 'หมูชิ้นหนาบนเตาถ่านข้างถ้วยน้ำจิ้ม'],
  ),
  'archive-seoraksan-rocky-valley-autumn-2015': scene(
    ['설악산국립공원', '雪岳山国立公園', '雪岳山国立公园', '雪嶽山國立公園', 'Vườn quốc gia Seoraksan', 'Taman Nasional Seoraksan', 'อุทยานแห่งชาติซอรัคซาน'],
    ['설악산의 바위 계곡을 둘러싼 주황빛과 붉은 단풍', '雪岳山の岩の谷を囲む赤や橙の紅葉', '雪岳山岩谷周围橙红色的秋叶', '雪嶽山岩谷周圍橙紅色的秋葉', 'Lá thu đỏ cam quanh thung lũng đá ở Seoraksan', 'Dedaunan jingga dan merah di sekitar lembah berbatu Seoraksan', 'ใบไม้สีส้มแดงรอบหุบเขาหินที่ซอรัคซาน'],
  ),
  'sokcho-gaetbae-boat-and-harbor-2022': scene(
    ['속초 갯배', '束草のケッペ', '束草渡船', '束草渡船', 'Phà Gaetbae', 'Feri Gaetbae', 'เรือข้ามฟากแคตแบ'],
    ['아바이마을 선착장 옆 주황색 구명환이 달린 파란 갯배', 'アバイ村の船着き場に浮かぶ橙色の浮き輪を付けた青い渡し船', '阿爸村码头旁挂着橙色救生圈的蓝色渡船', '阿爸村碼頭旁掛著橘色救生圈的藍色渡船', 'Phà xanh với phao màu cam ở bến làng Abai', 'Feri biru dengan pelampung jingga di dermaga Desa Abai', 'เรือสีน้ำเงินพร้อมห่วงชูชีพสีส้มที่ท่าเรือหมู่บ้านอาบาอี'],
  ),
  'archive-sokcho-daepo-stuffed-squid-2008': scene(
    ['대포항', '大浦港', '大浦港', '大浦港', 'Cảng Daepo', 'Pelabuhan Daepo', 'ท่าเรือแทโพ'],
    ['대포항 가판대의 해산물 튀김과 통오징어순대', '大浦港の屋台に並ぶ魚介の天ぷらとイカの詰め物', '大浦港摊位上的炸海鲜和酿鱿鱼', '大浦港攤位上的炸海鮮和釀魷魚', 'Mực nhồi nguyên con và hải sản chiên ở cảng Daepo', 'Cumi isi utuh dan gorengan laut di Pelabuhan Daepo', 'ปลาหมึกยัดไส้ทั้งตัวกับอาหารทะเลทอดที่แผงในท่าเรือแทโพ'],
  ),
  'places-seoraksan-cable-car-photo': scene(
    ['설악산 케이블카', '雪岳山ロープウェイ', '雪岳山缆车', '雪嶽山纜車', 'Cáp treo Seoraksan', 'Kereta gantung Seoraksan', 'กระเช้าซอรัคซาน'],
    ['숲이 우거진 산 위를 지나는 설악산 케이블카', '森の上を進む雪岳山ロープウェイ', '越过山林的雪岳山缆车', '越過山林的雪嶽山纜車', 'Cáp treo trên sườn núi phủ rừng ở Seoraksan', 'Kereta gantung di atas hutan Seoraksan', 'กระเช้าเหนือป่าเขาที่ซอรัคซาน'],
  ),
  'sokcho-gaetbae-ferry': scene(
    ['갯배 선착장', 'ケッペ乗り場', '渡船码头', '渡船碼頭', 'Bến phà Gaetbae', 'Dermaga Gaetbae', 'ท่าเรือแคตแบ'],
    ['속초 시내 쪽 갯배 선착장의 차양과 승선 입구', '束草市街側の渡し船乗り場の屋根と乗船口', '束草市区一侧渡船码头的遮棚和登船口', '束草市區一側渡船碼頭的遮棚和登船口', 'Mái che và lối lên phà Gaetbae ở trung tâm Sokcho', 'Kanopi dan pintu naik feri Gaetbae di pusat Sokcho', 'หลังคาและทางขึ้นเรือแคตแบฝั่งตัวเมืองซกโช'],
  ),
  'suwon-daytrip-janganmun-gate': scene(
    ['장안문', '長安門', '长安门', '長安門', 'Cổng Janganmun', 'Gerbang Janganmun', 'ประตูชางอันมุน'],
    ['수원화성의 북쪽 성문인 장안문', '水原華城の北門、長安門', '水原华城北门长安门', '水原華城北門長安門', 'Janganmun, cổng phía bắc thành Hwaseong ở Suwon', 'Janganmun, gerbang utara Benteng Hwaseong di Suwon', 'ชางอันมุน ประตูทิศเหนือของป้อมฮวาซองในซูวอน'],
  ),
  'gwanggyo-lake-waterfront-landing': scene(
    ['광교호수공원', '光教湖水公園', '光教湖水公园', '光教湖水公園', 'Công viên hồ Gwanggyo', 'Taman Danau Gwanggyo', 'สวนทะเลสาบควังกโย'],
    ['광교호수공원의 물가 데크와 호수 건너편 아파트', '光教湖水公園のデッキと対岸のマンション', '光教湖水公园的亲水平台和对岸的住宅楼', '光教湖水公園的親水平台和對岸的住宅大樓', 'Sàn gỗ ven hồ và các tòa nhà bên kia hồ Gwanggyo', 'Pelataran tepi danau dan apartemen di seberang Taman Danau Gwanggyo', 'ชานริมน้ำกับอาคารที่พักอีกฝั่งของทะเลสาบควังกโย'],
  ),
  'suwon-nammun-market-fish-cake-skewers': scene(
    ['남문시장', '南門市場', '南门市场', '南門市場', 'Chợ Nammun', 'Pasar Nammun', 'ตลาดนัมมุน'],
    ['수원 남문시장 국물 속에 담긴 어묵 꼬치', '水原の南門市場でだしに浸かった練り物の串', '水原南门市场汤锅里的鱼饼串', '水原南門市場湯鍋裡的魚板串', 'Những xiên chả cá trong nồi nước dùng ở chợ Nammun', 'Tusuk eomuk dalam kuah kaldu di Pasar Nammun', 'ออมุกเสียบไม้ในหม้อน้ำซุปที่ตลาดนัมมุน'],
  ),
  'andong-wolyeonggyo-river-daylight': scene(
    ['월영교', '月映橋', '月映桥', '月映橋', 'Cầu Wolyeonggyo', 'Jembatan Wolyeonggyo', 'สะพานวอลยองกโย'],
    ['해 질 무렵 낙동강에 비친 월영교', '夕暮れの洛東江に映る月映橋', '黄昏时映在洛东江上的月映桥', '黃昏時映在洛東江上的月映橋', 'Bóng cầu Wolyeonggyo trên sông Nakdong lúc chạng vạng', 'Pantulan Jembatan Wolyeonggyo di Sungai Nakdong saat senja', 'เงาสะพานวอลยองกโยในแม่น้ำนักดงยามโพล้เพล้'],
  ),
  'andong-hahoe-village-roofs': scene(
    ['하회마을', '河回村', '河回村', '河回村', 'Làng Hahoe', 'Desa Hahoe', 'หมู่บ้านฮาฮเว'],
    ['안동 하회마을의 전통 가옥 지붕', '安東・河回村の伝統家屋の屋根', '安东河回村的传统民居屋顶', '安東河回村的傳統民居屋頂', 'Mái nhà truyền thống ở làng Hahoe, Andong', 'Atap rumah tradisional di Desa Hahoe, Andong', 'หลังคาบ้านแบบดั้งเดิมในหมู่บ้านฮาฮเว เมืองอันดง'],
  ),
  'andong-new-rail-station': scene(
    ['안동역', '安東駅', '安东站', '安東站', 'Ga Andong', 'Stasiun Andong', 'สถานีอันดง'],
    ['안동역 역사 외관', '安東駅の駅舎外観', '安东火车站外观', '安東火車站外觀', 'Bên ngoài nhà ga Andong', 'Tampak luar Stasiun Andong', 'ด้านหน้าอาคารสถานีรถไฟอันดง'],
  ),
  'culture-gwangju-national-museum-photo': scene(
    ['국립광주박물관', '国立光州博物館', '国立光州博物馆', '國立光州博物館', 'Bảo tàng Quốc gia Gwangju', 'Museum Nasional Gwangju', 'พิพิธภัณฑสถานแห่งชาติควังจู'],
    ['2013년 국립광주박물관 외관', '2013年の国立光州博物館の外観', '2013年的国立光州博物馆外观', '2013年的國立光州博物館外觀', 'Bên ngoài Bảo tàng Quốc gia Gwangju năm 2013', 'Tampak luar Museum Nasional Gwangju pada 2013', 'ด้านนอกพิพิธภัณฑสถานแห่งชาติควังจูเมื่อปี 2013'],
  ),
  'gwangju-may-18-national-cemetery-flowers-2025': scene(
    ['국립5·18민주묘지', '国立5・18民主墓地', '国立五一八民主墓地', '國立五一八民主墓地', 'Nghĩa trang Quốc gia 18 tháng 5', 'Pemakaman Nasional 18 Mei', 'สุสานแห่งชาติ 18 พฤษภาคม'],
    ['국립5·18민주묘지의 묘역에 놓인 꽃과 작은 깃발', '国立5・18民主墓地の墓前に供えられた花と小さな旗', '国立五一八民主墓地墓碑前的鲜花和小旗', '國立五一八民主墓地墓碑前的花和小旗', 'Hoa và cờ nhỏ bên các phần mộ ở Nghĩa trang Quốc gia 18 tháng 5', 'Bunga dan bendera kecil di deretan makam di Pemakaman Nasional 18 Mei', 'ดอกไม้และธงเล็ก ๆ ริมหลุมศพในสุสานแห่งชาติ 18 พฤษภาคม'],
  ),
  'gwangju-songjeong-rail-station-arrival': scene(
    ['광주송정역', '光州松汀駅', '光州松汀站', '光州松汀站', 'Ga Gwangju–Songjeong', 'Stasiun Gwangju–Songjeong', 'สถานีควังจูซงจอง'],
    ['곡선형 유리 외벽에 걸린 광주송정역 간판', '曲面ガラスの壁に掲げられた光州松汀駅の駅名', '弧形玻璃外墙上的光州松汀站站名', '弧形玻璃外牆上的光州松汀站站名', 'Biển tên ga Gwangju–Songjeong trên mặt kính cong', 'Papan nama Stasiun Gwangju–Songjeong pada dinding kaca melengkung', 'ป้ายสถานีควังจูซงจองบนผนังกระจกโค้ง'],
  ),
  'suncheon-wetland-boardwalk': scene(
    ['순천만습지', '順天湾湿地', '顺天湾湿地', '順天灣濕地', 'Vùng đất ngập nước Suncheon', 'Lahan Basah Teluk Suncheon', 'พื้นที่ชุ่มน้ำอ่าวซุนชอน'],
    ['순천만습지의 초록빛 갈대밭을 가로지르는 데크길', '順天湾湿地の緑のアシ原を横切る木道', '穿过顺天湾湿地绿色芦苇丛的栈道', '穿過順天灣濕地綠色蘆葦叢的棧道', 'Lối đi bằng gỗ uốn qua bãi lau xanh ở vịnh Suncheon', 'Jalur kayu berkelok melalui lahan basah hijau Teluk Suncheon', 'ทางเดินไม้ตัดผ่านทุ่งกกสีเขียวที่อ่าวซุนชอน'],
  ),
  'suncheon-nagan-roofscape': scene(
    ['낙안읍성', '楽安邑城', '乐安邑城', '樂安邑城', 'Thành Naganeupseong', 'Benteng Naganeupseong', 'เมืองป้อมนากันอึบซอง'],
    ['낙안읍성의 기와집과 초가집 너머로 보이는 산자락', '楽安邑城の瓦屋根と草ぶき屋根、その奥の山並み', '乐安邑城的瓦房、茅草屋和远山', '樂安邑城的瓦房、茅草屋和遠山', 'Mái ngói và mái tranh ở Naganeupseong, phía xa là núi', 'Atap genting dan jerami di Naganeupseong dengan bukit di kejauhan', 'หลังคากระเบื้องและหลังคามุงฟางในนากันอึบซองกับแนวเขาไกล ๆ'],
  ),
  'suncheon-garden-lake-mounds': scene(
    ['순천만국가정원', '順天湾国家庭園', '顺天湾国家庭园', '順天灣國家庭園', 'Vườn quốc gia vịnh Suncheon', 'Kebun Nasional Teluk Suncheon', 'สวนแห่งชาติอ่าวซุนชอน'],
    ['순천만국가정원의 둥근 언덕 사이로 이어지는 산책길과 사람들', '順天湾国家庭園の丸い丘の間を歩く人々', '游客走在顺天湾国家庭园圆丘之间的小路上', '遊客走在順天灣國家庭園圓丘之間的小路上', 'Du khách đi giữa những gò cỏ tròn ở vườn quốc gia vịnh Suncheon', 'Pengunjung menyusuri jalan berliku di antara bukit hijau Kebun Nasional Teluk Suncheon', 'ผู้คนเดินตามทางคดเคี้ยวระหว่างเนินกลมในสวนแห่งชาติอ่าวซุนชอน'],
  ),
  'yeosu-maritime-cable-cars': scene(
    ['여수 해상케이블카', '麗水海上ケーブルカー', '丽水海上缆车', '麗水海上纜車', 'Cáp treo vượt biển Yeosu', 'Kereta gantung laut Yeosu', 'กระเช้าข้ามทะเลยอซู'],
    ['여수 바다 위의 빨간 케이블카와 다리', '麗水の海の上を渡る赤いゴンドラと橋', '丽水海面上的红色缆车和大桥', '麗水海面上的紅色纜車和大橋', 'Cabin cáp treo đỏ và cây cầu trên biển Yeosu', 'Kabin merah dan jembatan di atas laut Yeosu', 'กระเช้าสีแดงกับสะพานเหนือทะเลยอซู'],
  ),
  'yeosu-odongdo-causeway': scene(
    ['오동도', '梧桐島', '梧桐岛', '梧桐島', 'Đảo Odongdo', 'Pulau Odongdo', 'เกาะโอดงโด'],
    ['오동도로 이어지는 바다 위 산책로', '梧桐島へ続く海の上の遊歩道', '通往梧桐岛的海上步道', '通往梧桐島的海上步道', 'Lối đi bộ trên biển dẫn đến đảo Odongdo', 'Jalur pejalan kaki di atas air menuju Pulau Odongdo', 'ทางเดินเหนือทะเลไปยังเกาะโอดงโด'],
  ),
  'yeosu-hyangiram-hall': scene(
    ['향일암', '向日庵', '向日庵', '向日庵', 'Am Hyangiram', 'Pertapaan Hyangiram', 'วัดฮยังอีรัม'],
    ['2010년 촬영한 향일암 전각의 단청', '2010年撮影の向日庵の彩色された仏堂', '2010年拍摄的向日庵彩绘佛殿', '2010年拍攝的向日庵彩繪佛殿', 'Điện Phật sơn màu ở am Hyangiram năm 2010', 'Aula Buddha bercat warna-warni di Hyangiram pada 2010', 'วิหารลวดลายสีสันที่วัดฮยังอีรัมเมื่อปี 2010'],
  ),
  'tongyeong-gangguan-waterfront-boats-2009': scene(
    ['강구안', '江口岸', '江口岸', '江口岸', 'Cảng Gangguan', 'Pelabuhan Gangguan', 'ท่าเรือคังกูอัน'],
    ['2009년 통영항의 어선들', '2009年の統営港に並ぶ漁船', '2009年统营港里的渔船', '2009年統營港裡的漁船', 'Tàu đánh cá ở cảng Tongyeong năm 2009', 'Kapal nelayan di pelabuhan Tongyeong pada 2009', 'เรือประมงที่ท่าเรือทงยองเมื่อปี 2009'],
  ),
  'tongyeong-mireukdo-cable-car-2010': scene(
    ['통영케이블카', '統営ケーブルカー', '统营缆车', '統營纜車', 'Cáp treo Tongyeong', 'Kereta gantung Tongyeong', 'กระเช้าทงยอง'],
    ['나무 위로 미륵산을 향해 오르는 케이블카', '木々の上を弥勒山へ向かうゴンドラ', '越过树林前往弥勒山的缆车', '越過樹林前往彌勒山的纜車', 'Cáp treo trên tán cây hướng lên núi Mireuksan', 'Kereta gantung menuju Mireuksan di atas pepohonan', 'กระเช้าเหนือยอดไม้มุ่งหน้าไปยังเขามีรึกซาน'],
  ),
  'tongyeong-passenger-terminal-2018': scene(
    ['통영항 여객선터미널', '統営港旅客船ターミナル', '统营港客运码头', '統營港客運碼頭', 'Bến phà Tongyeong', 'Terminal Feri Tongyeong', 'ท่าเรือโดยสารทงยอง'],
    ['2018년 통영항 여객선터미널 입구', '2018年の統営港旅客船ターミナル入口', '2018年统营港客运码头入口', '2018年統營港客運碼頭入口', 'Lối vào bến phà Tongyeong năm 2018', 'Pintu masuk Terminal Feri Tongyeong pada 2018', 'ทางเข้าท่าเรือโดยสารทงยองเมื่อปี 2018'],
  ),
};

const sceneCaptions: Record<string, ReturnType<typeof inSeven>> = {
  'busan-dadaepo-beach-sunset': inSeven([
    '갯벌에 나가기 전 물때와 바람, 출입 가능 여부를 확인하세요.',
    '干潟に出る前に潮位や風、立ち入り制限を確認しましょう。',
    '去滩涂前请查看潮汐、风况和通行限制。',
    '前往潮間帶前，請查看潮汐、風況和通行限制。',
    'Kiểm tra thủy triều, gió và lối đi trước khi ra bãi triều.',
    'Cek pasang surut, angin, dan akses sebelum berjalan di pantai.',
    'ตรวจสอบน้ำขึ้นน้ำลง ลม และข้อจำกัดก่อนเดินลงหาด',
  ]),
  'busan-haedong-yonggungsa-coast': inSeven([
    '절로 가는 길에 계단이 있습니다.', '参道には階段があります。', '进寺途中有台阶。', '往寺院的路上有階梯。',
    'Đường vào chùa có bậc thang.', 'Jalan menuju kuil melewati tangga.', 'ทางเข้าวัดมีบันได',
  ]),
  'bukchon-evening': inSeven([
    '주거 지역 방문 가능 시간을 확인하세요.', '住宅街の訪問可能時間を確認しましょう。',
    '请确认住宅区的参观时段。', '請確認住宅區的參觀時段。', 'Kiểm tra giờ tham quan khu dân cư.',
    'Cek jam kunjungan kawasan permukiman.', 'ตรวจสอบเวลาเข้าชมย่านที่พักอาศัย',
  ]),
  'gyeongju-bulguksa-temple': inSeven([
    '방문 전에 사찰 출입 가능 여부를 확인하세요.', '参拝できるか事前に確認しましょう。',
    '请提前确认寺院是否开放。', '請事先確認寺院是否開放。', 'Kiểm tra xem chùa có mở cửa không.',
    'Cek apakah kuil terbuka untuk pengunjung.', 'ตรวจสอบว่าวัดเปิดให้เข้าชมหรือไม่',
  ]),
  'gyeongju-museum-silla-history-gallery-exterior': inSeven([
    '현장 안내판을 따라 전시관 입구를 찾으세요.', '現地の案内板に従って展示館の入口へ。',
    '请按现场指示牌前往展馆入口。', '請依現場指標前往展館入口。',
    'Theo biển chỉ dẫn đến lối vào khu trưng bày.', 'Ikuti petunjuk menuju pintu masuk galeri.',
    'ตามป้ายไปยังทางเข้าห้องจัดแสดง',
  ]),
  'jeju-seongsan-town-from-ilchulbong-blue-hour-2024': inSeven([
    '일출 전 입장이 가능한지 확인하세요.', '夜明け前に入場できるか確認しましょう。',
    '请确认黎明前能否入场。', '請確認黎明前能否入場。', 'Kiểm tra xem có được vào trước bình minh không.',
    'Cek apakah pengunjung boleh masuk sebelum fajar.', 'ตรวจสอบว่าเข้าชมก่อนรุ่งสางได้หรือไม่',
  ]),
  'archive-jeju-black-pork-charcoal-2015': inSeven([
    '사진 속 식당은 확인되지 않았습니다.', '写真の店名は不明です。', '照片中的餐厅名称不详。', '照片中的餐廳名稱不詳。',
    'Chưa rõ tên quán trong ảnh.', 'Nama restoran dalam foto tidak diketahui.', 'ไม่ทราบชื่อร้านในภาพ',
  ]),
  'archive-seoraksan-rocky-valley-autumn-2015': inSeven([
    '단풍은 해마다 다릅니다. 케이블카 운행을 확인하세요.', '紅葉は年により異なります。運行状況を確認しましょう。',
    '红叶每年不同，请确认缆车运行情况。', '紅葉每年不同，請確認纜車營運狀況。',
    'Sắc lá thu thay đổi mỗi năm. Hãy kiểm tra lịch cáp treo.',
    'Warna daun berbeda tiap tahun. Cek layanan kereta gantung.',
    'สีใบไม้เปลี่ยนไปแต่ละปี ตรวจสอบการให้บริการกระเช้า',
  ]),
  'sokcho-gaetbae-boat-and-harbor-2022': inSeven([
    '시장을 떠나기 전 갯배 운항을 확인하세요.', '市場を出る前に渡し船の運航を確認しましょう。',
    '离开市场前请确认渡船是否运行。', '離開市場前請確認渡船是否行駛。',
    'Kiểm tra phà có chạy không trước khi rời chợ.', 'Cek layanan feri sebelum keluar dari pasar.',
    'ตรวจสอบว่าเรือยังให้บริการก่อนออกจากตลาด',
  ]),
  'archive-sokcho-daepo-stuffed-squid-2008': inSeven([
    '오늘 파는 메뉴는 가게에 물어보세요.', '今日の品ぞろえは店頭で聞いてみましょう。',
    '请向摊主询问当天的菜品。', '請向攤主詢問當天的菜色。', 'Hỏi xem hôm nay quầy bán món gì.',
    'Tanyakan menu yang dijual hari ini.', 'สอบถามเมนูวันนี้ที่ร้าน',
  ]),
  'gwanggyo-lake-waterfront-landing': inSeven([
    '지도에서 어반레비 입구를 찾으세요.', 'アーバンレビの入口は地図で確認しましょう。',
    '请在地图上查找 Urban Levee 入口。', '請在地圖上查找 Urban Levee 入口。',
    'Tìm lối vào Urban Levee trên bản đồ.', 'Cari pintu masuk Urban Levee di peta.',
    'ค้นหาทางเข้า Urban Levee ในแผนที่',
  ]),
  'andong-wolyeonggyo-river-daylight': inSeven([
    '점등 시간과 돌아올 교통편을 확인하세요.', '点灯時間と帰りの交通手段を確認しましょう。',
    '请确认亮灯时间和返程交通。', '請確認點燈時間和回程交通。', 'Kiểm tra giờ lên đèn và xe về.',
    'Cek jadwal lampu menyala dan transportasi pulang.', 'ตรวจสอบเวลาเปิดไฟและการเดินทางกลับ',
  ]),
  'culture-gwangju-national-museum-photo': inSeven([
    '현재 전시와 입장 가능 여부를 확인하세요.', '開催中の展示と入館情報を確認しましょう。',
    '请查看当前展览和入馆信息。', '請查看目前的展覽和入館資訊。',
    'Kiểm tra triển lãm hiện tại và thông tin vào cửa.', 'Cek pameran yang berlangsung dan akses masuk.',
    'ตรวจสอบนิทรรศการปัจจุบันและข้อมูลการเข้าชม',
  ]),
  'suncheon-wetland-boardwalk': inSeven([
    '계절마다 개방 구간과 갈대 색이 달라집니다.', '季節によって歩ける区間や葦の色が変わります。',
    '开放步道和芦苇颜色随季节变化。', '開放步道和蘆葦顏色隨季節變化。', 'Lối đi mở cửa và màu lau sậy thay đổi theo mùa.',
    'Jalur yang dibuka dan warna ilalang berubah sesuai musim.', 'เส้นทางที่เปิดและสีของต้นอ้อเปลี่ยนไปตามฤดูกาล',
  ]),
  'tongyeong-passenger-terminal-2018': inSeven([
    '예매 확인서에 적힌 터미널로 가세요.', '予約確認書に記載のターミナルへ向かいましょう。',
    '请前往订票确认单上注明的客运站。', '請前往訂票確認單上標示的客運站。',
    'Đến đúng bến ghi trên xác nhận đặt vé.', 'Gunakan terminal yang tertera di konfirmasi tiket.',
    'ไปยังท่าเรือที่ระบุในใบยืนยันการจอง',
  ]),
};

export function photoCopy(id: string, locale: LocalizedLocale) {
  const copy = copyByPhotoId[id];
  return copy && {
    place: copy.place[locale],
    alt: copy.alt[locale],
    route: copy.route?.[locale],
    caption: sceneCaptions[id]?.[locale],
  };
}
