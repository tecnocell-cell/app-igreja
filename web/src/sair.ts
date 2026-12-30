import { api } from "./api";
import { enviarChamadasComPrazo, faltaEnviar } from "./chamadas";
import { desligarLembretes } from "./lembretes";
import { local } from "./local";
import { aguardarSalvamentos } from "./salvamento";

export const CHAVE_ABAS = "pregador:conta";
/** Avisa as outras abas de quem está conectado (ver o ouvinte de "storage"). */
export function avisarAbas(id: string) {
  try {
    localStorage.setItem(CHAVE_ABAS, id);
  } catch {
    // Sem armazenamento, as outras abas descobrem na próxima chamada ao servidor.
  }
}

/** Fecha a conta neste aparelho. Quem chama recarrega a página, para tirar da memória os dados de quem saiu. */
export async function sairDaConta() {
  await Promise.all([aguardarSalvamentos(), enviarChamadasComPrazo(3_000)]);
  if (await faltaEnviar()) throw new Error("Há presença marcada sem internet que ainda não foi enviada. Espere a internet voltar para sair.");
  // Quem sair não recebe mais, neste aparelho, os lembretes desta conta.
  await desligarLembretes().catch(() => {});
  await api.sair();
  await local.limpar();
  avisarAbas("");
}
