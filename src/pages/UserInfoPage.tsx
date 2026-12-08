import { useEffect, useState, type FormEvent } from 'react';
import { BLUEPRINT_LIMITS, isValidEmail, sanitizeEmail, sanitizeName } from '../firebase';
import type { AppView, UserProfile } from '../types';

interface UserInfoPageProps {
  user: UserProfile | null;
  onUpdateProfile: (name: string, email: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteAccount: () => Promise<{ ok: boolean; error?: string }>;
  onResendVerification: () => Promise<{ ok: boolean; message: string }>;
  onCheckVerification: () => Promise<{ verified: boolean; message: string }>;
  onNavigate: (view: AppView) => void;
}

export function UserInfoPage({
  user,
  onUpdateProfile,
  onDeleteAccount,
  onResendVerification,
  onCheckVerification,
  onNavigate,
}: UserInfoPageProps) {
  const displayName = user?.name ?? '김지민';
  const displayEmail = user?.email ?? 'jimin.kim@study.kr';

  const [nameInput, setNameInput] = useState(displayName);
  const [emailInput, setEmailInput] = useState(displayEmail);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    setNameInput(displayName);
    setEmailInput(displayEmail);
  }, [displayName, displayEmail]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!user) {
      setStatusMessage({ type: 'error', text: '정보를 수정하려면 먼저 로그인해 주세요.' });
      return;
    }

    const nextName = sanitizeName(nameInput);
    const nextEmail = sanitizeEmail(emailInput);

    if (!nextName) {
      setStatusMessage({ type: 'error', text: '이름을 입력해 주세요.' });
      return;
    }

    if (!isValidEmail(nextEmail)) {
      setStatusMessage({ type: 'error', text: '올바른 이메일 주소를 입력해 주세요.' });
      return;
    }

    setSaving(true);
    try {
      const result = await onUpdateProfile(nextName, nextEmail);
      if (result.ok) {
        setStatusMessage({ type: 'success', text: '회원 정보가 성공적으로 저장되었습니다.' });
      } else {
        setStatusMessage({
          type: 'error',
          text: result.error ?? '정보를 저장하는 중 오류가 발생했습니다.',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setStatusMessage(null);
    try {
      const result = await onDeleteAccount();
      setShowDeleteModal(false);
      if (!result.ok && result.error) {
        setStatusMessage({ type: 'error', text: result.error });
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleResend = async () => {
    setVerifying(true);
    setStatusMessage(null);
    try {
      const res = await onResendVerification();
      setStatusMessage({ type: res.ok ? 'success' : 'error', text: res.message });
    } finally {
      setVerifying(false);
    }
  };

  const handleRefreshVerification = async () => {
    setVerifying(true);
    setStatusMessage(null);
    try {
      const res = await onCheckVerification();
      setStatusMessage({ type: res.verified ? 'success' : 'error', text: res.message });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-4 md:px-page-margin py-section flex flex-col gap-gutter-xl">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
          사용자 정보 관리
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          등록된 회원 정보를 확인하고 수정하거나 계정을 관리할 수 있습니다.
        </p>
      </div>

      {!user && (
        <div className="rounded-md bg-surface-container-low border border-outline-variant px-gutter-md py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <p className="font-body text-body-md text-on-surface">
            현재 기본 체험 프로필이 표시되고 있습니다. Firebase 계정으로 로그인하시면 대화와 회원 정보가 안전하게 보관됩니다.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-gutter-lg py-2 font-body text-label-sm hover:bg-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            로그인하기
          </button>
        </div>
      )}

      {user && !user.emailVerified && (
        <div className="rounded-md bg-surface-container-high border border-outline-variant px-gutter-md py-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-body text-title-md text-on-surface">이메일 인증 안내</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {user.email} 주소로 발송된 인증 메일의 링크를 확인해 주세요. 이메일 인증 완료 후 클라우드 대화 기록 저장과 프로필 수정이 활성화됩니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleRefreshVerification()}
              className="inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-gutter-md py-2 font-body text-label-sm hover:bg-primary-container transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              인증 완료 확인
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={() => void handleResend()}
              className="inline-flex items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-primary px-gutter-md py-2 font-body text-label-sm hover:bg-surface-container-low transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              인증 메일 재발송
            </button>
          </div>
        </div>
      )}

      {/* 1. 사용자 정보 표시 영역 */}
      <article className="w-full rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
        <header className="flex items-center gap-gutter-md pb-gutter-md border-b border-outline-variant">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
            <span className="material-symbols-outlined text-headline-md" aria-hidden="true">person</span>
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-body text-title-lg text-on-surface">사용자 정보</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              현재 로그인된 계정의 기본 정보입니다.
            </p>
          </div>
        </header>

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs rounded-md bg-surface-container-low p-gutter-md">
            <dt className="font-body text-label-sm text-on-surface-variant">이름</dt>
            <dd className="font-body text-title-md text-on-surface break-words">{displayName}</dd>
          </div>
          <div className="flex flex-col gap-gutter-xs rounded-md bg-surface-container-low p-gutter-md">
            <dt className="font-body text-label-sm text-on-surface-variant">이메일</dt>
            <dd className="font-body text-title-md text-on-surface break-all">{displayEmail}</dd>
          </div>
        </dl>
      </article>

      {/* 2. 사용자 정보 관리 영역 */}
      <article className="w-full rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
        <header className="flex flex-col gap-gutter-xs">
          <h2 className="font-body text-title-lg text-on-surface">계정 정보 수정</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            변경할 정보를 입력한 뒤 저장 버튼을 눌러주세요.
          </p>
        </header>

        {statusMessage && (
          <div
            role="status"
            className={
              statusMessage.type === 'success'
                ? 'rounded-md bg-surface-container-low border border-outline-variant text-primary px-gutter-md py-gutter-sm font-body text-label-sm'
                : 'rounded-md bg-error-container text-on-error-container px-gutter-md py-gutter-sm font-body text-label-sm'
            }
          >
            {statusMessage.text}
          </div>
        )}

        <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-body text-label-lg text-on-surface">이름</span>
            <input
              type="text"
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={BLUEPRINT_LIMITS.NAME_MAX}
              placeholder="이름을 입력해 주세요"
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
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.EMAIL_MAX}
                placeholder="example@email.com"
                inputMode="email"
                className="w-full rounded-md border border-outline-variant bg-surface-container-lowest pl-10 pr-gutter-md py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors duration-150"
              />
            </div>
          </label>

          <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
            <button
              type="submit"
              disabled={saving || !user}
              className="inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-gutter-lg py-3 font-body text-label-lg transition-colors duration-150 hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              <span>{saving ? '저장 중...' : '정보 저장'}</span>
            </button>
          </footer>
        </form>
      </article>

      {/* 3. 회원 탈퇴 영역 */}
      <article className="w-full rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-body text-title-lg text-on-surface">계정 탈퇴</h2>
          <p className="font-body text-body-md text-on-surface-variant text-pretty">
            회원 탈퇴를 진행하면 계정 정보가 삭제되며 복구할 수 없습니다.
          </p>
        </div>

        <button
          type="button"
          disabled={!user}
          onClick={() => setShowDeleteModal(true)}
          className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-error text-on-error px-gutter-lg py-3 font-body text-label-lg transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-2 shrink-0 disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          <span>회원 탈퇴</span>
        </button>
      </article>

      {showDeleteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
        >
          <article className="w-full max-w-md rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 id="delete-modal-title" className="font-body text-title-lg text-on-surface">
                정말 탈퇴하시겠습니까?
              </h2>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                계정 탈퇴 시 저장된 프로필과 학습 상담 대화 기록이 영구적으로 삭제되며 복구할 수 없습니다.
              </p>
            </div>
            <div className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="inline-flex items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface px-gutter-lg py-2.5 font-body text-label-lg hover:bg-surface-container-low transition-colors whitespace-nowrap cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center justify-center rounded-full bg-error text-on-error px-gutter-lg py-2.5 font-body text-label-lg hover:opacity-90 transition-opacity disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {deleting ? '처리 중...' : '탈퇴 확인'}
              </button>
            </div>
          </article>
        </div>
      )}
    </main>
  );
}
