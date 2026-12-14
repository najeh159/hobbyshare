import { Component } from 'react';
import { RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unexpected UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
          <span className="eyebrow">صار مشكل غير متوقّع</span>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">الصفحة هذي تعثّرت.</h1>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted">
            الواجهة صادفت خطأ غير متوقّع. عادة إعادة التحميل تصلّحها — بياناتك في أمان.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn btn-dark btn-md mt-6"
          >
            <RefreshCw size={16} /> عاود حمّل الصفحة
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
