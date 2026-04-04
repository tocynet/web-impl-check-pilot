# Web Flow Sequencer - Webサービス フロー確認・テスト自動化補助ツール

自然言語でWebサービスのフロー確認・テスト自動化を操作できるブラウザ補助ツール。
Claude CLI と Chrome DevTools MCP を活用し、ブラウザ操作・スクリーンショット管理・UI要素の可視化を統合したWebインターフェースを提供します。

## 特徴

- **自然言語操作**: チャットでブラウザを操作
- **URL直接遷移**: URLを入力して「Go」ボタンで自動的にページ解析を実行
- **ページベースのデータ管理**: URL単位でスクリーンショット・レイアウト・フォーム情報を管理
- **リンク抽出・クロール**: ページ内のリンクを抽出し、複数ページを自動クロール
- **レイアウト解析**: ページ構造を視覚的なツリーで表示
- **フォーム解析**: フォーム要素の詳細表示とラベル自動検出
- **画面サイズ変更**: デスクトップ・タブレット・モバイルのビューポート切り替え
- **セッション管理**: 作業状態を保存・復元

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
# 全て起動
./scripts/daemon.sh start

# ステータス確認
./scripts/daemon.sh status

# ログ表示
./scripts/daemon.sh logs

# 停止
./scripts/daemon.sh stop

# 再起動
./scripts/daemon.sh restart

# バックエンドのみ再起動
./scripts/daemon.sh restart backend

# フロントエンドのみ再起動
./scripts/daemon.sh restart frontend
```

#### フォアグラウンド起動

```bash
# 開発サーバー起動（フォアグラウンド）
npm run dev
```

- Frontend: http://localhost:4000
- Backend: http://localhost:4001

## 使い方

### 基本操作

1. ブラウザで http://localhost:4000 を開く
2. **リンクタブ**でURL入力欄にURLを入力し「Go」ボタンをクリック
   - Chromeが自動起動し、ページに遷移
   - スクリーンショット撮影、レイアウト解析、フォーム解析を自動実行
3. **ページタブ**で各ページの詳細を確認
   - スクショ: 撮影されたスクリーンショット一覧（クリックで拡大表示）
   - レイアウト: ページ構造のツリー表示
   - フォーム: 検出されたフォーム要素
4. **画面サイズタブ**でビューポートを変更（デスクトップ/タブレット/モバイル）
5. **セッションタブ**で作業状態を保存・復元

### ステータスバー

画面下部のステータスバーで処理状況を確認できます：
- 接続状態・ブラウザ接続状態のインジケーター
- クロール進捗表示
- 現在のURL・最新メッセージ表示
- クリックで展開し、チャット履歴の確認やメッセージ入力が可能

### チャット操作

ステータスバーを展開して、自然言語で指示できます：

- `https://example.com に移動して`
- `スクリーンショットを撮って`
- `ログインフォームにテストユーザーと入力して`
- `ページ内の全リンクを抽出して`
- `抽出したリンクを順番にクロールして`

### リンク抽出・クロール

1. リンクタブの「現在のページのリンクを追加で抽出」ボタンでリンク一覧を取得
2. リンクをクリックして個別に遷移、またはクロール機能で一括処理
3. 各ページは自動的にスクリーンショット・解析結果と共に保存

## プロジェクト構成

```
web-flow-sequencer/
├── backend/              # Express + socket.io サーバー
│   ├── src/
│   │   ├── server.ts     # WebSocketハンドラ、イベント処理
│   │   ├── routes/       # REST API エンドポイント
│   │   └── services/
│   │       ├── claudeCliService.ts   # Claude CLI 連携
│   │       ├── taskService.ts        # タスクベースプロンプト設計
│   │       ├── sessionService.ts     # セッション・ページデータ管理
│   │       └── permissionService.ts  # パーミッション自動承認
│   └── .env              # 環境変数 (PORT=4001)
├── frontend/             # Next.js アプリケーション
│   ├── app/
│   ├── components/
│   │   ├── inspector/    # リンク・ページ・フォーム表示
│   │   └── layout/
│   │       ├── MainContent.tsx  # メインコンテンツ（タブ切り替え）
│   │       ├── StatusBar.tsx    # ステータスバー（折りたたみ可能）
│   │       └── Header.tsx
│   ├── store/            # Zustand状態管理
│   │   ├── inspectorStore.ts
│   │   ├── pageStore.ts  # ページベースのデータ管理
│   │   └── sessionStore.ts
│   ├── providers/
│   │   └── WebSocketProvider.tsx  # WebSocket接続管理
│   └── types/
├── scripts/              # ユーティリティスクリプト
│   └── daemon.sh         # デーモン管理スクリプト
├── .pid/                 # デーモンPIDファイル
├── sessions/             # セッションデータ（JSON）
└── docs/                 # ドキュメント
```

## データ構造

### ページベースのデータ管理

セッションデータはURL単位でページ情報を管理します：

```typescript
interface PageData {
  url: string
  title?: string
  screenshots: Screenshot[]  // スクリーンショット一覧
  layoutNodes: LayoutNode[]  // レイアウト解析結果
  forms: FormInfo[]          // フォーム解析結果
  formInputHistory: FormInputRecord[]  // フォーム入力履歴
  lastVisited?: Date
}

interface Session {
  id: string
  name: string
  pages: Record<string, PageData>  // URL → PageData
  links: ExtractedLink[]           // 抽出済みリンク
  chatHistory: ChatMessage[]
}
```

## ライセンス

MIT

## 関連ドキュメント

- [セットアップガイド](./docs/setup-guide.md) - 環境構築の詳細手順
- [使い方ガイド](./docs/usage-guide.md) - 画面構成と操作方法
- [トラブルシューティング](./docs/troubleshooting.md) - よくある問題と解決方法
- [設計書](./docs/test-automation-assistant-design.md)
- [TODO](./TODO.md)
