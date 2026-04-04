# TODO - TestPilot 開発タスク

## フェーズ 1: 基盤構築

### 環境セットアップ
- [x] プロジェクト初期化 (package.json, tsconfig.json)
- [x] Next.js 14 セットアップ (App Router)
- [x] Tailwind CSS 設定
- [x] Express + socket.io バックエンドセットアップ
- [x] ESLint / Prettier 設定
- [x] 環境変数設定 (.env.example)

### MCP 連携
- [x] Chrome DevTools MCP 設定ファイル作成 (mcp_config.json)
- [x] Claude CLI ラッパーサービス実装 (claudeCliService.ts)
- [x] stdin/stdout ストリーミング処理
- [x] プロセス管理 (spawn/kill)

## フェーズ 2: フロントエンド実装

### レイアウト
- [x] 全体レイアウト (左右ペイン分割)
- [x] PaneResizer (ペインリサイズ機能)
- [x] LeftPane コンポーネント
- [x] RightPane コンポーネント
- [x] ヘッダー (接続状態表示)

### チャット機能
- [x] ChatInput (入力欄、Enter送信/Shift+Enter改行)
- [x] ChatOutput (会話履歴表示)
- [x] ChatMessage (ユーザー/アシスタント表示分け)
- [x] ストリーミング表示 (トークン単位)
- [x] Markdown レンダリング
- [x] IME対応 (isComposing フラグ)

### スクリーンショット機能
- [x] ScreenshotViewer (ズーム/ドラッグ対応)
- [x] ScreenshotDrawer (ハンバーガーメニュー一覧)
- [x] react-zoom-pan-pinch 導入
- [x] サムネイル表示
- [x] 削除機能

### 要素インスペクタ
- [x] タブ切り替え (レイアウト/フォーム)
- [x] LayoutTree (react-arborist)
- [x] LayoutTreeNode (展開/折りたたみ)
- [x] FormInspector (フォーム一覧)
- [x] FormField (各フィールド詳細)
- [x] セレクタコピー機能
- [x] 要素ハイライト連携 (MCP経由)

### 状態管理 (Zustand)
- [x] chatStore.ts
- [x] screenshotStore.ts
- [x] inspectorStore.ts
- [x] connectionStore.ts
- [x] permissionStore.ts
- [x] toastStore.ts
- [x] errorStore.ts

### カスタムフック・プロバイダー
- [x] useWebSocket.ts → WebSocketProvider.tsx (コンテキスト化)
- [x] useScreenshotViewer.ts (ScreenshotViewerに統合)
- [x] usePaneResize.ts (PaneResizerに統合)

### UI コンポーネント
- [x] ToastContainer (トースト通知)
- [x] PermissionDialog (パーミッション承認ダイアログ)

## フェーズ 3: バックエンド実装

### API Routes
- [x] GET /api/sessions - セッション一覧
- [x] POST /api/sessions - 新規セッション作成
- [x] GET /api/sessions/:id - セッション詳細
- [x] DELETE /api/sessions/:id - セッション削除
- [x] GET /api/sessions/:id/screenshots - スクショ一覧
- [x] GET /api/screenshots/:filename - スクショ画像取得
- [x] DELETE /api/screenshots/:filename - スクショ削除
- [x] POST /api/permissions/webhook - パーミッションWebhook受信
- [x] POST /api/permissions/:id/approve - パーミッション承認
- [x] POST /api/permissions/:id/deny - パーミッション拒否

### WebSocket イベント
- [x] chat:send / chat:token / chat:done / chat:error
- [x] screenshot:request / screenshot:new
- [x] inspect:layout / inspect:forms
- [x] highlight:element
- [x] browser:status
- [x] permission:request / permission:resolved

### サービス層
- [x] claudeCliService.ts (Claude CLI 管理)
- [x] screenshotService.ts (スクショ保存・管理)
- [x] sessionService.ts (セッション管理)
- [x] permissionService.ts (パーミッション管理)

### データ永続化
- [x] セッション JSON 保存/読み込み
- [x] スクリーンショット ファイル管理
- [x] セッション別ディレクトリ構造

## フェーズ 4: 統合・テスト

### 統合
- [x] フロントエンド ⇔ バックエンド WebSocket 接続
- [x] Claude CLI ⇔ MCP ⇔ Chrome 連携確認
- [x] sync_claude Webhook 連携
- [x] エラーハンドリング統合

### テスト
- [ ] ユニットテスト (Jest)
- [ ] E2Eテスト (Playwright)
- [ ] MCP 連携テスト

### ドキュメント
- [x] セットアップガイド (docs/setup-guide.md)
- [x] 使い方ガイド (docs/usage-guide.md)
- [x] トラブルシューティング (docs/troubleshooting.md)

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
| 1. 基盤構築 | 10 | 10 | 100% |
| 2. フロントエンド | 30 | 30 | 100% |
| 3. バックエンド | 18 | 18 | 100% |
| 4. 統合・テスト | 7 | 10 | 70% |
| **合計** | **65** | **68** | **96%** |

---

## 残りタスク (優先順)

### 低優先度
1. [ ] ユニットテスト (Jest)
2. [ ] E2Eテスト (Playwright)
3. [ ] MCP連携テスト

---

*最終更新: 2026-04-04*
