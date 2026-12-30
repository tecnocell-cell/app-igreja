import { useId } from "react";
import type { RegrasDeInscricao } from "./api";
import { dinheiro, paraCentavos } from "./Financas";
import { diaDe, horaDe } from "./useDados";

/** Como o evento recebe inscrições, do jeito que se digita. */
export interface RegrasEscritas { vagas: string; ate: string; valor: string; no_site: boolean; encerrada: boolean }
export const regrasEmBranco: RegrasEscritas = { vagas: "", ate: "", valor: "", no_site: false, encerrada: false };
export const escreverRegras = (r: RegrasDeInscricao): RegrasEscritas => ({
  vagas: r.vagas ? String(r.vagas) : "",
  ate: r.ate ? `${diaDe(new Date(r.ate))}T${horaDe(new Date(r.ate))}` : "",
  valor: r.valor ? dinheiro(r.valor).replace(/[^\d,.]/g, "") : "",
  no_site: r.no_site,
  encerrada: r.encerrada,
});
export const lerRegras = (r: RegrasEscritas): RegrasDeInscricao => ({
  vagas: r.vagas ? Number(r.vagas) : null,
  ate: r.ate ? new Date(r.ate).toISOString() : null,
  valor: paraCentavos(r.valor) || null,
  no_site: r.no_site,
  encerrada: r.encerrada,
});

export function CamposDaInscricao({ r, mudar, noSite }: { r: RegrasEscritas; mudar: (m: Partial<RegrasEscritas>) => void; /** O evento aparece no site. */ noSite: boolean }) {
  const id = useId();
  return (
    <fieldset className="regras-inscricao">
      <legend>Inscrições</legend>
      <div className="formulario-dupla">
        <div><label htmlFor={`${id}v`}>Vagas</label><input id={`${id}v`} type="number" inputMode="numeric" min={1} max={100000} placeholder="Sem limite" value={r.vagas} onChange={(e) => mudar({ vagas: e.target.value })} /></div>
        <div><label htmlFor={`${id}r`}>Valor por pessoa</label><input id={`${id}r`} inputMode="decimal" autoComplete="off" placeholder="De graça" value={r.valor} onChange={(e) => mudar({ valor: e.target.value.replace(/[^\d.,]/g, "") })} /></div>
      </div>
      <div><label htmlFor={`${id}a`}>Inscrições até</label><input id={`${id}a`} type="datetime-local" value={r.ate} onChange={(e) => mudar({ ate: e.target.value })} /><p className="dica discreto">Em branco, vale até a hora do evento.</p></div>
      {noSite
        ? <label className="marcar"><input type="checkbox" checked={r.no_site} onChange={(e) => mudar({ no_site: e.target.checked })} /> Quem não é da igreja também se inscreve, pelo site</label>
        : <p className="discreto">Para receber inscrições de fora, o evento precisa aparecer no site.</p>}
      {r.valor && <p className="discreto">Escreva no texto do evento como pagar. O app só marca quem pagou; o dinheiro é lançado no caixa.</p>}
    </fieldset>
  );
}
