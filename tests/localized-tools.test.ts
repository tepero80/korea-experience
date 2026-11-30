import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import TravelTool from '../components/site/TravelTool';
import { localizedShareUrl } from '../components/localized-tools/copy';
import { TRANSLATED_LOCALES, localePath, type LocalizedLocale } from '../lib/i18n';
import { safeReturnTo } from '../lib/return-to';
import { shareCardUrl } from '../lib/share-card-url';
import { passShareUrl, budgetShareUrl } from '../lib/tool-share';

const examples = {
  ko: [
    '내 교통비 비교하기',
    '이용 일수',
    '내 여행 예산 계산하기',
    '숙박 일수',
    '방문지 추가 및 저장',
    '방문 장소',
  ],
  ja: [
    '交通費を比較する',
    '連続利用日数',
    '旅行予算を計算',
    '宿泊数',
    '立ち寄り先を追加して保存',
    '訪問先',
  ],
  'zh-hans': [
    '比较我的交通费',
    '连续使用天数',
    '计算我的预算',
    '住宿晚数',
    '添加地点并在本地保存',
    '地点',
  ],
  'zh-hant': [
    '比較我的交通費',
    '連續使用天數',
    '計算我的預算',
    '住宿晚數',
    '新增地點並在本機儲存',
    '地點',
  ],
  vi: [
    'So sánh chi phí',
    'Số ngày sử dụng liên tiếp',
    'Tính ngân sách của tôi',
    'Số đêm lưu trú',
    'Thêm điểm đến và lưu trên thiết bị',
    'Địa điểm',
  ],
  id: [
    'Bandingkan biaya saya',
    'Jumlah hari penggunaan berturut-turut',
    'Hitung anggaran saya',
    'Malam menginap',
    'Tambah tempat dan simpan lokal',
    'Tempat',
  ],
  th: [
    'เปรียบเทียบค่าเดินทาง',
    'จำนวนวันใช้งานติดต่อกัน',
    'คำนวณงบของฉัน',
    'จำนวนคืนที่พัก',
    'เพิ่มจุดแวะและบันทึกในเบราว์เซอร์',
    'สถานที่',
  ],
} satisfies Record<LocalizedLocale, string[]>;

test('all translated calculators and boards render the local input and submit label', () => {
  const slugs = ['transit-pass', 'trip-budget', 'itinerary'];
  for (const locale of TRANSLATED_LOCALES) {
    slugs.forEach((slug, index) => {
      const props = {
        slug,
        title: 'Test tool title',
        description: 'Test tool description',
        places: [],
        locale,
      };
      const html = renderToStaticMarkup(createElement(TravelTool, props));
      const [action, label] = examples[locale].slice(index * 2, index * 2 + 2);
      assert.ok(html.includes(action), `${locale}/${slug} must render ${action}`);
      assert.ok(html.includes(label), `${locale}/${slug} must render ${label}`);
    });
  }
});

test('the existing English travel tools preserve their published form controls', () => {
  const html = renderToStaticMarkup(
    createElement(TravelTool, {
      slug: 'transit-pass',
      title: 'Transit pass',
      description: 'Compare your costs',
      places: [],
    }),
  );
  assert.match(html, />Compare my costs<\/button>/);
  assert.match(html, /<fieldset[^>]*disabled/);
});

test('localized calculator cards reopen only their validated public inputs', () => {
  const transit = passShareUrl({
    days: 3,
    journeys: 8,
    averageFare: 1550,
    needsCard: true,
    uncoveredCost: 0,
  });
  const budget = budgetShareUrl({
    days: 7,
    nights: 6,
    travelers: 2,
    rooms: 1,
    roomNight: 120000,
    foodDay: 35000,
    transportDay: 10000,
    activitiesDay: 20000,
    oneOff: 100000,
    bufferPercent: 15,
  });
  for (const url of [transit, budget]) {
    for (const locale of TRANSLATED_LOCALES) {
      const translated = localizedShareUrl(locale, url);
      assert.match(new URL(translated).pathname, new RegExp(`^/${locale}/tools/`));
      assert.equal(shareCardUrl(translated + '&private=ignored#private'), translated);
    }
    assert.equal(shareCardUrl(localizedShareUrl('en', url)), url);
  }
  assert.throws(() => shareCardUrl('https://koreaexperience.com/ko/tools/transit-pass?v=2'));
  assert.throws(() =>
    shareCardUrl('https://koreaexperience.com/ko/tools/itinerary?private=blocked'),
  );
  assert.throws(() => shareCardUrl('https://example.com/ko/tools/transit-pass'));
});

test('the localized planner keeps its account controls and uses allowlisted sign-in returns', () => {
  const html = renderToStaticMarkup(
    createElement(TravelTool, {
      slug: 'itinerary',
      title: 'Test tool title',
      description: 'Test tool description',
      places: [],
      locale: 'ko',
    }),
  );
  assert.match(html, /비공개 계정 사본 저장/);
  assert.match(html, /공개할 일정 미리보기/);
  assert.match(html, /계정 열기\(영어\)/);
  const origin = 'https://koreaexperience.com';
  for (const locale of TRANSLATED_LOCALES) {
    const itinerary = localePath(locale, '/tools/itinerary');
    assert.equal(
      safeReturnTo(itinerary + '?token=private#account-plan=private', origin),
      itinerary,
    );
    assert.equal(
      safeReturnTo(localePath(locale, '/tools/trip-budget'), origin),
      '/community/account',
    );
  }
  assert.equal(
    safeReturnTo('https://example.com/ko/tools/itinerary', origin),
    '/community/account',
  );
  assert.equal(safeReturnTo('/not-a-locale/tools/itinerary', origin), '/community/account');
});
