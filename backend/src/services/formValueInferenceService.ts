/**
 * フォームフィールドのラベル/name/type/placeholderからサンプル値を推論するサービス
 */

interface FieldInfo {
  type?: string
  name?: string
  id?: string
  label?: string
  placeholder?: string
}

interface InferencePattern {
  patterns: RegExp[]
  value: string
}

// 推論パターン定義（優先度順）
const inferencePatterns: InferencePattern[] = [
  // メールアドレス
  {
    patterns: [/mail/i, /email/i, /e-mail/i, /メール/],
    value: 'test@example.com',
  },
  // 電話番号
  {
    patterns: [/tel/i, /phone/i, /電話/, /携帯/],
    value: '090-1234-5678',
  },
  // 郵便番号
  {
    patterns: [/zip/i, /postal/i, /郵便番号/, /〒/],
    value: '150-0001',
  },
  // 姓（ファミリーネーム）
  {
    patterns: [/lastname/i, /family.?name/i, /surname/i, /姓/, /苗字/, /名字/],
    value: '山田',
  },
  // 名（ファーストネーム）
  {
    patterns: [/firstname/i, /given.?name/i, /名前/, /^名$/],
    value: '太郎',
  },
  // フルネーム
  {
    patterns: [/fullname/i, /full.?name/i, /^name$/i, /氏名/, /お名前/],
    value: '山田太郎',
  },
  // フリガナ（姓）
  {
    patterns: [/lastnamekana/i, /familykana/i, /セイ/, /姓.*カナ/, /姓.*フリガナ/],
    value: 'ヤマダ',
  },
  // フリガナ（名）
  {
    patterns: [/firstnamekana/i, /givenkana/i, /メイ/, /名.*カナ/, /名.*フリガナ/],
    value: 'タロウ',
  },
  // フリガナ（フル）
  {
    patterns: [/kana/i, /フリガナ/, /ふりがな/, /カナ/],
    value: 'ヤマダタロウ',
  },
  // 住所（都道府県）
  {
    patterns: [/prefecture/i, /都道府県/],
    value: '東京都',
  },
  // 住所（市区町村）
  {
    patterns: [/city/i, /市区町村/],
    value: '渋谷区',
  },
  // 住所（番地）
  {
    patterns: [/street/i, /address.*1/i, /町名/, /番地/],
    value: '神南1-2-3',
  },
  // 住所（建物名）
  {
    patterns: [/building/i, /address.*2/i, /建物/, /マンション/],
    value: 'テストビル101',
  },
  // 住所（フル）
  {
    patterns: [/address/i, /住所/],
    value: '東京都渋谷区神南1-2-3 テストビル101',
  },
  // 会社名
  {
    patterns: [/company/i, /organization/i, /corp/i, /会社/, /企業/, /法人/],
    value: 'テスト株式会社',
  },
  // 部署名
  {
    patterns: [/department/i, /division/i, /部署/, /所属/],
    value: '開発部',
  },
  // 役職
  {
    patterns: [/title/i, /position/i, /役職/],
    value: '主任',
  },
  // パスワード
  {
    patterns: [/password/i, /passwd/i, /パスワード/, /暗証/],
    value: 'Test1234!',
  },
  // パスワード確認
  {
    patterns: [/confirm.*password/i, /password.*confirm/i, /パスワード.*確認/, /確認.*パスワード/],
    value: 'Test1234!',
  },
  // URL・ウェブサイト
  {
    patterns: [/url/i, /website/i, /homepage/i, /ウェブ/, /ホームページ/, /サイト/],
    value: 'https://example.com',
  },
  // 生年月日
  {
    patterns: [/birthday/i, /birth.*date/i, /dob/i, /生年月日/, /誕生日/],
    value: '1990-01-01',
  },
  // 年齢
  {
    patterns: [/^age$/i, /年齢/],
    value: '30',
  },
  // 性別
  {
    patterns: [/gender/i, /sex/i, /性別/],
    value: 'male',
  },
  // クレジットカード番号（テスト用）
  {
    patterns: [/card.*number/i, /credit.*card/i, /カード番号/],
    value: '4111111111111111',
  },
  // CVV/セキュリティコード
  {
    patterns: [/cvv/i, /cvc/i, /security.*code/i, /セキュリティ.*コード/],
    value: '123',
  },
  // 有効期限（月）
  {
    patterns: [/exp.*month/i, /有効期限.*月/],
    value: '12',
  },
  // 有効期限（年）
  {
    patterns: [/exp.*year/i, /有効期限.*年/],
    value: '2030',
  },
  // メッセージ・コメント
  {
    patterns: [/message/i, /comment/i, /inquiry/i, /メッセージ/, /コメント/, /お問い合わせ/, /内容/],
    value: 'これはテスト入力です。',
  },
  // 件名
  {
    patterns: [/subject/i, /title/i, /件名/, /タイトル/],
    value: 'テストの件名',
  },
  // ユーザー名
  {
    patterns: [/username/i, /user.*id/i, /login.*id/i, /ユーザー名/, /ユーザーID/, /ログインID/],
    value: 'testuser',
  },
  // ニックネーム
  {
    patterns: [/nickname/i, /nick/i, /ニックネーム/, /ハンドルネーム/],
    value: 'テスト太郎',
  },
]

// 入力タイプに基づくデフォルト値
const typeDefaults: Record<string, string> = {
  email: 'test@example.com',
  tel: '090-1234-5678',
  url: 'https://example.com',
  date: '1990-01-01',
  number: '100',
  password: 'Test1234!',
  search: 'テスト検索',
  text: 'テスト入力',
  textarea: 'これはテスト入力です。\n複数行にも対応しています。',
}

/**
 * フィールド情報からサンプル値を推論する
 */
export function inferFieldValue(field: FieldInfo): string | undefined {
  // 検索対象のテキストを結合
  const searchTexts = [
    field.label,
    field.name,
    field.id,
    field.placeholder,
  ].filter(Boolean) as string[]

  // パターンマッチング
  for (const { patterns, value } of inferencePatterns) {
    for (const text of searchTexts) {
      for (const pattern of patterns) {
        if (pattern.test(text)) {
          return value
        }
      }
    }
  }

  // 入力タイプに基づくデフォルト
  if (field.type && typeDefaults[field.type]) {
    return typeDefaults[field.type]
  }

  // テキスト系のデフォルト
  if (!field.type || ['text', 'textarea'].includes(field.type)) {
    return 'テスト入力'
  }

  return undefined
}

/**
 * 複数フィールドのサンプル値を一括推論
 */
export function inferFormValues(
  fields: FieldInfo[]
): Record<string, string | undefined> {
  const result: Record<string, string | undefined> = {}

  for (const field of fields) {
    const key = field.id || field.name || field.label || 'unknown'
    result[key] = inferFieldValue(field)
  }

  return result
}

export default {
  inferFieldValue,
  inferFormValues,
}
