import type { AppView } from '../types';

interface HomePageProps {
  onNavigate: (view: AppView) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <main className="flex-1 flex items-center justify-center px-4 md:px-page-margin py-section">
      <section className="w-full max-w-5xl flex flex-col items-center text-center gap-gutter-xl">
        <div className="flex flex-col items-center gap-gutter-md">
          <div className="inline-flex items-center gap-gutter-xs rounded-full bg-secondary-container text-on-secondary-container px-gutter-md py-1.5">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat_bubble</span>
            <span className="font-body text-label-sm">1:1 맞춤형 학습 상담</span>
          </div>

          <h1 className="font-[family-name:var(--font-joseon)] text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            파이썬 학습 고민이 생길때, 바로 묻고 답을 찾는
            <br />
            상담 챗봇
          </h1>

          <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
            학습 계획 수립부터 공부 방법 고민까지, 지금 바로 챗봇과 대화를 나누며 나에게 맞는 학습 방향을 찾아보세요.
          </p>
        </div>

        <article className="w-full max-w-xl rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl flex flex-col items-center gap-gutter-lg">
          <div className="w-full rounded-md bg-surface-container-low p-gutter-lg flex flex-col gap-gutter-sm text-left">
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">smart_toy</span>
              </span>
              <span className="font-body text-title-md text-on-surface">학습 상담 챗봇</span>
            </div>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              &ldquo;안녕하세요! 오늘 어떤 학습 고민이 있으신가요? 목표나 현재 상황을 편하게 말씀해 주세요.&rdquo;
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('chatbot')}
            className="inline-flex items-center justify-center gap-gutter-sm rounded-full bg-primary text-on-primary px-gutter-xl py-3.5 font-body text-label-lg transition-colors duration-150 hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">chat</span>
            <span>학습 상담 시작하기</span>
          </button>
        </article>
      </section>
    </main>
  );
}
