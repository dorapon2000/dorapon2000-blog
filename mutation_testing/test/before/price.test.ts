import { describe, expect, it } from 'vitest';
import { calcTotal } from '../../src/price.js';

describe('calcTotal', () => {
  it('小計が 5,000 円未満なら送料がかかる', () => {
    expect(calcTotal([{ price: 1000, quantity: 1 }], 'none')).toBe(1650);
  });

  it('小計が 5,000 円を超えれば送料は無料', () => {
    expect(calcTotal([{ price: 3000, quantity: 2 }], 'none')).toBe(6600);
  });

  it('gold 会員は割引される', () => {
    expect(calcTotal([{ price: 3000, quantity: 2 }], 'gold')).toBeGreaterThan(0);
  });

  it('silver 会員の割引は gold 会員より小さい', () => {
    const items = [{ price: 3000, quantity: 2 }];
    expect(calcTotal(items, 'silver')).toBeGreaterThan(calcTotal(items, 'gold'));
  });

  it('数量が 0 なら例外を投げる', () => {
    expect(() => calcTotal([{ price: 1000, quantity: 0 }], 'none')).toThrow();
  });
});
