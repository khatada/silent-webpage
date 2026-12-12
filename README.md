# TOKYO AFTER HOURS

東京の屋上と月明かりの港町を眺める、静的なピクセルアートのWebサイト。
右下の設定から風景を切り替えられます。初めて開くと東京の屋上、次からは前回の風景を表示します。
[港町を直接開く](https://khatada.github.io/silent-webpage/?scene=harbor)。
TypeScript / Vite / PixiJS。

ピクセルアートの原画はimagegenによる画像生成で制作し、プログラムでは生成しません。生成画像は[補正・LLM確認・採用の手順](docs/pixel-art-workflow.md)を経て使用します。

## 開発

Node.js 22以降で `npm ci`、`npm run dev` を実行します。
開発URLは `http://localhost:5173/silent-webpage/` です。

## 検証

- `npm run verify`: 型・Lint・単体テスト・画像の補正と採用記録の検証（`art:check`）・本番ビルド。コミット前に必須です。
- `npm run test:e2e`: Playwright。GitHub Actionsで実行します。
- `npm run preview`: 生成済みの本番ビルドを確認します。

Gitフックは `npm ci` のprepareで設定されます。

## CI・公開

PRではGitHub Actionsで必須チェックとPlaywrightを実行します。
mainへのpushでは同じCIを再利用し、検証済みの `dist` をGitHub Pagesに公開します。
公開先は `https://khatada.github.io/silent-webpage/` を想定しています。
Pagesの初回有効化にはリポジトリのプラン・権限が必要です。公開workflowの結果で有効化の成否を確認します。

## ドキュメント

- [東京の屋上の設計書](docs/tokyo-after-hours-design.md)
- [月明かりの港町の設計](docs/harbor-after-hours.md)
- [要求事項](requirements.md)
- [エージェントの作業方針](AGENTS.md)
- [実装の仮定と確認ポイント](implementation-notes.md)
- [効率的な作業の進め方](workflow-notes.md)
- [実装の進行状況・再開手順](implementation-progress.md)
