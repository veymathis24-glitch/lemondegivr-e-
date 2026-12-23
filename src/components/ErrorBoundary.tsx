import React from 'react';
import { RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[#060d1a] text-[#f2f7fc] flex items-center justify-center px-6">
          <div className="max-w-md w-full frost-panel rounded-2xl p-8 text-center">
            <h1 className="font-display text-3xl tracking-wide mb-3">LE MONDE GIVRÉ</h1>
            <p className="text-sm text-[#a8c3de] mb-6 leading-relaxed">
              Une interruption momentanée s’est produite. Veuillez recharger la page pour
              reprendre votre commande.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#b8e3ff] text-[#060d1a] text-sm font-semibold transition-transform duration-150 active:scale-[0.97] hover:bg-[#d2eeff]"
            >
              <RotateCcw className="w-4 h-4" />
              Recharger la page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
