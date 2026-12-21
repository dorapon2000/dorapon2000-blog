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
  const rate = rank === 'gold' ? 10 : rank === 'silver' ? 5 : 0;

  let subtotal = 0;
  let discount = 0;
  for (const item of items) {
    if (item.quantity < 1) {
      throw new Error('数量は 1 以上にしてください');
    }
    const line = item.price * item.quantity;
    subtotal += line;
    if (subtotal >= MEMBER_DISCOUNT_THRESHOLD) {
      discount += Math.floor((line * rate) / 100);
    }
  }
  const discounted = subtotal - discount;

  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

  // 浮動小数点の誤差を避けるため、1.1 を掛けずに整数で計算する
  return Math.floor(((discounted + shipping) * 110) / 100);
}
