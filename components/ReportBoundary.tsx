"use client";

import { Component, type ReactNode } from "react";

/**
 * A render bug in the report should never blank the page. The boundary keeps the
 * rest of the page alive and says what happened, without pretending a report
 * exists.
 */
export default class ReportBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error("report render failed", error.message);
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="alert alert-bad" role="alert">
          <span className="icon" aria-hidden="true">×</span>
          <span>
            <strong>The report could not be displayed.</strong>
            <span className="small">
              This is a bug on our side, not something you did. Your CV was not stored. Reload the page and try again.
            </span>
          </span>
        </div>
      );
    }
    return this.props.children;
  }
}
