# TestPilot - Webサービス テスト自動化補助ツール

自然言語でWebサービスのテスト自動化を操作できるブラウザ補助ツール。
Claude CLI と Chrome DevTools MCP を活用し、ブラウザ操作・スクリーンショット管理・UI要素の可視化を統合したWebインターフェースを提供します。

## 特徴

- **自然言語操作**: チャットでブラウザを操作
- **スクリーンショット管理**: 撮影・保存・比較を統合
- **レイアウトツリー**: ページ構造を視覚的に把握
- **フォームインスペクタ**: フォーム要素の詳細表示

## 技術スタック

### フロントエンド
- Next.js 14 (App Router)
- React 18
- Tailwind CSS
- Zustand (状態管理)
- WebSocket (socket.io-client)

### バックエンド
- Node.js 20
- Express + socket.io
- Claude CLI (child_process)

### 外部連携
- Claude CLI
- Chrome DevTools MCP (`@modelcontextprotocol/server-chrome-devtools`)

## 必要環境

- Node.js v20.0.0 以上
- Chrome / Chromium 120+
- Claude CLI (最新安定版)
- macOS 13+ または Ubuntu 22.04+

## セットアップ

### 1. 依存パッケージのインストール

```bash
npm install
```

### 2. 環境変数の設定

```bash
cp .env.example .env
# .env を編集
```

### 3. Chrome DevTools MCP の設定

`mcp_config.json` を確認し、必要に応じて編集してください。

### 4. Chrome を起動

```bash
# リモートデバッグポートを有効にして Chrome を起動
chrome --remote-debugging-port=9222
```

### 5. アプリケーションの起動

#### デーモン起動（推奨）

```bash
# デーモン起動
./scripts/daemon.sh start

# ステータス確認
./scripts/daemon.sh status

# ログ表示
./scripts/daemon.sh logs

# 停止
./scripts/daemon.sh stop

# 再起動
./scripts/daemon.sh restart
```

#### フォアグラウンド起動

```bash
# 開発サーバー起動（フォアグラウンド）
npm run dev
```

- Frontend: http://localhost:4000
- Backend: http://localhost:4001

## 使い方

1. ブラウザで http://localhost:4000 を開く
2. 左ペインのチャット入力欄に自然言語で指示を入力
3. 例: `https://example.com に移動して`
4. 例: `スクリーンショットを撮って`
5. 例: `ログインフォームにテストユーザーと入力して`

## プロジェクト構成

```
test-pilot/
├── backend/           # Express + socket.io サーバー
│   ├── src/
│   │   ├── server.ts
│   │   ├── routes/
│   │   └── services/
├── frontend/          # Next.js アプリケーション
│   ├── app/
│   ├── components/
│   ├── store/
│   └── hooks/
├── scripts/           # ユーティリティスクリプト
│   └── daemon.sh      # デーモン管理スクリプト
├── logs/              # ログファイル（自動生成）
├── screenshots/       # スクリーンショット保存
├── sessions/          # セッションデータ
└── docs/              # ドキュメント
```

## ライセンス

MIT

## 関連ドキュメント

- [セットアップガイド](./docs/setup-guide.md) - 環境構築の詳細手順
- [使い方ガイド](./docs/usage-guide.md) - 画面構成と操作方法
- [トラブルシューティング](./docs/troubleshooting.md) - よくある問題と解決方法
- [設計書](./docs/test-automation-assistant-design.md)
- [TODO](./TODO.md)
