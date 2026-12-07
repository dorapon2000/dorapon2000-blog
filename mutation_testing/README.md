# Abstract

「カバレッジ 100% のテストにミューテーションテストでバグを見つける」の検証コードです。

料金計算の関数 `src/price.ts` に、2 つのテストを用意しています。どちらも C0・C1 のカバレッジは 100% です。

| TEST_DIR | テスト | 中身 |
| --- | --- | --- |
| `test/before` | `test/before/price.test.ts` | C0・C1 のカバレッジは 100% だが、わざと穴を作ったテスト |
| `test/after` | `test/after/price.test.ts` | 穴を塞ぐように、テストを直して足したもの |

# Requirements

- Node 26.14.0（`.node-version`）

macOS 15.8.1 で確かめました。

# Setup

```sh
cd mutation_testing
npm install
```

# Usage

環境変数 `TEST_DIR` で、走らせるテストのフォルダを選びます。省略すると `test/before` です。

```sh
# カバレッジを測る
TEST_DIR=test/before npx vitest run --coverage

# ミューテーションテストを走らせる
TEST_DIR=test/before npx stryker run
```

Stryker の HTML のレポートは `reports/mutation/<フォルダ名>.html`（`before.html` か `after.html`） に出ます。

記事では次を実行しました。結果は `results/` にあります。

```sh
TEST_DIR=test/before npx vitest run --coverage --no-color > results/coverage-before.txt
TEST_DIR=test/before npx stryker run --reporters clear-text,html > results/stryker-before.txt
TEST_DIR=test/after npx vitest run --coverage --no-color > results/coverage-after.txt
TEST_DIR=test/after npx stryker run --reporters clear-text,html > results/stryker-after.txt
```
