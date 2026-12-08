import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ChatMessage } from '../types';

interface ChatbotPageProps {
  messages: ChatMessage[];
  isSending: boolean;
  error: string | null;
  onSendMessage: (content: string) => Promise<void>;
  onResetChat: () => Promise<void>;
}

export function ChatbotPage({
  messages,
  isSending,
  error,
  onSendMessage,
  onResetChat,
}: ChatbotPageProps) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  return (
    <main className="flex-1 flex flex-col max-w-3xl w-full mx-auto px-4 md:px-page-margin py-gutter-xl gap-gutter-lg">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
            학습 상담 대화
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            학습 목표, 시간 관리, 과목별 공부법 등 궁금한 내용을 입력해 주세요.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onResetChat()}
          disabled={isSending}
          className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-surface-container-lowest text-primary border border-outline-variant px-gutter-md py-2 font-body text-label-sm transition-colors duration-150 hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">refresh</span>
          <span>새 대화</span>
        </button>
      </div>

      <section
        aria-label="대화 영역"
        className="flex-1 rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg min-h-96"
      >
        <div className="flex flex-col gap-gutter-lg max-h-[58vh] overflow-y-auto pr-1">
          {messages.map((msg) =>
            msg.role === 'assistant' ? (
              <div key={msg.id} className="flex items-start gap-gutter-md max-w-xl">
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">smart_toy</span>
                </span>
                <div className="rounded-lg bg-surface-container-low border border-outline-variant px-gutter-md py-gutter-md flex flex-col gap-gutter-xs">
                  <span className="font-body text-label-sm text-on-surface-variant">학습 상담 챗봇</span>
                  <p className="font-body text-body-md text-on-surface text-pretty whitespace-pre-line">
                    {msg.content}
                  </p>
                </div>
              </div>
            ) : (
              <div key={msg.id} className="flex items-start justify-end gap-gutter-md self-end max-w-xl">
                <div className="rounded-lg bg-primary text-on-primary px-gutter-md py-gutter-md flex flex-col gap-gutter-xs">
                  <p className="font-body text-body-md text-on-primary text-pretty whitespace-pre-line">
                    {msg.content}
                  </p>
                </div>
              </div>
            )
          )}

          {isSending && (
            <div className="flex items-start gap-gutter-md max-w-xl" aria-live="polite">
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">smart_toy</span>
              </span>
              <div className="rounded-lg bg-surface-container-low border border-outline-variant px-gutter-md py-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-body text-label-sm text-on-surface-variant">학습 상담 챗봇</span>
                <p className="font-body text-body-md text-on-surface-variant">
                  답변을 작성하고 있습니다...
                </p>
              </div>
            </div>
          )}

          <div ref={endRef} />
        </div>

        <div className="flex flex-col gap-gutter-sm">
          {error && (
            <div
              role="alert"
              className="rounded-md bg-error-container text-on-error-container px-gutter-md py-gutter-sm font-body text-label-sm"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="pt-gutter-md border-t border-outline-variant flex items-center gap-gutter-sm"
          >
            <label htmlFor="chat-input" className="sr-only">
              상담 메시지 입력
            </label>
            <input
              id="chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isSending}
              maxLength={4000}
              placeholder="학습 고민이나 질문을 입력해 주세요..."
              className="flex-1 rounded-full border border-outline-variant bg-surface px-gutter-lg py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-colors duration-150 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="inline-flex items-center justify-center gap-gutter-xs rounded-full bg-primary text-on-primary px-gutter-lg py-3 font-body text-label-lg transition-colors duration-150 hover:bg-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 shrink-0 disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">send</span>
              <span>전송</span>
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
