/**
 * Gera as imagens do laboratório "Luz Noturna com LDR e BC548" a partir do layout de referência.
 * Uso: node ferramentas/gerar-imagens-ldr-bc548.js
 * Saída: projetos/02-luz-noturna-ldr-bc548/img/{esquema,pcb-topo,pcb-3d}.svg
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { PLACA, PADS, TRILHAS, COMPONENTES, TEXTOS_SERIGRAFIA } = require('./ldr-bc548-layout.js');

const SAIDA = path.join(__dirname, '..', 'projetos', '02-luz-noturna-ldr-bc548', 'img');
fs.mkdirSync(SAIDA, { recursive: true });
const n = (v) => +v.toFixed(2);
const escrever = (nome, svg) => { fs.writeFileSync(path.join(SAIDA, nome), svg.replace(/\n\s+/g, '\n')); console.log('ok', nome); };

/* =====================================================================
   1) ESQUEMA (estilo do editor de esquemas do EasyEDA Std:
      fundo branco, símbolos em vermelho-escuro, fios em azul)
   ===================================================================== */
function esquema() {
    const FIO = '#1f3fa6', SIMB = '#8b0000', TXT = '#1c2333', ROT = '#0b5394';
    const fio = (d) => `<path d="${d}" fill="none" stroke="${FIO}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
    const no = (x, y) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${FIO}"/>`;
    const texto = (x, y, t, o = {}) => `<text x="${x}" y="${y}" fill="${o.cor || TXT}" font-size="${o.tam || 15}" font-weight="${o.peso || 600}" text-anchor="${o.ancora || 'start'}">${t}</text>`;
    const resistorV = (x, y0, y1, ref, valor, esquerda = false) => {
        const tx = esquerda ? x - 18 : x + 18, ancora = esquerda ? 'end' : 'start';
        return `<rect x="${x - 9}" y="${y0}" width="18" height="${y1 - y0}" fill="#fff" stroke="${SIMB}" stroke-width="2.2"/>
        ${texto(tx, (y0 + y1) / 2 - 3, ref, { cor: SIMB, ancora })}${texto(tx, (y0 + y1) / 2 + 15, valor, { peso: 500, ancora })}`;
    };

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 460" font-family="Arial, Helvetica, sans-serif" role="img" aria-labelledby="t d">
    <title id="t">Esquema elétrico da luz noturna automática com LDR e transistor BC548</title>
    <desc id="d">J1 alimenta +5 V e GND. R1 (47 kΩ) e LDR1 formam um divisor de tensão entre +5 V e GND. Do ponto central (DIV), R2 (4,7 kΩ) liga à base (pino 2) do transistor NPN Q1 (BC548). No coletor (pino 1), ficam LED1 e R3 (330 Ω) ligados ao +5 V. O emissor (pino 3) vai ao GND.</desc>
    <defs>
        <pattern id="g" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#d6dbe4"/></pattern>
        <marker id="seta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${SIMB}"/></marker>
    </defs>
    <rect width="720" height="460" fill="#fff"/><rect width="720" height="460" fill="url(#g)"/>

    <!-- barramentos +5V e GND -->
    ${fio('M120 210V60H500')}${fio('M350 60V40')}<path d="M336 40H364" stroke="${FIO}" stroke-width="3"/>${texto(350, 28, '+5V', { cor: ROT, ancora: 'middle' })}
    ${fio('M120 250V400H500')}
    <path d="M350 400V416M334 416H366M340 423H360M346 430H354" stroke="${FIO}" stroke-width="2.6" fill="none"/>${texto(350, 448, 'GND', { cor: ROT, ancora: 'middle' })}
    ${no(230, 60)}${no(350, 60)}${no(230, 400)}${no(350, 400)}

    <!-- J1 borne -->
    <rect x="50" y="190" width="40" height="80" fill="#fff" stroke="${SIMB}" stroke-width="2.2"/>
    ${fio('M90 210H120')}${fio('M90 250H120')}
    ${texto(70, 182, 'J1', { cor: SIMB, ancora: 'middle' })}${texto(70, 215, '1', { cor: SIMB, tam: 12, ancora: 'middle' })}${texto(70, 255, '2', { cor: SIMB, tam: 12, ancora: 'middle' })}
    ${texto(70, 290, 'borne', { tam: 12, peso: 500, ancora: 'middle' })}${texto(70, 304, '5 V CC', { tam: 12, peso: 500, ancora: 'middle' })}

    <!-- Divisor de tensão: R1 (topo) e LDR1 (base) -->
    ${fio('M230 60V105')}${resistorV(230, 105, 165, 'R1', '47kΩ')}${fio('M230 165V280')}
    ${no(230, 230)}${texto(218, 224, 'DIV', { cor: ROT, tam: 13, ancora: 'end' })}

    <!-- LDR1 -->
    <circle cx="230" cy="312" r="24" fill="#fff8f2" stroke="${SIMB}" stroke-width="2"/>
    <rect x="221" y="284" width="18" height="56" fill="#fff" stroke="${SIMB}" stroke-width="2.2"/>
    <path d="M188 292l14 10M184 306l14 10" stroke="${SIMB}" stroke-width="2" marker-end="url(#seta)"/>
    ${fio('M230 340V400')}
    ${texto(262, 308, 'LDR1', { cor: SIMB })}${texto(262, 326, 'GL5528', { tam: 13, peso: 500 })}

    <!-- R2 (proteção de base) -->
    ${fio('M230 230H310')}
    <rect x="310" y="221" width="64" height="18" fill="#fff" stroke="${SIMB}" stroke-width="2.2"/>
    ${texto(342, 212, 'R2', { cor: SIMB, ancora: 'middle' })}${texto(342, 256, '4,7kΩ', { peso: 500, ancora: 'middle' })}
    ${fio('M374 230H458')}
    ${texto(416, 222, 'BASE', { cor: ROT, tam: 12, ancora: 'middle' })}

    <!-- R3 e LED1 no coletor -->
    ${fio('M500 60V88')}${resistorV(500, 88, 144, 'R3', '330Ω')}${fio('M500 144V162')}
    <path d="M482 162H518L500 188Z" fill="#fff" stroke="${SIMB}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M482 188H518" stroke="${SIMB}" stroke-width="3"/>
    <path d="M522 166l16 -12M526 178l16 -12" stroke="${SIMB}" stroke-width="2" marker-end="url(#seta)"/>
    ${texto(546, 175, 'LED1', { cor: SIMB })}${texto(546, 192, 'vermelho', { tam: 12, peso: 500 })}
    ${texto(475, 168, 'A', { cor: SIMB, tam: 12, ancora: 'end' })}${texto(475, 192, 'K', { cor: SIMB, tam: 12, ancora: 'end' })}
    ${fio('M500 188V205')}

    <!-- Q1 Transistor NPN BC548 -->
    <circle cx="484" cy="230" r="32" fill="#fff8f2" stroke="${SIMB}" stroke-width="2.2"/>
    <path d="M458 230H474M474 210V250" stroke="${SIMB}" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M474 220L500 205M474 240L500 255" stroke="${SIMB}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M490 253L501 256L495 245Z" fill="${SIMB}"/>
    ${fio('M500 255V400')}
    ${texto(524, 226, 'Q1', { cor: SIMB, tam: 17 })}${texto(524, 245, 'BC548 (NPN)', { tam: 15 })}
    ${texto(510, 202, '1 · C', { cor: SIMB, tam: 12 })}${texto(448, 246, '2 · B', { cor: SIMB, tam: 12, ancora: 'end' })}${texto(510, 270, '3 · E', { cor: SIMB, tam: 12 })}
</svg>`;
}

/* =====================================================================
   2) PCB — vista superior no estilo do editor de PCB do EasyEDA Std
   ===================================================================== */
const COR = { fundo: '#000000', top: '#FF0000', bottom: '#0000FF', silk: '#FFCC00', contorno: '#FF00FF', pad: '#C0C0C0', furo: '#222222' };

function pcbTopo() {
    const E = 11, M = 30; // 11 px por mm, margem
    const X = (v) => n(M + v * E), Y = (v) => n(M + v * E);
    const W = PLACA.largura * E + 2 * M, H = PLACA.altura * E + 2 * M + 46;

    const trilha = (t) => `<polyline points="${t.pontos.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')}" fill="none" stroke="${t.camada === 'top' ? COR.top : COR.bottom}" stroke-width="${t.largura * E}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const pad = (p) => {
        const r = (p.diametro / 2) * E;
        const forma = p.quadrado
            ? `<rect x="${n(X(p.x) - r)}" y="${n(Y(p.y) - r)}" width="${2 * r}" height="${2 * r}" fill="${COR.pad}"/>`
            : `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${r}" fill="${COR.pad}"/>`;
        return `${forma}<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${(p.furo / 2) * E}" fill="${COR.furo}"/>`;
    };
    const s = (d) => `<path d="${d}" fill="none" stroke="${COR.silk}" stroke-width="2" stroke-linecap="round"/>`;
    const txt = (t, x, y, tam = 1.5, ancora = 'middle') => `<text x="${X(x)}" y="${Y(y)}" fill="${COR.silk}" font-size="${tam * E}" font-family="Arial, Helvetica, sans-serif" font-weight="700" text-anchor="${ancora}">${t}</text>`;

    let silk = '';
    for (const [ref, c] of Object.entries(COMPONENTES)) {
        if (c.tipo === 'resistor') {
            const [x0, y] = c.de, [x1] = c.ate, a = X(x0 + 2.3), b = X(x1 - 2.3);
            silk += s(`M${a} ${Y(y) - 13}H${b}V${Y(y) + 13}H${a}Z`) + s(`M${X(x0) + 11} ${Y(y)}H${a}M${b} ${Y(y)}H${X(x1) - 11}`);
        } else if (c.tipo === 'borne') {
            silk += s(`M${X(c.x0)} ${Y(c.y0)}H${X(c.x1)}V${Y(c.y1)}H${X(c.x0)}Z`);
        } else if (c.tipo === 'ldr') {
            const r = c.r * E, cx = X(c.cx), cy = Y(c.cy);
            silk += `<ellipse cx="${cx}" cy="${cy}" rx="${n(r * 0.92)}" ry="${r}" fill="none" stroke="${COR.silk}" stroke-width="2"/>`;
            silk += s(`M${n(cx - 10)} ${n(cy - 10)}H${n(cx + 10)}L${n(cx - 10)} ${n(cy)}H${n(cx + 10)}L${n(cx - 10)} ${n(cy + 10)}H${n(cx + 10)}`);
        } else if (c.tipo === 'to92') {
            // Formato em D do encapsulamento TO-92 (face reta à esquerda, curva à direita)
            const cx = X(c.cx), cy = Y(c.cy), r = (c.r + 0.8) * E, xf = n(cx - r * 0.55);
            const dy = n(Math.sqrt(r * r - (cx - xf) ** 2));
            silk += s(`M${xf} ${n(cy - dy)}A${r} ${r} 0 1 1 ${xf} ${n(cy + dy)}Z`);
        } else if (c.tipo === 'led') {
            // LED orientado verticalmente (cátodo embaixo com chanfro reto)
            const r = (c.r + 0.4) * E, cx = X(c.cx), cy = Y(c.cy), yf = cy + n(r * 0.82);
            const dx = n(Math.sqrt(r * r - (yf - cy) ** 2));
            silk += s(`M${n(cx - dx)} ${yf}A${r} ${r} 0 1 1 ${n(cx + dx)} ${yf}Z`);
        }
        silk += txt(ref, c.rotulo[0], c.rotulo[1], 1.5);
    }
    silk += txt('+', 9.8, 16.6, 1.7) + txt('C', 41.8, 16.9, 1.15) + txt('B', 41.8, 19.4, 1.15) + txt('E', 41.8, 22, 1.15);
    TEXTOS_SERIGRAFIA.forEach((t) => { silk += txt(t.texto, t.x, t.y, t.tamanho, t.alinhar || 'middle'); });

    const furos = PLACA.furosFixacao.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${1.6 * E}" fill="none" stroke="${COR.pad}" stroke-width="3"/><circle cx="${X(x)}" cy="${Y(y)}" r="${1.1 * E}" fill="${COR.furo}"/>`).join('');
    const legenda = [['TopLayer', COR.top], ['BottomLayer', COR.bottom], ['TopSilkLayer', COR.silk], ['BoardOutLine', COR.contorno], ['Multi-Layer (pads)', COR.pad]]
        .map(([nome, cor], i) => `<rect x="${M + i * 124}" y="${H - 30}" width="14" height="14" fill="${cor}"/><text x="${M + i * 124 + 20}" y="${H - 18}" fill="#ddd" font-size="13" font-family="Arial, Helvetica, sans-serif">${nome}</text>`).join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
    <title id="t">Layout de referência da PCB da luz noturna com LDR e BC548, vista superior</title>
    <desc id="d">Placa de 58 por 42 milímetros. Borne J1 à esquerda, R1 e LDR1 formando o divisor de tensão, R2 no centro levando o sinal à base do transistor Q1 (BC548 em TO-92), e R3 com LED1 à direita. Sinais e +5 V na camada superior (vermelho) e GND na camada inferior (azul).</desc>
    <rect width="${W}" height="${H}" fill="${COR.fundo}"/>
    <rect x="${M}" y="${M}" width="${PLACA.largura * E}" height="${PLACA.altura * E}" fill="#0b0b0b"/>
    <g opacity=".9">${TRILHAS.filter((t) => t.camada === 'bottom').map(trilha).join('')}</g>
    <g>${TRILHAS.filter((t) => t.camada === 'top').map(trilha).join('')}</g>
    ${PADS.map(pad).join('')}${furos}
    <g>${silk}</g>
    <rect x="${M}" y="${M}" width="${PLACA.largura * E}" height="${PLACA.altura * E}" fill="none" stroke="${COR.contorno}" stroke-width="2"/>
    ${legenda}
</svg>`;
}

/* =====================================================================
   3) VISTA 3D (projeção isométrica do mesmo layout)
   ===================================================================== */
function pcb3d() {
    const K = 8.6, OX = 370, OY = 76, C30 = Math.cos(Math.PI / 6), S30 = 0.5;
    const P = (x, y, z = 0) => [n(OX + (x - y) * C30 * K), n(OY + (x + y) * S30 * K - z * K)];
    const pts = (lista) => lista.map((p) => P(...p).join(',')).join(' ');
    const poli = (lista, cor, extra = '') => `<polygon points="${pts(lista)}" fill="${cor}" ${extra}/>`;
    const RX = (r) => n(r * Math.sqrt(1.5) * K), RY = (r) => n(r * Math.SQRT1_2 * K);

    const caixa = (x0, x1, y0, y1, z0, z1, cor, corLado, corFrente, traco = 'rgba(0,0,0,.35)') => `
        ${poli([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], corLado, `stroke="${traco}" stroke-width=".8"`)}
        ${poli([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], corFrente, `stroke="${traco}" stroke-width=".8"`)}
        ${poli([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], cor, `stroke="${traco}" stroke-width=".8"`)}`;
    const cilindro = (cx, cy, r, z0, z1, corLado, corTopo, extraTopo = '') => {
        const [bx, by] = P(cx, cy, z0), [tx, ty] = P(cx, cy, z1), rx = RX(r), ry = RY(r);
        return `<path d="M${n(bx - rx)} ${ty}V${by}A${rx} ${ry} 0 0 0 ${n(bx + rx)} ${by}V${ty}Z" fill="${corLado}"/>
            <ellipse cx="${tx}" cy="${ty}" rx="${rx}" ry="${ry}" fill="${corTopo}"/>${extraTopo}`;
    };
    const linha = (a, b, cor = '#cfd3d6', w = 2.2) => { const [x1, y1] = P(...a), [x2, y2] = P(...b); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${cor}" stroke-width="${w}" stroke-linecap="round"/>`; };
    const textoPlano = (t, x, y, z, tam, cor) => {
        const [ex, ey] = P(0, 0, z), a = n(C30 * K), b = n(S30 * K);
        return `<text transform="matrix(${a} ${b} ${-a} ${b} ${ex} ${ey})" x="${x}" y="${y}" font-size="${tam}" fill="${cor}" font-family="Arial, Helvetica, sans-serif" font-weight="700" text-anchor="middle">${t}</text>`;
    };

    const L = PLACA.largura, A = PLACA.altura, ESP = 1.6;
    let cena = '';
    // placa: laterais e topo (máscara de solda verde)
    cena += poli([[L, 0, -ESP], [L, A, -ESP], [L, A, 0], [L, 0, 0]], '#0b4f33');
    cena += poli([[0, A, -ESP], [L, A, -ESP], [L, A, 0], [0, A, 0]], '#0e5f3d');
    cena += poli([[0, 0, 0], [L, 0, 0], [L, A, 0], [0, A, 0]], '#14804f');
    TRILHAS.filter((t) => t.camada === 'top').forEach((t) => {
        cena += `<polyline points="${pts(t.pontos.map(([x, y]) => [x, y, 0]))}" fill="none" stroke="#2fa266" stroke-width="${n(t.largura * K * 0.9)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
    PADS.forEach((p) => {
        const [x, y] = P(p.x, p.y, 0);
        cena += `<ellipse cx="${x}" cy="${y}" rx="${RX(0.9)}" ry="${RY(0.9)}" fill="#d9dcd6"/>`;
    });
    PLACA.furosFixacao.forEach(([fx, fy]) => {
        const [x, y] = P(fx, fy, 0);
        cena += `<ellipse cx="${x}" cy="${y}" rx="${RX(1.6)}" ry="${RY(1.6)}" fill="#d9dcd6"/><ellipse cx="${x}" cy="${y}" rx="${RX(1.1)}" ry="${RY(1.1)}" fill="#0a2a1c"/>`;
    });
    for (const [ref, c] of Object.entries(COMPONENTES)) cena += textoPlano(ref, c.rotulo[0], c.rotulo[1] + 0.5, 0.01, 1.6, '#f4f4f0');
    TEXTOS_SERIGRAFIA.slice(0, 2).forEach((t) => { cena += textoPlano(t.texto, t.x, t.y, 0.01, t.tamanho, '#f4f4f0'); });

    const pecas = Object.entries(COMPONENTES).map(([ref, c]) => {
        let cx, cy, svg = '';
        if (c.tipo === 'resistor') {
            const [x0, y] = c.de, [x1] = c.ate, r = 1.2, zc = 2;
            cx = (x0 + x1) / 2; cy = y;
            const b0 = cx - 3.1, b1 = cx + 3.1;
            svg += linha([x0, y, 0], [x0, y, zc]) + linha([x0, y, zc], [b0, y, zc]);
            svg += caixa(b0, b1, y - r, y + r, zc - r, zc + r, '#ead3a2', '#c9ad78', '#d8bd88');
            c.cores.concat(['#c9a03a']).forEach((cor, i) => {
                const bx = i < 3 ? b0 + 0.9 + i * 1.1 : b1 - 1.2;
                svg += poli([[bx, y - r, zc + r], [bx + 0.6, y - r, zc + r], [bx + 0.6, y + r, zc + r], [bx, y + r, zc + r]], cor);
                svg += poli([[bx, y + r, zc - r], [bx + 0.6, y + r, zc - r], [bx + 0.6, y + r, zc + r], [bx, y + r, zc + r]], cor, 'opacity=".85"');
            });
            svg += linha([b1, y, zc], [x1, y, zc]) + linha([x1, y, zc], [x1, y, 0]);
        } else if (c.tipo === 'ldr') {
            cx = c.cx; cy = c.cy;
            svg += linha([c.cx, c.cy - 1.75, 0], [c.cx, c.cy - 1.75, 4.2]) + linha([c.cx, c.cy + 1.75, 0], [c.cx, c.cy + 1.75, 4.2]);
            svg += cilindro(c.cx, c.cy, c.r, 4.2, c.altura, '#c85a28', '#f6e7d2',
                (() => {
                    const [tx, ty] = P(c.cx, c.cy, c.altura), rx = RX(c.r * 0.72), ry = RY(c.r * 0.72);
                    return `<ellipse cx="${tx}" cy="${ty}" rx="${RX(c.r)}" ry="${RY(c.r)}" fill="none" stroke="#d95829" stroke-width="2.2"/>
                    <path d="M${n(tx - rx)} ${n(ty - ry * 0.5)}H${n(tx + rx)}L${n(tx - rx)} ${ty}H${n(tx + rx)}L${n(tx - rx)} ${n(ty + ry * 0.5)}H${n(tx + rx)}" fill="none" stroke="#b83b14" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
                })());
        } else if (c.tipo === 'to92') {
            cx = c.cx; cy = c.cy;
            [16.46, 19, 21.54].forEach((py) => { svg += linha([c.cx, py, 0], [c.cx, py, 2.2]); });
            // Corpo preto TO-92
            svg += cilindro(c.cx, c.cy, c.r, 2.2, c.altura, '#1f2327', '#2f353b');
            svg += textoPlano('BC548', c.cx, c.cy + 0.3, c.altura + 0.02, 1.15, '#d7dce0');
        } else if (c.tipo === 'led') {
            cx = c.cx; cy = c.cy;
            svg += linha([c.cx, c.cy - 1.27, 0], [c.cx, c.cy - 1.27, 1.2]) + linha([c.cx, c.cy + 1.27, 0], [c.cx, c.cy + 1.27, 1.2]);
            svg += cilindro(c.cx, c.cy, c.r + 0.3, 1.2, 2.2, '#b81d22', '#e0393d');
            svg += cilindro(c.cx, c.cy, c.r, 2.2, c.altura - c.r, '#d9262c', '#ff5a52');
            const [tx, ty] = P(c.cx, c.cy, c.altura - c.r);
            svg += `<path d="M${n(tx - RX(c.r))} ${ty}A${RX(c.r)} ${n(c.r * K * 1.15)} 0 0 1 ${n(tx + RX(c.r))} ${ty}A${RX(c.r)} ${RY(c.r)} 0 0 1 ${n(tx - RX(c.r))} ${ty}Z" fill="#ff4a44"/>`;
            svg += `<ellipse cx="${n(tx - 5)}" cy="${n(ty - 12)}" rx="4" ry="7" fill="#ffd2cc" opacity=".7"/>`;
        } else if (c.tipo === 'borne') {
            cx = (c.x0 + c.x1) / 2; cy = (c.y0 + c.y1) / 2;
            svg += caixa(c.x0, c.x1, c.y0, c.y1, 0, c.altura, '#2f7fd0', '#1f5c9c', '#2a6fb6');
            [17.46, 22.54].forEach((py) => {
                const [sx, sy] = P(6, py, c.altura);
                svg += `<ellipse cx="${sx}" cy="${sy}" rx="${RX(1.5)}" ry="${RY(1.5)}" fill="#c7ccd1"/><path d="M${n(sx - 8)} ${n(sy + 4)}L${n(sx + 8)} ${n(sy - 4)}" stroke="#596068" stroke-width="2"/>`;
                svg += poli([[c.x1, py - 1.3, 2.2], [c.x1, py + 1.3, 2.2], [c.x1, py + 1.3, 5], [c.x1, py - 1.3, 5]], '#0f2f55');
            });
        }
        return { ref, profundidade: cx + cy, svg };
    }).sort((a, b) => a.profundidade - b.profundidade);
    cena += pecas.map((p) => `<g data-ref="${p.ref}">${p.svg}</g>`).join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 560" role="img" aria-labelledby="t d">
    <title id="t">Vista 3D de referência da placa da luz noturna com LDR e BC548</title>
    <desc id="d">Projeção isométrica da placa de 58 por 42 mm: borne azul de duas vias à esquerda, três resistores com faixas de cor, sensor fotorresistor LDR com trilha em zigue-zague, transistor BC548 em encapsulamento TO-92 preto no centro e LED vermelho de 5 mm à direita.</desc>
    <defs><linearGradient id="fundo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe4e8"/><stop offset="1" stop-color="#9aa4ad"/></linearGradient></defs>
    <rect width="820" height="560" fill="url(#fundo)"/>
    <ellipse cx="410" cy="470" rx="320" ry="38" fill="#000" opacity=".12"/>
    ${cena}
</svg>`;
}

escrever('esquema.svg', esquema());
escrever('pcb-topo.svg', pcbTopo());
escrever('pcb-3d.svg', pcb3d());
