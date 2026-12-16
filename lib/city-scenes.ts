import { destinationGuidePhoto, getDestinations } from './destinations';
import { postcardPhoto, type DisplayPhoto } from './postcards';

type Scene = readonly [
  photoId: string,
  title: string,
  note: string,
  guideSlug?: string,
  focus?: string,
];

// A scene can show a different view from its guide's cover. Otherwise follow the reviewed cover.
const selections: Readonly<Record<string, readonly Scene[]>> = {
  busan: [
    [
      'busan-dadaepo-beach-sunset',
      'Dadaepo Beach',
      'Take the metro to the sand flats for sunset.',
      'dadaepo-beach-from-busan-metro',
      '57% 50%',
    ],
    [
      'busan-haedong-yonggungsa-coast',
      'Haedong Yonggungsa',
      'Follow the path down to a temple on the rocks.',
      'osiria-to-haedong-yonggungsa-temple',
      '67% 52%',
    ],
    [
      'busan-haeundae-sky-capsule',
      'Haeundae Sky Capsule',
      'Choose between the little cabins and the beach train.',
      'haeundae-sky-capsule-vs-beach-train',
      '43% 55%',
    ],
  ],
  seoul: [
    [
      'bukchon-evening',
      'Bukchon Hanok Village',
      'Walk the residential lanes by day, then head for the palace.',
      'seoul-3-day-itinerary-perfect-first-time-visitor-guide-2026',
      '54% 50%',
    ],
    [
      'exp-c-hanbok-palace-pond',
      'Gyeongbokgung Palace',
      'Choose a hanbok and check the rental terms before your visit.',
      'hanbok-rental-complete-guide-styles-and-pricing',
      '68% 53%',
    ],
    [
      'market-food',
      'Gwangjang Market',
      'Find the food alley and order a hot mung bean pancake.',
      'gwangjang-market-complete-food-guide',
      '54% 50%',
    ],
  ],
  gyeongju: [
    [
      'gyeongju-donggung-wolji-twilight',
      'Wolji Pond',
      'See the pavilions light up before crossing Woljeonggyo Bridge.',
      'gyeongju-donggung-wolji-woljeonggyo-evening-walk',
    ],
    [
      'gyeongju-bulguksa-temple',
      'Bulguksa Temple',
      'Pair a temple courtyard with a trip up to Seokguram.',
      'gyeongju-bulguksa-seokguram-without-a-car',
      '70% 50%',
    ],
    [
      'gyeongju-museum-silla-history-gallery-exterior',
      'Gyeongju National Museum',
      'Explore the Silla galleries and artifacts from Wolji Pond.',
      'gyeongju-national-museum-silla-and-wolji-galleries',
      '52% 50%',
    ],
  ],
  jeonju: [
    [
      'jeonju-hanok-rooftops-overview',
      'Hanok Village',
      'Climb to Omokdae for a view over the tiled roofs.',
      'jeonju-gyeonggijeon-omokdae-walking-route',
      '55% 50%',
    ],
    [
      'jeonju-nambu-pisundae-jjw-2024',
      'Nambu Market',
      'Take a seat for a bowl of soup and a plate of pisundae.',
      'jeonju-nambu-market-eating-plan',
    ],
    [
      'jeonju-gyeonggijeon-courtyard',
      'Gyeonggijeon Shrine',
      'Start at the shrine before winding through the village.',
      'jeonju-gyeonggijeon-omokdae-walking-route',
    ],
  ],
  jeju: [
    [
      'jeju-seongsan-town-from-ilchulbong-blue-hour-2024',
      'Seongsan Ilchulbong',
      'Look out over the harbor from Jeju’s eastern shore.',
      'seongsan-ilchulbong-by-bus-from-jeju-city',
      '58% 50%',
    ],
    [
      'archive-jeju-hamdeok-coastal-view-2026',
      'Hamdeok Beach',
      'Catch the bus from the airport to the turquoise shallows.',
      'jeju-airport-to-hamdeok-beach-by-bus',
      '58% 50%',
    ],
    [
      'archive-jeju-black-pork-charcoal-2015',
      'Jeju black pork',
      'Find a charcoal grill and check how the menu counts portions.',
      'jeju-black-pork-where-to-eat-on-the-island',
      '46% 50%',
    ],
  ],
  sokcho: [
    [
      'archive-seoraksan-rocky-valley-autumn-2015',
      'Seoraksan National Park',
      'Check the cable car before heading into the mountains.',
      'seoraksan-cable-car-flexible-sokcho-day',
      '48% 50%',
    ],
    [
      'sokcho-gaetbae-boat-and-harbor-2022',
      'Gaetbae Ferry',
      'Cross the channel between downtown and Abai Village.',
      'sokcho-market-gaetbae-abai-village-walk',
      '54% 55%',
    ],
    [
      'archive-sokcho-daepo-stuffed-squid-2008',
      'Daepo Port',
      'Look for whole squid filled with a savory stuffing.',
      'sokcho-squid-and-abai-sundae',
    ],
  ],
  suwon: [
    [
      'suwon-daytrip-janganmun-gate',
      'Janganmun Gate',
      'Pick a short stretch of the fortress wall and a palace stop.',
    ],
    [
      'gwanggyo-lake-waterfront-landing',
      'Gwanggyo Lake Park',
      'Take the short walk around Woncheon Lake.',
    ],
    [
      'suwon-nammun-market-fish-cake-skewers',
      'Nammun Market',
      'Stop for a hot fish cake on your way through the market.',
    ],
  ],
  incheon: [
    [
      'songdo-central-park-visit',
      'Songdo Central Park',
      'Follow the canal or make time for a boat ride.',
    ],
    [
      'incheon-open-port-chinatown',
      'The Open Port',
      'Walk between Chinatown and the streets of the old port.',
    ],
    ['incheon-maglev-guideway-2016', 'Airport Maglev', 'Find the boarding point at Terminal 1.'],
  ],
  daegu: [
    [
      'food-seomun-daytime-photo',
      'Seomun Market',
      'Choose a daytime food stall and a dish to order.',
    ],
    [
      'culture-daegu-modern-history-museum-photo',
      'Modern History Museum',
      'Step inside for a short look at Daegu’s history.',
    ],
    [
      'dongdaegu-station-central-transfer',
      'Dongdaegu Station',
      'Pick a metro stop for your first walk downtown.',
    ],
  ],
  iksan: [
    [
      'iksan-mireuksaji-pagoda-2025',
      'Mireuksa Temple Site',
      'Start at the stone pagoda or in the museum galleries.',
    ],
    [
      'iksan-wanggung-ri-archaeological-grounds-2019',
      'Wanggung-ri',
      'Trace the outlines of a Baekje palace.',
    ],
    [
      'iksan-rail-station-exterior-2014',
      'Iksan Station',
      'Work out whether you have time for one historic site or two.',
    ],
  ],
  chuncheon: [
    [
      'chuncheon-samaksan-cable-car-ride',
      'Samaksan Lake Cable Car',
      'Plan the ride over the water and the trip back.',
    ],
    [
      'chuncheon-soyanggang-skywalk-deck',
      'Soyanggang Skywalk',
      'Follow the river to a glass walkway.',
    ],
    [
      'transport-chuncheon-station-photo',
      'Chuncheon Station',
      'Compare two rail routes from Seoul.',
    ],
  ],
  gangneung: [
    [
      'gangneung-gyeongpo-beach-shore',
      'Gyeongpo Beach',
      'Pair the beach with a walk beside the lake.',
    ],
    [
      'gangneung-ojukheon-house',
      'Ojukheon',
      'Visit the historic house before lunch at Jungang Market.',
    ],
    [
      'transport-gangneung-station-anmok-photo',
      'Anmok Beach',
      'Find a way from the station to Coffee Street.',
    ],
  ],
  andong: [
    [
      'andong-wolyeonggyo-river-daylight',
      'Wolyeonggyo Bridge',
      'Plan an evening walk along the river.',
    ],
    [
      'andong-hahoe-village-roofs',
      'Hahoe Village',
      'Choose a village visit or a trip to a Confucian academy.',
    ],
    [
      'andong-new-rail-station',
      'Andong Station',
      'Find the transfer into town after your train arrives.',
    ],
  ],
  daejeon: [
    [
      'daejeon-yuseong-footbath-outdoor',
      'Yuseong Footbath',
      'Slow down with a foot soak or explore the Currency Museum.',
    ],
    [
      'places-daejeon-science-museum-photo',
      'National Science Museum',
      'Plan a rainy afternoon around the exhibits.',
    ],
    [
      'daejeon-jungang-market-lane',
      'Jungang Market',
      'Find time for a market stop between trains.',
    ],
  ],
  gwangju: [
    [
      'culture-gwangju-national-museum-photo',
      'Gwangju National Museum',
      'Choose a family visit that fits the gallery schedule.',
    ],
    [
      'gwangju-may-18-national-cemetery-flowers-2025',
      'May 18 National Cemetery',
      'Plan a respectful visit by bus.',
    ],
    [
      'gwangju-songjeong-rail-station-arrival',
      'Gwangju-Songjeong Station',
      'Take the subway into the city for the Asia Culture Center.',
    ],
  ],
  mokpo: [
    [
      'mokpo-marine-cable-car-cabins',
      'Marine Cable Car',
      'Decide where to board for a view over the harbor.',
    ],
    [
      'mokpo-modern-history-museum-hall-one',
      'Modern History Museum',
      'Connect both halls on a rainy day.',
    ],
    [
      'mokpo-harbor-passenger-ferry-jeollanam-do',
      'Mokpo Harbor',
      'Match your ferry ticket to the right terminal.',
    ],
  ],
  suncheon: [
    [
      'suncheon-wetland-boardwalk',
      'Suncheon Bay Wetland',
      'Walk through the reeds or continue toward Yongsan Viewpoint.',
    ],
    [
      'suncheon-nagan-roofscape',
      'Naganeupseong',
      'Explore the thatched roofs inside the walled town.',
    ],
    [
      'suncheon-garden-lake-mounds',
      'Suncheon Bay National Garden',
      'Choose an entrance and a route through the gardens.',
    ],
  ],
  yeosu: [
    [
      'yeosu-maritime-cable-cars',
      'Maritime Cable Car',
      'Choose a boarding station for the ride over the water.',
    ],
    [
      'yeosu-odongdo-causeway',
      'Odongdo',
      'Start at Yeosu Expo Station for a walk along the coast.',
    ],
    [
      'yeosu-hyangiram-hall',
      'Hyangiram Hermitage',
      'Plan the trip out to the hillside temple without a car.',
    ],
  ],
  ulsan: [
    [
      'ulsan-daewangam-rock-footbridge',
      'Daewangam Park',
      'Follow the pines to sea rocks and a suspension bridge.',
    ],
    [
      'ulsan-taehwagang-bamboo-entrance',
      'Taehwagang National Garden',
      'Take a quiet walk under the bamboo.',
    ],
    [
      'ulsan-jangsaengpo-museum-entrance',
      'Jangsaengpo Whale Museum',
      'Learn about the city’s whaling history.',
    ],
  ],
  tongyeong: [
    [
      'tongyeong-gangguan-waterfront-boats-2009',
      'Gangguan Harbor',
      'Follow the waterfront toward the lanes of Dongpirang.',
    ],
    [
      'tongyeong-mireukdo-cable-car-2010',
      'Mireuksan Cable Car',
      'Check the mountain ride before you head uphill.',
    ],
    [
      'tongyeong-passenger-terminal-2018',
      'Tongyeong Ferry Terminal',
      'Choose a sailing to Bijindo and check the trip back.',
    ],
  ],
  geoje: [
    [
      'geoje-oedo-garden-paths-2006',
      'Oedo Botania',
      'Choose the right boat for the island garden.',
    ],
    [
      'geoje-pow-park-entrance-2010',
      'POW Camp Historic Park',
      'Visit a site that tells the story of wartime captivity.',
    ],
    [
      'geoje-gohyeon-terminal-facade-2010',
      'Gohyeon Terminal',
      'Plan the last leg from the bus terminal.',
    ],
  ],
  namhae: [
    [
      'namhae-daraengi-village-agricultural-terraces-2019',
      'Daraengi Village',
      'Choose a short walk above the terraced fields.',
    ],
    [
      'namhae-german-village-rooftops-2019',
      'German Village',
      'Walk between the red roofs and visit the exhibition hall.',
    ],
    [
      'namhae-sangju-silver-sand-beach-2019',
      'Sangju Silver Sand Beach',
      'Make time for a stroll along the shore.',
    ],
  ],
  pocheon: [
    [
      'pocheon-art-valley-cheonjuho',
      'Pocheon Art Valley',
      'Travel by bus to the lake in a former quarry.',
    ],
    [
      'pocheon-sanjeong-lake-winter',
      'Sanjeong Lake',
      'Plan a lakeside walk and the route back to Dobongsan.',
    ],
    [
      'pocheon-arboretum-woodland-path-2018',
      'Korea National Arboretum',
      'Check entry reservations before a woodland walk.',
    ],
  ],
  wonju: [
    [
      'wonju-gangwongamyeong-garden-2023',
      'Gangwongamyeong',
      'Explore the historic provincial offices and garden downtown.',
    ],
    [
      'wonju-history-museum-front-2023',
      'Wonju History Museum',
      'Head indoors for the story of the city.',
    ],
    [
      'wonju-station-platform-2021',
      'Wonju Station',
      'Choose your onward route from the railway station.',
    ],
  ],
};

export interface CitySlide {
  photo: DisplayPhoto;
  title: string;
  note: string;
  href: string;
  englishFallback?: boolean;
}

export function cityScenes(city: ReturnType<typeof getDestinations>[number]): CitySlide[] {
  const selected = selections[city.id];
  if (!selected) {
    const photo = postcardPhoto(city.coverMediaId);
    return [{ photo, title: city.name, note: city.intro, href: '#plan-your-visit' }];
  }

  return selected.map(([id, title, note, slug, focus]) => {
    const guide = city.posts.find((p) =>
      slug ? p.slug === slug : destinationGuidePhoto(p)?.id === id,
    );
    if (!guide) throw Error('Check regional guide for ' + id);
    const photo = postcardPhoto(id);
    if (focus) photo.focal = focus;
    return { photo, title, note, href: '/blog/' + guide.slug };
  });
}
