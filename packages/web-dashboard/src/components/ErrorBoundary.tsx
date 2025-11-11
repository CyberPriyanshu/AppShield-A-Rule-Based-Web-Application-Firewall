import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error?: Error;
  errorInfo?: ErrorInfo;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
    
    this.setState({
      error,
      errorInfo
    });

    // Call optional error handler
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Log to external service in production
    if (process.env.NODE_ENV === 'production') {
      // TODO: Send to logging service
      console.error('Production Error:', {
        error: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString()
      });
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: undefined, errorInfo: undefined });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <div style={errorBoundaryStyles.container}>
          <div style={errorBoundaryStyles.content}>
            <div style={errorBoundaryStyles.icon}>⚠️</div>
            <h1 style={errorBoundaryStyles.title}>Something went wrong</h1>
            <p style={errorBoundaryStyles.message}>
              An unexpected error occurred in the AppShield dashboard. 
              This error has been logged for investigation.
            </p>
            
            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details style={errorBoundaryStyles.details}>
                <summary style={errorBoundaryStyles.summary}>Error Details (Development)</summary>
                <div style={errorBoundaryStyles.errorDetails}>
                  <h3>Error:</h3>
                  <pre style={errorBoundaryStyles.pre}>{this.state.error.message}</pre>
                  <h3>Stack Trace:</h3>
                  <pre style={errorBoundaryStyles.pre}>{this.state.error.stack}</pre>
                  {this.state.errorInfo && (
                    <>
                      <h3>Component Stack:</h3>
                      <pre style={errorBoundaryStyles.pre}>
                        {this.state.errorInfo.componentStack}
                      </pre>
                    </>
                  )}
                </div>
              </details>
            )}
            
            <div style={errorBoundaryStyles.actions}>
              <button 
                onClick={this.handleRetry}
                style={{...errorBoundaryStyles.button, ...errorBoundaryStyles.primaryButton}}
              >
                Try Again
              </button>
              <button 
                onClick={this.handleReload}
                style={{...errorBoundaryStyles.button, ...errorBoundaryStyles.secondaryButton}}
              >
                Reload Page
              </button>
            </div>

            <div style={errorBoundaryStyles.helpText}>
              <p>If this problem persists, please contact support with the error details above.</p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Styles for the error boundary
const errorBoundaryStyles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '20px',
    backgroundColor: '#f8f9fa',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  content: {
    maxWidth: '600px',
    width: '100%',
    backgroundColor: 'white',
    borderRadius: '8px',
    padding: '40px',
    boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
    textAlign: 'center' as const
  },
  icon: {
    fontSize: '48px',
    marginBottom: '16px'
  },
  title: {
    color: '#dc3545',
    fontSize: '24px',
    fontWeight: 'bold',
    marginBottom: '16px',
    margin: '0 0 16px 0'
  },
  message: {
    color: '#6c757d',
    fontSize: '16px',
    lineHeight: '1.5',
    marginBottom: '24px'
  },
  details: {
    textAlign: 'left' as const,
    marginBottom: '24px',
    border: '1px solid #dee2e6',
    borderRadius: '4px',
    padding: '16px'
  },
  summary: {
    cursor: 'pointer',
    fontWeight: 'bold',
    marginBottom: '12px',
    color: '#495057'
  },
  errorDetails: {
    marginTop: '12px'
  },
  pre: {
    backgroundColor: '#f8f9fa',
    border: '1px solid #dee2e6',
    borderRadius: '4px',
    padding: '12px',
    fontSize: '12px',
    lineHeight: '1.4',
    overflow: 'auto',
    whiteSpace: 'pre-wrap' as const,
    wordBreak: 'break-word' as const,
    maxHeight: '200px'
  },
  actions: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center',
    marginBottom: '24px'
  },
  button: {
    padding: '12px 24px',
    border: 'none',
    borderRadius: '4px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'background-color 0.2s'
  },
  primaryButton: {
    backgroundColor: '#007bff',
    color: 'white'
  },
  secondaryButton: {
    backgroundColor: '#6c757d',
    color: 'white'
  },
  helpText: {
    color: '#6c757d',
    fontSize: '14px',
    lineHeight: '1.4'
  }
};

// HOC for wrapping components with error boundary
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  fallback?: ReactNode,
  onError?: (error: Error, errorInfo: ErrorInfo) => void
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary fallback={fallback} onError={onError}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  
  return WrappedComponent;
}

export default ErrorBoundary;