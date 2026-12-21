import fc from 'fast-check';
import type { Item, Rank } from '@/price';

export const itemArb: fc.Arbitrary<Item> = fc.record({
  price: fc.integer({ min: 1, max: 10000 }),
  quantity: fc.integer({ min: 1, max: 5 }),
});

export const cartArb = fc.array(itemArb, { maxLength: 5 });

export const rankArb = fc.constantFrom<Rank>('none', 'silver', 'gold');
