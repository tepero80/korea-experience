import type { Locale } from './i18n';

export type SearchGuide = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  reviewed?: boolean;
  content?: string;
};

export type SearchTranslation = Pick<SearchGuide, 'slug' | 'title' | 'excerpt'>;

type IndexedGuide = {
  guide: SearchGuide;
  sourceTitle: string;
  title: Set<string>;
  excerpt: Set<string>;
  body: Set<string>;
  translation?: { title: string; excerpt: string };
};

const ignoredWords = new Set([
  'a',
  'an',
  'and',
  'are',
  'at',
  'by',
  'can',
  'could',
  'do',
  'does',
  'for',
  'from',
  'get',
  'have',
  'how',
  'i',
  'in',
  'is',
  'it',
  'me',
  'my',
  'of',
  'on',
  'or',
  'please',
  'should',
  'the',
  'to',
  'what',
  'when',
  'where',
  'which',
  'with',
  'would',
  'you',
  'your',
]);

function words(value: string) {
  return (
    value
      .normalize('NFKC')
      .toLowerCase()
      .match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu) ?? []
  );
}

export function guideQueryTerms(query: string) {
  return [...new Set(words(query).filter((word) => !ignoredWords.has(word)))];
}

export function normalizeSearch(value: string) {
  return value
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .normalize('NFC');
}

export function indexGuides(
  guides: SearchGuide[],
  translations: SearchTranslation[] = [],
): IndexedGuide[] {
  const bySlug = new Map(translations.map((guide) => [guide.slug, guide]));
  return guides.map((guide) => {
    const translation = bySlug.get(guide.slug);
    return {
      guide: translation ? { ...guide, ...translation } : guide,
      sourceTitle: normalizeSearch(guide.title),
      title: new Set(words(guide.title)),
      excerpt: new Set(words(guide.excerpt)),
      body: new Set(words(guide.content ?? '')),
      translation: translation && {
        title: normalizeSearch(translation.title),
        excerpt: normalizeSearch(translation.excerpt),
      },
    };
  });
}

const indexes = new Map<Locale, Promise<IndexedGuide[]>>();
let sourceGuides: Promise<SearchGuide[]> | undefined;

async function fetchGuides<T>(path: string): Promise<T[]> {
  const controller = new AbortController();
  const request = fetch(path, { signal: controller.signal }).then((response) => {
    if (!response.ok) throw new Error('Search unavailable');
    return response.json();
  });
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error('Search timed out'));
    }, 10_000);
  });
  return Promise.race([request, timeout]).finally(() => clearTimeout(timer));
}

export function loadGuideIndex(locale: Locale) {
  const cached = indexes.get(locale);
  if (cached) return cached;
  sourceGuides ??= fetchGuides<SearchGuide>('/search-index.json').catch((error: unknown) => {
    sourceGuides = undefined;
    throw error;
  });
  const request = Promise.all([
    sourceGuides,
    locale === 'en' ? [] : fetchGuides<SearchTranslation>(`/search-index-${locale}.json`),
  ])
    .then(([guides, translations]) => indexGuides(guides, translations))
    .catch((error: unknown) => {
      indexes.delete(locale);
      throw error;
    });
  indexes.set(locale, request);
  return request;
}

function preferredGuide(phrase: string) {
  const otherAirport =
    /\b(?:jeju|cju|gimpo|gmp|gimhae|pus|gwangju|kwj|daegu|tae|cheongju|cjj|yangyang|yny|muan|mwx)\b/.test(
      phrase,
    );
  const airport =
    /\b(?:incheon|icn)\b/.test(phrase) || (/\bairport\b/.test(phrase) && !otherAirport);
  if (/\bterminals?\b/.test(phrase) && (airport || /\b(flight|airline)\b/.test(phrase))) {
    return 'incheon-terminal-flight-check';
  }
  if (airport && /\b(forgot|left behind|lost item|lost property)\b/.test(phrase)) {
    return 'incheon-airport-lost-item-which-office';
  }
  if (/\b(tax|vat)\b/.test(phrase) && /\brefunds?\b/.test(phrase)) {
    if (/\bolive young\b/.test(phrase))
      return 'olive-young-shopping-guide-must-buy-k-beauty-products';
    return 'tax-refund-for-tourists-how-to-claim';
  }
  if (
    /\b(bag|bags|baggage|luggage|suitcase)\b/.test(phrase) &&
    /\b(lost|missing|delayed|arrive|arrived)\b/.test(phrase) &&
    (airport || /\bchecked\b/.test(phrase))
  ) {
    return 'incheon-missing-checked-bag';
  }
  if (/\bkorea\b/.test(phrase) && /\b(first time|first trip|first visit)\b/.test(phrase)) {
    return 'first-trip-to-korea-planning-guide';
  }
  if (
    airport &&
    /\b(late|midnight|overnight)\b/.test(phrase) &&
    /\b(arrive|arrival|arriving|land|landing|hotel|train|seoul|bus)\b/.test(phrase)
  ) {
    return 'incheon-airport-late-night-arrival-guide';
  }
  if (
    airport &&
    /\b(immigration|customs|arrival|arrivals|arrive|arriving|landing)\b/.test(phrase) &&
    !/\b(hotel|train|bus|arex)\b/.test(phrase)
  ) {
    return 'incheon-airport-survival-guide-2026';
  }
  if (
    /^(airport|incheon|incheon airport|icn|arex)$/.test(phrase) ||
    (airport && /\b(seoul|hotel|train|bus|arex|taxi)\b/.test(phrase))
  ) {
    return 'airport-limousine-bus-vs-arex-express-train';
  }
}

const namedTravelSearches = [
  [
    /\bgwangmyeong\b.*\b(?:incheon|airport|6770)\b/,
    ['gwangmyeong-station-to-incheon-airport-bus-6770', 'incheon-terminal-flight-check'],
  ],
  [
    /\b(?:osong.*(?:gongju|buyeo|c tour)|c tour.*(?:gongju|buyeo))\b/,
    ['osong-station-to-gongju-and-buyeo-c-tour-bus'],
  ],
  [
    /\bcentral city\b.*\bjeonju\b/,
    ['seoul-central-city-to-jeonju-express-bus', 'jeonju-station-to-hanok-village'],
  ],
  [
    /\bseoul museum of history\b/,
    ['seoul-museum-of-history-city-model-visit', 'gyeonghuigung-palace-from-seodaemun'],
  ],
  [
    /\bgyeongju national museum\b/,
    [
      'gyeongju-national-museum-silla-and-wolji-galleries',
      'gyeongju-donggung-wolji-woljeonggyo-evening-walk',
    ],
  ],
  [/\bgwanggyo lake\b/, ['suwon-gwanggyo-lake-park-short-walk']],
  [/\bbomun lake\b/, ['gyeongju-bomun-lake-walk-short-or-loop']],
  [
    /\bsorae\b.*\bwetlands?\b/,
    ['sorae-wetland-ecology-park-winter-walk', 'songdo-central-park-visit-plan'],
  ],
  [
    /\bjongmyo\b.*\b(?:shrine|guided|gate|admission|tour)\b/,
    ['jongmyo-shrine-guided-entry-and-north-gate', 'changgyeonggung-ordinary-evening-visit'],
  ],
  [
    /\bgimpo\b.*\baviation museum\b/,
    ['gimpo-domestic-terminal-to-national-aviation-museum', 'seoul-botanic-park-winter-family'],
  ],
  [
    /\b(?:u square|usquare)\b.*\b(?:culture center|acc)\b/,
    [
      'gwangju-u-square-bus-terminal-to-asia-culture-center',
      'gwangju-songjeong-station-to-asia-culture-center',
    ],
  ],
  [/\b(?:sasang|seobu)\b.*\b(?:gimhae|airport)\b/, ['busan-seobu-bus-terminal-to-gimhae-airport']],
  [/\bkspo dome\b/, ['kspo-dome-olympic-park-station-concert-route']],
] as const;

function focusedGuides(phrase: string) {
  const namedTravelSearch = namedTravelSearches.find(([pattern]) => pattern.test(phrase));
  if (namedTravelSearch) return namedTravelSearch[1];

  if (
    /\bwolyeonggyo\b/.test(phrase) ||
    (/\b(?:woryeonggyo|moonlight bridge)\b/.test(phrase) && /\bandong\b/.test(phrase))
  ) {
    return ['andong-wolyeonggyo-evening-walk', 'andong-station-and-bus-terminal-to-downtown'];
  }
  if (/\bmokpo\b/.test(phrase) && /\bcable car\b/.test(phrase)) {
    return [
      'mokpo-marine-cable-car-boarding-without-a-car',
      'mokpo-modern-history-museum-harbor-weather-plan',
    ];
  }
  if (/\bsokcho\b/.test(phrase) && /\bbus terminals?\b/.test(phrase)) {
    return ['sokcho-intercity-vs-express-bus-terminal', 'sokcho-market-gaetbae-abai-village-walk'];
  }
  if (/\btongin\b/.test(phrase) && /\b(?:lunch|lunchbox|coins?|cafe)\b/.test(phrase)) {
    return ['gyeongbokgung-to-tongin-market-lunch'];
  }
  if (/\bchanggyeonggung\b/.test(phrase) && /\b(?:night|evening|after dark)\b/.test(phrase)) {
    return ['changgyeonggung-ordinary-evening-visit', 'palace-starlight-night-tours-2026'];
  }
  if (/\bmyeongdong\b/.test(phrase) && /\b(?:prayer|halal|iftar)\b/.test(phrase)) {
    return ['myeongdong-prayer-and-evening-meal-plan'];
  }
  if (
    /\bbusan\b/.test(phrase) &&
    /\b(?:nampo|jagalchi|biff square)\b/.test(phrase) &&
    /\b(?:halal|muslim)\b/.test(phrase)
  ) {
    return ['busan-station-to-nampo-muslim-friendly-dining'];
  }
  if (/\binspire arena\b/.test(phrase) && /\b(?:shuttle|airport|return)\b/.test(phrase)) {
    return ['inspire-arena-event-shuttle-and-airport-return'];
  }
  if (/\bdaejeon station\b/.test(phrase) && /\b(?:metro|subway|line 1|line one)\b/.test(phrase)) {
    return [
      'daejeon-station-ktx-to-metro-line-one',
      'daejeon-station-to-jungang-market-short-visit',
    ];
  }
  if (/\b(?:namchuncheon|chuncheon national)\b/.test(phrase) && /\bmuseum\b/.test(phrase)) {
    return ['namchuncheon-to-chuncheon-national-museum'];
  }
  if (
    /\bsuncheon\b/.test(phrase) &&
    /\bnational garden\b/.test(phrase) &&
    /\b(?:station|bus|east gate)\b/.test(phrase)
  ) {
    return ['suncheon-station-to-national-garden-east-gate'];
  }
  if (/\btaejongdae\b/.test(phrase) && /\b(?:bus|busan station|transport)\b/.test(phrase)) {
    return ['busan-station-to-taejongdae-by-city-bus'];
  }
  if (
    /\bsongdo\b/.test(phrase) &&
    /\b(?:incheon airport|incheon international airport|icn)\b/.test(phrase)
  ) {
    return ['incheon-airport-to-songdo-hotels'];
  }
  if (
    /\b(?:jeju (?:international )?airport|cju)\b/.test(phrase) &&
    /\b(?:bus|buses|limousine|taxi|transfer|hotel|jungmun|seogwipo|jeju city)\b/.test(phrase)
  ) {
    return ['jeju-airport-to-jeju-city-and-seogwipo'];
  }
  if (
    /\b(?:seoul (?:to|from) busan|busan (?:to|from) seoul)\b/.test(phrase) &&
    !/\b(?:by car|car rental|drive|driving|flight|fly|plane|road trip)\b/.test(phrase)
  ) {
    const rail = 'ktx-vs-srt-high-speed-train-comparison-and-booking';
    const bus = 'intercity-bus-travel-booking-apps-and-routes';
    const itinerary = 'seoul-to-busan-weekend-planner-train-neighborhood-base-and-route-choices';
    if (/\b(?:bus|coach)\b/.test(phrase)) return [bus, itinerary];
    if (/\b(?:ktx|srt|rail|trains?)\b/.test(phrase)) return [rail, itinerary];
    if (/\b(?:weekend|itinerary|two days|2 days)\b/.test(phrase)) return [itinerary, rail, bus];
    return [rail, bus, itinerary];
  }
  if (
    /\b(?:wheelchairs?|step free|barrier free|accessible|accessibility)\b/.test(phrase) &&
    /\b(?:palaces?|gyeongbokgung|changdeokgung)\b/.test(phrase) &&
    !/\b(?:deoksugung|changgyeonggung|gyeonghuigung)\b/.test(phrase)
  ) {
    return [
      'accessible-seoul-best-routes-for-wheelchair-and-limited-mobility-2026',
      'korean-palaces-guide-gyeongbokgung-to-changdeokgung-2026',
    ];
  }
  return [];
}

function wordMatch(field: Set<string>, term: string) {
  if (field.has(term)) return true;
  // Retain partial-word lookup for longer inputs, without matching inside words.
  if (term.length >= 4) {
    for (const word of field) {
      if (word.startsWith(term)) return true;
    }
  }
  return false;
}

export function findGuideMatches(
  index: IndexedGuide[],
  query: string,
  terms = guideQueryTerms(query),
) {
  if (!terms.length) return [];
  const phrase = words(query).join(' ');
  const translatedTerms = terms.map(normalizeSearch);
  const fullQuery = normalizeSearch(query.trim());
  const exact = index.filter(
    ({ sourceTitle, translation }) => sourceTitle === fullQuery || translation?.title === fullQuery,
  );
  if (exact.length) return exact.map(({ guide }) => guide);
  // For known travel tasks, give a short reviewed list instead of unrelated city-name matches.
  const focused = focusedGuides(phrase).flatMap((slug) => {
    const match = index.find(({ guide }) => guide.reviewed && guide.slug === slug);
    return match ? [match.guide] : [];
  });
  if (focused.length) return focused;

  const preferred = preferredGuide(phrase);
  return index
    .map((entry) => {
      let score = entry.translation?.title.includes(fullQuery) ? 10 : 0;
      let matched = 0;
      let summaryMatch = false;
      for (const [i, term] of terms.entries()) {
        if (wordMatch(entry.title, term) || entry.translation?.title.includes(translatedTerms[i])) {
          score += 8;
          summaryMatch = true;
        } else if (
          wordMatch(entry.excerpt, term) ||
          entry.translation?.excerpt.includes(translatedTerms[i])
        ) {
          score += 3;
          summaryMatch = true;
        } else if (wordMatch(entry.body, term)) {
          score += 1;
        } else {
          continue;
        }
        matched++;
      }
      // Favor a result that ties the full query to a visible topic, rather than
      // one matching a single word such as a city name in its title.
      if (terms.length > 1 && matched === terms.length && summaryMatch) score += 6;
      return {
        guide: entry.guide,
        preferred: entry.guide.reviewed && entry.guide.slug === preferred,
        translated: Boolean(entry.translation),
        score,
      };
    })
    .filter((entry) => entry.preferred || entry.score > 0)
    .sort(
      (a, b) =>
        Number(Boolean(b.preferred)) - Number(Boolean(a.preferred)) ||
        b.score + (b.guide.reviewed ? 5 : 0) - (a.score + (a.guide.reviewed ? 5 : 0)) ||
        Number(b.translated) - Number(a.translated),
    )
    .slice(0, 8)
    .map((entry) => entry.guide);
}
