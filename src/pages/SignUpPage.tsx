import { useState, type FormEvent } from 'react';
import type { AppView } from '../types';

interface SignUpPageProps {
  onNavigate: (view: AppView) => void;
  onEmailSignUp: (name: string, email: string, password: string) => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
}

export function SignUpPage({
  onNavigate,
  onEmailSignUp,
  onGoogleLogin,
  authLoading,
  authError,
  clearAuthError,
}: SignUpPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password) {
      setLocalError('이름, 이메일, 비밀번호를 모두 입력해 주세요.');
      return;
    }

    if (password.length < 6) {
      setLocalError('비밀번호는 6자 이상 입력해 주세요.');
      return;
    }

    await onEmailSignUp(trimmedName, trimmedEmail, password);
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 md:px-page-margin py-section bg-surface">
      <main className="w-full max-w-md flex flex-col items-center gap-gutter-lg">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-gutter-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md cursor-pointer"
        >
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-on-primary shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">school</span>
          </span>
          <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            학습 상담 챗봇
          </span>
        </button>

        <article className="w-full rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <header className="flex flex-col gap-gutter-xs text-center">
            <h1 className="font-body text-headline-md text-on-surface">회원가입</h1>
            <p className="font-body text-body-md text-on-surface-variant">
              새 계정을 등록하고 학습 상담을 시작해 보세요.
            </p>
          </header>

          {displayError && (
            <div
              role="alert"
              className="rounded-md bg-error-container text-on-error-container px-gutter-md py-gutter-sm font-body text-label-sm"
            >
              {displayError}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-body text-label-lg text-on-surface">이름</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="이름을 입력해 주세요"
                autoComplete="name"
                maxLength={80}
                className="w-full rounded-md border border-outline-variant bg-surface-container-lowest px-gutter-md py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors duration-150"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-body text-label-lg text-on-surface">이메일</span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3 text-on-surface-variant text-title-lg pointer-events-none"
                  aria-hidden="true"
                >
                  mail
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="example@email.com"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={160}
                  className="w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-10 pr-gutter-md py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors duration-150"
                />
              </div>
            </label>

            <label className="flex flex-col gap-gutter-xs w-full">
              <span className="font-body text-label-lg text-on-surface">비밀번호</span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3 text-on-surface-variant text-title-lg pointer-events-none"
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="6자 이상 비밀번호를 입력해 주세요"
                  autoComplete="new-password"
                  className="w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-10 pr-gutter-md py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors duration-150"
                />
              </div>
            </label>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-gutter-lg py-3 font-body text-label-lg transition-colors duration-150 hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 cursor-pointer"
            >
              <span>{authLoading ? '가입 처리 중...' : '회원가입'}</span>
            </button>
          </form>

          <div className="flex items-center gap-gutter-sm">
            <div className="h-px flex-1 bg-outline-variant/60" />
            <span className="font-body text-label-sm text-on-surface-variant">또는</span>
            <div className="h-px flex-1 bg-outline-variant/60" />
          </div>

          <button
            type="button"
            disabled={authLoading}
            onClick={() => {
              setLocalError(null);
              void onGoogleLogin();
            }}
            className="w-full inline-flex items-center justify-center gap-gutter-sm rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface px-gutter-lg py-3 font-body text-label-lg transition-colors duration-150 hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>{authLoading ? '연결 중...' : 'Google 계정으로 회원가입'}</span>
          </button>

          <footer className="pt-gutter-md border-t border-outline-variant flex items-center justify-center gap-gutter-sm">
            <span className="font-body text-body-md text-on-surface-variant">이미 계정이 있으신가요?</span>
            <button
              type="button"
              onClick={() => {
                clearAuthError();
                onNavigate('login');
              }}
              className="font-body text-label-lg text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm cursor-pointer"
            >
              로그인
            </button>
          </footer>
        </article>
      </main>
    </div>
  );
}
