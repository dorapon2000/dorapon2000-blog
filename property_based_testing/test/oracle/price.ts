// テストオラクル。src と同じ仕様を別の書き方で実装したもの（前回の記事の mutation_testing/src/fixed/price.ts と同じ）
export type Rank = 'none' | 'silver' | 'gold';

export type Item = {
  price: number;
  quantity: number;
};

const MEMBER_DISCOUNT_THRESHOLD = 3000;
const FREE_SHIPPING_THRESHOLD = 5000;
const SHIPPING_FEE = 500;

// 税込みの支払額を返す
export function calcTotal(items: Item[], rank: Rank): number {
  let subtotal = 0;
  for (const item of items) {
    if (item.quantity < 1) {
      throw new Error('数量は 1 以上にしてください');
    }
    subtotal += item.price * item.quantity;
  }

  let discount = 0;
  if (subtotal >= MEMBER_DISCOUNT_THRESHOLD) {
    if (rank === 'gold') {
      discount = Math.floor((subtotal * 10) / 100);
    } else if (rank === 'silver') {
      discount = Math.floor((subtotal * 5) / 100);
    }
  }
  const discounted = subtotal - discount;

  const shipping = discounted >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  // 浮動小数点の誤差を避けるため、1.1 を掛けずに整数で計算する
  return Math.floor(((discounted + shipping) * 110) / 100);
}
