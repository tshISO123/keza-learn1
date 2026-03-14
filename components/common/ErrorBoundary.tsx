import React, { ErrorInfo, ReactNode } from 'react';
import { Icons } from './Icons';
import { Button, Typography } from './DesignSystem';
import { logger } from '../../services/logger';

interface ErrorBoundaryProps {
  children?: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log to system logger for traceability
    logger.logError(
        'UI_CRASH', 
        error.message, 
        'ErrorBoundary caught unhandled exception', 
        { stack: errorInfo.componentStack }
    );
  }

  handleReset = () => {
    // Class components allow setState callback
    this.setState({ hasError: false, error: undefined }, () => {
        if (this.props.onReset) {
            this.props.onReset();
        }
    });
  }

  render() {
    const { hasError, error } = this.state;
    const { children, fallback } = this.props;

    if (hasError) {
      if (fallback) return fallback;

      return (
        <div className="h-full w-full flex items-center justify-center p-8 bg-gray-50 dark:bg-keza-dark-bg min-h-[400px]">
          <div className="max-w-md w-full text-center space-y-6 bg-white dark:bg-[#1E293B] p-8 rounded-3xl border border-gray-200 dark:border-white/5 shadow-xl">
            <div className="w-20 h-20 bg-red-100 dark:bg-red-500/10 rounded-full flex items-center justify-center mx-auto text-red-500 text-3xl mb-4">
              <Icons.Warning />
            </div>
            <div>
              <Typography.H2>System Module Paused</Typography.H2>
              <Typography.Body className="mt-2 text-slate-500 dark:text-slate-400">
                We encountered an unexpected issue in this component. The rest of the application is safe.
              </Typography.Body>
            </div>
            
            <div className="pt-4 flex flex-col gap-3">
              <Button 
                onClick={this.handleReset}
                variant="primary" 
                className="w-full"
                icon={<Icons.Lightning />}
              >
                Recover Session
              </Button>
              <Button 
                onClick={() => window.location.reload()} 
                variant="ghost" 
                className="w-full"
                size="sm"
              >
                Reload Application
              </Button>
            </div>

            {process.env.NODE_ENV === 'development' && (
                <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl text-left overflow-auto max-h-40 border border-red-100 dark:border-red-900/30">
                    <p className="text-[10px] font-black text-red-800 dark:text-red-300 uppercase tracking-widest mb-1">Debug Stack</p>
                    <code className="text-[10px] text-red-600 dark:text-red-400 font-mono break-all block">{error?.toString()}</code>
                </div>
            )}
          </div>
        </div>
      );
    }

    return children;
  }
}