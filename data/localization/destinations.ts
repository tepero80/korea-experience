import { inSeven } from './ui';

export const localizedDestinations = {
  seoul: {
    photoId: 'seoul-eunpyeong-hanok-and-bukhansan-2020',
    name: inSeven(['서울', 'ソウル', '首尔', '首爾', 'Seoul', 'Seoul', 'โซล']),
    intro: inSeven(['숙소 위치를 먼저 정하고, 도심의 궁궐과 동쪽 지역은 시간을 나누어 둘러보세요.', '宿泊エリアを決めてから、中心部の宮殿と市の東側は時間を分けて巡りましょう。', '先选住宿区域，再分别安排市中心宫殿和东部街区。', '先選住宿區域，再分開安排市中心宮殿與東部街區。', 'Chọn khu lưu trú trước, rồi dành thời gian riêng cho các cung điện trung tâm và khu phía đông.', 'Pilih area menginap, lalu pisahkan waktu untuk istana di pusat kota dan kawasan timur.', 'เลือกย่านที่พักก่อน แล้วแบ่งเวลาเที่ยวพระราชวังใจกลางเมืองและย่านฝั่งตะวันออก']),
    tip: inSeven(['역 이름만으로는 숙소까지의 동선을 알기 어렵습니다. 출구와 계단, 마지막 도보 구간을 확인하세요.', '駅名だけで判断せず、ホテルまで歩く区間、出口、階段を確認しましょう。', '确认从车站到住宿的最后一段步行路，查看出口和楼梯。', '確認從車站到住宿的最後一段步行路線，查看出口和樓梯。', 'Kiểm tra lối ra và cầu thang trên đoạn đi bộ cuối từ ga đến chỗ ở.', 'Cek pintu keluar dan tangga pada bagian terakhir perjalanan kaki dari stasiun ke penginapan.', 'ตรวจทางออก บันได และช่วงที่ต้องเดินจากสถานีไปถึงที่พัก']),
  },
  busan: {
    photoId: 'busan-haedong-yonggungsa-coast',
    name: inSeven(['부산', '釜山', '釜山', '釜山', 'Busan', 'Busan', 'ปูซาน']),
    intro: inSeven(['해운대, 해안 사찰, 도심 시장을 이동 동선에 맞춰 나누어 둘러보세요.', '海雲台、海沿いの寺院、中心部の市場を移動しやすい組み合わせで巡りましょう。', '按交通路线分别游览海云台、海边寺庙和市中心市场。', '依交通路線分開遊覽海雲臺、海邊寺院與市中心市場。', 'Chia lịch cho Haeundae, chùa ven biển và chợ trung tâm theo tuyến di chuyển.', 'Atur kunjungan ke Haeundae, kuil pesisir, dan pasar pusat kota sesuai rute transportasi.', 'จัดเวลาเที่ยวแฮอุนแด วัดริมทะเล และตลาดใจกลางเมืองตามเส้นทางเดินทาง']),
    tip: inSeven(['스카이캡슐, 해안 사찰, 범어사는 출발 지점이 다릅니다. 가까운 곳끼리 묶고 마지막 환승을 확인하세요.', 'スカイカプセル、海沿いの寺院、梵魚寺は乗り場や最寄りが異なります。近い場所をまとめ、最後の乗り継ぎを確認しましょう。', '天空胶囊列车、海边寺庙和梵鱼寺的上车点不同。把相近地点排在一起，并确认最后一段换乘。', '天空膠囊列車、海邊寺院與梵魚寺的搭車地點各異。把鄰近景點排在一起，並確認最後一段轉乘。', 'Sky Capsule, chùa ven biển và Beomeosa có điểm lên xe khác nhau. Gom các điểm gần nhau và kiểm tra chặng trung chuyển cuối.', 'Sky Capsule, kuil pesisir, dan Beomeosa memiliki titik naik yang berbeda. Kelompokkan tempat yang berdekatan dan cek perpindahan terakhir.', 'จุดขึ้นรถไปสกายแคปซูล วัดริมทะเล และวัดพอโมซาต่างกัน จัดที่เที่ยวใกล้กันไว้ด้วยกันและตรวจจุดต่อรถช่วงสุดท้าย']),
  },
  jeju: {
    photoId: 'jeju-jeongbang-coastal-waterfall-2017',
    name: inSeven(['제주', '済州', '济州', '濟州', 'Jeju', 'Jeju', 'เชจู']),
    intro: inSeven(['버스로 여행할 거점을 고르거나 렌터카 인수 장소를 확인한 다음, 해안과 섬 안쪽 일정을 짜세요.', 'バス旅の拠点かレンタカーの受け取り場所を決めてから、海辺と島の内陸の予定を立てましょう。', '先选好方便乘公交的落脚点或租车取车地点，再安排海岸和岛内行程。', '先選好方便搭公車的落腳點或租車取車地點，再安排海岸與島內行程。', 'Chọn nơi ở thuận tiện đi xe buýt hoặc điểm nhận xe thuê, rồi lên lịch cho vùng ven biển và nội đảo.', 'Pilih basis untuk naik bus atau tempat pengambilan mobil sewaan, lalu susun agenda pesisir dan pedalaman.', 'เลือกย่านพักสำหรับขึ้นรถบัสหรือจุดรับรถเช่า แล้วค่อยวางแผนเที่ยวชายฝั่งและตอนในของเกาะ']),
    tip: inSeven(['하루에 섬의 한 구역을 잡으세요. 정확한 정류장과 돌아오는 시간을 확인하고, 배를 타는 날에는 제주 본섬에 대안 일정을 마련하세요.', '一日に巡るエリアを一つに絞り、停留所と帰りの時刻を確認しましょう。船を使う日は済州本島での代替案も用意してください。', '每天安排岛上的一个区域，确认具体车站和返程时间。计划乘船的日子也留一个济州本岛备选行程。', '每天安排島上的一個區域，確認確切站牌與回程時間。計畫搭船的日子也留一個濟州本島的備案。', 'Mỗi ngày đi một khu vực. Kiểm tra đúng trạm và giờ về, đồng thời chuẩn bị lịch dự phòng trên đảo chính cho ngày đi phà.', 'Fokus pada satu bagian pulau per hari. Cek halte dan jadwal pulang, serta siapkan opsi di pulau utama untuk hari naik feri.', 'เที่ยววันละหนึ่งส่วนของเกาะ ตรวจป้ายรถและเวลากลับ และเผื่อแผนบนเกาะหลักไว้ในวันที่ต้องนั่งเรือ']),
  },
  gyeongju: {
    photoId: 'gyeongju-tombs-2022',
    name: inSeven(['경주', '慶州', '庆州', '慶州', 'Gyeongju', 'Gyeongju', 'คยองจู']),
    intro: inSeven(['도심의 신라 유적은 걸어서 둘러보고, 산기슭 사찰은 별도 일정으로 잡으세요.', '中心部の新羅遺跡は歩いて巡り、山麓の寺院は別の時間を確保しましょう。', '步行游览市中心的新罗遗迹，另留时间前往山麓寺庙。', '步行遊覽市中心的新羅遺跡，另外安排時間前往山腳下的寺院。', 'Đi bộ tham quan di tích Silla ở trung tâm và dành một buổi riêng cho các chùa ở sườn núi.', 'Jelajahi situs Silla di pusat kota dengan berjalan kaki, lalu sisihkan waktu untuk kuil di kaki gunung.', 'เดินชมโบราณสถานชิลลาในตัวเมือง แล้วแยกเวลาไปเที่ยววัดเชิงเขา']),
    tip: inSeven(['KTX 경주역과 역사 지구, 불국사 일대는 서로 떨어져 있습니다. 시내를 떠나기 전에 사찰에서 돌아오는 편을 확인하세요.', 'KTXの慶州駅、歴史地区、仏国寺周辺は離れています。町を出る前に寺院からの帰り方を確認しましょう。', 'KTX庆州站、历史中心区和佛国寺各在不同地点。出城前确认从寺庙返回的方式。', 'KTX慶州站、歷史中心區與佛國寺位於不同地點。出城前先確認從寺院返回的方式。', 'Ga KTX Gyeongju, trung tâm lịch sử và khu Bulguksa là ba điểm riêng. Kiểm tra đường về từ chùa trước khi rời trung tâm.', 'Stasiun KTX Gyeongju, pusat bersejarah, dan kawasan Bulguksa terpisah. Cek cara pulang dari kuil sebelum meninggalkan kota.', 'สถานีเคทีเอกซ์คยองจู ย่านประวัติศาสตร์ และแถบวัดพุลกุกซาอยู่คนละจุด ตรวจวิธีกลับจากวัดก่อนออกจากตัวเมือง']),
  },
  jeonju: {
    photoId: 'jeonju-gyeonggijeon-courtyard',
    name: inSeven(['전주', '全州', '全州', '全州', 'Jeonju', 'Jeonju', 'ชอนจู']),
    intro: inSeven(['전주역에서 한옥마을까지 가는 방법을 정하고, 역사 산책과 시장에서의 한 끼를 함께 즐기세요.', '全州駅から韓屋村への行き方を決め、歴史散策と市場での食事を楽しみましょう。', '先确定从全州站到韩屋村的交通，再安排古迹漫步和一顿市场餐。', '先確定從全州站到韓屋村的交通，再安排古蹟散步與市場用餐。', 'Chọn cách đi từ ga Jeonju đến làng hanok, rồi kết hợp dạo di tích và ăn một bữa ở chợ.', 'Pilih cara menuju desa hanok dari Stasiun Jeonju, lalu padukan jalan-jalan di kawasan bersejarah dan makan di pasar.', 'เลือกวิธีเดินทางจากสถานีชอนจูไปหมู่บ้านฮันอก แล้วเดินชมย่านประวัติศาสตร์และกินอาหารที่ตลาด']),
    tip: inSeven(['경기전의 마지막 입장 시각과 기차 출발에 필요한 여유를 따로 확인하세요. 언덕 위 오목대는 시간이 있으면 들러보세요.', '慶基殿の最終入場時刻と列車に間に合う余裕をそれぞれ確認しましょう。丘の上の梧木台は時間に余裕があれば寄れます。', '确认庆基殿最后入场时间，并单独预留赶火车的时间。有余力再上坡去梧木台。', '確認慶基殿最後入場時間，並另外預留搭火車的時間。還有餘裕再上坡去梧木臺。', 'Kiểm tra giờ vào cuối tại Gyeonggijeon và chừa thời gian riêng để bắt tàu. Có thể leo lên Omokdae nếu còn thời gian.', 'Cek batas masuk Gyeonggijeon dan sisakan waktu untuk mengejar kereta. Naiklah ke Omokdae jika masih sempat.', 'ตรวจเวลาเข้ารอบสุดท้ายของคยองกีจอนและเผื่อเวลาขึ้นรถไฟ หากมีเวลาเหลือค่อยเดินขึ้นเนินไปโอมกแด']),
  },
  sokcho: {
    photoId: 'archive-seoraksan-rocky-valley-autumn-2015',
    name: inSeven(['속초·설악산', '束草・雪岳山', '束草与雪岳山', '束草與雪嶽山', 'Sokcho và Seoraksan', 'Sokcho dan Seoraksan', 'ซกโชและซอรัคซาน']),
    intro: inSeven(['표에 적힌 터미널을 확인한 뒤 속초 시장과 물가 마을을 둘러볼지, 설악산에 하루를 쓸지 정하세요.', '切符に記載されたターミナルを確認し、束草の市場と水辺の集落を訪ねるか、雪岳山で一日過ごすか決めましょう。', '确认车票上的客运站，再决定游览束草市场和水边村落，还是花一天去雪岳山。', '確認車票上的客運站，再決定遊覽束草市場與水邊聚落，或用一天探訪雪嶽山。', 'Xem đúng bến xe ghi trên vé, rồi chọn dạo chợ và làng ven nước ở Sokcho hoặc dành một ngày cho Seoraksan.', 'Cocokkan terminal dengan tiket, lalu pilih pasar dan kampung tepi air di Sokcho atau sehari di Seoraksan.', 'ตรวจชื่อสถานีรถตามตั๋ว แล้วเลือกเดินตลาดกับหมู่บ้านริมน้ำในซกโชหรือใช้หนึ่งวันบนเขาซอรัคซาน']),
    tip: inSeven(['고속버스와 시외버스 터미널은 다릅니다. 돌아오는 표를 다시 확인하고, 산 날씨가 바뀌면 시내 일정으로 바꾸세요.', '高速バスと市外バスのターミナルは異なります。帰りの切符を見直し、山の天気が変わった場合の市内プランも用意しましょう。', '高速客运站和市外客运站分开。复核返程车票，并为山区天气变化备一个市内行程。', '高速巴士和市外巴士的客運站分開。再次確認回程車票，並為山區天氣變化準備市內備案。', 'Bến xe cao tốc và bến xe liên tỉnh ở hai nơi khác nhau. Kiểm tra lại vé về và chuẩn bị phương án trong phố nếu thời tiết trên núi thay đổi.', 'Terminal bus ekspres dan antarkota terpisah. Periksa kembali tiket pulang dan siapkan agenda di kota jika cuaca gunung berubah.', 'สถานีรถด่วนและสถานีรถระหว่างเมืองอยู่คนละแห่ง ตรวจตั๋วขากลับอีกครั้งและเผื่อแผนเที่ยวในเมืองหากอากาศบนเขาเปลี่ยน']),
  },
  suwon: {
    photoId: 'suwon-daytrip-janganmun-gate',
    name: inSeven(['수원', '水原', '水原', '水原', 'Suwon', 'Suwon', 'ซูวอน']),
    intro: inSeven(['수원화성 성곽의 한 구간을 걷고, 행궁 관람과 식사를 일정에 더해보세요.', '水原華城の城壁を一部歩き、華城行宮の見学と食事を組み合わせましょう。', '选一段水原华城城墙步行，再安排华城行宫和一顿饭。', '選一段水原華城城牆步行，再安排華城行宮與用餐。', 'Đi bộ một đoạn tường thành Hwaseong, rồi ghé hành cung và dừng ăn một bữa.', 'Jalani satu bagian dinding Benteng Hwaseong, lalu kunjungi istana dan singgah untuk makan.', 'เดินตามกำแพงป้อมฮวาซองสักช่วง แล้วเพิ่มพระราชวังแฮงกุงและมื้ออาหารไว้ในแผน']),
    tip: inSeven(['행궁과 체험, 계절별 프로그램은 각각 운영 공지가 있습니다. 성곽을 걸을 수 있어도 유료 시설의 개방 시간을 따로 확인하세요.', '行宮、体験、季節の催しはそれぞれの案内で確認しましょう。城壁を歩ける日も、有料施設の開館時間は別に確認してください。', '分别查看行宫、体验活动和季节项目的开放公告。即使城墙可以步行，也要另查收费设施的开放时间。', '分別查看行宮、體驗活動與季節活動的開放公告。即使城牆能走，也要另外確認收費設施的開放時間。', 'Xem thông báo riêng của hành cung, hoạt động trải nghiệm và chương trình theo mùa. Dù có thể đi bộ trên thành, vẫn cần kiểm tra giờ mở cửa của nơi bán vé.', 'Periksa pengumuman terpisah untuk istana, aktivitas, dan acara musiman. Jika dinding benteng bisa dilalui, tetap cek jam buka bangunan bertiket.', 'ดูประกาศของพระราชวัง กิจกรรม และงานตามฤดูกาลแยกกัน แม้เดินบนกำแพงได้ ก็ควรตรวจเวลาเปิดของสถานที่ที่ต้องซื้อตั๋ว']),
  },
  tongyeong: {
    photoId: 'tongyeong-gangguan-waterfront-boats-2009',
    name: inSeven(['통영', '統営', '统营', '統營', 'Tongyeong', 'Tongyeong', 'ทงยอง']),
    intro: inSeven(['항구를 걷거나, 날씨가 맑으면 미륵산 쪽으로 올라가 보세요. 비진도에 가려면 돌아오는 배편부터 정하세요.', '港を散策するか、晴れた日に弥勒山方面へ。比珍島に行くなら帰りの船から決めましょう。', '可以在港口散步，或在晴天前往弥勒山。去比珍岛时先规划返程船班。', '可以在港口散步，或在晴天前往彌勒山。去比珍島時先規劃回程船班。', 'Dạo bến cảng, lên phía núi Mireuksan vào ngày trời quang hoặc lên lịch đi phà Bijindo dựa vào chuyến về.', 'Jalan-jalan di pelabuhan, naik ke arah Mireuksan saat cuaca cerah, atau rencanakan feri ke Bijindo mulai dari jadwal pulang.', 'เดินเล่นที่ท่าเรือ ขึ้นไปทางเขามีรึกซานในวันที่ฟ้าใส หรือวางแผนเที่ยวพีจินโดโดยเริ่มจากรอบเรือขากลับ']),
    tip: inSeven(['여객선 터미널, 시외버스 터미널, 케이블카 정류장은 서로 다릅니다. 출발 장소의 한국어 이름을 대조하세요.', '旅客船ターミナル、市外バスターミナル、ロープウェイ乗り場は別です。出発地点の韓国語名を照らし合わせましょう。', '客船码头、市外客运站和缆车站分开。用韩文地名核对实际出发地点。', '客船碼頭、市外巴士客運站與纜車站分開。用韓文地名核對實際出發地點。', 'Bến phà, bến xe liên tỉnh và ga cáp treo ở ba nơi khác nhau. Đối chiếu tên tiếng Hàn với điểm khởi hành của bạn.', 'Terminal feri, terminal bus antarkota, dan stasiun kereta gantung berbeda. Cocokkan nama Koreanya dengan tempat keberangkatan Anda.', 'ท่าเรือโดยสาร สถานีรถระหว่างเมือง และสถานีกระเช้าอยู่คนละจุด เทียบชื่อภาษาเกาหลีกับจุดออกเดินทางจริง']),
  },
  andong: {
    photoId: 'andong-wolyeonggyo-river-daylight',
    name: inSeven(['안동', '安東', '安东', '安東', 'Andong', 'Andong', 'อันดง']),
    intro: inSeven(['버스나 철도로 도착한 뒤 저녁 강변을 걷거나, 시외 유적지에 하루를 할애하세요.', 'バスか鉄道で到着したら、夕暮れ後の川辺を歩くか、郊外の史跡に一日を割きましょう。', '乘巴士或火车抵达后，可以傍晚沿河散步，或专留一天游览城外古迹。', '搭巴士或火車抵達後，可以傍晚沿河散步，或專留一天造訪城外古蹟。', 'Chọn đến bằng xe buýt hay đường sắt, rồi dạo ven sông lúc tối hoặc dành một ngày cho di sản ngoài thành phố.', 'Pilih tiba dengan bus atau kereta, lalu susuri sungai setelah senja atau sisihkan satu hari untuk situs warisan di luar kota.', 'เลือกมาถึงด้วยรถบัสหรือรถไฟ แล้วเดินริมแม่น้ำหลังพลบค่ำหรือเผื่อหนึ่งวันสำหรับมรดกวัฒนธรรมนอกเมือง']),
    tip: inSeven(['하회마을과 도산서원은 방향이 다릅니다. 기차 시간에 맞추려면 버스 목적지와 복귀편을 미리 확인하세요.', '河回村と陶山書院は方向が異なります。鉄道と組み合わせる前に、バスの行き先と帰りの便を確認しましょう。', '河回村和陶山书院在不同方向。若要衔接火车，应先确认公交目的地和返程班次。', '河回村與陶山書院位於不同方向。若要銜接火車，先確認公車目的地與回程班次。', 'Làng Hahoe và Dosan Seowon ở hai hướng khác nhau. Nếu cần nối chuyến tàu, hãy kiểm tra điểm đến và chuyến xe buýt về.', 'Desa Hahoe dan Dosan Seowon berada di arah yang berbeda. Cek tujuan bus dan jadwal pulang sebelum menghubungkannya dengan perjalanan kereta.', 'หมู่บ้านฮาฮเวและโทซันซอวอนอยู่คนละทิศ ตรวจจุดหมายและเที่ยวรถบัสขากลับก่อนจัดให้ต่อกับรถไฟ']),
  },
  suncheon: {
    photoId: 'suncheon-garden-lake-mounds',
    name: inSeven(['순천', '順天', '顺天', '順天', 'Suncheon', 'Suncheon', 'ซุนชอน']),
    intro: inSeven(['국가정원을 한 바퀴 돌거나 해안 갈대밭을 걸어보세요. 낙안읍성은 반나절 일정으로 따로 잡을 수 있습니다.', '国家庭園を一周するか、海沿いのアシ原を歩きましょう。楽安邑城には別に半日取れます。', '在国家庭园走一圈，或漫步滨海芦苇荡。还可以另留半天参观乐安邑城。', '在國家庭園走一圈，或漫步濱海蘆葦蕩。也可另留半天遊覽樂安邑城。', 'Dạo một vòng vườn quốc gia, đi bộ qua bãi lau ven biển hoặc dành riêng nửa ngày cho thành Naganeupseong.', 'Kelilingi taman nasional, susuri hamparan gelagah pesisir, atau sisihkan setengah hari untuk Benteng Naganeupseong.', 'เดินชมสวนแห่งชาติหรือทุ่งกกริมฝั่ง แล้วเผื่ออีกครึ่งวันสำหรับเมืองป้อมนากันอึบซองได้']),
    tip: inSeven(['국가정원과 습지의 입구는 서로 다릅니다. 습지나 낙안읍성에서 돌아올 교통편은 시내를 떠나기 전에 확인하세요.', '国家庭園と湿地は入口が異なります。湿地や楽安邑城から市内へ戻る手段を出発前に確認しましょう。', '国家庭园和湿地使用不同入口。离开市区前，安排好从湿地或乐安邑城返回的交通。', '國家庭園與濕地使用不同入口。離開市區前，安排好從濕地或樂安邑城返回的交通。', 'Vườn quốc gia và vùng đất ngập nước có lối vào khác nhau. Kiểm tra đường về từ vùng đất ngập nước hoặc Naganeupseong trước khi rời thành phố.', 'Taman nasional dan lahan basah memiliki pintu masuk berbeda. Atur perjalanan pulang dari lahan basah atau Naganeupseong sebelum berangkat dari kota.', 'สวนแห่งชาติและพื้นที่ชุ่มน้ำใช้คนละทางเข้า วางแผนเดินทางกลับจากพื้นที่ชุ่มน้ำหรือเมืองป้อมนากันอึบซองก่อนออกจากตัวเมือง']),
  },
  yeosu: {
    photoId: 'yeosu-maritime-cable-cars',
    name: inSeven(['여수', '麗水', '丽水', '麗水', 'Yeosu', 'Yeosu', 'ยอซู']),
    intro: inSeven(['오동도까지 걸어가거나 해상 케이블카를 탈 쪽을 정하세요. 향일암 오르막길은 별도 일정으로 잡으세요.', '梧桐島まで歩くか、海上ロープウェイにどちらの岸から乗るか決めましょう。向日庵への坂道は別の予定に。', '步行前往梧桐岛，或选好从哪一岸乘坐海上缆车。另留时间攀登香日庵。', '步行前往梧桐島，或選好從哪一岸搭乘海上纜車。另留時間爬坡上向日庵。', 'Đi bộ sang Odongdo, chọn bờ lên cáp treo hoặc dành một chuyến riêng cho đoạn leo lên Hyangiram.', 'Berjalanlah ke Odongdo, pilih sisi keberangkatan kereta gantung, atau luangkan waktu khusus untuk mendaki ke Hyangiram.', 'เดินไปเกาะโอดงโดหรือเลือกฝั่งขึ้นกระเช้าข้ามทะเล ส่วนทางขึ้นวัดฮยังอีรัมให้จัดเวลาแยก']),
    tip: inSeven(['기차로 도착했다면 엑스포 해안부터 둘러보세요. 돌산 남쪽으로 더 가기 전에 돌아가는 교통편을 확인하세요.', '鉄道で着いたらエキスポの水辺から始めましょう。突山の南へ向かう前に帰りの交通を確認してください。', '乘火车抵达后可从世博会滨水区出发。前往突山更南端之前先确认返程交通。', '搭火車抵達後，可從世博會濱水區出發。往突山更南端前先確認回程交通。', 'Nếu đến bằng tàu, hãy bắt đầu gần bờ nước khu Expo. Xác nhận phương tiện về trước khi đi xa hơn về phía nam Dolsan.', 'Jika tiba dengan kereta, mulailah di tepi air dekat kawasan Expo. Cek kendaraan pulang sebelum bergerak lebih jauh ke selatan Dolsan.', 'ถ้ามาถึงด้วยรถไฟ ให้เริ่มเดินใกล้ริมน้ำแถบเอ็กซ์โป ตรวจรถขากลับก่อนเดินทางต่อไปทางใต้ของทลซาน']),
  },
  gwangju: {
    photoId: 'gwangju-national-museum-courtyard-2015',
    name: inSeven(['광주', '光州', '光州', '光州', 'Gwangju', 'Gwangju', 'ควังจู']),
    intro: inSeven(['공항이나 광주송정역에서 도착한 뒤 도심 문화 공간을 둘러보거나, 박물관을 별도로 방문하세요.', '空港か光州松汀駅から移動し、中心部の文化施設を巡るか、博物館に別の時間を取って訪ねましょう。', '从机场或光州松汀站出发，可以探访市中心文化场馆，或另安排博物馆行程。', '從機場或光州松汀站出發，可以走訪市中心文化場館，或另外安排博物館行程。', 'Từ sân bay hoặc ga Gwangju–Songjeong, chọn ghé không gian văn hóa trung tâm hoặc dành thời gian riêng cho bảo tàng.', 'Dari bandara atau Stasiun Gwangju–Songjeong, pilih kunjungan budaya di pusat kota atau jadwalkan museum secara terpisah.', 'เดินทางต่อจากสนามบินหรือสถานีควังจูซงจอง แล้วเลือกเที่ยวพื้นที่วัฒนธรรมใจกลางเมืองหรือแยกเวลาไปพิพิธภัณฑ์']),
    tip: inSeven(['광주송정역과 광주역은 서로 다릅니다. 국립아시아문화전당에 갈 때는 예매 내역에 표시된 입구와 공연장을 확인하세요.', '光州松汀駅と光州駅は別の駅です。国立アジア文化殿堂では予約に記載された入口と会場を確認しましょう。', '光州松汀站和光州站是不同车站。去亚洲文化殿堂时，查看预订信息上的入口和场馆。', '光州松汀站與光州站是不同車站。去亞洲文化殿堂時，查看預訂資訊上的入口與場館。', 'Gwangju–Songjeong và ga Gwangju là hai ga khác nhau. Khi đến Asia Culture Center, dùng lối vào và khán phòng ghi trên đặt chỗ.', 'Gwangju–Songjeong dan Stasiun Gwangju berbeda. Di Asia Culture Center, gunakan pintu masuk dan ruang yang tertera pada pemesanan.', 'สถานีควังจูซงจองและสถานีควังจูเป็นคนละแห่ง ไปศูนย์วัฒนธรรมเอเชียให้ดูทางเข้าและห้องจากใบจอง']),
  },
};

export type LocalizedDestinationId = keyof typeof localizedDestinations;
export const LOCALIZED_DESTINATION_IDS = Object.keys(localizedDestinations) as LocalizedDestinationId[];

export function isLocalizedDestinationId(value: string): value is LocalizedDestinationId {
  return Object.hasOwn(localizedDestinations, value);
}

export const destinationCopy = Object.fromEntries(
  LOCALIZED_DESTINATION_IDS.map((id) => [id, Object.fromEntries(
    Object.entries(localizedDestinations[id].name).map(([locale]) => {
      const key = locale as keyof typeof localizedDestinations[LocalizedDestinationId]['name'];
      return [key, {
        name: localizedDestinations[id].name[key],
        intro: localizedDestinations[id].intro[key],
        tip: localizedDestinations[id].tip[key],
      }];
    }),
  )]),
) as Record<LocalizedDestinationId, Record<keyof typeof localizedDestinations[LocalizedDestinationId]['name'], { name: string; intro: string; tip: string }>>;
