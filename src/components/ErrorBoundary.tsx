import { Component, type ErrorInfo, type ReactNode } from 'react';
import { resetActivityData } from '@/hooks/useActivities';
import { Button } from '@/components/ui/button';

interface Props {
  children: ReactNode;
}
interface State {
  hasError: boolean;
  message: string;
}

/**
 * Catches render-time errors thrown by descendants (e.g. the Suspense data
 * source throwing a fetch error instead of a promise) so a failed
 * activities.json load degrades gracefully instead of blanking the page.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): State {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : String(error),
    };
  }

  componentDidCatch(error: unknown, _info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error);
  }

  private handleRetry = () => {
    resetActivityData();
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-background text-muted-foreground flex min-h-screen flex-col items-center justify-center gap-3">
          <p className="text-foreground text-base font-medium">
            Failed to load activities
          </p>
          <p className="text-xs">{this.state.message}</p>
          <Button
            type="button"
            size="sm"
            onClick={this.handleRetry}
            className="mt-1"
          >
            Retry
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
