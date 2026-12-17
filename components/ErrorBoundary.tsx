import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { clearAllData } from '../utils/storage';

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
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application crashed:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full bg-void-black bg-grid-pattern text-main flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full glass-panel border-danger-red/40 rounded-3xl p-7 space-y-5 shadow-2xl">
          <div className="w-12 h-12 rounded-2xl bg-danger-red/15 border border-danger-red/30 text-danger-red flex items-center justify-center mx-auto">
            <AlertTriangle size={22} />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-extrabold text-main">Protocol Fault</h1>
            <p className="text-sm text-main/60">{this.state.errorMessage}</p>
          </div>
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 h-11 rounded-xl bg-danger-red text-on-accent font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw size={14} /> Reload App
            </button>
            <button
              onClick={() => {
                clearAllData();
                window.location.reload();
              }}
              className="flex-1 h-11 rounded-xl bg-surface-2 border border-border-subtle text-main/80 hover:text-main font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 size={14} /> Reset Storage
            </button>
          </div>
        </div>
      </div>
    );
  }
}
