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
    expect(calcTotal([{ price: 3000, quantity: 2 }], 'gold')).toBe(5940); // <-- 金額で比べる
  });

  it('silver 会員は割引される', () => {
    expect(calcTotal([{ price: 3000, quantity: 2 }], 'silver')).toBe(6270); // <-- 金額で比べる
  });

  it('数量が 0 なら例外を投げる', () => {
    expect(() => calcTotal([{ price: 1000, quantity: 0 }], 'none')).toThrow(
      '数量は 1 以上にしてください', // <-- メッセージも比べる
    );
  });

  // ここから追加
  it('割引後が 5,000 円ちょうどなら送料は無料', () => {
    expect(calcTotal([{ price: 4999, quantity: 1 }], 'none')).toBe(6048);
    expect(calcTotal([{ price: 5000, quantity: 1 }], 'none')).toBe(5500);
  });

  it('小計が 3,000 円ちょうどから会員の割引が付く', () => {
    expect(calcTotal([{ price: 2999, quantity: 1 }], 'gold')).toBe(3848);
    expect(calcTotal([{ price: 3000, quantity: 1 }], 'gold')).toBe(3520);
  });
});
