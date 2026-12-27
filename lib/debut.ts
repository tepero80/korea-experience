export const questions = [
  {
    prompt: 'The lights go out. What opens the show?',
    options: [
      'A single high note',
      'A floor-shaking stomp',
      'A whispered countdown',
      'The crowd chanting',
    ],
  },
  {
    prompt: 'Where do you shoot the music video?',
    options: [
      'A rooftop under the moon',
      'A neon car wash',
      'A peach soda factory',
      'A roller rink at midnight',
    ],
  },
  {
    prompt: 'One more rehearsal. What do you fix?',
    options: [
      'The last harmony',
      'The turn into the chorus',
      'The flow of the verse',
      'The group formation',
    ],
  },
  {
    prompt: 'Pick one detail for your close-up.',
    options: ['A silver ear cuff', 'A studded jacket', 'A jelly heart charm', 'Tinted shades'],
  },
  {
    prompt: 'It’s the encore. What’s your move?',
    options: [
      'Sing without the backing track',
      'Freestyle down the runway',
      'Make up a verse on the spot',
      'Pull everyone in for a bow',
    ],
  },
];

// These IDs are printed on shared cards. Keep existing rows and positions stable.
const catalog = [
  {
    group: 'LUNALOOP',
    concept: 'Moonlit pop',
    stars: [
      ['a', 'NUVAE', '뉴베이'],
      ['b', 'ORIBIT', '오리빗'],
      ['c', 'ECLIN', '이클린'],
      ['d', 'SOLUNE', '솔룬'],
    ],
  },
  {
    group: 'VOLTRUSH',
    concept: 'Neon punk',
    stars: [
      ['e', 'VOXELLE', '복셀'],
      ['f', 'ZYNKO', '진코'],
      ['g', 'RYVEX', '라이벡스'],
      ['h', 'KIVOLT', '키볼트'],
    ],
  },
  {
    group: 'POPDOT',
    concept: 'Candy disco',
    stars: [
      ['i', 'MIROO', '미루'],
      ['j', 'PIPPIE', '피피'],
      ['k', 'LULIP', '루립'],
      ['l', 'BOMMI', '봄미'],
    ],
  },
  {
    group: 'AFTERTAPE',
    concept: 'Retro soul',
    stars: [
      ['m', 'VELUNE', '벨룬'],
      ['n', 'ROVIE', '로비'],
      ['o', 'MOZY', '모지'],
      ['p', 'VINNO', '빈노'],
    ],
  },
] as const;

const roles = ['Main vocal', 'Main dancer', 'Rapper', 'Leader'];
export const groupSize = roles.length;

const profiles = catalog.flatMap(({ group, concept, stars }) =>
  stars.map(([id, name, hangul], position) => ({
    id,
    name,
    hangul,
    role: roles[position],
    concept,
    group,
  })),
);
export type Member = (typeof profiles)[number];

export function readCrew(hash: string): Member[] {
  if (!/^#crew=[a-p]{1,4}$/.test(hash)) return [];
  const crew: Member[] = [];
  for (const id of hash.slice('#crew='.length)) {
    const profile = profiles.find((star) => star.id === id)!;
    if (crew.some((member) => member.role === profile.role)) return [];
    crew.push({ ...profile, group: crew[0]?.group ?? profile.group });
  }
  return crew;
}

export function crewFragment(crew: Member[]) {
  return '#crew=' + crew.map((member) => member.id).join('');
}

export function castMember(answers: number[], crew: Member[]): Member {
  const [opening, set, rehearsal, detail, encore] = answers;
  const position = opening === rehearsal ? opening : encore;
  const styleBySetAndDetail = [
    [0, 1, 0, 3],
    [1, 1, 2, 3],
    [0, 2, 2, 2],
    [3, 1, 2, 3],
  ];
  const style = styleBySetAndDetail[set][detail];
  for (let offset = 0; offset < groupSize; offset++) {
    const star = profiles[style * groupSize + ((position + offset) % groupSize)];
    if (!crew.some((member) => member.role === star.role)) {
      return { ...star, group: crew[0]?.group ?? star.group };
    }
  }
  throw new Error('Lineup complete');
}
