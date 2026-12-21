// Sign in with Lichess: OAuth 2 authorization code + PKCE, run in a popup
// like Google's. Lichess needs no client registration or secret — any
// client_id works, and the redirect URI just has to match between the two
// requests. The popup lands on /lichess-callback.html, which posts the
// code back here; we trade it for an access token (Lichess allows that
// from the browser) and hand the token to our backend, which checks it
// against Lichess's /api/account. No scopes: reading who you are needs none.

const LICHESS_HOST = import.meta.env.VITE_LICHESS_HOST || 'https://lichess.org';
const CLIENT_ID = import.meta.env.VITE_LICHESS_CLIENT_ID || 'chessrepeat';
export const LICHESS_CALLBACK_MESSAGE = 'chessrepeat:lichess-callback';

// Thrown when the person closes the popup or denies access — a non-error
// the modal should stay quiet about.
export class LichessCancelled extends Error {}

function base64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function randomString(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}

async function challengeFor(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(digest));
}

// Waits for the callback page to post {code, state}, or for the popup to
// close without doing so.
function awaitCallback(
  popup: Window,
): Promise<{ code: string | null; state: string | null; error: string | null }> {
  return new Promise((resolve, reject) => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== LICHESS_CALLBACK_MESSAGE) return;
      cleanup();
      resolve(e.data);
    };
    const poll = window.setInterval(() => {
      if (popup.closed) {
        cleanup();
        reject(new LichessCancelled());
      }
    }, 500);
    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(poll);
    };
    window.addEventListener('message', onMessage);
  });
}

/** Runs the Lichess consent popup and returns an access token. */
export async function getLichessAccessToken(): Promise<string> {
  // Opened before any await so the browser counts it as part of the click.
  const popup = window.open('about:blank', 'lichess-login', 'width=500,height=700');
  if (!popup) throw new Error('Your browser blocked the sign-in popup.');

  const verifier = randomString();
  const state = randomString();
  const redirectUri = `${window.location.origin}/lichess-callback.html`;

  const url = new URL(`${LICHESS_HOST}/oauth`);
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: redirectUri,
    code_challenge_method: 'S256',
    code_challenge: await challengeFor(verifier),
    state,
  }).toString();
  popup.location.href = url.toString();

  const result = await awaitCallback(popup);
  if (result.error === 'access_denied') throw new LichessCancelled();
  if (result.error || !result.code) throw new Error('Lichess sign-in failed. Try again.');
  if (result.state !== state) throw new Error('Lichess sign-in failed. Try again.');

  const res = await fetch(`${LICHESS_HOST}/api/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: result.code,
      code_verifier: verifier,
      redirect_uri: redirectUri,
      client_id: CLIENT_ID,
    }),
  });
  if (!res.ok) throw new Error('Lichess sign-in failed. Try again.');
  const data = await res.json();
  if (!data.access_token) throw new Error('Lichess sign-in failed. Try again.');
  return data.access_token as string;
}

/** Best-effort revoke once our own session exists; we don't keep the token. */
export function revokeLichessToken(token: string) {
  fetch(`${LICHESS_HOST}/api/token`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
}
