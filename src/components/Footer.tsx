import type { AppView } from '../types';

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="w-full border-t border-outline-variant bg-surface-container-lowest">
      <div className="max-w-5xl mx-auto px-4 md:px-page-margin py-gutter-md flex items-center justify-between gap-gutter-md">
        <span className="font-body text-label-sm text-on-surface-variant">
          학습 상담 챗봇 웹 서비스
        </span>
        <button
          type="button"
          onClick={() => onNavigate('userinfo')}
          className="font-body text-label-sm text-on-surface-variant hover:text-primary transition-colors duration-150 cursor-pointer"
        >
          사용자 정보 관리
        </button>
      </div>
    </footer>
  );
}
