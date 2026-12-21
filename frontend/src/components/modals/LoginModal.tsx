import { useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  type AuthProvider,
  type User as FirebaseUser,
} from 'firebase/auth';
import { SiGithub, SiLichess } from 'react-icons/si';
import { Modal } from './Modal';
import SegmentedControl from '../common/SegmentedControl';
import { firebaseAuth, githubProvider, googleProvider } from '../../lib/firebase';
import { applyLoginResponse, exchangeIdToken, exchangeLichessToken, type ExchangeResult } from '../../services/auth';
import { getLichessAccessToken, LichessCancelled, revokeLichessToken } from '../../lib/lichess';
import { AvatarUploadError, deleteAvatar, uploadAvatar } from '../../services/avatar';
import { useAuthStore, type LoginMode } from '../../store/auth';
import './LoginModal.css';

const API_URL = import.meta.env.VITE_API_URL;

type CheckState = 'idle' | 'pending' | 'available' | 'taken' | 'invalid';
// Which part of the main view an action came from, so its error shows
// beside it.
type Section = 'providers' | 'signin' | 'signup' | 'reset';

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;
const MIN_PASSWORD = 8;

// Turns a Firebase auth error into something a person can act on.
// Returns null for "the user closed the popup" style non-errors.
function describeFirebaseError(err: unknown): string | null {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with that email already exists.';
    case 'auth/weak-password':
      return `Use at least ${MIN_PASSWORD} characters.`;
    case 'auth/account-exists-with-different-credential':
      return 'That email already has an account. Sign in the way you did before.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Try again in a few minutes.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup.';
    default:
      console.error('firebase auth error', err);
      return 'Something went wrong. Try again.';
  }
}

export function LoginModal() {
  const showLogin = useAuthStore((s) => s.showLogin);
  const closeLogin = useAuthStore((s) => s.closeLogin);
  const loginMode = useAuthStore((s) => s.loginMode);

  // Log in and Register sit side by side; "forgot password" swaps the
  // whole body for the reset form.
  const [resetting, setResetting] = useState(false);
  const [mode, setMode] = useState<LoginMode>('signin');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorAt, setErrorAt] = useState<Section>('providers');
  const [resetSent, setResetSent] = useState(false);
  const loginEmailRef = useRef<HTMLInputElement>(null);
  const regEmailRef = useRef<HTMLInputElement>(null);

  // Set once Firebase has authenticated the user but the backend wants
  // a username before it creates the row. The ID token is re-read from
  // the Firebase user at submit time so it can't expire underneath us.
  const [pendingUser, setPendingUser] = useState<FirebaseUser | null>(null);
  // The Lichess counterpart: a verified access token held until the
  // username is picked, then revoked once our own session exists.
  const [pendingLichessToken, setPendingLichessToken] = useState<string | null>(null);
  const isPending = !!pendingUser || !!pendingLichessToken;
  const [pendingUsername, setPendingUsername] = useState('');
  // URL of a picture the user uploaded during this signup. Empty means
  // "none uploaded": the backend then falls back to the provider's photo
  // (Google supplies one; email/password doesn't), which is also what the
  // preview shows.
  const [uploadedPicture, setUploadedPicture] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pictureBroken, setPictureBroken] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [checkState, setCheckState] = useState<CheckState>('idle');

  // Debounced availability check. Empty input → idle; locally-invalid
  // input → invalid (no request); otherwise wait 500ms then hit the
  // backend. A request id guards against an out-of-order response
  // overwriting a newer keystroke's state.
  useEffect(() => {
    const trimmed = pendingUsername.trim().toLowerCase();
    if (!trimmed) {
      setCheckState('idle');
      return;
    }
    if (!USERNAME_RE.test(trimmed)) {
      setCheckState('invalid');
      return;
    }
    setCheckState('pending');
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/username/check?username=${encodeURIComponent(trimmed)}`, {
          signal: ctrl.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        // guard: only commit if the input still matches what we asked about
        if (pendingUsername.trim().toLowerCase() !== trimmed) return;
        if (data.available) setCheckState('available');
        else if (data.reason === 'invalid') setCheckState('invalid');
        else setCheckState('taken');
      } catch (err) {
        if ((err as any)?.name !== 'AbortError') {
          console.warn('username check failed', err);
        }
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [pendingUsername]);

  // open on the tab the caller asked for ("Log in" vs "Register")
  useEffect(() => {
    if (showLogin) setMode(loginMode);
  }, [showLogin, loginMode]);

  // and put the cursor in that tab's email field
  useEffect(() => {
    if (!showLogin) return;
    (mode === 'signup' ? regEmailRef : loginEmailRef).current?.focus();
  }, [showLogin, mode]);

  const switchTab = (next: LoginMode) => {
    setMode(next);
    setError(null);
  };

  const reset = () => {
    setResetting(false);
    setMode('signin');
    setLoginEmail('');
    setLoginPassword('');
    setRegEmail('');
    setRegPassword('');
    setResetEmail('');
    setBusy(false);
    setError(null);
    setErrorAt('providers');
    setResetSent(false);
    setPendingUser(null);
    setPendingLichessToken(null);
    setPendingUsername('');
    setUploadedPicture('');
    setUploading(false);
    setPictureBroken(false);
    setCheckState('idle');
  };

  const dismiss = () => {
    if (pendingLichessToken) revokeLichessToken(pendingLichessToken);
    reset();
    closeLogin();
  };

  const showReset = (on: boolean) => {
    setResetting(on);
    if (on) setResetEmail(loginEmail);
    setError(null);
    setResetSent(false);
  };

  // Common tail of every Firebase sign-in: swap the ID token for a
  // server session, or park the Firebase user until a username is picked.
  const finishSignIn = async (user: FirebaseUser) => {
    const idToken = await user.getIdToken();
    const result = await exchangeIdToken(idToken);
    switch (result.kind) {
      case 'ok':
        applyLoginResponse(result.data);
        reset();
        return;
      case 'needsUsername':
        setPendingUser(user);
        setUploadedPicture('');
        setPictureBroken(false);
        return;
      case 'usernameTaken':
        // can't happen without a username in the body; treat as generic
        setError('Login failed. Try again.');
        return;
      case 'error':
        setError(result.message);
        return;
    }
  };

  const run = async (fn: () => Promise<void>, at: Section = 'providers') => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setErrorAt(at);
    try {
      await fn();
    } catch (err) {
      const msg = describeFirebaseError(err);
      if (msg) setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const signInWithLichess = () =>
    run(async () => {
      let token: string;
      try {
        token = await getLichessAccessToken();
      } catch (err) {
        if (!(err instanceof LichessCancelled)) {
          setError(err instanceof Error ? err.message : 'Lichess sign-in failed. Try again.');
        }
        return;
      }
      const result = await exchangeLichessToken(token);
      if (result.kind === 'needsUsername') {
        setPendingLichessToken(token);
        setPendingUsername(result.suggestedUsername ?? '');
        return;
      }
      revokeLichessToken(token);
      handleExchange(result);
    });

  const signInWithFirebaseProvider = (provider: AuthProvider) =>
    run(async () => {
      const cred = await signInWithPopup(firebaseAuth, provider);
      await finishSignIn(cred.user);
    });

  const submitLogin = (e: React.FormEvent) => {
    e.preventDefault();
    return run(async () => {
      const cred = await signInWithEmailAndPassword(firebaseAuth, loginEmail.trim(), loginPassword);
      await finishSignIn(cred.user);
    }, 'signin');
  };

  const submitRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (regPassword.length < MIN_PASSWORD) {
      setErrorAt('signup');
      setError(`Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    return run(async () => {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, regEmail.trim(), regPassword);
      // best-effort; the backend doesn't gate on verification today
      sendEmailVerification(cred.user).catch((err) => console.warn('verification email failed', err));
      await finishSignIn(cred.user);
    }, 'signup');
  };

  const submitReset = (e: React.FormEvent) => {
    e.preventDefault();
    return run(async () => {
      await sendPasswordResetEmail(firebaseAuth, resetEmail.trim());
      setResetSent(true);
    }, 'reset');
  };

  const submitUsername = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkState !== 'available' || !isPending) return;
    const username = pendingUsername.trim().toLowerCase();
    return run(async () => {
      let result: ExchangeResult;
      if (pendingLichessToken) {
        result = await exchangeLichessToken(pendingLichessToken, username);
        if (result.kind === 'ok') revokeLichessToken(pendingLichessToken);
      } else {
        const idToken = await pendingUser!.getIdToken();
        result = await exchangeIdToken(idToken, { username, picture: uploadedPicture });
      }
      handleExchange(result);
    });
  };

  // Second leg of a first-time signup, or a Lichess sign-in that needed
  // no username: hydrate on success, otherwise surface what went wrong.
  const handleExchange = (result: ExchangeResult) => {
    switch (result.kind) {
      case 'ok':
        applyLoginResponse(result.data);
        reset();
        return;
      case 'usernameTaken':
        setCheckState('taken');
        return;
      case 'needsUsername':
        setError('Login failed. Try again.');
        return;
      case 'error':
        setError(result.message);
        return;
    }
  };

  const pickFile = () => fileInputRef.current?.click();

  const onFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // allow re-selecting the same file after a failure
    e.target.value = '';
    if (!file || !pendingUser || uploading) return;
    setUploading(true);
    setError(null);
    try {
      const url = await uploadAvatar(pendingUser, file);
      setUploadedPicture(url);
      setPictureBroken(false);
    } catch (err) {
      // Every failure is non-fatal: signup can proceed without a picture.
      // The quota case is the one we specifically want to surface
      // honestly rather than as a generic "try again".
      setError(err instanceof AvatarUploadError ? err.message : 'Upload failed. Try again.');
    } finally {
      setUploading(false);
    }
  };

  const removePicture = () => {
    if (!pendingUser || uploading) return;
    setUploadedPicture('');
    setPictureBroken(false);
    void deleteAvatar(pendingUser);
  };

  const title = isPending ? 'Set up your profile' : resetting ? 'Reset password' : 'Sign in or register';
  // the error line under a given section; reserves its height either way
  const messageFor = (at: Section, extra?: React.ReactNode) => (
    <p className={`login-message${error && errorAt === at ? ' is-error' : ''}`} role="alert">
      {errorAt === at ? error : null}
      {!(error && errorAt === at) && extra}
    </p>
  );

  // what the preview shows: the upload if there is one, else Google's photo
  const previewUrl = uploadedPicture || pendingUser?.photoURL || '';
  const initial = (pendingUsername.trim()[0] ?? pendingUser?.email?.[0] ?? '?').toUpperCase();

  return (
    <Modal
      open={showLogin}
      onClose={dismiss}
      title={title}
      scrimClassName="is-stacked"
    >
      {/* the same segmented picker as Add to repertoire and Settings */}
      {!isPending && !resetting && (
        <SegmentedControl<LoginMode>
          className="modal-heading-tabs login-tabs"
          ariaLabel="Sign in or register"
          value={mode}
          onChange={switchTab}
          options={[
            { value: 'signin', label: 'Sign in' },
            { value: 'signup', label: 'Register' },
          ]}
        />
      )}
      {!isPending && !resetting && mode === 'signin' && (
        <div className="login-panel" role="tabpanel" aria-label="Sign in">
          <div className="login-provider-stack">
            <button
              type="button"
              className="login-provider-btn"
              onClick={() => signInWithFirebaseProvider(googleProvider)}
              disabled={busy}
              aria-label="Continue with Google"
            >
              <GoogleMark />
              <span>Google</span>
            </button>
            <button
              type="button"
              className="login-provider-btn"
              onClick={signInWithLichess}
              disabled={busy}
              aria-label="Continue with Lichess"
            >
              <SiLichess aria-hidden="true" />
              <span>Lichess</span>
            </button>
            <button
              type="button"
              className="login-provider-btn"
              onClick={() => signInWithFirebaseProvider(githubProvider)}
              disabled={busy}
              aria-label="Continue with GitHub"
            >
              <SiGithub aria-hidden="true" />
              <span>GitHub</span>
            </button>
          </div>
          <p className="login-note">New here? Any of these creates your account too.</p>
          {error && errorAt === 'providers' && (
            <p className="login-message is-error" role="alert">
              {error}
            </p>
          )}
          <div className="login-divider">
            <span>or with email</span>
          </div>
          <form onSubmit={submitLogin} className="login-form">
            <input
              ref={loginEmailRef}
              type="email"
              name="email"
              autoComplete="email"
              placeholder="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              required
              disabled={busy}
            />
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              required
              disabled={busy}
            />
            {messageFor('signin')}
            <button type="submit" className="login-submit" disabled={busy}>
              Sign in
            </button>
            <button type="button" className="login-link" onClick={() => showReset(true)}>
              Forgot password?
            </button>
          </form>
        </div>
      )}

      {!isPending && !resetting && mode === 'signup' && (
        <form onSubmit={submitRegister} className="login-form" role="tabpanel" aria-label="Register">
          <input
            ref={regEmailRef}
            type="email"
            name="email"
            autoComplete="email"
            placeholder="email"
            value={regEmail}
            onChange={(e) => setRegEmail(e.target.value)}
            required
            disabled={busy}
          />
          <input
            type="password"
            name="new-password"
            autoComplete="new-password"
            placeholder={`password (${MIN_PASSWORD}+ characters)`}
            value={regPassword}
            onChange={(e) => setRegPassword(e.target.value)}
            minLength={MIN_PASSWORD}
            required
            disabled={busy}
          />
          {messageFor('signup')}
          <button type="submit" className="login-submit" disabled={busy}>
            Register
          </button>
          <p className="login-note">You'll pick a username on the next step.</p>
        </form>
      )}

      {/* the way across to the other tab, at the foot of the card */}
      {!isPending && !resetting && (
        <p className="login-switch">
          {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
          <button type="button" onClick={() => switchTab(mode === 'signin' ? 'signup' : 'signin')}>
            {mode === 'signin' ? 'Register' : 'Sign in'}
          </button>
        </p>
      )}

      {!isPending && resetting && (
        <form onSubmit={submitReset} className="login-form login-reset">
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            required
            autoFocus
            disabled={busy}
          />
          {messageFor('reset', resetSent && 'If that address has an account, a reset link is on its way.')}
          <button type="submit" className="login-submit" disabled={busy}>
            Send reset link
          </button>
          <button type="button" className="login-link" onClick={() => showReset(false)}>
            Back to sign in
          </button>
        </form>
      )}

      {isPending && (
        <div className="login-username">
          <form onSubmit={submitUsername}>
            <div className="login-profile">
              <div className="login-avatar" aria-hidden="true">
                {previewUrl && !pictureBroken ? (
                  <img
                    src={previewUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setPictureBroken(true)}
                  />
                ) : (
                  <span>{initial}</span>
                )}
                {uploading && <span className="login-avatar-busy" />}
              </div>
              <div className="login-profile-fields">
                <label className="login-label" htmlFor="login-username">
                  Username
                </label>
                <div className="login-username-field">
                  <input
                    id="login-username"
                    type="text"
                    autoFocus
                    autoComplete="username"
                    value={pendingUsername}
                    onChange={(e) => setPendingUsername(e.target.value)}
                    placeholder="username"
                    aria-invalid={checkState === 'taken' || checkState === 'invalid'}
                    disabled={busy}
                  />
                  <span className="login-username-status" aria-live="polite">
                    {checkState === 'pending' && (
                      <span className="login-status-pending" title="Checking…">
                        …
                      </span>
                    )}
                    {checkState === 'available' && (
                      <span className="login-status-available" title="Available">
                        ✓
                      </span>
                    )}
                    {checkState === 'taken' && (
                      <span className="login-status-error" title="Taken">
                        ✕
                      </span>
                    )}
                    {checkState === 'invalid' && (
                      <span className="login-status-error" title="3–20 chars, a–z 0–9 _">
                        ✕
                      </span>
                    )}
                  </span>
                </div>
                {/* uploads go to Firebase Storage as the signed-in Firebase
                    user, which a Lichess sign-in doesn't have */}
                {pendingUser && (
                  <>
                    <span className="login-label">
                      Profile picture <span className="login-optional">(optional)</span>
                    </span>
                    <div className="login-picture-actions">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={onFileChosen}
                        hidden
                      />
                      <button
                        type="button"
                        className="login-secondary-btn"
                        onClick={pickFile}
                        disabled={busy || uploading}
                      >
                        {uploading ? 'Uploading…' : uploadedPicture ? 'Change photo' : 'Upload photo'}
                      </button>
                      {uploadedPicture && (
                        <button
                          type="button"
                          className="login-link"
                          onClick={removePicture}
                          disabled={busy || uploading}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
            <p
              className={`login-message${error || checkState === 'taken' || checkState === 'invalid' ? ' is-error' : ''}`}
            >
              {error}
              {!error && checkState === 'invalid' && 'Use 3–20 chars: a–z, 0–9, underscore.'}
              {!error && checkState === 'taken' && 'That username is taken.'}
              {!error && checkState === 'available' && 'Username is available.'}
            </p>

            <button
              type="submit"
              disabled={checkState !== 'available' || busy || uploading}
              className="login-submit"
            >
              Continue
            </button>
          </form>
        </div>
      )}
    </Modal>
  );
}

// Google's "G", per their sign-in branding guidelines. Inline so it
// picks up nothing from the page palette.
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
