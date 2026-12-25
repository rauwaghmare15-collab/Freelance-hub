import React from 'react';
import { logClientError } from '../utils/clientLogger';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error' };
  }

  componentDidCatch(error, info) {
    logClientError('ReactErrorBoundary', { message: error?.message, componentStack: info?.componentStack });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container py-5 text-center">
          <div className="fh-card p-5 mx-auto" style={{ maxWidth: 520 }}>
            <h3 className="fw-bold text-danger mb-2">Something went wrong</h3>
            <p className="text-muted mb-4">{this.state.message}</p>
            <button
              className="btn btn-primary"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
