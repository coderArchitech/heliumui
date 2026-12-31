// Made-up data for the examples. Seeded, so every load and every screenshot is the same.
import { seeded } from './setup.ts';

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  /** The price before the sale, when on sale. */
  was?: number;
  rating: number;
  reviews: number;
  stock: number;
  added: string;
}

export const categories = ['Desks', 'Chairs', 'Lighting', 'Storage', 'Accessories'] as const;

const names: Record<(typeof categories)[number], string[]> = {
  Desks: [
    'Standing desk',
    'Oak writing desk',
    'Corner desk',
    'Folding desk',
    'Studio table',
    'Compact desk',
    'Walnut desk',
  ],
  Chairs: [
    'Task chair',
    'Mesh chair',
    'Lounge chair',
    'Stool',
    'Kneeling chair',
    'Drafting chair',
    'Guest chair',
    'Bench',
  ],
  Lighting: [
    'Desk lamp',
    'Floor lamp',
    'Light bar',
    'Clip lamp',
    'Pendant',
    'Wall light',
    'Lamp shade',
  ],
  Storage: [
    'Drawer unit',
    'Bookshelf',
    'Filing cabinet',
    'Wall shelf',
    'Storage box',
    'Cart',
    'Locker',
  ],
  Accessories: [
    'Monitor arm',
    'Cable tray',
    'Desk mat',
    'Footrest',
    'Laptop stand',
    'Planter',
    'Whiteboard',
  ],
};

const random = seeded(7);
export const products: Product[] = categories.flatMap((category, c) =>
  names[category].map((name, i) => {
    const price =
      Math.round((20 + random() * (c === 0 ? 900 : c === 1 ? 600 : 220)) / 5) * 5 - 0.01;
    const sale = random() < 0.25;
    return {
      id: `p${c}${i}`,
      name,
      category,
      price: sale ? Math.round(price * 0.8) - 0.01 : price,
      was: sale ? price : undefined,
      rating: Math.round((3.2 + random() * 1.8) * 10) / 10,
      reviews: Math.floor(random() * 900),
      stock: random() < 0.15 ? 0 : Math.floor(random() * 60),
      added: `2026-${String(1 + Math.floor(random() * 12)).padStart(2, '0')}-15`,
    };
  }),
);
