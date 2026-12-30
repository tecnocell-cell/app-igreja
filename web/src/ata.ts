import type { DadosDaAta } from "./api";
import { porExtenso } from "./modelosDeDocumento";

/** Um começo e um fim no jeito de sempre. O que falta aparece entre colchetes, para a pessoa preencher. */
export function modeloDaAta(a: Pick<DadosDaAta, "titulo" | "data" | "hora" | "local" | "presidiu" | "secretariou">, igreja: string, congregacao: string) {
  const dia = porExtenso(a.data);
  const inicio = /^1º/.test(dia) ? `No dia ${dia}` : `Aos ${dia.replace(/^(\d+) de/, "$1 dias do mês de").replace(/ de (\d{4})$/, " do ano de $1")}`;
  return [
    `${inicio}, às ${a.hora || "[hora]"}, no local: ${a.local || "[local]"}, reuniram-se os membros da ${igreja}, ${congregacao}, para: ${a.titulo.toLowerCase()}. A reunião foi dirigida por ${a.presidiu || "[nome de quem dirigiu]"}, e eu, ${a.secretariou || "[nome de quem escreve]"}, escrevi esta ata.`,
    "A reunião começou com oração e a leitura da Bíblia em [referência].",
    "Assuntos tratados:",
    "1. [Escreva o assunto, o que foi dito e o que ficou decidido. Se houve votação, diga o resultado.]",
    "Sem mais nada a tratar, a reunião terminou com oração. Esta ata foi lida, aprovada e será assinada por mim e por quem dirigiu a reunião.",
  ].join("\n\n");
}
export const partesDaAta = (texto: string) => texto.split(/\n+/).map((p) => p.trim()).filter(Boolean);
