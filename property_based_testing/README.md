# Abstract

「カバレッジ 100%、ミューテーションスコア 100% でも、プロパティベーステストでバグを見つける」の検証コードです。

前回の記事（[mutation_testing](../mutation_testing)）の最後のコードを、割引の計算をループ 1 つにまとめるように書き直したところ、バグが 3 つ入った、という設定です。

| フォルダ | 中身 |
| --- | --- |
| `src/buggy` | バグが 3 つある `price.ts`（途中の小計で割引を判定する、割引を商品ごとに切り捨てる、送料を割引前の小計で判定する） |
| `src/step1` | `src/buggy` から、途中の小計で割引を判定するバグを直したもの |
| `src/step2` | `src/step1` から、割引を商品ごとに切り捨てるバグを直したもの |
| `src/fixed` | バグを全部直したもの |
| `test/after` | 前回の記事の最後のテスト（カバレッジとミューテーションスコアが 100%） |
| `test/final` | `test/after` に、プロパティベーステストの反例を元に 3 つのテストを足したもの |
| `test/property` | プロパティベーステスト（並び順、入れ方、テストオラクルとの一致） |
| `test/oracle` | テストオラクル。同じ仕様を別の書き方で実装したもの（前回の記事の最後のコード）。`test/property` の③で、答えを出すのに使う |
| `test/detour` | 仕様の上では成り立たない、間違えた性質 |
| `test/rate` | seed を 1〜1,000 に変えて、テストオラクルとの一致が落ちた回数を数える |

# Requirements

- Node 26.14.0（`.node-version`）

macOS 15.8.1 で確かめました。

# Setup

```sh
cd property_based_testing
npm install
```

# Usage

環境変数で、テストするコード、走らせるテスト、fast-check の設定を選びます。テストの `import '@/price'` が `SRC_DIR` の `price.ts` を指します。

| 環境変数 | 値 | 省略したとき |
| --- | --- | --- |
| `SRC_DIR` | `src/buggy`、`src/step1`、`src/step2`、`src/fixed` | `src/buggy` |
| `TEST_DIR` | `test/after`、`test/final`、`test/property`、`test/detour`、`test/rate` | vitest は `test/property`、Stryker は `test/after` |
| `FC_SEED` | fast-check の seed | 実行のたびに変わる |
| `FC_NUM_RUNS` | 1 つの性質を試す回数 | 100（fast-check の既定） |

Stryker は内部でローカルのポートを開きます。Claude Code のサンドボックスの中では `listen EPERM` で止まるので、サンドボックスの外で実行してください。

記事では次を実行しました。結果は `results/` にあります。

```sh
# 前回の最後のテストで、カバレッジとミューテーションスコアを測る
SRC_DIR=src/buggy TEST_DIR=test/after npx vitest run --coverage --no-color > results/coverage-buggy-after.txt
SRC_DIR=src/buggy TEST_DIR=test/after npx stryker run --reporters clear-text,html > results/stryker-buggy-after.txt

# プロパティベーステスト（10 万回）
FC_SEED=1 FC_NUM_RUNS=100000 SRC_DIR=src/buggy TEST_DIR=test/property npx vitest run --no-color > results/property-buggy.txt
FC_SEED=1 FC_NUM_RUNS=100000 SRC_DIR=src/step1 TEST_DIR=test/property npx vitest run --no-color > results/property-step1.txt
FC_SEED=1 FC_NUM_RUNS=100000 SRC_DIR=src/step2 TEST_DIR=test/property npx vitest run --no-color > results/property-step2.txt
FC_SEED=1 FC_NUM_RUNS=100000 SRC_DIR=src/fixed TEST_DIR=test/property npx vitest run --no-color > results/property-fixed.txt
# 反例から足した例示テスト
SRC_DIR=src/buggy TEST_DIR=test/final npx vitest run --no-color > results/test-buggy-final.txt
SRC_DIR=src/fixed TEST_DIR=test/final npx vitest run --no-color > results/test-fixed-final.txt
# 直したコードと反例を足したテストで、カバレッジとミューテーションスコアを測る
SRC_DIR=src/fixed TEST_DIR=test/final npx vitest run --coverage --no-color > results/coverage-fixed-final.txt
SRC_DIR=src/fixed TEST_DIR=test/final npx stryker run --reporters clear-text,html > results/stryker-fixed-final.txt

# 間違えた性質
FC_SEED=1 FC_NUM_RUNS=100000 SRC_DIR=src/fixed TEST_DIR=test/detour npx vitest run --no-color > results/detour-fixed.txt

# 試行回数が 100 回（既定）のとき
FC_SEED=1 SRC_DIR=src/step2 TEST_DIR=test/property npx vitest run --no-color > results/property-step2-100runs.txt
FC_SEED=1 SRC_DIR=src/fixed TEST_DIR=test/detour npx vitest run --no-color > results/detour-fixed-100runs.txt
SRC_DIR=src/step2 TEST_DIR=test/rate npx vitest run --no-color --silent=false > results/rate-step2.txt
```
