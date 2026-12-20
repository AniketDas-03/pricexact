import { Component, ErrorInfo, ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Pricexact UI ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE1D9] rounded-xl p-8">
            <h1 className="font-display text-2xl font-semibold text-[#111C16]">
              Something interrupted this view
            </h1>
            <p className="mt-2 text-sm text-[#526158] leading-relaxed">
              {this.state.message.startsWith('{')
                ? 'A database permission or sync error occurred. Please reload or sign in again.'
                : this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="mt-6 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B6B46] hover:bg-[#145336] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Pricexact
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
