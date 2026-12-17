interface Dados {
  arquivo: string;
  legenda: string;
  largura: number;
  altura: number;
  /** Sem crédito, é uma gravura de Doré. */
  credito?: string;
}

/** Gravuras em domínio público e imagens geradas por IA (origem de cada uma em public/gravuras/FONTES.md). A chave é um livro ou o id de um quadro. */
export const gravuras: Record<string, Dados> = {
  criacao: { arquivo: "luz", legenda: "Deus cria a luz", largura: 639, altura: 800 },
  nacoes: { arquivo: "babel", legenda: "A torre de Babel", largura: 517, altura: 650 },
  jose: { arquivo: "jose", legenda: "José se revela aos irmãos", largura: 900, altura: 1188 },
  deserto: { arquivo: "rocha", legenda: "Moisés tira água da rocha", largura: 519, altura: 646 },
  pascoa: { arquivo: "pascoa", legenda: "O sangue do cordeiro na porta", largura: 512, altura: 512, credito: "Imagem gerada por IA" },
  refugio: { arquivo: "refugio", legenda: "O ferro que escapa do cabo, exemplo de Deuteronômio 19:5", largura: 656, altura: 368, credito: "Imagem gerada por IA" },
  JOS: { arquivo: "jerico", legenda: "Os muros de Jericó caem", largura: 605, altura: 768 },
  RUT: { arquivo: "rute", legenda: "Rute recolhe espigas no campo", largura: 900, altura: 1158 },
  EZE: { arquivo: "ezequiel", legenda: "Ezequiel profetiza", largura: 620, altura: 775 },
  DAN: { arquivo: "daniel", legenda: "Daniel lê a escrita na parede", largura: 900, altura: 1116 },
  JON: { arquivo: "jonas", legenda: "Jonas prega em Nínive", largura: 900, altura: 1131 },
  sermao: { arquivo: "sermao", legenda: "O Sermão do Monte", largura: 900, altura: 1189 },
  milagres: { arquivo: "cana", legenda: "As bodas de Caná", largura: 771, altura: 1000 },
  sinais: { arquivo: "cristo", legenda: "Jesus descido da cruz", largura: 619, altura: 755 },
};

export function Gravura({ de }: { de: string }) {
  const g = gravuras[de];
  return g ? (
    <figure className="gravura">
      <img src={`/gravuras/${g.arquivo}.webp`} alt="" width={g.largura} height={g.altura} loading="lazy" />
      <figcaption>{g.legenda}. {g.credito ?? "Gravura de Gustave Doré, século 19"}</figcaption>
    </figure>
  ) : null;
}
