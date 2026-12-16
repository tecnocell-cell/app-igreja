import { Component, type ReactNode } from "react";

const NOVA_TENTATIVA = 4000;

/** Sem isto, um erro em qualquer parte da tela deixaria tudo em branco, no púlpito ou diante da igreja. */
export class Protecao extends Component<{ telao?: boolean; children: ReactNode }, { falhou: boolean }> {
  override state = { falhou: false };
  private relogio?: ReturnType<typeof setTimeout>;

  static getDerivedStateFromError() {
    return { falhou: true };
  }
  override componentDidCatch() {
    // No computador do projetor pode não haver ninguém para tocar em "Recarregar".
    if (this.props.telao) this.relogio = setTimeout(() => location.reload(), NOVA_TENTATIVA);
  }
  override componentWillUnmount() {
    clearTimeout(this.relogio);
  }

  override render() {
    if (!this.state.falhou) return this.props.children;
    if (this.props.telao) return <main className="telao apagado" />;
    return (
      <main className="pagina vazio" role="alert">
        <h1>Esta tela teve um problema</h1>
        <p>O que você escreveu está guardado. Recarregar volta ao mesmo lugar, com o cronômetro contando.</p>
        <button type="button" className="botao principal" onClick={() => location.reload()}>Recarregar</button>
      </main>
    );
  }
}
