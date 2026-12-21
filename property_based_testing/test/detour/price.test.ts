import fc from 'fast-check';
import { expect, it } from 'vitest';
import { calcTotal } from '@/price';
import { cartArb, itemArb, rankArb } from '../arbitraries';

// 仕様の上では成り立たない、間違えた性質
it('商品を足しても支払額は下がらない', () => {
  fc.assert(
    fc.property(cartArb, itemArb, rankArb, (items, added, rank) => {
      expect(calcTotal([...items, added], rank)).toBeGreaterThanOrEqual(calcTotal(items, rank));
    }),
  );
});
