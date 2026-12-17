"""Gera web/public/estudo: King James, texto em grego e hebraico, léxico e referências cruzadas.

Uso: python -I -X utf8 scripts/gerar-estudo.py PASTA   (precisa de numpy)

A PASTA tem estes arquivos, com estes nomes:
  eng-kjv2006_vpl.txt      https://ebible.org/Scriptures/eng-kjv2006_vpl.zip (domínio público)
  cross_references.txt     https://a.openbible.info/data/cross-references.zip (CC BY)
  TAHOT_*, TAGNT_*, TBES*  https://github.com/STEPBible/STEPBible-Data (CC BY 4.0), sem o resto do nome
"""
import json
import re
import shutil
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np

origem = {p.name: p for p in Path(sys.argv[1]).rglob("*") if p.is_file()}
publico = Path(__file__).resolve().parent.parent / "web" / "public"
saida = publico / "estudo"

# De A a F, a letra separa palavras diferentes com o mesmo número; de G em diante, só sentidos da mesma palavra.
NUMERO = r"[HG]\d{4}[A-F]?"

# Código usado pelo app, pelo STEPBible e pelo OpenBible, na ordem da Bíblia.
LIVROS = [l.split() for l in """GEN Gen Gen|EXO Exo Exod|LEV Lev Lev|NUM Num Num|DEU Deu Deut|JOS Jos Josh|JDG Jdg Judg
RUT Rut Ruth|1SA 1Sa 1Sam|2SA 2Sa 2Sam|1KI 1Ki 1Kgs|2KI 2Ki 2Kgs|1CH 1Ch 1Chr|2CH 2Ch 2Chr|EZR Ezr Ezra|NEH Neh Neh
EST Est Esth|JOB Job Job|PSA Psa Ps|PRO Pro Prov|ECC Ecc Eccl|SOL Sng Song|ISA Isa Isa|JER Jer Jer|LAM Lam Lam
EZE Ezk Ezek|DAN Dan Dan|HOS Hos Hos|JOE Jol Joel|AMO Amo Amos|OBA Oba Obad|JON Jon Jonah|MIC Mic Mic|NAH Nam Nah
HAB Hab Hab|ZEP Zep Zeph|HAG Hag Hag|ZEC Zec Zech|MAL Mal Mal|MAT Mat Matt|MAR Mrk Mark|LUK Luk Luke|JOH Jhn John
ACT Act Acts|ROM Rom Rom|1CO 1Co 1Cor|2CO 2Co 2Cor|GAL Gal Gal|EPH Eph Eph|PHI Php Phil|COL Col Col|1TH 1Th 1Thess
2TH 2Th 2Thess|1TI 1Ti 1Tim|2TI 2Ti 2Tim|TIT Tit Titus|PHM Phm Phlm|HEB Heb Heb|JAM Jas Jas|1PE 1Pe 1Pet|2PE 2Pe 2Pet
1JO 1Jn 1John|2JO 2Jn 2John|3JO 3Jn 3John|JUD Jud Jude|REV Rev Rev""".replace("\n", "|").split("|")]
do_step = {s: a for a, s, _ in LIVROS}
do_openbible = {o: a for a, _, o in LIVROS}
portugues = {a: json.loads((publico / "biblia" / f"{a}.json").read_text("utf8")) for a, *_ in LIVROS}


def linhas(nome):
    with open(origem[nome], encoding="utf-8-sig") as f:
        yield from (linha.rstrip("\r\n") for linha in f)


def gravar(nome, dados):
    destino = saida / nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), "utf8")


def molde(valor):
    """A mesma forma da Bíblia em português: livro, capítulo, versículo."""
    return {a: [[valor() for _ in capitulo] for capitulo in capitulos] for a, capitulos in portugues.items()}


shutil.rmtree(saida, ignore_errors=True)

# --- King James, 1769. Os colchetes marcam as palavras que os tradutores acrescentaram.
kjv = molde(str)
for linha in linhas("eng-kjv2006_vpl.txt"):
    livro, cap, ver, texto = re.match(r"(\w{3}) (\d+):(\d+)\s*(.*)", linha).groups()
    kjv[livro][int(cap) - 1][int(ver) - 1] = re.sub(r"\s{2,}", " ", texto.replace("¶", "")).strip()
assert all(v for livro in kjv.values() for cap in livro for v in cap), "faltou versículo na King James"
for livro, capitulos in kjv.items():
    gravar(f"kjv/{livro}.json", capitulos)

# O sentido em inglês que a fonte dá a cada palavra, naquele versículo.
sentidos = molde(list)


def limpar_sentido(ingles):
    ingles = re.sub(r"<[^>]*>|\[\d+\.\d+\]", "", ingles)
    return re.sub(r"\s+", " ", re.sub(r"[/\\\[\]]", "", ingles)).strip(" .,;:¶—")


# --- Hebraico: códice de Leningrado, sem os sinais de entonação da leitura cantada.
original = molde(list)
for parte in ("Gen-Deu", "Jos-Est", "Job-Sng", "Isa-Mal"):
    for linha in linhas(f"TAHOT_{parte}"):
        m = re.match(r"(\w{3})\.(\d+)\.(\d+)\S*#\d+=(\S+)\t", linha)
        # X é o que só existe na tradução grega antiga.
        if not m or m[4] == "X":
            continue
        _, palavra, som, ingles, numeros, *_ = linha.split("\t")
        numero = re.search(r"\{(" + NUMERO + ")", numeros)
        palavra = re.sub(r"[\u0591-\u05af\u05bd/\\]", "", palavra).strip("׃׀ ")
        som = re.sub(r"[./\\]", "", som).lower().strip(" -")
        if palavra:
            original[do_step[m[1]]][int(m[2]) - 1][int(m[3]) - 1].append((palavra, som, numero[1] if numero else ""))
            sentidos[do_step[m[1]]][int(m[2]) - 1][int(m[3]) - 1].append(limpar_sentido(ingles))

# --- Grego: só as palavras do Texto Recebido, a base da King James e da Bíblia Livre.
EDICOES = re.compile(r"\b(TR|KJV)\b")
for parte in ("Mat-Jhn", "Act-Rev"):
    for linha in linhas(f"TAGNT_{parte}"):
        # Entre colchetes vem a numeração da King James, quando ela difere da usada nas edições modernas.
        m = re.match(r"(\w{3})\.(?:\d+\.\d+\S*\[)?(\d+)\.(\d+)\S*#\d+=", linha)
        if not m:
            continue
        campos = linha.split("\t")
        palavra = re.match(r"(.+?) \((.+?)\)", campos[1])
        achada = None
        # "Ἀμών (t=Amōn) Amon - G0300=N-ASM-P in: TR+Byz": a forma do Texto Recebido quando ela difere.
        for variante in campos[6].split("¦"):
            v = re.match(r"\s*(\S.*?) \((?:\w+=)?(.+?)\)(.*?)(?: - )?(" + NUMERO + r").* in: (.+)", variante)
            if v and EDICOES.search(v[5]):
                achada = (v[1], v[2], v[4], v[3])
        if not achada and EDICOES.search(campos[5]) and palavra:
            numero = re.search(NUMERO, campos[3].split("«")[-1])
            achada = (palavra[1], palavra[2], numero[0] if numero else "", campos[2])
        if achada:
            forma = re.sub(r"[.,;·\u0387¶\[\]()]", "", achada[0]).strip()
            som = achada[1]
            if forma == "ἕν" and achada[2] == "G1722":
                # Em 1 João 5:7 a fonte grafa a preposição "em" como o numeral "um".
                forma, som = "ἐν", "en"
            original[do_step[m[1]]][int(m[2]) - 1][int(m[3]) - 1].append((forma, som, achada[2]))
            sentidos[do_step[m[1]]][int(m[2]) - 1][int(m[3]) - 1].append(limpar_sentido(achada[3]))

# --- Que palavra do versículo em português traduz cada palavra original: alinhamento estatístico (modelo 1 da IBM).
COMUNS = set("a o as os um uma uns umas de do da dos das em no na nos nas e que se por para com ao à aos às pelo pela "
             "pelos pelas ele ela eles elas seu sua seus suas lhe lhes me te vos".split())
ARTIGOS = set("a o as os ao à aos às do da dos das no na nos nas pelo pela pelos pelas".split())
ARTIGO_GREGO = "G3588"
classe = {}
for arquivo in ("TBESH", "TBESG"):
    for linha in linhas(arquivo):
        campos = linha.split("\t")
        if len(campos) > 6 and (m := re.match(NUMERO, campos[1])):
            classe.setdefault(m[0], campos[5])
# Verbos, substantivos e adjetivos não viram "de", "que", "o".
tem_conteudo = lambda numero: bool(re.match(r"[HG]:(V|N|A(?!dv|DV))", classe.get(numero, "")))
raiz = lambda s: re.sub(r"[^a-z]", "", unicodedata.normalize("NFD", s.lower()))[:4]

PALAVRA = re.compile(r"[^\W\d_]+")  # O app separa as palavras do mesmo jeito, em estudo.ts.
SEM_TRADUCAO = {"H0853"}  # Só marca o objeto do verbo.


def alinhar(testamento):
    ids_o, ids_p, frases, lugares = {}, {}, [], []
    for livro in testamento:
        for c, cap in enumerate(original[livro]):
            for v, palavras in enumerate(cap):
                o = [ids_o.setdefault(n, len(ids_o)) for _, _, n in palavras]
                p = [ids_p.setdefault(t.lower(), len(ids_p)) for t in PALAVRA.findall(portugues[livro][c][v])]
                if o and p:
                    frases.append((np.array(o), np.array(p)))
                    lugares.append((livro, c, v))
    pares, posicao = np.unique(
        np.concatenate([np.repeat(o, len(p)) * len(ids_p) + np.tile(p, len(o)) for o, p in frases]), return_inverse=True
    )
    de, para = pares // len(ids_p), pares % len(ids_p)

    def probabilidades(por_portugues):
        dado = de if por_portugues else para
        coluna, base = [], 0
        for o, p in frases:
            o, p = len(o), len(p)
            coluna.append((np.tile(np.arange(p), o) if por_portugues else np.repeat(np.arange(o), p)) + base)
            base += p if por_portugues else o
        coluna = np.concatenate(coluna)
        t = np.ones(len(pares))
        for _ in range(12):
            peso = t[posicao]
            peso = peso / np.bincount(coluna, peso)[coluna]
            conta = np.bincount(posicao, peso, len(pares))
            t = conta / np.bincount(dado, conta)[dado]
        return t

    nota = np.sqrt(probabilidades(True) * probabilidades(False))[posicao]
    nomes_o, nomes_p = list(ids_o), list(ids_p)
    conteudo = np.array([tem_conteudo(n) for n in nomes_o])
    artigo_grego = np.array([n == ARTIGO_GREGO for n in nomes_o])
    comum = np.array([n in COMUNS for n in nomes_p])
    artigo = np.array([n in ARTIGOS for n in nomes_p])
    inicio = 0
    for (o, p), lugar in zip(frases, lugares):
        n, m = len(o), len(p)
        matriz = nota[inicio:inicio + n * m].reshape(n, m)
        inicio += n * m
        # Entre repetidas, como "Deus" duas vezes no versículo, vale a que está na mesma altura da frase.
        matriz = matriz * np.exp(-3 * np.abs(np.arange(n)[:, None] / n - np.arange(m)[None] / m))
        matriz[(conteudo[o][:, None] & comum[p]) | (artigo_grego[o][:, None] & ~artigo[p])] = 0
        ligada = [-1] * n
        usadas = set()
        for k in np.argsort(-matriz, axis=None):
            i, j = divmod(int(k), m)
            # Abaixo disto é palpite; a palavra fica sem tradução.
            if matriz[i, j] < 0.02:
                break
            if ligada[i] < 0 and j not in usadas and nomes_o[o[i]] not in SEM_TRADUCAO:
                ligada[i] = j
                usadas.add(j)
        livro, c, v = lugar
        ligacoes[livro][c][v] = ligada


ligacoes = {a: [[[-1] * len(v) for v in cap] for cap in caps] for a, caps in original.items()}
alinhar([a for a, *_ in LIVROS[:39]])
alinhar([a for a, *_ in LIVROS[39:]])

# Nas palavras raras o cálculo chuta. Só vale a ligação que aparece em mais de um versículo
# e não é exceção entre as daquela palavra.
vezes_juntas, vezes_ligada = Counter(), Counter()
for etapa in ("contar", "conferir"):
    for livro, capitulos in original.items():
        for c, cap in enumerate(capitulos):
            for v, palavras in enumerate(cap):
                texto = PALAVRA.findall(portugues[livro][c][v])
                ligada = ligacoes[livro][c][v]
                pares = [(n, raiz(texto[j])) if j >= 0 else None for (_, _, n), j in zip(palavras, ligada)]
                if etapa == "contar":
                    vezes_juntas.update(set(pares) - {None})
                    vezes_ligada.update(n for n, _ in set(pares) - {None})
                else:
                    ligacoes[livro][c][v] = [j if par and vezes_juntas[par] >= max(2, vezes_ligada[par[0]] * 0.03) else -1 for par, j in zip(pares, ligada)]

traducoes = defaultdict(Counter)
for livro, capitulos in original.items():
    for c, cap in enumerate(capitulos):
        for v, palavras in enumerate(cap):
            texto = PALAVRA.findall(portugues[livro][c][v])
            for (_, _, numero), j in zip(palavras, ligacoes[livro][c][v]):
                if j >= 0:
                    traducoes[numero][texto[j]] += 1

for livro, capitulos in original.items():
    ordem = Counter(p for cap in capitulos for v in cap for p in v)
    indice = {p: i for i, (p, _) in enumerate(ordem.most_common())}
    gravar(f"original/{livro}.json", {
        "palavras": list(indice),
        "capitulos": [[[indice[p] for p in v] for v in cap] for cap in capitulos],
        # A posição da palavra no versículo em português ou, sem ligação segura, o sentido em inglês.
        "ligacoes": [
            [[j if j >= 0 else ingles for j, ingles in zip(*v)] for v in zip(*cap)]
            for cap in zip(ligacoes[livro], sentidos[livro])
        ],
    })


def costuma_aparecer(numero):
    """As traduções mais usadas, uma por raiz, com maiúscula só em nomes."""
    juntas = defaultdict(Counter)
    for forma, vezes in traducoes[numero].items():
        juntas[forma.lower()][forma] += vezes
    soma = sum(traducoes[numero].values())
    formas, raizes = [], set()
    for forma, grafias in sorted(juntas.items(), key=lambda x: -sum(x[1].values())):
        vezes = sum(grafias.values())
        # Uma coincidência isolada não é tradução.
        if vezes < 2 or vezes < soma * 0.06 or len(formas) == 4:
            break
        if (forma in COMUNS and soma > vezes * 2) or raiz(forma) in raizes:
            continue
        raizes.add(raiz(forma))
        formas.append(grafias.most_common(1)[0][0])
    return formas


onde = defaultdict(dict)
for livro, capitulos in original.items():
    for c, cap in enumerate(capitulos, 1):
        for v, palavras in enumerate(cap, 1):
            for numero in {n for _, _, n in palavras if n}:
                onde[numero].setdefault(livro, []).append(f"{c}:{v}")

lexico = {}
for arquivo in ("TBESH", "TBESG"):
    for linha in linhas(arquivo):
        campos = linha.split("\t")
        # A segunda coluna traz a letra: "H7363B = ".
        m = re.match(NUMERO, campos[1]) if len(campos) > 6 else None
        if not m or m[0] in lexico or m[0] not in onde:
            continue
        ingles = re.sub(r"<[^>]+>", "", campos[6]).strip()
        lexico[m[0]] = [campos[3], campos[4].replace(".", ""), costuma_aparecer(m[0]), ingles, sum(map(len, onde[m[0]].values()))]
gravar("lexico.json", lexico)

# Onde mais a palavra aparece, em arquivos de 200 números. Palavras comuns demais não ajudam a estudar.
lotes = defaultdict(dict)
for numero, livros in onde.items():
    if sum(map(len, livros.values())) <= 600:
        lotes[f"{numero[0]}{int(numero[1:5]) // 200}"][numero] = {l: " ".join(v) for l, v in livros.items()}
for lote, dados in lotes.items():
    gravar(f"onde/{lote}.json", dados)

# --- Referências cruzadas: as mais votadas de cada versículo.
votadas = defaultdict(list)
for linha in linhas("cross_references.txt"):
    if linha.startswith("From"):
        continue
    de, para, votos = linha.split("\t")[:3]
    if int(votos) < 2:
        continue
    inicio, _, fim = para.partition("-")
    livro, cap, ver = inicio.split(".")
    destino = f"{do_openbible[livro]} {cap}:{ver}"
    if fim:
        livro_fim, cap_fim, ver_fim = fim.split(".")
        if (livro_fim, cap_fim) == (livro, cap) and ver_fim != ver:
            destino += f"-{ver_fim}"
    livro, cap, ver = de.split(".")
    votadas[do_openbible[livro], int(cap), int(ver)].append((int(votos), destino))
referencias = molde(list)
for (livro, cap, ver), lista in votadas.items():
    if cap <= len(referencias[livro]) and ver <= len(referencias[livro][cap - 1]):
        referencias[livro][cap - 1][ver - 1] = [d for _, d in sorted(lista, key=lambda x: -x[0])[:12]]
for livro, capitulos in referencias.items():
    gravar(f"referencias/{livro}.json", capitulos)

(saida / "LICENCA.txt").write_text("""King James Version, texto de 1769
Domínio público (no Reino Unido, a impressão depende da Coroa). Obtido em https://ebible.org/eng-kjv2006/

Texto em hebraico e grego, transliteração, números de Strong e léxico
STEP Bible, www.STEPBible.org, Tyndale House, Cambridge
Creative Commons Atribuição 4.0: https://creativecommons.org/licenses/by/4.0/
Dados em https://github.com/STEPBible/STEPBible-Data
Mudanças: convertido para JSON; sem os sinais de cantilação do hebraico; no grego, só as palavras do Texto Recebido.

Referências cruzadas
OpenBible.info, https://www.openbible.info/labs/cross-references/, Creative Commons Atribuição
Mudanças: só as 12 mais votadas de cada versículo.

Biblica® Open Nova Bíblia Viva™
Copyright © 2007, 2010 by Biblica, Inc.
“Biblica” é uma marca registrada na Oficina de Patentes e Marcas dos Estados Unidos por Biblica, Inc. Usado com permissão.
Creative Commons Atribuição-CompartilhaIgual 4.0: https://creativecommons.org/licenses/by-sa/4.0/
A obra original, dos detentores dos direitos, está disponível de graça em www.biblica.com e open.bible. Obtida em https://ebible.org/poronbv/
Mudanças: convertida para JSON; o último versículo de Juízes 5, 1 Samuel 20 e 3 João foi juntado ao anterior. O texto não mudou.
Os arquivos da pasta nbv seguem a mesma licença.

Almeida de 1911
Domínio público. Obtida em https://github.com/damarals/biblias
Mudanças: convertida para JSON; 1 Reis 22 e 2 Coríntios 13 seguem a numeração atual dos versículos. A ortografia é a da época.

Almeida atualizada (JFAAL)
As Escrituras em português são da JFAAL, Copyright © Marcos Cristiano Alves Ferreira. Setembro de 2024.
Licença Creative Commons Atribuição 3.0 Brasil: http://creativecommons.org/licenses/by/3.0/br/
Obtida em https://github.com/BibliaJFAAL/JFAAL (repositório sob Licença MIT, Copyright (c) 2024 BibliaJFAAL)
O autor atualizou a Almeida de 1911 principalmente com inteligência artificial.
Mudanças: convertida para JSON; em 49 versículos com defeito na fonte entrou o texto da Bíblia Livre. A lista está em scripts/importar-traducoes.mjs.

O português das palavras originais foi calculado para o Pregador, comparando esses textos com a Bíblia Livre.
""", "utf8")
arquivos = sorted(p for p in saida.rglob("*") if p.is_file())
gravar("lista.json", {"bytes": sum(p.stat().st_size for p in arquivos), "arquivos": [p.relative_to(saida).as_posix() for p in arquivos]})
vazios = [f"{a} {c}:{v}" for a, livro in original.items() for c, cap in enumerate(livro, 1) for v, p in enumerate(cap, 1) if not p]
print("fora do léxico:", sorted(set(onde) - set(lexico)))
print(sum(j >= 0 for l in ligacoes.values() for c in l for v in c for j in v) / sum(len(v) for l in ligacoes.values() for c in l for v in c), "das palavras ligadas")
print(len(lexico), "palavras no léxico;", sum(bool(x[2]) for x in lexico.values()), "com português; versículos sem original:", vazios)
print("Agora rode scripts/importar-traducoes.mjs: esta geração apagou a Nova Bíblia Viva e as Almeidas.")
