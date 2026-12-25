export interface TokenResponse {
  access_token?: string;
  expires_in?: number | string;
  error?: string;
}

export interface TokenClient {
  requestAccessToken: () => void;
}

export interface TokenClientConfig {
  client_id: string;
  scope: string;
  callback: (response: TokenResponse) => void;
  error_callback?: (error: { type: string }) => void;
}

export interface GoogleOAuth2 {
  initTokenClient: (config: TokenClientConfig) => TokenClient;
  hasGrantedAllScopes: (response: TokenResponse, scope: string) => boolean;
}

declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOAuth2 } };
  }
}
