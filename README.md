# HealthTrack - 健康管理アプリ

体重・歩数・睡眠・水分摂取を記録して健康をトラッキングするWebアプリ。

## デモ

https://[your-username].github.io/healthmgt/

## 機能

- **ダッシュボード** — 今日の健康データを一目で確認
- **記録タブ** — 体重・歩数・睡眠・水分を簡単入力
- **履歴タブ** — 過去30日のグラフと統計
- **目標設定** — 各指標の目標値とバッジ獲得システム
- **データ管理** — JSONエクスポート/インポート対応
- **ダークモード** — システム設定に自動対応

## 技術スタック

- 純粋なHTML/CSS/JavaScript（フレームワーク不使用）
- [Chart.js](https://www.chartjs.org/) — グラフ描画
- localStorage — データ保存（サーバー不要）
- GitHub Pages — ホスティング

## GitHub Pagesへのデプロイ

1. このリポジトリをフォークまたはクローン
2. GitHubで Settings > Pages > Source を `main` ブランチに設定
3. `https://[username].github.io/[repo-name]/` でアクセス可能

## ローカルで実行

```bash
# 任意のHTTPサーバーで起動
npx serve .
# または
python3 -m http.server 8080
```

## ロードマップ

- [ ] PWA対応（オフライン動作）
- [ ] 血圧・心拍数の記録
- [ ] カロリー管理
- [ ] クラウド同期
- [ ] iPhoneアプリ版

---

PoC（概念実証）として作成。フィードバックはIssuesへ。
