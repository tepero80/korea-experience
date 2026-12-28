import { stage } from './content/stage';
import { drama } from './content/drama';
import { name } from './content/name';
import { food } from './content/food';
import { friends } from './content/friends';
import { travel } from './content/travel';
import { hangul } from './content/hangul';
import { life } from './content/life';
import { style } from './content/style';
import { games } from './content/games';

import { tracks as categories } from './campaign';
export { categories };

export type Category = (typeof categories)[number];

export type Challenge = {
  id: string;
  category: Category;
  title: string;
  prompt: string;
  choices: [string, string, string];
  results: [string, string, string];
  note: string;
  correct?: number;
};

const sections = { stage, drama, name, food, friends, travel, hangul, life, style, games };
export const challenges: Challenge[] = categories.flatMap((category) =>
  sections[category].map((card) => ({ ...card, category })),
);
