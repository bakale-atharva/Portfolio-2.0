"use client";

import { Component, type ReactNode } from "react";

interface Props {
  onRetry: () => void;
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class BookingErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    this.props.onRetry();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="py-8">
          <h1 className="pw-page-heading m-0 text-ink">
            We couldn&apos;t load the times. Try again.
          </h1>
          <div className="mt-8">
            <button
              type="button"
              onClick={this.handleRetry}
              className="pw-btn"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
