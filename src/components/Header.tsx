import type { AppView, UserProfile } from '../types';

interface HeaderProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  user: UserProfile | null;
  onLogout: () => void;
}

export function Header({ currentView, onNavigate, user, onLogout }: HeaderProps) {
  const navItems: { view: AppView; label: string }[] = [
    { view: 'home', label: '홈' },
    { view: 'chatbot', label: '챗봇상담' },
    { view: 'userinfo', label: '회원정보 관리' },
  ];

  return (
    <header className="w-full border-b border-outline-variant bg-surface-container-lowest">
      <div className="max-w-5xl mx-auto px-4 md:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-gutter-sm text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-primary text-on-primary shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">school</span>
          </span>
          <span className="font-headline text-title-lg text-on-surface">학습 상담 챗봇</span>
        </button>

        <nav aria-label="주요 메뉴" className="flex items-center gap-4 md:gap-gutter-lg">
          {navItems.map((item) => {
            const isActive = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                aria-current={isActive ? 'page' : undefined}
                className={
                  isActive
                    ? 'font-body text-label-lg text-primary border-b-2 border-primary py-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0 cursor-pointer'
                    : 'font-body text-label-lg text-on-surface hover:text-primary py-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm whitespace-nowrap shrink-0 cursor-pointer'
                }
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <nav aria-label="계정 메뉴" className="flex items-center gap-gutter-sm shrink-0">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('userinfo')}
                className="hidden sm:inline-flex items-center gap-gutter-xs px-3 py-2 text-label-sm font-medium text-on-surface-variant hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">person</span>
                <span className="max-w-28 truncate">{user.name}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center justify-center rounded-full bg-surface-container-lowest text-primary border border-outline-variant px-gutter-lg py-2.5 font-body text-label-lg transition-colors duration-150 hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0 cursor-pointer"
              >
                로그아웃
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="inline-flex items-center justify-center rounded-full bg-surface-container-lowest text-primary border border-outline-variant px-gutter-lg py-2.5 font-body text-label-lg transition-colors duration-150 hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0 cursor-pointer"
              >
                로그인
              </button>
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-gutter-lg py-2.5 font-body text-label-lg transition-colors duration-150 hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0 cursor-pointer"
              >
                회원가입
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
