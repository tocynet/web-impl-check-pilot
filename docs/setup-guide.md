# Web Flow Sequencer セットアップガイド

Web Flow Sequencerは、Chrome DevTools MCPを使用してブラウザを自然言語で操作できるWebフロー確認・テスト自動化補助ツールです。

## 必要な環境

- Node.js v20.0.0 以上
- npm
- Chrome / Chromium 120+
- Claude CLI（最新安定版）
- macOS 13+ または Ubuntu 22.04+

## 1. リポジトリのクローン

```bash
git clone <repository-url>
cd web-flow-sequencer
```

## 2. 依存関係のインストール

ルートディレクトリで一括インストール：

```bash
npm install
```

## 3. 環境変数の設定

```bash
cp .env.example .env
```

`.env` ファイルを編集（必要に応じて）：

```env
FRONTEND_PORT=4000
BACKEND_PORT=4001
```

## 4. Chrome DevTools MCP の設定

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

`mcp_config.json` が正しく設定されていることを確認：

```json
{
  "mcpServers": {
    "chrome-devtools": {
      "command": "npx",
      "args": ["-y", "@anthropic-ai/mcp-server-chrome-devtools@latest"],
      "env": {
        "CHROME_DEVTOOLS_PORT": "9222"
      }
    }
  }
}
```

## 5. サーバーの起動

### デーモン起動（推奨）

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
```

### フォアグラウンド起動

```bash
npm run dev
```

## 6. 動作確認

1. ブラウザで `http://localhost:4000` にアクセス
2. ステータスバーの接続状態インジケーターが緑色になっていることを確認
3. リンクタブのURL入力欄にURLを入力して「Go」ボタンをクリック
4. 自動的にChromeが起動し、ページ解析が開始されます

## 起動順序まとめ

1. Chrome（リモートデバッグモード）
2. Web Flow Sequencer（デーモンまたは `npm run dev`）

## ポート一覧

| サービス | ポート | 説明 |
|---------|-------|------|
| フロントエンド | 4000 | Next.js アプリ |
| バックエンド | 4001 | Express + Socket.IO |
| Chrome DevTools | 9222 | リモートデバッグポート |

## 次のステップ

- [使い方ガイド](./usage-guide.md) - 基本的な操作方法
- [トラブルシューティング](./troubleshooting.md) - よくある問題と解決方法
