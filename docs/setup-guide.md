# TestPilot セットアップガイド

TestPilotは、Chrome DevTools MCPを使用してブラウザを自然言語で操作できるテスト自動化アシスタントです。

## 必要な環境

- Node.js 18以上
- npm または yarn
- Google Chrome
- Claude CLI（sync_claude経由）

## 1. リポジトリのクローン

```bash
git clone <repository-url>
cd web-impl-check-pilot
```

## 2. 依存関係のインストール

### バックエンド

```bash
cd backend
npm install
```

### フロントエンド

```bash
cd frontend
npm install
```

## 3. 環境変数の設定

### バックエンド (`backend/.env`)

```bash
cp .env.example .env
```

`.env` ファイルを編集:

```env
PORT=4001
FRONTEND_URL=http://localhost:4000
SYNC_CLAUDE_URL=http://localhost:4002
```

### フロントエンド (`frontend/.env.local`)

```bash
cp .env.local.example .env.local
```

`.env.local` ファイルを編集:

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:4001
```

**注意**: LAN経由でアクセスする場合は、IPアドレスに変更してください:

```env
NEXT_PUBLIC_BACKEND_URL=http://192.168.x.x:4001
```

## 4. sync_claude のセットアップ

TestPilotはsync_claudeを経由してClaude CLIを操作します。

### sync_claude のインストール

```bash
cd ../sync_claude
npm install
npm run build
```

### sync_claude の起動

```bash
npm start
# または
node dist/index.js --port 4002
```

## 5. Chrome DevTools MCP の設定

### Chrome をリモートデバッグモードで起動

```bash
# macOS
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222

# Windows
"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222

# Linux
google-chrome --remote-debugging-port=9222
```

### MCP設定ファイルの確認

`mcp_config.json` が正しく設定されていることを確認:

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": ["-y", "chrome-devtools-mcp"],
      "env": {
        "CHROME_DEVTOOLS_PORT": "9222"
      }
    }
  }
}
```

## 6. サーバーの起動

### バックエンドサーバー

```bash
cd backend
npm run dev
```

サーバーが `http://localhost:4001` で起動します。

### フロントエンドサーバー

```bash
cd frontend
npm run dev
```

フロントエンドが `http://localhost:4000` で起動します。

## 7. 動作確認

1. ブラウザで `http://localhost:4000` にアクセス
2. ヘッダーの接続状態が「接続中」になっていることを確認
3. チャット入力欄にメッセージを入力して送信
4. パーミッションダイアログが表示されたら「許可」または「常に許可」をクリック

## 起動順序まとめ

1. Chrome（リモートデバッグモード）
2. sync_claude
3. バックエンド
4. フロントエンド

## ポート一覧

| サービス | ポート | 説明 |
|---------|-------|------|
| フロントエンド | 4000 | Next.js アプリ |
| バックエンド | 4001 | Express + Socket.IO |
| sync_claude | 4002 | Claude CLI ラッパー |
| Chrome DevTools | 9222 | リモートデバッグポート |

## 次のステップ

- [使い方ガイド](./usage-guide.md) - 基本的な操作方法
- [トラブルシューティング](./troubleshooting.md) - よくある問題と解決方法
