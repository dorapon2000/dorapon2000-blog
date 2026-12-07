# Abstract

「カバレッジ 100% のテストにミューテーションテストでバグを見つける」の検証コードです。

料金計算の関数 `src/price.ts` に、2 つのテストを用意しています。どちらも C0・C1 のカバレッジは 100% です。

| SUITE | テスト | 中身 |
| --- | --- | --- |
| `before` | `test/before/price.test.ts` | C0・C1 のカバレッジは 100% だが、わざと穴を作ったテスト |
| `after` | `test/after/price.test.ts` | 穴を塞ぐように、テストを直して足したもの |

# Requirements

- Node 26.14.0（`.node-version`）

macOS 15.8.1 で確かめました。

# Setup

```sh
cd mutation_testing
npm install
```

# Usage

環境変数 `SUITE` で、走らせるテストを選びます。省略すると `before` です。

```sh
# カバレッジを測る
SUITE=before npx vitest run --coverage

# ミューテーションテストを走らせる
SUITE=before npx stryker run
```

Stryker の HTML のレポートは `reports/mutation/<SUITE>.html` に出ます。

記事では次を実行しました。結果は `results/` にあります。

```sh
SUITE=before npx vitest run --coverage --no-color > results/coverage-before.txt
SUITE=before npx stryker run --reporters clear-text,html > results/stryker-before.txt
SUITE=after npx vitest run --coverage --no-color > results/coverage-after.txt
SUITE=after npx stryker run --reporters clear-text,html > results/stryker-after.txt
```
