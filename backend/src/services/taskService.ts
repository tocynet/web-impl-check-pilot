/**
 * タスクベースのブラウザ操作サービス
 * 各タスクを個別のプロンプトで実行し、構造化されたレスポンスを期待する
 */

import { ClaudeCliService } from './claudeCliService.js'
import { v4 as uuidv4 } from 'uuid'
import type { LayoutNode, FormData, Screenshot } from '../types/index.js'

// タスク結果の型定義
export interface NavigateResult {
  success: boolean
  url: string
  title?: string
  error?: string
}

export interface ScreenshotResult {
  success: boolean
  screenshot?: Screenshot
  error?: string
}

export interface LayoutResult {
  success: boolean
  nodes: LayoutNode[]
  error?: string
}

export interface FormResult {
  success: boolean
  forms: FormData[]
  error?: string
}

export interface LinkResult {
  success: boolean
  links: Array<{
    id: string
    url: string
    text: string
    href: string
    absoluteUrl: string
    cssSelector: string
    isExternal: boolean
  }>
  error?: string
}

// タスクプロンプト生成関数
export const TaskPrompts = {
  // URL遷移タスク
  navigate: (url: string) => `
以下のURLに遷移してください。

【URL】
${url}

【手順】
1. mcp__chrome-devtools__navigate_page を使用してURLを開く
2. ページが完全に読み込まれるまで待機

【レスポンス形式】
必ず以下のJSON形式で結果を返してください（他のテキストは不要）：
\`\`\`json
{"success": true, "url": "実際に開いたURL", "title": "ページタイトル"}
\`\`\`
エラー時：
\`\`\`json
{"success": false, "error": "エラーメッセージ"}
\`\`\`
`,

  // スクリーンショット撮影タスク
  screenshot: () => `
現在のページのスクリーンショットを撮影してください。

【手順】
1. mcp__chrome-devtools__take_screenshot を使用してスクリーンショットを撮影（fullPage: true）

【レスポンス形式】
スクリーンショットが撮影されたら、以下のJSON形式で返してください：
\`\`\`json
{"success": true}
\`\`\`
エラー時：
\`\`\`json
{"success": false, "error": "エラーメッセージ"}
\`\`\`
`,

  // レイアウト解析タスク
  analyzeLayout: () => `
現在のページのレイアウト構造を解析してください。

【手順】
mcp__chrome-devtools__evaluate_script を使用して以下のJavaScriptを実行：

\`\`\`javascript
(function() {
  const blockTags = ['header', 'nav', 'main', 'section', 'article', 'aside', 'footer', 'div'];
  let nodeId = 0;
  function getSelector(el) {
    if (el.id) return '#' + el.id;
    let path = el.tagName.toLowerCase();
    if (el.className) path += '.' + el.className.split(' ').filter(c => c).join('.');
    return path;
  }
  function processElement(el, depth) {
    if (depth > 3) return null;
    const tagName = el.tagName.toLowerCase();
    if (!blockTags.includes(tagName)) return null;
    const children = [];
    for (const child of el.children) {
      const childNode = processElement(child, depth + 1);
      if (childNode) children.push(childNode);
    }
    return {
      id: 'node-' + (nodeId++),
      tagName: tagName,
      attributes: { id: el.id || undefined, className: el.className || undefined },
      cssSelector: getSelector(el),
      childCount: el.children.length,
      children: children.length > 0 ? children : undefined,
      isBlock: true
    };
  }
  const results = [];
  for (const child of document.body.children) {
    const node = processElement(child, 0);
    if (node) results.push(node);
  }
  return JSON.stringify(results);
})()
\`\`\`

【レスポンス形式】
必ず以下のJSON形式で結果を返してください：
\`\`\`json
{"success": true, "nodes": [スクリプトの実行結果]}
\`\`\`
`,

  // フォーム解析タスク
  analyzeForms: () => `
現在のページのフォームを解析してください。

【手順】
mcp__chrome-devtools__evaluate_script を使用して以下のJavaScriptを実行：

\`\`\`javascript
(function() {
  function getFieldLabel(field) {
    if (field.id) {
      const labelFor = document.querySelector('label[for="' + field.id + '"]');
      if (labelFor) return labelFor.textContent.trim();
    }
    const parentLabel = field.closest('label');
    if (parentLabel) {
      const text = parentLabel.textContent.replace(field.value || '', '').trim();
      if (text) return text;
    }
    if (field.getAttribute('aria-label')) return field.getAttribute('aria-label');
    if (field.placeholder) return field.placeholder;
    if (field.name) return field.name;
    return undefined;
  }
  const forms = document.querySelectorAll('form');
  const result = Array.from(forms).map((form, formIdx) => {
    const fields = form.querySelectorAll('input, select, textarea, button');
    return {
      id: form.id || undefined,
      name: form.name || undefined,
      action: form.action || undefined,
      method: form.method || 'get',
      cssSelector: form.id ? '#' + form.id : 'form:nth-of-type(' + (formIdx + 1) + ')',
      fields: Array.from(fields).map((field, fieldIdx) => {
        const tagName = field.tagName.toLowerCase();
        const type = field.type || (tagName === 'select' ? 'select' : tagName === 'textarea' ? 'textarea' : 'text');
        return {
          type, tagName,
          name: field.name || undefined,
          id: field.id || undefined,
          label: getFieldLabel(field),
          required: field.required || false,
          cssSelector: field.id ? '#' + field.id : (field.name ? '[name="' + field.name + '"]' : tagName + ':nth-of-type(' + (fieldIdx + 1) + ')')
        };
      })
    };
  });
  return JSON.stringify(result);
})()
\`\`\`

【レスポンス形式】
必ず以下のJSON形式で結果を返してください：
\`\`\`json
{"success": true, "forms": [スクリプトの実行結果]}
\`\`\`
`,

  // リンク抽出タスク
  extractLinks: () => `
現在のページのリンクを抽出してください。

【手順】
mcp__chrome-devtools__evaluate_script を使用して以下のJavaScriptを実行：

\`\`\`javascript
(function() {
  const links = Array.from(document.querySelectorAll('a[href]')).map((a, i) => ({
    id: 'link-' + i,
    url: a.href,
    text: a.textContent?.trim() || '',
    href: a.getAttribute('href') || '',
    absoluteUrl: a.href,
    cssSelector: a.id ? '#' + a.id : 'a[href="' + a.getAttribute('href') + '"]',
    isExternal: a.hostname !== window.location.hostname
  }));
  return JSON.stringify(links);
})()
\`\`\`

【レスポンス形式】
必ず以下のJSON形式で結果を返してください：
\`\`\`json
{"success": true, "links": [スクリプトの実行結果]}
\`\`\`
`,

  // ページ解析（遷移＋スクショ＋レイアウト＋フォーム）を順次実行
  analyzePageSequence: (url: string) => `
以下の手順でページを解析してください。各ステップの完了後に結果を報告してください。

【対象URL】
${url}

【実行手順】
1. navigate_page でURLを開き、ページ読み込み完了を待つ
2. take_screenshot でスクリーンショットを撮影
3. evaluate_script でレイアウト構造を取得
4. evaluate_script でフォーム情報を取得

【レスポンス形式】
各ステップ完了後、以下の形式で報告してください：

ステップ1完了時：
\`\`\`json
{"step": "navigate", "success": true, "url": "実際のURL", "title": "タイトル"}
\`\`\`

ステップ2完了時：
\`\`\`json
{"step": "screenshot", "success": true}
\`\`\`

ステップ3完了時：
\`\`\`json
{"step": "layout", "success": true, "nodes": [...]}
\`\`\`

ステップ4完了時：
\`\`\`json
{"step": "forms", "success": true, "forms": [...]}
\`\`\`

最後に全体の完了を報告：
\`\`\`json
{"step": "complete", "success": true}
\`\`\`
`,

  // クロールタスク（複数URL順次処理）
  crawlPages: (urls: string[]) => `
以下の${urls.length}件のURLを順番に処理してください。

【対象URL一覧】
${urls.map((url, i) => `${i + 1}. ${url}`).join('\n')}

【各URLでの処理手順】
1. navigate_page でURLを開く
2. take_screenshot でスクリーンショット撮影
3. evaluate_script でレイアウト解析
4. evaluate_script でフォーム解析

【レスポンス形式】
各URLの処理開始時：
\`\`\`json
{"event": "page_start", "index": 1, "total": ${urls.length}, "url": "処理中のURL"}
\`\`\`

各URLの処理完了時：
\`\`\`json
{"event": "page_complete", "index": 1, "total": ${urls.length}, "url": "処理したURL", "title": "タイトル", "layout_count": 5, "form_count": 1}
\`\`\`

全URL処理完了時：
\`\`\`json
{"event": "crawl_complete", "total": ${urls.length}, "success_count": ${urls.length}}
\`\`\`
`,
}

// タスク結果をパースする関数
export function parseTaskResponse(text: string): Record<string, unknown> | null {
  // JSON部分を抽出
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) ||
                    text.match(/(\{[\s\S]*?\})/)
  if (!jsonMatch) return null

  try {
    return JSON.parse(jsonMatch[1])
  } catch {
    return null
  }
}

// ステップイベントの型
export interface StepEvent {
  step: 'navigate' | 'screenshot' | 'layout' | 'forms' | 'complete'
  success: boolean
  url?: string
  title?: string
  nodes?: LayoutNode[]
  forms?: FormData[]
  error?: string
}

// クロールイベントの型
export interface CrawlEvent {
  event: 'page_start' | 'page_complete' | 'crawl_complete'
  index?: number
  total: number
  url?: string
  title?: string
  layout_count?: number
  form_count?: number
  success_count?: number
}
