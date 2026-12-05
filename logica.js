/**
 * LÓGICA PURA DO PORTAL (sem DOM)
 * Funções de cálculo usadas pelo simulador e pelas calculadoras.
 * Ficam separadas da interface para poderem ser testadas com `node --test`.
 */
(function (raiz, fabrica) {
    const api = fabrica();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else raiz.Eletronica = api;
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const PREFIXOS = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9 };

    /**
     * Lê um valor digitado pelo aluno.
     * Aceita vírgula decimal, prefixos (20m, 4,7k, 1M) e a notação de resistores 2k2.
     * Retorna null para campo vazio e NaN para texto inválido.
     */
    function lerValor(texto) {
        let t = String(texto ?? '').trim().replace(/\s/g, '').replace(',', '.');
        if (t === '') return null;
        t = t.replace(/(V|A|Ω|ohm|ohms)$/i, '');
        const embutido = t.match(/^(\d+)([pnuµmkKMG])(\d+)$/);
        if (embutido) t = `${embutido[1]}.${embutido[3]}${embutido[2]}`;
        const m = t.match(/^(-?\d*\.?\d+(?:e-?\d+)?)([pnuµmkKMG])?$/);
        if (!m) return NaN;
        return parseFloat(m[1]) * (m[2] ? PREFIXOS[m[2]] : 1);
    }

    /** Formata com prefixo de engenharia: 0.0212 → "21,2 mA" */
    function formatar(valor, unidade = '') {
        if (!Number.isFinite(valor)) return '—';
        if (valor === 0) return `0 ${unidade}`.trim();
        const escalas = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
        const abs = Math.abs(valor);
        const [fator, prefixo] = escalas.find(([f]) => abs >= f * 0.99995) || escalas[escalas.length - 1];
        const numero = (valor / fator).toLocaleString('pt-BR', { maximumSignificantDigits: 4 });
        return `${numero} ${prefixo}${unidade}`.trim();
    }

    /**
     * Lei de Ohm: recebe {v, i, r} com exatamente um valor null e devolve o resultado.
     * Lança Error com mensagem amigável quando os dados não permitem o cálculo.
     */
    function leiDeOhm({ v = null, i = null, r = null }) {
        const valores = { v, i, r };
        if (Object.values(valores).some((x) => Number.isNaN(x))) {
            throw new Error('Valor inválido. Use números como 9, 0,02, 20m ou 4,7k.');
        }
        const vazios = Object.keys(valores).filter((k) => valores[k] === null);
        if (vazios.length !== 1) {
            throw new Error('Preencha exatamente dois campos e deixe vazio o que deseja calcular.');
        }
        let V = v, I = i, R = r;
        const calculado = vazios[0];
        if (calculado === 'v') V = R * I;
        else if (calculado === 'i') {
            if (R === 0) throw new Error('A resistência não pode ser zero para calcular a corrente.');
            I = V / R;
        } else {
            if (I === 0) throw new Error('A corrente não pode ser zero para calcular a resistência.');
            R = V / I;
        }
        return { v: V, i: I, r: R, p: V * I, calculado };
    }

    /* ---------------- Código de cores ---------------- */
    const CORES = [
        { nome: 'Preto',    hex: '#1a1a1a', digito: 0, mult: 1 },
        { nome: 'Marrom',   hex: '#7a3b12', digito: 1, mult: 10,   tol: 1 },
        { nome: 'Vermelho', hex: '#d02a22', digito: 2, mult: 1e2,  tol: 2 },
        { nome: 'Laranja',  hex: '#ef7a1a', digito: 3, mult: 1e3 },
        { nome: 'Amarelo',  hex: '#f2c418', digito: 4, mult: 1e4 },
        { nome: 'Verde',    hex: '#1f9a4b', digito: 5, mult: 1e5,  tol: 0.5 },
        { nome: 'Azul',     hex: '#2459d6', digito: 6, mult: 1e6,  tol: 0.25 },
        { nome: 'Violeta',  hex: '#7a3fd1', digito: 7, mult: 1e7,  tol: 0.1 },
        { nome: 'Cinza',    hex: '#7b7f86', digito: 8, mult: 1e8,  tol: 0.05 },
        { nome: 'Branco',   hex: '#f6f6f2', digito: 9, mult: 1e9 },
        { nome: 'Dourado',  hex: '#c9a03a',             mult: 0.1,  tol: 5 },
        { nome: 'Prateado', hex: '#b9bcc2',             mult: 0.01, tol: 10 }
    ];

    const corPorNome = (nome) => CORES.find((c) => c.nome === nome);

    /** Valor (Ω) de um resistor de 4 faixas a partir dos nomes das cores. */
    function valorPorCores(n1, n2, n3) {
        const [c1, c2, c3] = [n1, n2, n3].map(corPorNome);
        if (!c1 || !c2 || !c3 || c1.digito === undefined || c2.digito === undefined) return NaN;
        return Number(((c1.digito * 10 + c2.digito) * c3.mult).toPrecision(3));
    }

    /** Cores das três primeiras faixas para um valor com dois dígitos significativos. */
    function coresPorValor(ohms) {
        if (!(ohms > 0)) return null;
        let expoente = Math.floor(Math.log10(ohms)) - 1;
        let digitos = Math.round(ohms / 10 ** expoente);
        if (digitos === 100) { digitos = 10; expoente += 1; }
        const mult = CORES.find((c) => Math.abs(Math.log10(c.mult) - expoente) < 1e-9);
        if (!mult) return null;
        const d1 = CORES.find((c) => c.digito === Math.floor(digitos / 10));
        const d2 = CORES.find((c) => c.digito === digitos % 10);
        return [d1.nome, d2.nome, mult.nome];
    }

    /* ---------------- Circuito com LED ---------------- */
    const LED = { quedaTensao: 2, correnteNominal: 0.02, correnteMaxima: 0.03 };

    /**
     * Circuito série: fonte V, resistor R e LED vermelho (queda ≈ 2 V).
     * estado: 'apagado' | 'fraco' | 'ideal' | 'excesso' | 'queimado'
     */
    function circuitoLed(tensao, resistencia, led = LED) {
        if (!(resistencia > 0)) throw new Error('Resistência deve ser positiva.');
        const sobra = tensao - led.quedaTensao;
        const corrente = sobra > 0 ? sobra / resistencia : 0;
        const brilho = Math.min(1, corrente / led.correnteNominal);
        let estado;
        if (corrente === 0) estado = 'apagado';
        else if (corrente > led.correnteMaxima) estado = 'queimado';
        else if (corrente > led.correnteNominal * 1.05) estado = 'excesso';
        else if (corrente < led.correnteNominal * 0.25) estado = 'fraco';
        else estado = 'ideal';
        return {
            corrente,
            brilho,
            estado,
            tensaoResistor: Math.max(0, sobra),
            potenciaResistor: corrente * corrente * resistencia,
            resistorIdeal: sobra > 0 ? sobra / led.correnteNominal : null
        };
    }

    /* ---------------- NE555 em modo astável ---------------- */
    /**
     * Tempos do oscilador astável clássico (R1 entre VCC e pino 7, R2 entre 7 e 2/6, C entre 2/6 e GND).
     * tAlto = 0,693·(R1+R2)·C (LED aceso) · tBaixo = 0,693·R2·C (LED apagado) · f ≈ 1,44 / ((R1 + 2R2)·C)
     */
    function ne555Astavel({ r1, r2, c }) {
        if (!(r1 > 0) || !(r2 > 0) || !(c > 0)) throw new Error('R1, R2 e C precisam ser positivos.');
        const tAlto = Math.LN2 * (r1 + r2) * c;
        const tBaixo = Math.LN2 * r2 * c;
        const periodo = tAlto + tBaixo;
        return { tAlto, tBaixo, periodo, frequencia: 1 / periodo, cicloAtivo: tAlto / periodo };
    }

    /* ---------------- Luz noturna: divisor com LDR + transistor BC548 ---------------- */
    const BC548 = { vbe: 0.65, vceSat: 0.1, beta: 200 };
    const LDR_ESC = 500e3; // ~500 kΩ no escuro (GL5528)
    const LDR_LUZ = 500;   // ~500 Ω sob luz forte

    /** Resistência do LDR (Ω) para um nível de iluminação de 0 a 100%. */
    function resistenciaLdr(luz) {
        const p = Math.min(100, Math.max(0, Number(luz)));
        return LDR_ESC * Math.pow(LDR_LUZ / LDR_ESC, p / 100);
    }

    /**
     * Circuito sensor de luz (5 V): divisor (R1 e LDR1) -> R2 (base) -> Q1 (BC548) -> LED1 + R3.
     * modo: 'noturno' (R1 no +5V, LDR no GND: acende no escuro) | 'diurno' (LDR no +5V, R1 no GND: acende na luz).
     * estado: 'corte' | 'ativa' | 'saturado'
     */
    function sensorLuz({ luz = 20, r1 = 47e3, r2 = 4.7e3, r3 = 330, vcc = 5, modo = 'noturno' } = {}) {
        if (!(r1 > 0) || !(r2 > 0) || !(r3 > 0) || !(vcc > 0)) {
            throw new Error('R1, R2, R3 e VCC precisam ser positivos.');
        }
        const rLdr = resistenciaLdr(luz);
        const rAlto = modo === 'diurno' ? rLdr : r1;
        const rBaixo = modo === 'diurno' ? r1 : rLdr;

        // Equivalente de Thévenin do divisor de tensão visto pela base
        const vDivAberto = vcc * (rBaixo / (rAlto + rBaixo));
        const rTh = (rAlto * rBaixo) / (rAlto + rBaixo);

        const iBase = vDivAberto > BC548.vbe ? (vDivAberto - BC548.vbe) / (rTh + r2) : 0;
        const vDiv = vDivAberto - iBase * rTh;
        const vBase = iBase > 0 ? BC548.vbe : vDivAberto;

        const icMax = Math.max(0, (vcc - LED.quedaTensao - BC548.vceSat) / r3);
        const icAtivo = BC548.beta * iBase;
        const iColetor = Math.min(icMax, icAtivo);

        let estado;
        if (iBase <= 0) estado = 'corte';
        else if (icAtivo >= icMax * 0.98) estado = 'saturado';
        else estado = 'ativa';

        const vColetor = estado === 'corte'
            ? vcc
            : Math.max(BC548.vceSat, vcc - LED.quedaTensao - iColetor * r3);
        const brilho = icMax > 0 ? Math.min(1, iColetor / icMax) : 0;

        // Limiar de luz (%) onde vDivAberto cruza Vbe (0,65 V)
        const razaoLimiar = BC548.vbe / (vcc - BC548.vbe);
        const rLdrLimiar = modo === 'diurno' ? r1 / razaoLimiar : r1 * razaoLimiar;
        const limiarBruto = 100 * (Math.log(rLdrLimiar / LDR_ESC) / Math.log(LDR_LUZ / LDR_ESC));
        const limiarLuz = Math.min(100, Math.max(0, limiarBruto));

        return {
            luz: Math.min(100, Math.max(0, Number(luz))),
            rLdr,
            vDivAberto,
            vDiv,
            vBase,
            iBase,
            iColetor,
            icMax,
            vColetor,
            brilho,
            estado,
            limiarLuz,
            rLdrLimiar,
            modo
        };
    }

    /* ---------------- Ficha individual do laboratório avaliativo ---------------- */
    // Cores de placa que o EasyEDA Std oferece na Visualização 3D (Azul fica fora: é o padrão, não prova a troca)
    const CORES_PLACA = [
        { nome: 'Verde', hex: '#1d6b3c' }, { nome: 'Vermelho', hex: '#a3242a' },
        { nome: 'Preto', hex: '#1b1d1f' }, { nome: 'Roxo', hex: '#5b2a86' },
        { nome: 'Amarelo', hex: '#c9a21c' }, { nome: 'Branco', hex: '#e9ebe6' }
    ];

    const semAcento = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');

    /**
     * Mesma entrada → mesma ficha (o professor confere digitando o nome do aluno ou da dupla).
     * Serigrafia = primeiro + último nome em maiúsculas, sem acento (a fonte padrão do EasyEDA não tem acentos).
     * Dupla: a ordem dos dois nomes não muda a ficha; cada nome vira uma linha na serigrafia.
     */
    function fichaAluno(nome, nome2) {
        const palavrasDe = (n) => semAcento(n).toUpperCase().replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(Boolean);
        const pessoas = [palavrasDe(nome), palavrasDe(nome2)].filter((p) => p.length);
        if (!pessoas.length || pessoas.some((p) => p.length < 2)) return null;
        pessoas.sort((a, b) => (a.join(' ') < b.join(' ') ? -1 : 1));
        const linhas = pessoas.map((p) => `${p[0]} ${p[p.length - 1]}`);
        let h = 2166136261; // FNV-1a sobre os nomes completos normalizados
        for (const c of pessoas.map((p) => p.join(' ')).join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
        return {
            serigrafia: linhas[0],
            serigrafia2: linhas[1] || null,
            largura: 55 + (h % 16),              // 55–70 mm (7 peças)
            altura: 38 + ((h >>> 8) % 11),       // 38–48 mm
            cor: CORES_PLACA[(h >>> 16) % CORES_PLACA.length],
            projeto: 'LB04_' + (pessoas.length === 1 ? linhas[0].replace(' ', '_') : pessoas.map((p) => p[p.length - 1]).join('_'))
        };
    }

    /**
     * Divide um texto em pedaços, marcando as siglas (palavra inteira, sensível a maiúsculas).
     * Retorna [{ texto, sigla? }] para a interface montar <abbr>.
     */
    function segmentarSiglas(texto, siglas) {
        const chaves = Object.keys(siglas).sort((a, b) => b.length - a.length);
        if (!chaves.length) return [{ texto }];
        const esc = chaves.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        const re = new RegExp(`(?<![\\p{L}\\p{N}])(${esc.join('|')})(?![\\p{L}\\p{N}])`, 'gu');
        const partes = [];
        let ultimo = 0, m;
        while ((m = re.exec(texto))) {
            if (m.index > ultimo) partes.push({ texto: texto.slice(ultimo, m.index) });
            partes.push({ texto: m[1], sigla: m[1] });
            ultimo = m.index + m[1].length;
        }
        if (ultimo < texto.length) partes.push({ texto: texto.slice(ultimo) });
        return partes;
    }

    // Divisor resistivo: R1 em cima, R2 embaixo e, se houver, R3 (carga) em paralelo com R2.
    function paralelo(a, b) { return (a * b) / (a + b); }
    function divisorTensao({ vin, r1, r2, r3 = null }) {
        const re = r3 ? paralelo(r2, r3) : r2;
        const i = vin / (r1 + re);
        return { re, i, vout: i * re, vR1: i * r1 };
    }

    return {
        lerValor, formatar, leiDeOhm, CORES, corPorNome, valorPorCores, coresPorValor,
        LED, circuitoLed, ne555Astavel, BC548, resistenciaLdr, sensorLuz,
        CORES_PLACA, fichaAluno, segmentarSiglas, paralelo, divisorTensao
    };
});
