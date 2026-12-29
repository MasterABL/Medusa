'use client';
import React from 'react';

export class StageBoundary extends React.Component<React.PropsWithChildren, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <section role="alert" className="mx-6 mt-8 rounded-2xl p-6 bg-surface border border-border">
      <h2 className="font-semibold">Não foi possível abrir esta guia</h2>
      <p className="text-sm my-3">As outras guias continuam disponíveis.</p>
      <button className="rounded-xl py-2 px-4 bg-[#94DFC8] text-[#143c32]" onClick={() => this.setState({ failed: false })}>
        Tentar novamente
      </button>
    </section>;
  }
}
