"""Gecko.test: gera os carimbos (selos de conquista) em img/selos/<id>.svg, na mesma risografia do mural.

Cada carimbo é de borracha: borda serrilhada, anel duplo, um desenho só dele no meio (da mesma família dos
ícones dos mundos), tinta falhada (ruído que abre falhas), leve tremor na borda, giro próprio e desregistro
(uma segunda passada em ocre, deslocada). Sem palavras: vale em PT e EN.
Uso: python3 ferramentas/gerar_selos.py [--conferir]"""
import math
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
DEST = RAIZ / "img" / "selos"
AZUL, TIJOLO, OCRE = "#2f78b4", "#cf5a40", "#e9b54a"

# desenho de cada selo, em traço, numa caixa de 64 x 64 centrada em (32, 32)
DESENHOS = {
    # primeira pista: a lupa sobre um ponto
    "primeira": '<circle cx="27" cy="27" r="14"/><path d="M37 37 L50 50"/><circle cx="27" cy="27" r="3.5" class="cheio"/>',
    # ato 1, reconhecer: o olho atento
    "ato-1": '<path d="M8 32 Q32 10 56 32 Q32 54 8 32Z"/><circle cx="32" cy="32" r="8"/><circle cx="32" cy="32" r="3" class="cheio"/>',
    # ato 2, construir: o martelo batendo o prego (a suíte se constrói teste a teste)
    "ato-2": '<path d="M12 52 L34 30"/><path d="M28 20 L40 32 L50 22 L38 10Z"/><path d="M50 22 L55 27"/>'
             '<path d="M47 56 V44 M42 44 H52"/>',
    # ato 3, diagnosticar: o besouro (o defeito) pego
    "ato-3": '<ellipse cx="32" cy="35" rx="11" ry="14"/><circle cx="32" cy="18" r="5"/><path d="M32 22 V49"/>'
             '<path d="M21 30 L11 25 M21 38 L10 39 M23 45 L14 52 M43 30 L53 25 M43 38 L54 39 M41 45 L50 52 M29 14 L25 8 M35 14 L39 8"/>',
    # ato 4, defender: o escudo com o visto
    "ato-4": '<path d="M32 8 L52 15 V31 Q52 48 32 57 Q12 48 12 31 V15Z"/><path d="M22 32 L29 39 L43 24"/>',
    # caso novo sem ajuda: a ficha que vira outra (seta saindo)
    "transferir": '<rect x="9" y="14" width="24" height="30" rx="2"/><path d="M15 22 H27 M15 29 H27 M15 36 H23"/>'
                  '<path d="M34 40 Q46 40 48 26"/><path d="M42 30 L48 24 L54 31"/>',
    # certeza calibrada: o mostrador com o ponteiro no meio
    "calibrado": '<path d="M10 42 A22 22 0 0 1 54 42"/><path d="M32 42 L41 25"/><circle cx="32" cy="42" r="3.5" class="cheio"/>'
                 '<path d="M14 33 l4 2 M22 24 l3 4 M32 20 v5 M42 24 l-3 4 M50 33 l-4 2"/>',
    # regressão em dia: o relógio com a seta de volta
    "revisao": '<circle cx="32" cy="34" r="18"/><path d="M32 24 V34 L40 39"/><path d="M14 22 L14 12 M14 22 L24 22"/>',
    # três dias seguidos: o calendário com três marcas
    "sequencia": '<rect x="10" y="14" width="44" height="38" rx="3"/><path d="M10 24 H54 M20 9 V18 M44 9 V18"/>'
                 '<path d="M17 38 l4 5 l6 -9 M29 38 l4 5 l6 -9 M41 38 l4 5 l6 -9"/>',
    # plano aprovado: a pasta do dossiê com o visto
    "projeto": '<path d="M8 20 H24 L28 15 H56 V50 H8Z"/><path d="M8 24 H56"/><path d="M22 37 L29 44 L43 30"/>',
}
TINTA = {"primeira": AZUL, "ato-1": TIJOLO, "ato-2": AZUL, "ato-3": TIJOLO, "ato-4": AZUL,
         "transferir": TIJOLO, "calibrado": AZUL, "revisao": TIJOLO, "sequencia": AZUL, "projeto": TIJOLO}


def serrilha(cx, cy, r, dentes=36, prof=3.2):
    pts = []
    for i in range(dentes * 2):
        a = math.pi * 2 * i / (dentes * 2)
        rr = r if i % 2 == 0 else r - prof
        pts.append(f"{cx + rr * math.cos(a):.2f} {cy + rr * math.sin(a):.2f}")
    return "M" + " L".join(pts) + "Z"


def carimbo(sid, n):
    tinta = TINTA[sid]
    giro = [-9, 6, -4, 8, -7, 5, -10, 7, -5, 9][n % 10]
    semente = 11 + n * 7
    desenho = DESENHOS[sid]
    corpo = (f'<path d="{serrilha(60, 60, 54)}" fill="none" stroke-width="2.6"/>'
             f'<circle cx="60" cy="60" r="46" fill="none" stroke-width="3.6"/>'
             f'<circle cx="60" cy="60" r="41.5" fill="none" stroke-width="1.6"/>'
             f'<g transform="translate(23.2 23.2) scale(1.15)" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">{desenho}</g>')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
<defs>
  <filter id="t{n}" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="{semente}" result="grao"/>
    <feDisplacementMap in="SourceGraphic" in2="grao" scale="1.3" xChannelSelector="R" yChannelSelector="G" result="tremido"/>
    <feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="{semente + 3}" result="manchas"/>
    <feColorMatrix in="manchas" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.05" result="falhas"/>
    <feComposite in="tremido" in2="falhas" operator="in" result="falhado"/>
    <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="{semente + 5}" result="fino"/>
    <feColorMatrix in="fino" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.75" result="poros"/>
    <feComposite in="falhado" in2="poros" operator="in"/>
  </filter>
</defs>
<style>.cheio{{fill:currentColor}}</style>
<g transform="rotate({giro} 60 60)">
  <g color="{OCRE}" stroke="{OCRE}" opacity=".55" transform="translate(2.4 1.8)" filter="url(#t{n})">{corpo}</g>
  <g color="{tinta}" stroke="{tinta}" filter="url(#t{n})">{corpo}</g>
</g>
</svg>
'''


def main():
    conferir = "--conferir" in sys.argv
    DEST.mkdir(parents=True, exist_ok=True)
    diferentes = []
    for n, sid in enumerate(DESENHOS):
        alvo = DEST / f"{sid}.svg"
        novo = carimbo(sid, n)
        if conferir:
            if not alvo.exists() or alvo.read_text() != novo:
                diferentes.append(alvo.name)
        else:
            alvo.write_text(novo)
    if conferir:
        if diferentes:
            sys.exit(f"img/selos desatualizado: {', '.join(diferentes)} (rode python3 ferramentas/gerar_selos.py)")
        print("img/selos em dia.")
    else:
        print(f"{len(DESENHOS)} carimbos em img/selos/.")


if __name__ == "__main__":
    main()
