import fc from 'fast-check';
import { it } from 'vitest';
import { calcTotal } from '@/price';
import { rankArb } from '../arbitraries';
import { calcTotal as oracleCalcTotal } from '../oracle/price';

// seed を 1〜1,000 に変えて「③ テストオラクルと一致する」を走らせ、落ちた回数を数える
const SEEDS = 1000;

const priceArb = fc.integer({ min: 1, max: 10000 });
// 仕様の境界の金額を、ふつうの単価と半々で混ぜる
const boundaryPriceArb = fc.oneof(priceArb, fc.constantFrom(2999, 3000, 4999, 5000));

function cartArbOf(price: fc.Arbitrary<number>) {
  return fc.array(fc.record({ price, quantity: fc.integer({ min: 1, max: 5 }) }), { maxLength: 5 });
}

// 小計が境界の近く（3,000 円と 5,000 円の前後 100 円）になる 1 行のカートを、ふつうのカートと半々で混ぜる
const nearBoundaryCartArb = fc.oneof(
  cartArbOf(priceArb),
  fc.oneof(fc.integer({ min: 2900, max: 3100 }), fc.integer({ min: 4900, max: 5100 })).map((price) => [{ price, quantity: 1 }]),
);

function countFailures(cart: fc.Arbitrary<{ price: number; quantity: number }[]>, numRuns: number) {
  const property = fc.property(cart, rankArb, (items, rank) => {
    return calcTotal(items, rank) === oracleCalcTotal(items, rank);
  });
  let failed = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    if (fc.check(property, { seed, numRuns }).failed) {
      failed++;
    }
  }
  return failed;
}

it('落ちた回数', { timeout: 600_000 }, () => {
  console.table([
    { 生成: 'ふつう', 試行回数: 100, 落ちた回数: countFailures(cartArbOf(priceArb), 100) },
    { 生成: 'ふつう', 試行回数: 1000, 落ちた回数: countFailures(cartArbOf(priceArb), 1000) },
    { 生成: '単価に境界の金額を混ぜる', 試行回数: 100, 落ちた回数: countFailures(cartArbOf(boundaryPriceArb), 100) },
    { 生成: '小計が境界の近くのカートを混ぜる', 試行回数: 100, 落ちた回数: countFailures(nearBoundaryCartArb, 100) },
  ]);
});
