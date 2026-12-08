import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '예기치 않은 오류가 발생했습니다.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-surface px-page-margin py-section">
          <article className="w-full max-w-md rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md text-center">
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-error-container text-on-error-container mx-auto">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">error</span>
            </span>
            <h1 className="font-headline text-title-lg text-on-surface">문제가 발생했습니다</h1>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              데이터 처리 중 일시적인 오류가 발생했습니다. 페이지를 새로 고쳐 다시 시도해 주세요.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center rounded-full bg-primary text-on-primary px-gutter-lg py-3 font-body text-label-lg hover:bg-primary-container transition-colors duration-150"
            >
              새로 고침
            </button>
          </article>
        </div>
      );
    }

    return this.props.children;
  }
}
