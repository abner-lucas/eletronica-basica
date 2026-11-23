/**
 * Layout de referência da placa "Luz Noturna com LDR e BC548" (unidades em mm, origem no canto superior esquerdo).
 * Fonte única das imagens de PCB (vista superior e 3D), validada por testes/ldr-bc548-layout.test.js:
 * todas as ligações do esquema existem nas trilhas e nenhuma trilha encosta em pad de outra rede.
 *
 * Camadas como no EasyEDA Std: TopLayer (vermelho), BottomLayer (azul), TopSilkLayer (amarelo),
 * BoardOutline (magenta) e pads THT "Multi-Layer" (cinza).
 */
'use strict';

const PLACA = {
    largura: 58,
    altura: 42,
    furosFixacao: [[3.5, 3.5], [54.5, 3.5], [3.5, 38.5], [54.5, 38.5]]
};

const PADS = [
    // ref, pino, x, y, rede, quadrado?
    ['J1', 1, 6, 17.46, '+5V', true], ['J1', 2, 6, 22.54, 'GND'],
    ['R1', 1, 16, 11, '+5V'], ['R1', 2, 26.16, 11, 'DIV'],
    ['LDR1', 1, 19, 25, 'DIV'], ['LDR1', 2, 19, 28.5, 'GND'],
    ['R2', 1, 24, 19, 'DIV'], ['R2', 2, 34.16, 19, 'BASE'],
    ['Q1', 1, 39, 16.46, 'COL', true], ['Q1', 2, 39, 19, 'BASE'], ['Q1', 3, 39, 21.54, 'GND'], // 1=C, 2=B, 3=E
    ['R3', 1, 34, 11, '+5V'], ['R3', 2, 44.16, 11, 'LED_A'],
    ['LED1', 1, 49, 18.73, 'LED_A'], ['LED1', 2, 49, 21.27, 'COL', true] // 1=ânodo, 2=cátodo
].map(([ref, pino, x, y, rede, quadrado = false]) => ({ ref, pino, x, y, rede, quadrado, diametro: 1.8, furo: 0.9 }));

const TRILHAS = [
    { camada: 'top', largura: 0.8, rede: '+5V', pontos: [[6, 17.46], [11, 17.46], [16, 11]] },
    { camada: 'top', largura: 0.8, rede: '+5V', pontos: [[16, 11], [16, 6.5], [34, 6.5], [34, 11]] },

    { camada: 'top', largura: 0.5, rede: 'DIV', pontos: [[26.16, 11], [26.16, 16.84], [24, 19]] },
    { camada: 'top', largura: 0.5, rede: 'DIV', pontos: [[24, 19], [19, 19], [19, 25]] },

    { camada: 'top', largura: 0.5, rede: 'BASE', pontos: [[34.16, 19], [39, 19]] },

    { camada: 'top', largura: 0.5, rede: 'LED_A', pontos: [[44.16, 11], [49, 11], [49, 18.73]] },
    { camada: 'top', largura: 0.5, rede: 'COL', pontos: [[39, 16.46], [44, 16.46], [44, 21.27], [49, 21.27]] },

    { camada: 'bottom', largura: 0.8, rede: 'GND', pontos: [[6, 22.54], [10, 26.54], [10, 34], [39, 34], [39, 21.54]] },
    { camada: 'bottom', largura: 0.8, rede: 'GND', pontos: [[19, 28.5], [19, 34]] }
];

// Contornos de serigrafia (para a vista superior) e corpos (para a vista 3D).
const COMPONENTES = {
    J1: { tipo: 'borne', x0: 2.4, x1: 9.8, y0: 14.7, y1: 25.4, altura: 10, rotulo: [6, 12.8] },
    R1: { tipo: 'resistor', de: [16, 11], ate: [26.16, 11], cores: ['#f2c418', '#7a3fd1', '#ef7a1a'], rotulo: [21.1, 8.6] }, // 47 kΩ
    R2: { tipo: 'resistor', de: [24, 19], ate: [34.16, 19], cores: ['#f2c418', '#7a3fd1', '#d02a22'], rotulo: [29.1, 22.8] }, // 4,7 kΩ
    R3: { tipo: 'resistor', de: [34, 11], ate: [44.16, 11], cores: ['#ef7a1a', '#ef7a1a', '#7a3b12'], rotulo: [39.1, 8.6] }, // 330 Ω
    LDR1: { tipo: 'ldr', cx: 19, cy: 26.75, r: 2.6, altura: 6.5, rotulo: [13.5, 27.3] },
    Q1: { tipo: 'to92', cx: 39, cy: 19, r: 2.6, altura: 7.2, rotulo: [39, 13.8] },
    LED1: { tipo: 'led', cx: 49, cy: 20, r: 2.5, altura: 8.6, rotulo: [53.6, 20.5] }
};

const TEXTOS_SERIGRAFIA = [
    { texto: 'LUZ NOTURNA LDR', x: 31, y: 37.2, tamanho: 1.5 },
    { texto: 'BC548 · IFPA BREVES', x: 31, y: 39.6, tamanho: 1.25 },
    { texto: '+5V', x: 1.3, y: 28.4, tamanho: 1.4, alinhar: 'start' },
    { texto: 'GND', x: 1.3, y: 30.6, tamanho: 1.4, alinhar: 'start' }
];

module.exports = { PLACA, PADS, TRILHAS, COMPONENTES, TEXTOS_SERIGRAFIA };
