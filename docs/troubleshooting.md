# Web Flow Sequencer トラブルシューティング

## 接続関連

### ステータスバーに「切断」と表示される

**原因**: バックエンドサーバーに接続できていません。

**解決方法**:
1. サーバーが起動しているか確認
   ```bash
   ./scripts/daemon.sh status
   ```
2. ポート4001が使用されていないか確認
   ```bash
   lsof -i :4001
   ```
3. サーバーを再起動
   ```bash
   ./scripts/daemon.sh restart
   ```

### WebSocket接続エラー

**原因**: WebSocket接続に失敗しています。

**解決方法**:
1. バックエンドサーバーのログを確認
   ```bash
   ./scripts/daemon.sh logs backend
   ```
2. CORSエラーの場合、`backend/src/server.ts` の `allowedOrigins` にアクセス元を追加
   ```typescript
   const allowedOrigins = [
     'http://localhost:4000',
     'http://192.168.x.x:4000', // 追加
   ]
   ```

## Chrome DevTools MCP 関連

### Chromeに接続できない

**原因**: Chrome DevTools MCPがChromeに接続できていません。

**解決方法**:
1. Chromeがリモートデバッグモードで起動しているか確認
   ```bash
   # macOS
   /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222
   ```
2. ポート9222が開いているか確認
   ```bash
   curl http://localhost:9222/json/version
   ```
3. 既存のChromeプロセスをすべて終了してから再起動

### ページ遷移後に応答がない

**原因**: Claude CLIがツール承認待ちの状態になっています。

**解決方法**:
1. Claude CLI側でパーミッション自動承認が設定されているか確認
2. バックエンドログでエラーを確認
   ```bash
   ./scripts/daemon.sh logs backend
   ```

## チャット関連

### メッセージを送信しても応答がない

**原因**: Claude CLIが起動していない、またはエラーが発生しています。

**解決方法**:
1. バックエンドログを確認
   ```bash
   ./scripts/daemon.sh logs backend
   ```
2. Claude CLIの認証状態を確認
   ```bash
   claude --version
   ```

### 応答が途中で止まる

**原因**: ツール実行中にエラーが発生しています。

**解決方法**:
1. バックエンドログでエラー詳細を確認
2. Chromeのリモートデバッグ接続を確認

## スクリーンショット関連

### スクリーンショットが表示されない

**原因**: スクリーンショットの保存または送信に失敗しています。

**解決方法**:
1. `data/screenshots/` ディレクトリが存在するか確認
2. ディレクトリの書き込み権限を確認
3. バックエンドログでエラーを確認

### スクリーンショットが古い

**原因**: キャッシュされた画像が表示されています。

**解決方法**:
1. ブラウザをハードリロード（Cmd+Shift+R / Ctrl+Shift+R）
2. 新しいスクリーンショットを撮影

## ネットワーク関連

### LAN経由でアクセスできない

**原因**: CORS設定またはファイアウォールの問題です。

**解決方法**:
1. バックエンドの `allowedOrigins` にアクセス元IPを追加
2. フロントエンドの環境変数 `NEXT_PUBLIC_BACKEND_URL` をLAN IPに変更
3. ファイアウォールでポート4000, 4001を許可

## ログの確認方法

### デーモンログ

```bash
# 全てのログ
./scripts/daemon.sh logs

# バックエンドのみ
./scripts/daemon.sh logs backend

# フロントエンドのみ
./scripts/daemon.sh logs frontend
```

### ログファイルの場所

- バックエンド: `logs/backend.log`, `logs/backend.error.log`
- フロントエンド: `logs/frontend.log`, `logs/frontend.error.log`

### ブラウザコンソール

ブラウザの開発者ツール > Console タブで確認できます。

## よくある質問

### Q: MCPツールはどこで設定できますか？

A: `mcp_config.json` ファイルで設定します。

### Q: 複数のブラウザタブを操作できますか？

A: はい、MCPの `list_pages` ツールでタブ一覧を取得し、`select_page` で切り替えできます。

### Q: セッションデータはどこに保存されますか？

A: `sessions/` ディレクトリにJSON形式で保存されます。スクリーンショットは `data/screenshots/` に保存されます。

### Q: デーモンを完全に停止するには？

A: 以下を実行してください：
```bash
./scripts/daemon.sh stop
```

ポートがまだ使用中の場合：
```bash
lsof -ti :4000 | xargs kill -9
lsof -ti :4001 | xargs kill -9
```
