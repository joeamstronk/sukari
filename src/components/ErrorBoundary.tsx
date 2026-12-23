import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) friendly = `Database request failed (${parsed.operationType}): ${parsed.error}`;
      } catch {
        // Keep raw message
      }
      return (
        <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2E7EF] p-8">
            <div className="flex items-center gap-3 text-[#C81E2B] mb-4">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h2 className="font-display text-xl font-semibold text-[#0D1117]">Something went wrong</h2>
            </div>
            <p className="text-sm text-slate-600 mb-6 break-words">{friendly}</p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 bg-[#1348B8] text-white text-sm font-medium px-4 py-2.5 hover:bg-[#0E3790] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Sukari
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
