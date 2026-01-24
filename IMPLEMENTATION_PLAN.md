# Firebase認証 & Firestore ユーザーデータ保存 実装計画

## 概要

Firebase を使用してフロントエンド完結型の実装:
1. **Firebase Authentication** - Googleログイン
2. **Cloud Firestore** - ユーザーごとのセッション(generation_id)保存
3. **ジョブ先行保存** - job_id を先に保存してリロード耐性を確保

---

## アーキテクチャ

```
┌─────────────────────────────────────────────────────────────────┐
│                    目標の構成                                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   ブラウザ (React)                                               │
│       │                                                         │
│       ├──► Firebase Auth ◄──── Google OAuth                     │
│       │         │                                               │
│       │         ▼                                               │
│       ├──► Cloud Firestore (ユーザーデータ)                      │
│       │         └─ users/{uid}/sessions/{generationId}          │
│       │                                                         │
│       └──► Next.js API Routes ──► 外部バックエンドAPI            │
│                 (動画生成・取得は既存のまま)                      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Firestoreデータ構造

```
firestore/
└── users/
    └── {uid}/                          # Firebase Auth UID
        └── sessions/
            └── {generationId}/         # バックエンドのgeneration_id (文字列)
                ├── generationId: number
                ├── title: string
                ├── status: string      # "idle" | "pending" | "running" | "completed" | "failed"
                ├── phase: string       # "idle" | "planning" | "plan_review" | "generating" | "completed" | "failed"
                ├── jobId: string | null
                ├── videoId: string | null
                ├── planContent: string | null  # JSON文字列
                ├── createdAt: timestamp
                ├── updatedAt: timestamp
                └── messages/           # サブコレクション
                    └── {messageId}/
                        ├── type: string
                        ├── content: string
                        ├── videoId: string | null
                        ├── status: string | null
                        ├── currentStep: string | null
                        ├── progress: number | null
                        └── createdAt: timestamp
```

### 保存するデータ（最小限）

| フィールド | 用途 |
|-----------|------|
| `generationId` | バックエンドAPIとの紐付け |
| `jobId` | リロード後のジョブ再開監視 |
| `videoId` | 動画取得用 |
| `title` | セッション一覧表示 |
| `status`, `phase` | 状態復元 |
| `planContent` | プランレビュー状態の復元 |
| `messages` | チャット履歴（UIのみ、動画URLは含まない） |

### 保存しないデータ

- `videoUrl` - 毎回 `videoId` から取得
- 動画バイナリデータ - バックエンドに保存済み

---

## 実装フェーズ

### Phase 1: Firebase セットアップ

| # | タスク | 詳細 |
|---|-------|------|
| 1.1 | Firebase プロジェクト作成 | Firebase Console で作成 |
| 1.2 | Firebase SDK インストール | `npm install firebase` |
| 1.3 | Firebase 設定ファイル作成 | `app/lib/firebase.ts` |
| 1.4 | 環境変数設定 | `.env.local` に Firebase 設定追加 |
| 1.5 | Firestore セキュリティルール設定 | ユーザー自身のデータのみアクセス可能 |

### Phase 2: 認証実装

| # | タスク | 詳細 |
|---|-------|------|
| 2.1 | AuthContext 作成 | `app/context/AuthContext.tsx` |
| 2.2 | LoginButton コンポーネント | Google ログインボタン |
| 2.3 | UserMenu コンポーネント | ユーザー情報・ログアウト |
| 2.4 | Headers 更新 | 認証 UI 追加 |

### Phase 3: Firestore 連携

| # | タスク | 詳細 |
|---|-------|------|
| 3.1 | Firestore サービス作成 | `app/lib/firestore-service.ts` |
| 3.2 | セッション CRUD 関数 | 作成・読取・更新・削除 |
| 3.3 | メッセージ CRUD 関数 | 作成・読取 |

### Phase 4: VideoGenerationContext 統合

| # | タスク | 詳細 |
|---|-------|------|
| 4.1 | ジョブ先行保存 | job 作成時に即座に Firestore 保存 |
| 4.2 | リロード時の状態復元 | jobId があれば SSE 再接続 |
| 4.3 | 完了時の更新 | videoId 保存、status 更新 |
| 4.4 | ハイブリッドストレージ | ログイン: Firestore / 未ログイン: localStorage |

### Phase 5: マイグレーション

| # | タスク | 詳細 |
|---|-------|------|
| 5.1 | localStorage → Firestore 移行 | 初回ログイン時に自動移行 |

---

## 詳細TODO

### Phase 1: Firebase セットアップ

```bash
# 1.2 インストール
npm install firebase
```

```typescript
// 1.3 app/lib/firebase.ts
import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);
export const db = getFirestore(app);
```

```bash
# 1.4 .env.local
NEXT_PUBLIC_FIREBASE_API_KEY=xxx
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=xxx.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=xxx
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=xxx.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=xxx
NEXT_PUBLIC_FIREBASE_APP_ID=xxx
```

```javascript
// 1.5 Firestore Security Rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/sessions/{sessionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      match /messages/{messageId} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

### Phase 2-5: 詳細は実装時に

---

## ジョブ先行保存フロー

```
┌─────────────────────────────────────────────────────────────────┐
│                 ジョブ先行保存によるリロード耐性                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  1. ユーザーがメッセージ送信                                      │
│        │                                                        │
│        ▼                                                        │
│  2. バックエンドAPIにジョブ作成リクエスト                          │
│        │                                                        │
│        ▼                                                        │
│  3. job_id を受け取る                                            │
│        │                                                        │
│        ▼                                                        │
│  4. 【即座に】Firestore に保存 ─────────────────┐               │
│     {                                           │               │
│       generationId: null (未確定),              │               │
│       jobId: "xxx",                             │               │
│       status: "pending",                        │               │
│       phase: "generating"                       │               │
│     }                                           │               │
│        │                                        │               │
│        ▼                                        │               │
│  5. SSE で進捗監視開始                           │               │
│        │                                        │               │
│        │  ←─── リロード発生！ ────────────────┤               │
│        │                                        │               │
│        ▼                                        ▼               │
│  6. 完了時: Firestore 更新            リロード後:               │
│     {                                  Firestore から復元        │
│       generationId: 123,               jobId があれば            │
│       videoId: "abc",                  SSE 再接続                │
│       status: "completed"                                       │
│     }                                                           │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## ファイル構成（実装後）

```
app/
├── components/
│   ├── auth/
│   │   ├── LoginButton.tsx       # Google ログインボタン
│   │   └── UserMenu.tsx          # ユーザーメニュー（ログアウト等）
│   ├── chat/                      # 既存
│   └── Headers.tsx               # 更新: 認証 UI 追加
├── context/
│   ├── AuthContext.tsx           # 新規: Firebase Auth コンテキスト
│   └── VideoGenerationContext.tsx # 更新: Firestore 連携
├── lib/
│   ├── animationApi.ts           # 既存
│   ├── firebase.ts               # 新規: Firebase 初期化
│   └── firestore-service.ts      # 新規: Firestore 操作
├── type/
│   └── apiTypes.ts               # 更新: Firestore 用型追加
└── page.tsx                       # 既存
```

---

## 環境変数

```bash
# .env.local

# Firebase (フロントエンドで使用するため NEXT_PUBLIC_ プレフィックス)
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id

# 既存
API_URL=https://animation-generator.yuma-dev.uk
```

---

## Firebase Console 設定手順

### 1. プロジェクト作成
1. https://console.firebase.google.com/ にアクセス
2. 「プロジェクトを追加」
3. プロジェクト名: `physiquest-animation`
4. Google Analytics は任意

### 2. Authentication 有効化
1. 左メニュー「Authentication」
2. 「始める」
3. 「Sign-in method」タブ
4. 「Google」を有効化
5. プロジェクトサポートメール設定

### 3. Firestore 有効化
1. 左メニュー「Firestore Database」
2. 「データベースの作成」
3. 本番モード（後でルール設定）
4. ロケーション: `asia-northeast1` (東京)

### 4. ウェブアプリ登録
1. プロジェクト概要 → 「ウェブ」アイコン
2. アプリのニックネーム: `physiquest-web`
3. Firebase Hosting は任意
4. 設定オブジェクトをコピー → `.env.local` に設定

### 5. セキュリティルール設定
1. Firestore → 「ルール」タブ
2. 上記のルールをコピー＆ペースト
3. 「公開」

---

## 次のステップ

1. **Firebase Console でプロジェクト作成** （手動）
2. **環境変数を `.env.local` に設定** （手動）
3. **Phase 1-5 を実装** （私が行う）

Firebase プロジェクトの作成と環境変数の設定が完了したら教えてください。実装を開始します。
