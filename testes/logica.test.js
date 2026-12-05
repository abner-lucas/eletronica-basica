// Rode com: node --test testes/logica.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../logica.js');

test('lerValor entende vírgula, prefixos e notação 2k2', () => {
    assert.equal(E.lerValor(''), null);
    assert.equal(E.lerValor('0,02'), 0.02);
    assert.equal(E.lerValor('20m'), 0.02);
    assert.equal(E.lerValor('4,7k'), 4700);
    assert.equal(E.lerValor('2k2'), 2200);
    assert.equal(E.lerValor('9V'), 9);
    assert.ok(Number.isNaN(E.lerValor('abc')));
});

test('formatar usa prefixos de engenharia em pt-BR', () => {
    assert.equal(E.formatar(0.02121, 'A'), '21,21 mA');
    assert.equal(E.formatar(4700, 'Ω'), '4,7 kΩ');
    assert.equal(E.formatar(0, 'A'), '0 A');
});

test('leiDeOhm calcula o campo vazio e a potência', () => {
    const r = E.leiDeOhm({ v: 9, i: null, r: 330 });
    assert.equal(r.calculado, 'i');
    assert.ok(Math.abs(r.i - 0.027273) < 1e-6);
    assert.ok(Math.abs(r.p - 0.24545) < 1e-4);
    assert.ok(Math.abs(E.leiDeOhm({ v: null, i: 0.02, r: 330 }).v - 6.6) < 1e-9);
    assert.throws(() => E.leiDeOhm({ v: 9, i: 1, r: 9 }), /exatamente dois/);
    assert.throws(() => E.leiDeOhm({ v: 9, i: null, r: 0 }), /zero/);
});

test('código de cores: ida e volta', () => {
    assert.equal(E.valorPorCores('Laranja', 'Laranja', 'Marrom'), 330);
    assert.equal(E.valorPorCores('Marrom', 'Preto', 'Vermelho'), 1000);
    assert.equal(E.valorPorCores('Amarelo', 'Violeta', 'Dourado'), 4.7);
    assert.deepEqual(E.coresPorValor(330), ['Laranja', 'Laranja', 'Marrom']);
    assert.deepEqual(E.coresPorValor(1000), ['Marrom', 'Preto', 'Vermelho']);
    assert.deepEqual(E.coresPorValor(4.7), ['Amarelo', 'Violeta', 'Dourado']);
});

test('LED: com valores padrão (9 V, 330 Ω) acende de forma segura', () => {
    const c = E.circuitoLed(9, 330);
    assert.equal(c.estado, 'excesso'); // 21,2 mA: levemente acima de 20 mA
    assert.ok(c.corrente < E.LED.correnteMaxima);
    assert.equal(E.circuitoLed(9, 470).estado, 'ideal');
});

test('NE555 astável: valores do roteiro (10 kΩ, 100 kΩ, 10 µF)', () => {
    const t = E.ne555Astavel({ r1: 10e3, r2: 100e3, c: 10e-6 });
    assert.ok(Math.abs(t.frequencia - 0.687) < 0.002);   // ≈ 0,69 Hz
    assert.ok(Math.abs(t.periodo - 1.456) < 0.002);      // ≈ 1,46 s
    assert.ok(Math.abs(t.tAlto - 0.762) < 0.002);
    assert.ok(Math.abs(t.tBaixo - 0.693) < 0.002);
    assert.ok(t.cicloAtivo > 0.5);                       // aceso um pouco mais que apagado
    // Desafio A: R2 = 47 kΩ pisca mais rápido
    const a = E.ne555Astavel({ r1: 10e3, r2: 47e3, c: 10e-6 });
    assert.ok(Math.abs(a.frequencia - 1.387) < 0.003);
    assert.throws(() => E.ne555Astavel({ r1: 0, r2: 1, c: 1 }));
});

test('LED: sem resistor adequado queima; abaixo de 2 V não acende', () => {
    assert.equal(E.circuitoLed(12, 100).estado, 'queimado');
    assert.equal(E.circuitoLed(1.5, 330).estado, 'apagado');
    assert.equal(E.circuitoLed(1.5, 330).corrente, 0);
    assert.equal(E.circuitoLed(9, 350).resistorIdeal, 350);
});

test('Sensor de luz (LDR + BC548): satura no escuro, corta no claro e inverte no modo diurno', () => {
    const escuro = E.sensorLuz({ luz: 0, r1: 47e3 });
    assert.equal(escuro.estado, 'saturado');
    assert.ok(escuro.brilho > 0.99);
    assert.ok(escuro.iBase > 50e-6);
    assert.ok(Math.abs(escuro.iColetor - 0.00879) < 0.0005);

    const claro = E.sensorLuz({ luz: 95, r1: 47e3 });
    assert.equal(claro.estado, 'corte');
    assert.equal(claro.iBase, 0);
    assert.equal(claro.iColetor, 0);
    assert.equal(claro.brilho, 0);

    const penumbra = E.sensorLuz({ luz: 58, r1: 47e3 });
    assert.equal(penumbra.estado, 'ativa');
    assert.ok(penumbra.brilho > 0.1 && penumbra.brilho < 0.95);

    const diurnoClaro = E.sensorLuz({ luz: 95, r1: 47e3, modo: 'diurno' });
    assert.equal(diurnoClaro.estado, 'saturado');
    const diurnoEscuro = E.sensorLuz({ luz: 0, r1: 47e3, modo: 'diurno' });
    assert.equal(diurnoEscuro.estado, 'corte');
});

test('fichaAluno: determinística, sem acento e dentro dos limites', () => {
    const a = E.fichaAluno('  Maria José de Souza ');
    assert.deepEqual(a, E.fichaAluno('MARIA JOSE DE SOUZA'));
    assert.equal(a.serigrafia, 'MARIA SOUZA');
    assert.equal(a.projeto, 'LB04_MARIA_SOUZA');
    assert.ok(a.largura >= 55 && a.largura <= 70 && a.altura >= 38 && a.altura <= 48);
    assert.ok(E.CORES_PLACA.includes(a.cor));
    assert.equal(E.fichaAluno('Maria'), null);
    // nomes diferentes costumam gerar fichas diferentes
    const nomes = ['Ana Lima', 'Ana Souza', 'Bruno Costa', 'Carla Dias', 'Davi Melo', 'Eva Rocha', 'Ítalo Reis', 'João Pedro Alves'];
    const fichas = new Set(nomes.map((n) => { const f = E.fichaAluno(n); return `${f.largura}x${f.altura}-${f.cor.nome}`; }));
    assert.ok(fichas.size >= nomes.length - 1);
});

test('fichaAluno: dupla independe da ordem e tem uma linha por pessoa', () => {
    const d = E.fichaAluno('João Pedro Lima', 'Maria José de Souza');
    assert.deepEqual(d, E.fichaAluno('maria jose de souza', 'Joao Pedro Lima'));
    assert.equal(d.serigrafia, 'JOAO LIMA');
    assert.equal(d.serigrafia2, 'MARIA SOUZA');
    assert.equal(d.projeto, 'LB04_LIMA_SOUZA');
    assert.notDeepEqual(d, E.fichaAluno('Maria José de Souza'));
    assert.equal(E.fichaAluno('Maria José de Souza').serigrafia2, null);
    assert.equal(E.fichaAluno('Maria José de Souza', 'João'), null);
    assert.equal(E.fichaAluno('', 'João Lima').serigrafia, 'JOAO LIMA');
});

test('segmentarSiglas: palavra inteira, a mais longa primeiro', () => {
    const s = { PCB: 'placa', DRC: 'checagem', 'PCB 3D': 'x' };
    const p = E.segmentarSiglas('Gere a PCB e rode o DRC. PCBs não; DRCX não.', { PCB: 'placa', DRC: 'checagem' });
    assert.deepEqual(p.filter((x) => x.sigla).map((x) => x.sigla), ['PCB', 'DRC']);
    assert.equal(p.map((x) => x.texto).join(''), 'Gere a PCB e rode o DRC. PCBs não; DRCX não.');
    assert.equal(E.segmentarSiglas('vista PCB 3D', s).find((x) => x.sigla).sigla, 'PCB 3D');
});

test('divisorTensao: série simples e com carga em paralelo (valores de exemplo)', () => {
    const a = E.divisorTensao({ vin: 18, r1: 4000, r2: 2000 });
    assert.equal(a.vout, 6);
    assert.equal(a.i, 0.003);
    assert.equal(E.paralelo(1500, 3000), 1000);
    const b = E.divisorTensao({ vin: 9, r1: 2000, r2: 1500, r3: 3000 });
    assert.equal(b.re, 1000);
    assert.ok(Math.abs(b.vout - 3) < 1e-12);
});
