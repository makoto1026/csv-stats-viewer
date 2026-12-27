# Googleログイン対応 実装計画

## 概要

回答シートを、ログインしたGoogleアカウントの権限で読み込むように変更する。シートの閲覧権限がある人だけが集計を見られるようになる。

## 動作

1. 画面を開くとログイン画面を表示する
2. 「Googleでログイン」を押すと、スプレッドシートの閲覧だけを許可する画面が開く
3. ログイン後、Sheets APIで回答シートの先頭のシートを読み込む

- 閲覧権限がないアカウント、有効期限切れの場合は、理由を表示してログイン画面へ戻す
- トークンはメモリ内だけで保持し、画面を閉じるか再読み込みすると破棄する

## 主なファイル

- `app/utils/googleAuth.ts`: トークンの取得と有効期限の判定
- `app/utils/sheetsLoader.ts`: Sheets APIからの読み込み
- `app/components/LoginScreen.tsx`: ログイン画面

## Google Cloudの設定

プロジェクト`bunseki-kun-a0540`で行う。

1. Google Sheets APIを有効にする
2. OAuth同意画面を設定する。対象が「外部」で公開状態が「テスト」の場合は、利用者をテストユーザーに追加する
3. OAuthクライアントID（ウェブ アプリケーション）を作成し、承認済みのJavaScript生成元に次を登録する
   - `https://bunseki-kun-a0540.web.app`
   - `https://bunseki-kun-a0540.firebaseapp.com`
   - `http://localhost:3000`
4. クライアントIDを`.env`に設定する。ブラウザに公開される値のためコミットしてよい。クライアントシークレットは使わない

```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
```

値はビルド時に埋め込まれるため、変更したらビルド、公開し直す。

## 公開手順

1. 利用者に回答シートの閲覧権限を付ける
2. `npm run build`でビルドし、`npx firebase-tools deploy --only hosting --project bunseki-kun-a0540`で公開する
3. ログインして集計が表示されることを確認する
