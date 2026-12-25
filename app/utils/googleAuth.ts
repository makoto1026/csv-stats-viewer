import type { GoogleOAuth2, TokenResponse } from '../types/googleAuth.types';

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';
const SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
const EXPIRY_MARGIN_MS = 60_000;

export const GOOGLE_AUTH_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

export interface AccessToken {
  value: string;
  expiresAt: number;
}

export function isTokenValid(token: AccessToken | null): token is AccessToken {
  return token !== null && Date.now() < token.expiresAt;
}

/**
 * Googleのログイン画面を開き、スプレッドシートを読み取るためのトークンを取得
 * ポップアップがブロックされないよう、クリック操作の中から直接呼び出すこと
 */
export function requestAccessToken(): Promise<AccessToken> {
  const oauth2 = window.google?.accounts.oauth2;

  if (!CLIENT_ID) {
    return Promise.reject(new Error('ログインの設定が完了していません。管理者に連絡してください'));
  }
  if (!oauth2) {
    return Promise.reject(new Error('ログインの準備中です。少し待ってからもう一度お試しください'));
  }

  return new Promise((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (response) => {
        try {
          resolve(toAccessToken(response, oauth2));
        } catch (error) {
          reject(error);
        }
      },
      error_callback: ({ type }) => reject(new Error(getPopupErrorMessage(type))),
    });
    client.requestAccessToken();
  });
}

function toAccessToken(response: TokenResponse, oauth2: GoogleOAuth2): AccessToken {
  if (response.error || !response.access_token) {
    throw new Error('ログインできませんでした。もう一度お試しください');
  }
  if (!oauth2.hasGrantedAllScopes(response, SCOPE)) {
    throw new Error('スプレッドシートの閲覧を許可してください');
  }

  const lifetimeMs = Number(response.expires_in ?? 0) * 1000;
  return {
    value: response.access_token,
    expiresAt: Date.now() + lifetimeMs - EXPIRY_MARGIN_MS,
  };
}

function getPopupErrorMessage(type: string): string {
  if (type === 'popup_failed_to_open') {
    return 'ログイン画面を開けませんでした。ポップアップを許可してください';
  }
  if (type === 'popup_closed') {
    return 'ログイン画面が閉じられました。もう一度お試しください';
  }
  return 'ログインできませんでした。もう一度お試しください';
}
