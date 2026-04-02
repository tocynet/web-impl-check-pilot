# Webサービス テスト自動化補助ツール 設計書

**ドキュメントバージョン**: 1.0.0  
**作成日**: 2026-04-02  
**ステータス**: 設計中

---

## 目次

1. [概要](#1-概要)
2. [システムアーキテクチャ](#2-システムアーキテクチャ)
3. [技術スタック](#3-技術スタック)
4. [UI設計](#4-ui設計)
   - 4.1 [全体レイアウト](#41-全体レイアウト)
   - 4.2 [左ペイン：チャット＆スクショビューア](#42-左ペインチャットスクショビューア)
   - 4.3 [右ペイン：要素インスペクタ](#43-右ペイン要素インスペクタ)
5. [コンポーネント仕様](#5-コンポーネント仕様)
   - 5.1 [ChatInput（チャット入力）](#51-chatinputチャット入力)
   - 5.2 [ScreenshotDrawer（スクショ一覧）](#52-screenshotdrawerスクショ一覧)
   - 5.3 [ScreenshotViewer（スクショビューア）](#53-screenshotviewerスクショビューア)
   - 5.4 [LayoutTree（レイアウトツリー）](#54-layouttreeレイアウトツリー)
   - 5.5 [FormInspector（フォームインスペクタ）](#55-forminspectorフォームインスペクタ)
6. [データモデル](#6-データモデル)
7. [Claude CLI ＆ MCP 連携設計](#7-claude-cli--mcp-連携設計)
   - 7.1 [Chrome DevTools MCP 活用フロー](#71-chrome-devtools-mcp-活用フロー)
   - 7.2 [自然言語命令パターン例](#72-自然言語命令パターン例)
   - 7.3 [MCPコマンド対応表](#73-mcpコマンド対応表)
8. [バックエンドAPI設計](#8-バックエンドapi設計)
9. [データフロー図](#9-データフロー図)
10. [ファイル構成](#10-ファイル構成)
11. [非機能要件](#11-非機能要件)
12. [今後の拡張計画](#12-今後の拡張計画)

---

## 1. 概要

### 1.1 プロジェクト概要

本ツールは、Webサービスのテスト自動化を自然言語で操作できるブラウザ補助ツールである。  
Claude CLI を中核に置き、Chrome DevTools MCP を通じてブラウザを操作・観察しながら、UI要素の検出・スクリーンショット管理・フォーム構造の可視化を統合した Web インターフェースを提供する。

### 1.2 解決する課題

| 課題 | 本ツールの解決策 |
|------|----------------|
| テスト自動化スクリプト作成の技術的ハードル | 自然言語による操作指示 |
| ページ構造の把握に時間がかかる | レイアウトツリー・フォームインスペクタによる即時可視化 |
| スクリーンショットの管理・比較が煩雑 | 統合されたスクショビューアとハンバーガーメニュー |
| ブラウザ操作とログの分散 | 左右ペインによる統合 UI |

### 1.3 主要機能一覧

- **自然言語チャット操作**: Claude CLI 経由でブラウザ操作を指示
- **巡回・スクリーンショット撮影・保存・確認**: Chrome DevTools MCP による自動化
- **スクショビューア**: 拡大縮小・ドラッグ＆ドロップ対応
- **レイアウトツリー**: トップレベルブロック要素の展開可能なツリー表示
- **フォームインスペクタ**: input/select/checkbox の属性・選択肢を完全表示

---

## 2. システムアーキテクチャ

```
┌─────────────────────────────────────────────────────────────┐
│                       Web UI (React/Next.js)                 │
│  ┌──────────────────────┐  ┌──────────────────────────────┐ │
│  │     左ペイン          │  │         右ペイン              │ │
│  │  ┌────────────────┐  │  │  ┌──────────────────────┐   │ │
│  │  │  チャット入力    │  │  │  │   レイアウトツリー    │   │ │
│  │  └────────────────┘  │  │  └──────────────────────┘   │ │
│  │  ┌────────────────┐  │  │  ┌──────────────────────┐   │ │
│  │  │ スクショビューア │  │  │  │  フォームインスペクタ  │   │ │
│  │  │  (ドラッグ/zoom) │  │  │  └──────────────────────┘   │ │
│  │  └────────────────┘  │  └──────────────────────────────┘ │
│  │  [☰] スクショ一覧    │                                    │
│  └──────────────────────┘                                    │
└─────────────────────────────────────────────────────────────┘
              │ HTTP/WebSocket
              ▼
┌─────────────────────────────┐
│      Backend Server          │
│   (Node.js / Express)        │
│  ┌────────────────────────┐  │
│  │   Claude CLI Wrapper    │  │
│  │   (child_process)       │  │
│  └──────────┬─────────────┘  │
│             │ stdin/stdout    │
└─────────────┼───────────────┘
              │
              ▼
┌─────────────────────────────┐
│        Claude CLI            │
│   claude --mcp-config ...    │
│  ┌────────────────────────┐  │
│  │  Chrome DevTools MCP   │  │
│  │  (chrome-devtools-mcp) │  │
│  └──────────┬─────────────┘  │
└─────────────┼───────────────┘
              │ CDP (Chrome DevTools Protocol)
              ▼
┌─────────────────────────────┐
│     Chrome / Chromium        │
│   (--remote-debugging-port) │
└─────────────────────────────┘
```

---

## 3. 技術スタック

### 3.1 フロントエンド

| 項目 | 技術選定 | 理由 |
|------|---------|------|
| フレームワーク | Next.js 14 (App Router) | SSR不要だがAPI Routes活用のため |
| UI ライブラリ | React 18 | コンポーネント管理 |
| スタイリング | Tailwind CSS + CSS Modules | ユーティリティ優先 |
| 状態管理 | Zustand | 軽量・シンプル |
| リアルタイム通信 | WebSocket (socket.io-client) | Claude CLI ストリーミング出力 |
| ドラッグ＆ドロップ | @dnd-kit/core | スクショビューア操作 |
| 画像ズーム | react-zoom-pan-pinch | スクショズーム |
| ツリー表示 | react-arborist | 要素ツリー表示 |

### 3.2 バックエンド

| 項目 | 技術選定 | 理由 |
|------|---------|------|
| ランタイム | Node.js 20 | Claude CLI との相性 |
| フレームワーク | Express + socket.io | WebSocket 統合 |
| Claude CLI 実行 | child_process (spawn) | stdin/stdout ストリーミング |
| ファイル管理 | fs/promises | スクショ保存 |
| スクショ格納 | ローカルディレクトリ (`./screenshots/`) | セッション別管理 |

### 3.3 Claude CLI & MCP

| 項目 | 詳細 |
|------|------|
| Claude CLI バージョン | 最新安定版 |
| MCP サーバー | `@modelcontextprotocol/server-chrome-devtools` |
| MCP 設定ファイル | `~/.claude/mcp_config.json` |
| ブラウザ起動オプション | `--remote-debugging-port=9222` |

---

## 4. UI設計

### 4.1 全体レイアウト

```
┌──────────────────────────────────────────────────────────────────┐
│ 🔬 TestPilot                                    [接続状態] [設定] │
├──────────────────────────────┬───────────────────────────────────┤
│           左ペイン            │           右ペイン                 │
│        (min-w: 400px)        │        (min-w: 360px)             │
│        [リサイザー ↔]         │                                    │
├──────────────────────────────┼───────────────────────────────────┤
│  チャット出力エリア            │  [レイアウト要素] タブ             │
│  (会話履歴スクロール)          │  ─────────────────────────────── │
│                              │  ▼ <body>                         │
│                              │    ▶ <header>                     │
│                              │    ▶ <main>                       │
│                              │    ▶ <aside>                      │
│                              │    ▶ <footer>                     │
│                              │  ─────────────────────────────── │
├──────────────────────────────┤  [フォーム要素] タブ               │
│ 📸 スクショビューア           │  ─────────────────────────────── │
│ ┌────────────────────────┐  │  Form #login-form                 │
│ │                        │  │  ├ input[text] name="email"       │
│ │   (スクリーンショット)   │  │  ├ input[password] name="pass"   │
│ │   ドラッグ/ズーム対応    │  │  └ button[submit] id="btn-login" │
│ │                        │  │                                    │
│ └────────────────────────┘  │  Form #search-form                │
│ [-] [100%] [+] [フィット]    │  ├ input[text] name="q"           │
├──────────────────────────────┤  └ select name="category"         │
│ [☰] スクショ一覧 (3件)       │      option: "全て"               │
│ ▼ (ハンバーガー開閉)          │      option: "商品"               │
│   📷 shot_001_20260402.png  │      option: "ユーザー"            │
│   📷 shot_002_20260402.png  │                                    │
│   📷 shot_003_20260402.png  │                                    │
├──────────────────────────────┤                                    │
│  [テキスト入力欄              │                                    │
│   Enter で送信 / Shift+Enter│                                    │
│   で改行]              [送信] │                                    │
└──────────────────────────────┴───────────────────────────────────┘
```

### 4.2 左ペイン：チャット＆スクショビューア

#### チャット入力エリア（最下部）

- `<textarea>` による複数行入力
- `Enter` → 送信、`Shift+Enter` → 改行
- 送信中はスピナーアイコン表示、入力無効化
- 会話履歴はスクロール可能エリアに積み上げ表示
- Claude の応答はストリーミングでリアルタイム表示（トークン単位）
- ユーザーメッセージ：右寄せ、背景色あり
- Claude 応答：左寄せ、Markdown レンダリング対応

#### スクショビューア（チャット上部）

- 現在選択中のスクリーンショットを表示
- ズームコントロール: `-` / `%表示` / `+` / `フィットボタン`
- マウスホイール: ズームイン・アウト
- ドラッグ＆ドロップ: 表示位置移動（掴んだ状態でカーソル変化）
- ダブルクリック: 等倍にリセット
- ビューア高さ: 伸縮可能（上端ドラッグでリサイズ）

#### ハンバーガーメニュー（スクショ一覧）

- `[☰]` ボタンをクリックで展開・折りたたみ（アコーディオン）
- 展開時: スクショサムネイル一覧（最新10件）
  - ファイル名（`shot_001_20260402_153022.png` 形式）
  - 撮影日時
  - サムネイル画像（64×40px）
- サムネイルクリック → ビューアに反映
- 右端に削除ボタン（ゴミ箱アイコン）
- 「全て削除」ボタン
- スクロール可能（最大高さ 300px）

### 4.3 右ペイン：要素インスペクタ

#### タブ構成

```
[レイアウト要素 (12)] [フォーム要素 (2)]
```

#### レイアウトツリー（上タブ）

- ページのトップレベルブロック要素のみ初期表示
  - 対象: `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`, `<div>` (display:block)
  - インライン要素・テキストノードは初期状態で非表示
- `▶` アイコンをクリックで子要素を展開（ツリー構造）
- 各要素行に表示する情報:
  - タグ名（`<div>`、`<section>` など）
  - `id` 属性（あれば `#login-form` 形式）
  - `class` 属性（最大3件、超過分は `+N` 表示）
  - `aria-label` または `aria-role`（あれば）
- ホバー時: 対応するブラウザ要素をハイライト（MCP経由）
- 「コピー」ボタン: CSSセレクタをクリップボードへ
- 「スクロール」ボタン: ブラウザの当該要素までスクロール

#### フォームインスペクタ（下タブ）

フォーム単位でグルーピングして表示。

```
Form #contact-form  [action="/submit"] [method="POST"]
├── input[text]    name="fullname"  id="name"     value=""
├── input[email]   name="email"     id="email"    value=""
├── input[tel]     name="phone"     id="phone"    value=""
├── textarea       name="message"   id="msg"      rows="4"
├── select         name="category"  id="cat"
│   ├── option value="general"   → 一般的なお問い合わせ
│   ├── option value="support"   → サポート
│   └── option value="sales"     → 営業
├── input[checkbox] name="agree"   id="agree"    checked=false
│   └── label: 利用規約に同意する
├── input[radio]   name="contact"  value="email"  checked=true
│   └── label: メールで連絡
├── input[radio]   name="contact"  value="phone"  checked=false
│   └── label: 電話で連絡
└── button[submit]                 id="submit-btn" → 送信する
```

---

## 5. コンポーネント仕様

### 5.1 ChatInput（チャット入力）

```typescript
interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
  placeholder?: string;
}
```

**状態管理:**
- `inputValue: string` — 入力テキスト
- `isComposing: boolean` — IME変換中フラグ（Enter誤送信防止）

**動作仕様:**
- `keydown` イベントで `Enter` かつ `!isComposing` かつ `!shiftKey` → 送信
- 送信後 `inputValue` リセット、テキストエリアにフォーカス復帰
- `isLoading=true` 時: 入力無効・送信ボタン無効・スピナー表示

### 5.2 ScreenshotDrawer（スクショ一覧）

```typescript
interface Screenshot {
  id: string;
  filename: string;
  timestamp: Date;
  path: string;       // サーバー上のパス
  dataUrl: string;    // base64 または /api/screenshots/:id
  sessionId: string;
}

interface ScreenshotDrawerProps {
  screenshots: Screenshot[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onDeleteAll: () => void;
}
```

**動作仕様:**
- デフォルト閉じた状態
- 開閉アニメーション: 300ms ease-in-out
- 最新件が先頭に表示（降順）
- 新しいスクショが追加された場合、自動的に選択・ビューア反映

### 5.3 ScreenshotViewer（スクショビューア）

```typescript
interface ScreenshotViewerProps {
  screenshot: Screenshot | null;
  initialZoom?: number;  // デフォルト 1.0
}
```

**ズーム仕様:**
- 最小: 0.1（10%）、最大: 5.0（500%）
- ステップ: ボタン操作時 0.25 刻み
- ホイール操作時: 0.1 刻み
- 「フィット」: コンテナサイズに合わせて最大表示

**ドラッグ仕様:**
- `mousedown` → `mousemove` → `mouseup` で位置更新
- タッチ操作対応（`touchstart` / `touchmove` / `touchend`）
- スクロールエリア外にドラッグ時: 境界でクランプ

**リサイズ仕様:**
- ビューアエリア上端をドラッグで高さ変更（最小 200px）
- localStorage にビューア高さを保存（次回起動時に復元）

### 5.4 LayoutTree（レイアウトツリー）

```typescript
interface LayoutNode {
  id: string;           // 内部ID
  tagName: string;      // 例: "div", "section"
  attributes: {
    id?: string;
    className?: string;
    ariaLabel?: string;
    role?: string;
    dataAttributes?: Record<string, string>;
  };
  cssSelector: string;  // 例: "main > section.hero"
  childCount: number;   // 子要素数
  children?: LayoutNode[];  // 展開後にロード
  isBlock: boolean;     // ブロック要素か否か
  rect?: DOMRect;       // 位置・サイズ情報
}

interface LayoutTreeProps {
  nodes: LayoutNode[];
  onHighlight: (cssSelector: string) => void;
  onScrollTo: (cssSelector: string) => void;
  onCopySelector: (cssSelector: string) => void;
}
```

**動作仕様:**
- 初期状態: トップレベルのブロック要素のみ表示（`<body>` の直接子）
- `▶` クリック: 子要素を非同期ロード（MCP `DOM.getDocument` → `DOM.querySelectorAll` ）
- 仮想スクロール（要素数が多い場合）: `react-virtual` を採用
- 検索ボックス: タグ名・id・class でリアルタイムフィルタ

### 5.5 FormInspector（フォームインスペクタ）

```typescript
type FormFieldType = 
  | 'text' | 'email' | 'password' | 'tel' | 'number' | 'url' | 'date'
  | 'checkbox' | 'radio' | 'select' | 'textarea' | 'file'
  | 'hidden' | 'submit' | 'button' | 'reset';

interface FormField {
  type: FormFieldType;
  tagName: string;        // "input", "select", "textarea", "button"
  name?: string;
  id?: string;
  value?: string;
  placeholder?: string;
  required: boolean;
  disabled: boolean;
  checked?: boolean;      // checkbox/radio のみ
  options?: SelectOption[]; // select のみ
  label?: string;         // 関連する <label> テキスト
  validationAttrs?: {
    pattern?: string;
    min?: string | number;
    max?: string | number;
    minLength?: number;
    maxLength?: number;
  };
}

interface SelectOption {
  value: string;
  label: string;
  selected: boolean;
}

interface FormData {
  id?: string;
  name?: string;
  action?: string;
  method?: string;
  cssSelector: string;
  fields: FormField[];
}

interface FormInspectorProps {
  forms: FormData[];
  onFocusField: (cssSelector: string) => void;
}
```

---

## 6. データモデル

### 6.1 セッション管理

```typescript
interface Session {
  id: string;            // UUID
  createdAt: Date;
  targetUrl: string;     // 操作対象URL
  screenshots: Screenshot[];
  chatHistory: ChatMessage[];
  inspectedElements: {
    layout: LayoutNode[];
    forms: FormData[];
  };
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  attachedScreenshotId?: string;
}
```

### 6.2 スクリーンショット命名規則

```
shot_{session_id}_{sequence}_{YYYYMMDD}_{HHmmss}.png
例: shot_abc123_001_20260402_153022.png
```

### 6.3 永続化

| データ | 保存場所 | 形式 |
|--------|---------|------|
| スクリーンショット画像 | `./screenshots/{sessionId}/` | PNG |
| セッション情報 | `./sessions/{sessionId}.json` | JSON |
| チャット履歴 | `./sessions/{sessionId}.json` 内 | JSON |
| UI設定（ビューア高さなど） | localStorage | JSON |

---

## 7. Claude CLI ＆ MCP 連携設計

### 7.1 Chrome DevTools MCP 活用フロー

```
ユーザー入力 → WebSocket → Backend
                              │
                              ▼
                    claude CLI spawn
                    (stdin にメッセージ送信)
                              │
                              ▼
                    Claude LLM
                    (MCPツール呼び出しを判断)
                              │
                              ▼
                    Chrome DevTools MCP
                    (CDP 経由でブラウザ操作)
                              │
                   ┌──────────┴──────────┐
                   ▼                     ▼
             スクショ取得           DOM/要素情報取得
                   │                     │
                   ▼                     ▼
             PNG保存                JSON返却
                   │                     │
                   └──────────┬──────────┘
                              ▼
                    stdout → Backend
                              │
                              ▼
                    WebSocket → Frontend
```

### 7.2 自然言語命令パターン例

| ユーザー入力 | Claude の解釈と MCP ツール |
|-------------|--------------------------|
| `https://example.com に移動して` | `Page.navigate` |
| `スクリーンショットを撮って` | `Page.captureScreenshot` |
| `ログインフォームに user@test.com と入力して` | `DOM.querySelector` → `Input.dispatchKeyEvent` |
| `送信ボタンをクリックして` | `DOM.querySelector` → `Input.dispatchMouseEvent` |
| `ページの全要素をリストアップして` | `DOM.getDocument` → `DOM.querySelectorAll` |
| `フォームの構造を解析して` | `Runtime.evaluate` (JS実行) |
| `3秒待って` | `Page.waitForNavigation` or `Runtime.evaluate` (setTimeout) |
| `エラーメッセージが出ているか確認して` | `DOM.querySelector` → `DOM.getOuterHTML` |

### 7.3 MCPコマンド対応表

| MCP ツール | 用途 |
|-----------|------|
| `Page.navigate` | URL移動 |
| `Page.captureScreenshot` | スクリーンショット（format: png, quality: 90） |
| `Page.waitForNavigation` | ページ遷移待機 |
| `DOM.getDocument` | DOMツリー取得 |
| `DOM.querySelectorAll` | セレクタで要素検索 |
| `DOM.getOuterHTML` | 要素HTML取得 |
| `DOM.getAttributes` | 要素属性取得 |
| `DOM.highlightNode` | 要素ハイライト |
| `Runtime.evaluate` | 任意JS実行（フォーム値取得など） |
| `Input.dispatchMouseEvent` | マウスクリック・ホバー |
| `Input.dispatchKeyEvent` | キー入力 |
| `Input.insertText` | テキスト挿入 |
| `Network.enable` | ネットワーク監視開始 |
| `Network.getResponseBody` | レスポンスボディ取得 |

---

## 8. バックエンドAPI設計

### 8.1 REST API

| メソッド | パス | 説明 |
|---------|------|------|
| `GET` | `/api/sessions` | セッション一覧 |
| `POST` | `/api/sessions` | 新規セッション作成 |
| `GET` | `/api/sessions/:id` | セッション詳細 |
| `DELETE` | `/api/sessions/:id` | セッション削除 |
| `GET` | `/api/sessions/:id/screenshots` | スクショ一覧 |
| `GET` | `/api/screenshots/:filename` | スクショ画像取得 |
| `DELETE` | `/api/screenshots/:filename` | スクショ削除 |
| `POST` | `/api/claude/spawn` | Claude CLI プロセス起動 |
| `POST` | `/api/claude/stop` | Claude CLI プロセス停止 |
| `POST` | `/api/inspect/layout` | DOM レイアウト解析 |
| `POST` | `/api/inspect/forms` | フォーム解析 |

### 8.2 WebSocket イベント

#### クライアント → サーバー

| イベント名 | ペイロード | 説明 |
|-----------|-----------|------|
| `chat:send` | `{ message, sessionId }` | チャットメッセージ送信 |
| `chat:stop` | `{ sessionId }` | 生成停止 |
| `screenshot:request` | `{ sessionId }` | スクショ取得要求 |
| `inspect:layout` | `{ sessionId }` | レイアウト解析要求 |
| `inspect:forms` | `{ sessionId }` | フォーム解析要求 |
| `highlight:element` | `{ cssSelector }` | 要素ハイライト |

#### サーバー → クライアント

| イベント名 | ペイロード | 説明 |
|-----------|-----------|------|
| `chat:token` | `{ token, sessionId }` | ストリーミングトークン |
| `chat:done` | `{ sessionId }` | 生成完了 |
| `chat:error` | `{ error, sessionId }` | エラー通知 |
| `screenshot:new` | `{ screenshot: Screenshot }` | 新規スクショ通知 |
| `inspect:layout:result` | `{ nodes: LayoutNode[] }` | レイアウト解析結果 |
| `inspect:forms:result` | `{ forms: FormData[] }` | フォーム解析結果 |
| `browser:status` | `{ connected, url }` | ブラウザ接続状態 |

---

## 9. データフロー図

### 9.1 チャット送信フロー

```
[ユーザー] 
    │ Enter キー / 送信ボタン
    ▼
[ChatInput] 
    │ onSend(message)
    ▼
[Zustand Store] 
    │ addUserMessage() / setLoading(true)
    ▼
[WebSocket] 
    │ emit('chat:send', { message, sessionId })
    ▼
[Backend: socket.io handler]
    │ spawn claude CLI process / stdin.write(message)
    ▼
[Claude CLI process]
    │ stdout stream
    ▼
[Backend: stdout handler]
    │ emit('chat:token', { token })
    ▼
[WebSocket → Frontend]
    │ on('chat:token')
    ▼
[Zustand Store] 
    │ appendToken()
    ▼
[ChatOutput] リアルタイム表示
```

### 9.2 スクショ撮影フロー

```
[Claude CLI] → MCP: Page.captureScreenshot
                        │
                        ▼
               [Chrome DevTools MCP]
               CDP: Page.captureScreenshot
                        │
                        ▼ base64 PNG data
               [Backend]
               fs.writeFile('./screenshots/{session}/{filename}.png')
                        │
                        ▼
               emit('screenshot:new', { screenshot })
                        │
                        ▼
               [Frontend]
               Zustand: addScreenshot()
               ScreenshotDrawer: 一覧更新
               ScreenshotViewer: 最新スクショを自動表示
```

---

## 10. ファイル構成

```
test-automation-assistant/
├── README.md
├── package.json
├── .env.example
├── mcp_config.json              # Chrome DevTools MCP 設定
│
├── backend/
│   ├── server.ts                # Express + socket.io エントリポイント
│   ├── routes/
│   │   ├── sessions.ts
│   │   ├── screenshots.ts
│   │   └── inspect.ts
│   ├── services/
│   │   ├── claudeCliService.ts  # Claude CLI spawn 管理
│   │   ├── screenshotService.ts # スクショ保存・管理
│   │   └── inspectService.ts    # DOM解析ヘルパー
│   └── types/
│       └── index.ts
│
├── frontend/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx             # メインページ（左右ペイン）
│   │   └── globals.css
│   ├── components/
│   │   ├── chat/
│   │   │   ├── ChatInput.tsx
│   │   │   ├── ChatOutput.tsx
│   │   │   └── ChatMessage.tsx
│   │   ├── screenshot/
│   │   │   ├── ScreenshotViewer.tsx
│   │   │   └── ScreenshotDrawer.tsx
│   │   ├── inspector/
│   │   │   ├── LayoutTree.tsx
│   │   │   ├── LayoutTreeNode.tsx
│   │   │   ├── FormInspector.tsx
│   │   │   └── FormField.tsx
│   │   └── layout/
│   │       ├── LeftPane.tsx
│   │       ├── RightPane.tsx
│   │       └── PaneResizer.tsx
│   ├── store/
│   │   ├── chatStore.ts
│   │   ├── screenshotStore.ts
│   │   └── inspectorStore.ts
│   ├── hooks/
│   │   ├── useWebSocket.ts
│   │   ├── useScreenshotViewer.ts  # ズーム・ドラッグ
│   │   └── usePaneResize.ts
│   └── types/
│       └── index.ts
│
├── screenshots/                 # スクショ保存ディレクトリ
│   └── {sessionId}/
│       └── *.png
│
└── sessions/                    # セッションデータ
    └── {sessionId}.json
```

---

## 11. 非機能要件

### 11.1 パフォーマンス

| 項目 | 目標値 |
|------|-------|
| チャット応答表示開始（初回トークン） | < 2秒 |
| スクリーンショット表示 | < 1秒（ローカル保存後） |
| DOM要素ツリー初期ロード | < 3秒 |
| フォーム解析 | < 2秒 |
| ページ初期ロード | < 1秒 |

### 11.2 対応環境

| カテゴリ | 詳細 |
|---------|------|
| OS | macOS 13+、Ubuntu 22.04+ |
| Node.js | v20.0.0 以上 |
| ブラウザ（操作対象） | Chrome 120+ / Chromium |
| ブラウザ（UI表示） | Chrome, Firefox, Safari 最新版 |
| Claude CLI | 最新安定版 |
| 画面解像度 | 1280×768 以上推奨 |

### 11.3 セキュリティ

- ローカルホスト限定起動（`127.0.0.1` バインド）
- セッションID は UUID v4 を使用
- スクリーンショットへの直接アクセスは認証トークンで保護
- Chrome DevTools Protocol は `--remote-debugging-port` のみ有効化（外部公開禁止）

---

## 12. 今後の拡張計画

### フェーズ 2

- **テストシナリオ記録・再生**: チャット操作履歴から Playwright / Cypress スクリプト自動生成
- **差分スクリーンショット比較**: 2枚のスクショのピクセル差分ハイライト表示
- **ネットワークモニタリング**: リクエスト・レスポンスの一覧表示

### フェーズ 3

- **複数ブラウザ対応**: Firefox (CDP互換)、Safari (WebDriver BiDi)
- **テストレポート出力**: HTML / PDF 形式のレポート自動生成
- **CI/CD 連携**: GitHub Actions ワークフローへの組み込み
- **チーム共有機能**: セッションの共有・コメント機能

---

*本設計書は開発の進行に合わせて随時更新される。*
