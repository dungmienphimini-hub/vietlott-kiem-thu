import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 bg-slate-900/80 border border-rose-500/30 rounded-2xl text-center space-y-4 my-6">
          <div className="inline-flex p-3 bg-rose-500/20 text-rose-400 rounded-full">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-100">
            {this.props.fallbackTitle || "Đã xảy ra sự cố hiển thị"}
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto font-mono">
            {this.state.error?.message || "Lỗi không xác định"}
          </p>
          <button
            onClick={this.handleReset}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 transition-all shadow"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Thử Lại
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
