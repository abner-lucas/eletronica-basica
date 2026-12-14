const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../projetos/avaliacao/lb-04/avaliador.js');
const E = require('../logica.js');

// Entrega sintética no formato EasyEDA Std (mesmos campos de PAD/TRACK/TEXT da API do EasyEDA)
let g = 1;
const pad = (x, y, rede, num, smd) => `PAD~ELLIPSE~${x}~${y}~6~6~${smd ? 1 : 11}~${rede}~${num}~${smd ? 0 : 1.8}~~0~gge${g++}~0~~Y~0~0~0.2~${x},${y}`;
const libPcb = (pkg, pre, pads) => `LIB~${pads[0][0]}~${pads[0][1]}~package\`${pkg}\`pre\`${pre[0]}?\`~0~~gge${g++}~1~~0~~0#@$TEXT~P~0~0~0.6~0~0~3~~4.5~${pre}~M 0 0~~gge${g++}~~0#@$`
    + pads.map(([x, y, r, n, smd]) => pad(x, y, r, n, smd)).join('#@$');
const trilha = (rede, ...pts) => `TRACK~1~1~${rede}~${pts.flat().join(' ')}~gge${g++}~0`;
const mm = (v) => +(v / 0.254).toFixed(4);

function entrega({ ficha, smd = false, semGnd = false, curto = false, nome, medida } = {}) {
    const [L, Al] = medida || [ficha.largura, ficha.altura];
    const pcb = [
        `TRACK~1~10~~0 0 ${mm(L)} 0 ${mm(L)} ${mm(Al)} 0 ${mm(Al)} 0 0~gge${g++}~0`,
        libPcb('CONN-TH_2P-P5.00', 'P1', [[0, 0, 'VIN', 1], [0, 100, 'GND', 2]]),
        libPcb('DO-41_BD2.4-L4.7-P8.70-D0.9-RD', 'D1', [[40, 0, 'VIN', 2], [80, 0, 'N1', 1]]),
        libPcb('SW-TH_SK-12D02VG3', 'SW1', [[120, 0, 'N1', 2], [120, -40, 'NA', 1], [120, 40, 'NB', 3]]),
        libPcb(smd ? 'R0603' : 'R_AXIAL-0.4', 'R1', [[160, -40, 'NA', 1, smd], [200, -40, 'LA', 2, smd]]),
        libPcb('R_AXIAL-0.4', 'R2', [[160, 40, 'NB', 1], [200, 40, 'LB', 2]]),
        libPcb('LED-TH_BD5.0-P2.54-RD', 'LED1', [[240, -40, 'LA', 1], [280, -40, 'GND', 2]]),
        libPcb('LED-TH_BD5.0-P2.54-RD', 'LED2', [[240, 40, 'LB', 1], [280, 40, 'GND', 2]]),
        trilha('VIN', [0, 0], [40, 0]), trilha('N1', [80, 0], [120, 0]),
        trilha('NA', [120, -40], [160, -40]), trilha('NB', [120, 40], [160, 40]),
        trilha('LA', [200, -40], [240, -40]), trilha('LB', [200, 40], [240, 40]),
        trilha('GND', [280, 40], [300, 40]),
        `TEXT~L~10~60~0.8~0~0~3~~6~${nome || ficha.serigrafia}~M 0 0~~gge${g++}~~0`
    ];
    if (!semGnd) pcb.push(trilha('GND', [280, -40], [300, -40], [300, 100], [0, 100]));
    if (curto) pcb.push(trilha('NA', [130, -40], [130, 40]));
    const libEsq = (pkg, pre) => `LIB~0~0~package\`${pkg}\`pre\`${pre[0]}?\`~0~~gge${g++}~0#@$T~P~0~0~0~#000080~Arial~~~~~comment~${pre}~1~start~~0~pinpart#@$P~show~0~1~0~0~0~gge${g++}~0`;
    const esquema = ['CONN-TH_2P-P5.00 P1', 'DO-41 D1', 'SW-TH_SK-12D02VG3 SW1', 'R_AXIAL-0.4 R1', 'R_AXIAL-0.4 R2', 'LED-TH LED1', 'LED-TH LED2']
        .map((s) => libEsq(...s.split(' ')));
    return [
        JSON.stringify({ head: { docType: '1' }, shape: esquema }),
        JSON.stringify({ head: { docType: '3' }, shape: pcb })
    ];
}

const ficha = E.fichaAluno('Maria José de Souza');
const nota = (r, id) => r.criterios.find((c) => c.id === id).auto;
const rodar = (opts, extra = {}) => A.avaliar({ ...A.lerArquivos(entrega({ ficha, ...opts })), temImagem: true, cor3d: ficha.cor.nome, ...extra }, ficha);

test('avaliador: entrega correta tira 10', () => {
    const r = rodar();
    assert.equal(r.total, 10, JSON.stringify(r.criterios.filter((c) => c.auto < c.peso)));
    assert.equal(A.CRITERIOS.reduce((s, c) => s + c.peso, 0), 10);
});

test('avaliador: aponta cada erro no critério certo', () => {
    assert.ok(nota(rodar({ smd: true }), 'furo') < 1.5);
    assert.ok(nota(rodar({ semGnd: true }), 'trilhas') < 1.5);
    assert.equal(nota(rodar({ curto: true }), 'curto'), 0);
    assert.equal(nota(rodar({ nome: 'OUTRA PESSOA' }), 'nome'), 0);
    assert.equal(nota(rodar({ medida: [80, 60] }), 'tamanho'), 0);
    assert.equal(nota(rodar({}, { cor3d: 'Azul' }), 'cor'), 0);
    assert.equal(nota(rodar({}, { temImagem: false }), 'arquivos'), 0.4);
});

test('avaliador: dupla precisa dos dois nomes e a assinatura acusa cópia', () => {
    const dupla = E.fichaAluno('Maria José de Souza', 'João Pedro Lima');
    const so1 = A.avaliar({ ...A.lerArquivos(entrega({ ficha: dupla })), temImagem: true }, dupla);
    assert.equal(nota(so1, 'nome'), 0.5);
    assert.equal(rodar().assinatura, rodar().assinatura);
});

test('corDominante: reconhece placa roxa e preta', () => {
    const px = (r, gg, b, n) => Array.from({ length: n }, () => [r, gg, b, 255]).flat();
    assert.equal(A.corDominante(new Uint8Array([...px(91, 42, 134, 500), ...px(40, 40, 40, 500)])).nome, 'Roxo');
    assert.equal(A.corDominante(new Uint8Array([...px(27, 29, 31, 800), ...px(230, 230, 230, 100)])).nome, 'Preto');
});

test('avaliador: nomes vêm da serigrafia e ficha que não confere vale meio ponto', () => {
    const lido = A.lerArquivos(entrega({ ficha }));
    assert.deepEqual(A.nomesDaSerigrafia(lido.pcb), ['MARIA SOUZA']);
    // professor (ou a serigrafia) dá um nome que gera outra ficha: tamanho e cor de ficha valem meio ponto
    const outra = E.fichaAluno('Carlos Lima');
    const r = A.avaliar({ ...lido, temImagem: true, cor3d: ficha.cor.nome }, outra);
    assert.equal(nota(r, 'tamanho'), 0.5);
    assert.equal(nota(r, 'cor'), ficha.cor.nome === 'Azul' ? 0 : 0.5);
    assert.equal(nota(rodar({}, { cor3d: 'Azul' }), 'cor'), 0);
});
