"""Desenha os cenários dos slides em web/public/fundos. São originais: nenhum usa foto de terceiros.

Uso: python scripts/gerar-cenarios.py   (precisa de numpy, scipy e pillow)
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

L, A = 1600, 900
DESTINO = Path(__file__).parent.parent / "web" / "public" / "fundos"
yy, xx = np.mgrid[0:A, 0:L].astype(float)
X, Y = xx / L, yy / A

cor = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
misturar = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
suave = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def ruido(rng, base=(4, 7), oitavas=6, ganho=0.5):
    total, forca, soma = np.zeros((A, L)), 1.0, 0
    for o in range(oitavas):
        h, w = base[0] * 2**o + 3, base[1] * 2**o + 3
        g = zoom(rng.random((h, w)), (A / (h - 3), L / (w - 3)), order=3)[:A, :L]
        total, soma, forca = total + g * forca, soma + forca, forca * ganho
    t = total / soma
    return (t - t.min()) / (t.max() - t.min())


def degrade(*paradas):
    c = np.zeros((A, L, 3))
    for (p0, c0), (p1, c1) in zip(paradas, paradas[1:]):
        faixa = (Y >= p0) & (Y <= p1)
        t = ((Y - p0) / (p1 - p0))[faixa][:, None]
        c[faixa] = cor(c0) * (1 - t) + cor(c1) * t
    return c


def linha(rng, altura, amplitude, escala, detalhe=8):
    x = np.arange(L) / L
    y = np.zeros(L)
    for o in range(detalhe):
        n = int(escala * 2**o) + 4
        y += np.interp(x * (n - 1), np.arange(n), rng.random(n) - 0.5) * 0.52**o
    return altura + amplitude * y


def serra(img, rng, altura, amplitude, escala, tom, nevoa=None, forca=0.5, detalhe=8):
    topo = linha(rng, altura, amplitude, escala, detalhe)[None, :]
    mascara = np.clip((Y - topo) * A / 1.5, 0, 1)
    corpo = np.broadcast_to(cor(tom), img.shape).copy()
    if nevoa:
        corpo = misturar(corpo, cor(nevoa), np.clip((Y - topo) / 0.22, 0, 1) * forca)
    return misturar(img, corpo, mascara)


def brilho(img, x, y, raio, tom, forca=1.0, achatar=1.0):
    d = np.hypot((X - x) * L / A, (Y - y) * achatar)
    return 1 - (1 - img) * (1 - (np.exp(-((d / raio) ** 1.15)) * forca)[..., None] * cor(tom))


def raios(img, rng, x, y, tom, forca, abertura=26):
    ang = np.arctan2(Y - y, (X - x) * L / A)
    n = 720
    feixe = gaussian_filter(rng.random(n), abertura / 4, mode="wrap")
    feixe = (feixe - feixe.min()) / (feixe.max() - feixe.min())
    v = np.interp((ang + np.pi) / (2 * np.pi) * (n - 1), np.arange(n), feixe) ** 2.2
    d = np.hypot((X - x) * L / A, Y - y)
    return 1 - (1 - img) * (1 - (v * np.exp(-d / 0.75) * forca)[..., None] * cor(tom))


def nuvens(img, rng, tom, limiar, forca, base=(5, 4), faixa=None):
    n = suave(limiar, limiar + 0.32, ruido(rng, base))
    return misturar(img, cor(tom), n * forca * (1 if faixa is None else faixa))


def estrelas(img, rng, quantas, ate):
    c = np.zeros((A, L))
    ys, xs = (rng.random(quantas) ** 1.2 * ate * A).astype(int), rng.integers(0, L, quantas)
    c[ys, xs] = rng.random(quantas) ** 4
    c = np.clip(gaussian_filter(c, 0.8) * 5 + gaussian_filter(c, 2.4) * 8, 0, 1)
    return 1 - (1 - img) * (1 - c[..., None] * cor("#dfe8ff"))


def agua(img, rng, horizonte, fundo, reflexo, centro, largura):
    n = ruido(rng, (60, 5), 4, 0.6)
    p = np.clip((Y - horizonte) / (1 - horizonte), 0, 1)
    mar = misturar(img * 0 + cor(fundo[0]), cor(fundo[1]), p)
    caminho = np.exp(-(((X - centro) / (largura * (0.35 + p))) ** 2))
    cintila = suave(0.52, 0.8, n) * caminho * (1 - 0.55 * p)
    mar = 1 - (1 - mar) * (1 - (cintila * 0.85)[..., None] * cor(reflexo))
    mar += ((n - 0.5) * 0.05 * (0.4 + p))[..., None]
    return np.where((Y >= horizonte)[..., None], mar, img)


def arvores(img, rng, altura, tom, quantas, tamanho):
    """Fileira de pinheiros na frente da cena."""
    topo = np.full(L, altura)
    col = np.arange(L)
    for _ in range(quantas):
        c, h = rng.integers(0, L), tamanho * (0.45 + rng.random() * 0.75)
        larg = h * A * 0.17
        d = np.abs(col - c)
        forma = altura - h * np.clip(1 - d / larg, 0, 1) ** 1.25 + 0.006 * np.sin(d * 0.9 + c) * (d < larg)
        topo = np.minimum(topo, forma)
    mascara = np.clip((Y - topo[None, :]) * A / 1.5, 0, 1)
    return misturar(img, cor(tom), mascara)


def mata(r):
    i = degrade((0, "#0d2a22"), (0.5, "#2f6b56"), (1, "#0a1f18"))
    i = raios(brilho(i, 0.72, 0.1, 0.4, "#bfe3c0", 0.5), r, 0.75, -0.05, "#d8f0c8", 0.65)
    i = serra(i, r, 0.5, 0.2, 3, "#2a5c4b", "#5c9680", 0.45)
    i = arvores(i, r, 0.72, "#1a4436", 150, 0.17)
    i = nuvens(i, r, "#7fb39d", 0.5, 0.35, (9, 3), np.exp(-((Y - 0.72) / 0.09) ** 2))
    i = arvores(i, r, 0.86, "#0f2d23", 110, 0.26)
    return arvores(i, r, 1.02, "#071812", 70, 0.4)


def noite(r):
    i = degrade((0, "#060b1e"), (0.55, "#15295a"), (0.8, "#33508c"), (1, "#101a3a"))
    via = ruido(r, (5, 6)) * np.exp(-(((X - 0.55 - (0.5 - Y) * 0.7) / 0.17) ** 2)) * (Y < 0.75)
    i = 1 - (1 - i) * (1 - (via * 0.4)[..., None] * cor("#9fb4ff"))
    i = estrelas(i, r, 1500, 0.8)
    i = serra(i, r, 0.74, 0.24, 4, "#1b2d5c", "#3c5996", 0.5)
    i = serra(i, r, 0.84, 0.2, 5, "#101b3c", "#22376c", 0.4)
    return serra(i, r, 0.95, 0.12, 5, "#070c1d")


def alvorada(r):
    i = degrade((0, "#241338"), (0.35, "#7a2c4c"), (0.58, "#e0743c"), (0.68, "#ffc27a"), (1, "#7a2f24"))
    i = nuvens(i, r, "#3a1a3e", 0.46, 0.6, (12, 3), 1 - suave(0.4, 0.62, Y))
    i = nuvens(i, r, "#ff9c66", 0.55, 0.5, (14, 3), np.exp(-((Y - 0.46) / 0.13) ** 2))
    i = raios(brilho(i, 0.62, 0.62, 0.22, "#ffe2a8", 0.95), r, 0.62, 0.62, "#ffcf90", 0.5)
    i = serra(i, r, 0.7, 0.14, 3, "#8c3d3c", "#e88a55", 0.5)
    i = serra(i, r, 0.79, 0.15, 4, "#572438", "#9c4540", 0.45)
    return serra(i, r, 0.91, 0.13, 4, "#210e20")


def trigo(r):
    i = degrade((0, "#f3d9a0"), (0.5, "#fbecc6"), (0.66, "#f2cd83"), (1, "#c48a35"))
    i = nuvens(i, r, "#fff7e2", 0.45, 0.7, (9, 3), 1 - suave(0.4, 0.6, Y))
    i = brilho(i, 0.3, 0.55, 0.35, "#fff3cf", 0.6)
    i = serra(i, r, 0.66, 0.08, 2.5, "#e3bd78", "#f3d9a0", 0.6)
    i = serra(i, r, 0.75, 0.05, 2, "#d6a552", "#e5bf74", 0.5)
    hastes = gaussian_filter(r.random((A, L)), (16, 0.9))
    hastes = (hastes - hastes.mean()) / hastes.std()
    return i + (hastes * 0.045 * suave(0.76, 1.0, Y))[..., None] * cor("#ffe0a0")


def mar(r):
    i = degrade((0, "#07303c"), (0.42, "#1b7480"), (0.56, "#a9dccb"), (1, "#0a3640"))
    i = nuvens(i, r, "#0a3440", 0.42, 0.65, (9, 4), 1 - suave(0.35, 0.56, Y))
    i = raios(brilho(i, 0.5, 0.5, 0.2, "#fdf3cf", 0.8), r, 0.5, 0.5, "#e6f5dc", 0.45)
    i = serra(i, r, 0.56, 0.1, 3, "#2a6c74", "#6fb0ab", 0.4)
    return agua(i, r, 0.58, ("#1d6670", "#031a21"), "#fbf0cc", 0.5, 0.22)


def vinho(r):
    i = degrade((0, "#22050d"), (0.45, "#6a1526"), (0.66, "#c24a35"), (1, "#240509"))
    i = nuvens(i, r, "#1b040a", 0.4, 0.75, (7, 4), 1 - suave(0.45, 0.7, Y))
    i = nuvens(i, r, "#e0704a", 0.6, 0.4, (14, 3), np.exp(-((Y - 0.56) / 0.1) ** 2))
    i = brilho(i, 0.5, 0.68, 0.22, "#ffb98a", 0.75)
    i = serra(i, r, 0.74, 0.07, 3, "#4d1018", "#8c2a28", 0.4)
    colina = 0.8 + 0.6 * (X - 0.5) ** 2
    i = misturar(i, cor("#160306"), np.clip((Y - colina) * A / 1.5, 0, 1))
    for cx, h, g in ((0.5, 0.21, 5), (0.435, 0.14, 3.6), (0.565, 0.14, 3.6)):
        pe = 0.805 + 0.6 * (cx - 0.5) ** 2
        haste = (np.abs(xx - cx * L) < g) & (Y > pe - h) & (Y < pe)
        braco = (np.abs(yy - (pe - h * 0.7) * A) < g) & (np.abs(xx - cx * L) < h * A * 0.27)
        i = misturar(i, cor("#160306"), gaussian_filter((haste | braco).astype(float), 0.7))
    return i


def pedra(r):
    i = degrade((0, "#14181d"), (0.5, "#4a545e"), (0.72, "#7f8a93"), (1, "#1a1e23"))
    i = nuvens(i, r, "#0f1317", 0.36, 0.85, (5, 5), 1 - suave(0.4, 0.78, Y))
    i = raios(brilho(i, 0.66, 0.16, 0.2, "#f4efe0", 0.6), r, 0.66, 0.0, "#f3ecd8", 0.5, 18)
    i = serra(i, r, 0.68, 0.34, 3, "#3b444d", "#75818b", 0.45, 9)
    i = serra(i, r, 0.82, 0.3, 4, "#22282e", "#444d56", 0.4, 9)
    return serra(i, r, 0.95, 0.16, 5, "#0d1013", detalhe=9)


def papel(r):
    i = degrade((0, "#faf8f2"), (1, "#f1ede2"))
    fibra = gaussian_filter(r.random((A, L)), 0.8) - 0.5
    return i + fibra[..., None] * 0.05 + ((ruido(r, (3, 4)) - 0.5) * 0.025)[..., None]


DESTINO.mkdir(parents=True, exist_ok=True)
for semente, desenho in enumerate((mata, noite, alvorada, trigo, mar, vinho, pedra, papel), 11):
    rng = np.random.default_rng(semente)
    imagem = desenho(rng)
    # O grão esconde as faixas que o degradê mostraria num projetor.
    imagem = imagem + (rng.random((A, L, 1)) - 0.5) * 0.02
    saida = DESTINO / f"{desenho.__name__}.webp"
    Image.fromarray((np.clip(imagem, 0, 1) * 255).astype("uint8")).save(saida, quality=68, method=6)
    print(f"{saida.name}: {saida.stat().st_size // 1024} KB")
