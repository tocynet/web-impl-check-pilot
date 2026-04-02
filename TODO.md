# TODO - TestPilot 開発タスク

## フェーズ 1: 基盤構築

### 環境セットアップ
- [ ] プロジェクト初期化 (package.json, tsconfig.json)
- [ ] Next.js 14 セットアップ (App Router)
- [ ] Tailwind CSS 設定
- [ ] Express + socket.io バックエンドセットアップ
- [ ] ESLint / Prettier 設定
- [ ] 環境変数設定 (.env.example)

### MCP 連携
- [ ] Chrome DevTools MCP 設定ファイル作成 (mcp_config.json)
- [ ] Claude CLI ラッパーサービス実装 (claudeCliService.ts)
- [ ] stdin/stdout ストリーミング処理
- [ ] プロセス管理 (spawn/kill)

## フェーズ 2: フロントエンド実装

### レイアウト
- [ ] 全体レイアウト (左右ペイン分割)
- [ ] PaneResizer (ペインリサイズ機能)
- [ ] LeftPane コンポーネント
- [ ] RightPane コンポーネント
- [ ] ヘッダー (接続状態表示)

### チャット機能
- [ ] ChatInput (入力欄、Enter送信/Shift+Enter改行)
- [ ] ChatOutput (会話履歴表示)
- [ ] ChatMessage (ユーザー/アシスタント表示分け)
- [ ] ストリーミング表示 (トークン単位)
- [ ] Markdown レンダリング
- [ ] IME対応 (isComposing フラグ)

### スクリーンショット機能
- [ ] ScreenshotViewer (ズーム/ドラッグ対応)
- [ ] ScreenshotDrawer (ハンバーガーメニュー一覧)
- [ ] react-zoom-pan-pinch 導入
- [ ] サムネイル表示
- [ ] 削除機能

### 要素インスペクタ
- [ ] タブ切り替え (レイアウト/フォーム)
- [ ] LayoutTree (react-arborist)
- [ ] LayoutTreeNode (展開/折りたたみ)
- [ ] FormInspector (フォーム一覧)
- [ ] FormField (各フィールド詳細)
- [ ] セレクタコピー機能
- [ ] 要素ハイライト連携

### 状態管理 (Zustand)
- [ ] chatStore.ts
- [ ] screenshotStore.ts
- [ ] inspectorStore.ts

### カスタムフック
- [ ] useWebSocket.ts
- [ ] useScreenshotViewer.ts
- [ ] usePaneResize.ts

## フェーズ 3: バックエンド実装

### API Routes
- [ ] GET /api/sessions - セッション一覧
- [ ] POST /api/sessions - 新規セッション作成
- [ ] GET /api/sessions/:id - セッション詳細
- [ ] DELETE /api/sessions/:id - セッション削除
- [ ] GET /api/sessions/:id/screenshots - スクショ一覧
- [ ] GET /api/screenshots/:filename - スクショ画像取得
- [ ] DELETE /api/screenshots/:filename - スクショ削除
- [ ] POST /api/claude/spawn - Claude CLI 起動
- [ ] POST /api/claude/stop - Claude CLI 停止
- [ ] POST /api/inspect/layout - DOM 解析
- [ ] POST /api/inspect/forms - フォーム解析

### WebSocket イベント
- [ ] chat:send / chat:token / chat:done / chat:error
- [ ] screenshot:request / screenshot:new
- [ ] inspect:layout / inspect:forms
- [ ] highlight:element
- [ ] browser:status

### サービス層
- [ ] claudeCliService.ts (Claude CLI 管理)
- [ ] screenshotService.ts (スクショ保存・管理)
- [ ] inspectService.ts (DOM解析ヘルパー)

### データ永続化
- [ ] セッション JSON 保存/読み込み
- [ ] スクリーンショット ファイル管理
- [ ] セッション別ディレクトリ構造

## フェーズ 4: 統合・テスト

### 統合
- [ ] フロントエンド ⇔ バックエンド WebSocket 接続
- [ ] Claude CLI ⇔ MCP ⇔ Chrome 連携確認
- [ ] エラーハンドリング統合

### テスト
- [ ] ユニットテスト (Jest)
- [ ] E2Eテスト (Playwright)
- [ ] MCP 連携テスト

### ドキュメント
- [ ] セットアップガイド
- [ ] 使い方ガイド
- [ ] トラブルシューティング

## フェーズ 2+ (将来拡張)

### テストシナリオ記録・再生
- [ ] 操作履歴記録
- [ ] Playwright スクリプト生成
- [ ] Cypress スクリプト生成

### 差分スクリーンショット比較
- [ ] 2枚のスクショ選択UI
- [ ] ピクセル差分計算
- [ ] 差分ハイライト表示

### ネットワークモニタリング
- [ ] Network.enable 連携
- [ ] リクエスト一覧表示
- [ ] レスポンスボディ表示

---

## 進捗サマリー

| フェーズ | 完了 | 合計 | 進捗 |
|---------|------|------|------|
| 1. 基盤構築 | 0 | 10 | 0% |
| 2. フロントエンド | 0 | 26 | 0% |
| 3. バックエンド | 0 | 19 | 0% |
| 4. 統合・テスト | 0 | 8 | 0% |
| **合計** | **0** | **63** | **0%** |

---

*最終更新: 2026-04-02*
