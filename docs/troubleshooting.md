# TestPilot トラブルシューティング

## 接続関連

### ヘッダーに「切断」と表示される

**原因**: バックエンドサーバーに接続できていません。

**解決方法**:
1. バックエンドサーバーが起動しているか確認
   ```bash
   cd backend && npm run dev
   ```
2. ポート4001が使用されていないか確認
   ```bash
   lsof -i :4001
   ```
3. フロントエンドの `.env.local` の `NEXT_PUBLIC_BACKEND_URL` が正しいか確認

### 「サーバーに接続できません」トーストが表示される

**原因**: WebSocket接続に失敗しています。

**解決方法**:
1. バックエンドサーバーのログを確認
2. CORSエラーの場合、`backend/src/server.ts` の `allowedOrigins` にアクセス元を追加
   ```typescript
   const allowedOrigins = [
     'http://localhost:4000',
     'http://192.168.x.x:4000', // 追加
   ]
   ```

## Chrome DevTools MCP 関連

### MCPツールが「failed」状態になる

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

### 「Permission request received」後に応答がない

**原因**: パーミッションダイアログで承認していない、またはsync_claudeとの連携に問題があります。

**解決方法**:
1. ブラウザのコンソールでエラーを確認
2. パーミッションダイアログが表示されたら「許可」をクリック
3. sync_claudeが起動しているか確認
   ```bash
   curl http://localhost:4002/health
   ```

## パーミッション関連

### パーミッションダイアログが表示されない

**原因**: WebSocketでイベントを受信できていません。

**解決方法**:
1. ブラウザのコンソールで以下のログを確認:
   - `Permission request received in WebSocket Provider: {...}`
   - `PermissionDialogContainer render, pendingRequests: 1 [...]`
2. WebSocket接続状態を確認（ヘッダーの接続状態）
3. バックエンドログで `Broadcasting permission request:` を確認

### 「常に許可」したツールを再度確認した���

**原因**: sync_claudeの自動承認リストに追加されています。

**解決方法**:
sync_claudeの設定ファイルまたはAPIで自動承認リストを確認・編集してください。

## チャット関連

### メッセージを送信しても応答がない

**原因**: Claude CLIが起動していない、またはエラーが発生しています。

**解決方法**:
1. バックエンドログで `Chat message received:` を確認
2. sync_claudeが起動している��確認
3. Claude CLIの認証状態を確認

### 応答が途中で止まる

**原因**: ツール承認待ちの状態になっています。

**解決方法**:
1. パーミッションダイアログを確認して承認
2. バックエンドログで `Tool use:` を確認

### 「エラーが発生しました」トーストが表示される

**原因**: Claude CLIまたはMCPでエラーが発生しています。

**解決方法**:
1. バックエンドログでエラー詳細を確認
2. sync_claudeのログを確認
3. MCPの接続状態を確認

## スクリーンショット関連

### スクリーンショットが表示されない

**原因**: スクリーンショットの保存または送信に失敗しています。

**解決方法**:
1. `data/screenshots/` ディレクトリが存在するか確認
2. ディレクトリの書き込み権限を確認
3. バックエンドログでエラーを確認

## ネットワーク関連

### LAN経由でアクセスできない

**原因**: CORS設定またはファイアウォールの問題です。

**解決方法**:
1. バックエンドの `allowedOrigins` にアクセス元IPを追加
2. フロントエンドの `NEXT_PUBLIC_BACKEND_URL` をLAN IPに変更
3. ファイアウォールでポート4000, 4001を許可

## ログの確認方法

### バックエンドログ

```bash
cd backend && npm run dev
```

コンソールに出力されます。

### フロントエンドログ

ブラウザの開発者ツール > Console タブ

### sync_claude ログ

sync_claudeを起動したターミナルで確認できます。

## よくある質問

### Q: MCPツールはどこで設定できますか？

A: `mcp_config.json` ファイルで設定します。

### Q: 自動承認をリセットするには？

A: sync_claudeの設定��編集するか、再起動してください。

### Q: 複数のブラウザタブを操作できますか？

A: はい、MCPの `list_pages` ツールでタブ一覧を取得し、`select_page` で切り替えできます。

### Q: セッションデータはどこに保存されますか？

A: `data/sessions/` ディレクトリにJSON形式で保存されます。
