import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { calcTotal } from '@/price';
import { cartArb, rankArb } from '../arbitraries';
import { calcTotal as oracleCalcTotal } from '../oracle/price';

describe('calcTotal の性質', () => {
  it('① 並び順を変えても支払額は同じ', () => {
    fc.assert(
      fc.property(cartArb, rankArb, (items, rank) => {
        expect(calcTotal([...items].reverse(), rank)).toBe(calcTotal(items, rank));
      }),
    );
  });

  it('② まとめて入れても、複数回に分けて入れても同じ', () => {
    fc.assert(
      fc.property(cartArb, rankArb, (items, rank) => {
        const split = items.flatMap(({ price, quantity }) =>
          Array.from({ length: quantity }, () => ({ price, quantity: 1 })),
        );
        expect(calcTotal(split, rank)).toBe(calcTotal(items, rank));
      }),
    );
  });

  it('③ テストオラクルと一致する', () => {
    fc.assert(
      fc.property(cartArb, rankArb, (items, rank) => {
        expect(calcTotal(items, rank)).toBe(oracleCalcTotal(items, rank));
      }),
    );
  });
});
