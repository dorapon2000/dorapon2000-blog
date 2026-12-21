# 概要

webpack のモジュール ID の決め方（`NamedModulesPlugin` / `HashedModuleIdsPlugin` / `optimization.moduleIds`）で、ビルド結果がどう変わるかを比べる

- `src/`: webpack 4 と 5 で共通のソースコード
- `webpack4/`: プラグインなし / `NamedModulesPlugin` / `HashedModuleIdsPlugin` でビルドする
- `webpack5/`: 指定なし / `optimization.moduleIds` の `natural` / `named` / `deterministic` でビルドする

# 使い方

```sh
cd webpack_module_ids

# webpack 4 と 5 の両方で、設定ごとに dist/{設定名}/ へ出力し、比較用に before/ へ残す
(cd webpack4 && npm install && npm run build && cp -r dist before)
(cd webpack5 && npm install && npm run build && cp -r dist before)

# index.js にだけ新しいモジュール z.js を足す
cat > src/z.js <<'EOF'
export function z() {
  return 'z';
}
EOF
cat > src/index.js <<'EOF'
import { z } from './z.js';
import { a } from './a.js';
import { b } from './b.js';
import { c } from './c.js';
console.log(z(), a(), b(), c());
EOF

# もう一度ビルドする
(cd webpack4 && npm run build)
(cd webpack5 && npm run build)

# 例: other.js が変わったかを比べる
cd webpack4
diff -u before/default/other.js dist/default/other.js
```

`src/` を書き換えるので、終わったら `git checkout src && rm src/z.js && rm -rf webpack4/before webpack5/before`（`webpack_module_ids/` で実行）で元に戻す
