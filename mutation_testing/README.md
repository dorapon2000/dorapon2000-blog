# Abstract

「カバレッジ 100% のテストにミューテーションテストでバグを見つける」の検証コードです。

料金計算の関数 `price.ts` を 2 つ、テストを 2 つ用意しています。

| フォルダ | 中身 |
| --- | --- |
| `src/buggy` | バグが 2 つある `price.ts`（送料無料の境界を `>` にした、silver 会員の割引を 3% にした） |
| `src/fixed` | バグを直した `price.ts` |
| `test/before` | C0・C1 のカバレッジは 100% だが、わざと穴を作ったテスト |
| `test/after` | 穴を塞ぐように、テストを直して足したもの |

# Requirements

- Node 26.14.0（`.node-version`）

macOS 15.8.1 で確かめました。

# Setup

```sh
cd mutation_testing
npm install
```

# Usage

2 つの環境変数で、テストするコードと走らせるテストを選びます。テストの `import '@/price'` が `SRC_DIR` の `price.ts` を指します。

| 環境変数 | 値 | 省略したとき |
| --- | --- | --- |
| `SRC_DIR` | `src/buggy` か `src/fixed` | `src/buggy` |
| `TEST_DIR` | `test/before` か `test/after` | `test/before` |

```sh
# カバレッジを測る
SRC_DIR=src/buggy TEST_DIR=test/before npx vitest run --coverage

# ミューテーションテストを走らせる
SRC_DIR=src/buggy TEST_DIR=test/before npx stryker run
```

Stryker の HTML のレポートは `reports/mutation/<SRC_DIR のフォルダ名>-<TEST_DIR のフォルダ名>.html`（`buggy-before.html` など）に出ます。

記事では次を実行しました。結果は `results/` にあります。

```sh
# バグのあるコードと、穴のあるテスト
SRC_DIR=src/buggy TEST_DIR=test/before npx vitest run --coverage --no-color > results/coverage-buggy-before.txt
SRC_DIR=src/buggy TEST_DIR=test/before npx stryker run --reporters clear-text,html > results/stryker-buggy-before.txt

# バグのあるコードと、穴を塞いだテスト（2 つ落ちる）
SRC_DIR=src/buggy TEST_DIR=test/after npx vitest run --no-color > results/test-buggy-after.txt

# 直したコードと、穴を塞いだテスト
SRC_DIR=src/fixed TEST_DIR=test/after npx vitest run --coverage --no-color > results/coverage-fixed-after.txt
SRC_DIR=src/fixed TEST_DIR=test/after npx stryker run --reporters clear-text,html > results/stryker-fixed-after.txt
```
