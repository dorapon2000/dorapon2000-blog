import { describe, expect, it } from 'vitest';
import { calcTotal } from '@/price';

describe('calcTotal', () => {
  describe('送料', () => {
    it('割引後が 5,000 円未満なら送料がかかる', () => {
      expect(calcTotal([{ price: 1000, quantity: 1 }], 'none')).toBe(1650);
    });

    it('割引後が 5,000 円以上なら送料は無料', () => {
      expect(calcTotal([{ price: 3000, quantity: 2 }], 'none')).toBe(6600);
    });

    // <-- 追加
    it('割引後が 5,000 円ちょうどから送料が無料になる', () => {
      expect(calcTotal([{ price: 4999, quantity: 1 }], 'none')).toBe(6048);
      expect(calcTotal([{ price: 5000, quantity: 1 }], 'none')).toBe(5500);
    });
  });

  describe('会員の割引', () => {
    it('gold 会員は割引される', () => {
      expect(calcTotal([{ price: 3000, quantity: 2 }], 'gold')).toBe(5940); // <-- 金額で比べる
    });

    it('silver 会員は割引される', () => {
      expect(calcTotal([{ price: 3000, quantity: 2 }], 'silver')).toBe(6270); // <-- 金額で比べる
    });

    // <-- 追加
    it.each([
      { rank: 'none', price: 2999, expected: 3848 },
      { rank: 'none', price: 3000, expected: 3850 },
      { rank: 'silver', price: 2999, expected: 3848 },
      { rank: 'silver', price: 3000, expected: 3685 },
      { rank: 'gold', price: 2999, expected: 3848 },
      { rank: 'gold', price: 3000, expected: 3520 },
    ] as const)('小計が 3,000 円ちょうどから割引が付く（$rank、$price 円）', ({ rank, price, expected }) => {
      expect(calcTotal([{ price, quantity: 1 }], rank)).toBe(expected);
    });
  });

  describe('数量', () => {
    it('数量が 0 なら例外を投げる', () => {
      expect(() => calcTotal([{ price: 1000, quantity: 0 }], 'none')).toThrow(
        '数量は 1 以上にしてください', // <-- メッセージも比べる
      );
    });
  });
});
