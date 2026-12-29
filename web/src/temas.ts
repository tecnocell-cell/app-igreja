import type { Aparencia, Tema } from "./api";

/* Os temas do site. O desenho de cada um está em site.css ([data-tema]); aqui ficam as cores de partida. */

interface DadosDoTema { nome: string; sobre: string; cor: string; destaque: string; papel: string; escuro?: boolean }
export const TEMAS: Record<Tema, DadosDoTema> = {
  assembleia: { nome: "Assembleia", sobre: "Azul-marinho, dourado e creme, letras clássicas e seções que entram com suavidade. É o tema padrão.", cor: "#131f39", destaque: "#f5be4c", papel: "#fff9e9" },
  noite: { nome: "Noite", sobre: "Fundo escuro, bom para fotos e vídeos.", cor: "#2b4c7e", destaque: "#e8b75a", papel: "#171c26", escuro: true },
  sol: { nome: "Sol e Céu", sobre: "Azul forte com amarelo vivo, alegre e fácil de ler.", cor: "#0b3d91", destaque: "#ffc929", papel: "#ffffff" },
  oliveira: { nome: "Oliveira", sobre: "Verde-oliva com damasco, letras clássicas e fotos em arco.", cor: "#4b5a22", destaque: "#f2b680", papel: "#fbfcf7" },
  classico: { nome: "Clássico", sobre: "Sóbrio, com linhas finas e bastante espaço.", cor: "#1f3a5f", destaque: "#d9b46a", papel: "#ffffff" },
  tradicao: { nome: "Tradição", sobre: "Títulos com serifa, seções no centro e linhas finas.", cor: "#4a1f2b", destaque: "#b98a3e", papel: "#fffdf9" },
  leve: { nome: "Leve", sobre: "Branco e arejado, com cantos bem redondos.", cor: "#1c6b57", destaque: "#f2b84b", papel: "#ffffff" },
  juventude: { nome: "Juventude", sobre: "Letras grandes em maiúsculas e cor forte.", cor: "#3a22c9", destaque: "#ffd23f", papel: "#ffffff" },
};

type Rgb = [number, number, number];
const ler = (cor: string) => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16)) as Rgb;
const escrever = (c: Rgb) => `#${c.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`;
export const misturar = (a: string, b: string, parte: number) => {
  const [x, y] = [ler(a), ler(b)];
  return escrever(x.map((v, i) => v + (y[i]! - v) * parte) as Rgb);
};
function luz(cor: string) {
  const [r, g, b] = ler(cor).map((x) => (x / 255 <= 0.04045 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4)) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contraste(a: string, b: string) {
  const [x, y] = [luz(a), luz(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** Branco, quase preto ou preto: o primeiro que se lê bem sobre a cor. O preto resolve as cores médias. */
export const sobre = (cor: string) => ["#ffffff", "#14161c"].find((t) => contraste(t, cor) >= 4.5) ?? "#000000";
/** Aproxima a cor do preto ou do branco só até o texto ficar legível (4,5:1) neste fundo. */
export function legivel(cor: string, fundo: string) {
  const alvo = luz(fundo) > 0.18 ? "#000000" : "#ffffff";
  for (let p = 0; p < 1; p += 0.05) {
    const tentativa = misturar(cor, alvo, p);
    if (contraste(tentativa, fundo) >= 4.5) return tentativa;
  }
  return alvo;
}

/** As variáveis de cor do site. A igreja escolhe qualquer cor, e os textos continuam legíveis. */
export function coresDoSite({ tema, cor, destaque }: Pick<Aparencia, "tema" | "cor" | "destaque">) {
  const t = TEMAS[tema];
  const c = cor || t.cor;
  const d = destaque || t.destaque;
  // O fundo das seções alternadas é um pouco diferente do papel: a cor de texto vale nos dois.
  const fundo = t.escuro ? misturar(t.papel, "#ffffff", 0.05) : misturar(t.papel, "#000000", 0.05);
  const texto = legivel(c, fundo);
  const sobreCor = sobre(c);
  // O degradê se afasta da cor do texto, para o contraste só aumentar.
  const fim = misturar(c, sobreCor === "#ffffff" ? "#000000" : "#ffffff", 0.4);
  return {
    "--s-cor": c, "--s-sobre-cor": sobreCor, "--s-cor-fim": fim,
    "--s-destaque": d, "--s-sobre-destaque": sobre(d), "--s-destaque-na-cor": legivel(d, c),
    "--mata": texto, "--sobre-mata": sobre(texto),
  } as Record<string, string>;
}
