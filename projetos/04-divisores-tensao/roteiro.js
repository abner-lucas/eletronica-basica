/**
 * AV-03 · siglas (lista única), glossário, divisores animados e bancada do divisor.
 * Tema, menu e animações de rolagem vêm de ../../script.js; cálculos de ../../logica.js.
 */
(function () {
    'use strict';
    const E = window.Eletronica;
    const $ = (s) => document.querySelector(s);

    /* 1. Siglas e termos: fonte única, marcada em todas as ocorrências */
    const SIGLAS = {
        LED: 'Diodo emissor de luz (light-emitting diode): só acende com a corrente entrando pelo ânodo',
        LM7805: 'Regulador de tensão que recebe uma tensão maior e entrega 5 V fixos na saída',
        regulador: 'Componente que mantém a tensão de saída fixa mesmo se a entrada variar',
        IN: 'Pino de entrada do regulador (input), onde chega o + da fonte',
        GND: 'Terra (ground): o negativo, referência de 0 V do circuito',
        OUT: 'Pino de saída do regulador (output), de onde saem os 5 V',
        COM: 'Terminal comum do multímetro (preto), ligado ao lado negativo',
        'A4': 'Folha de papel no tamanho 210 × 297 mm',
        'Ω': 'Ohm: unidade de resistência elétrica',
        'kΩ': 'Quiloohm: 1 kΩ = 1000 Ω',
        Re: 'Resistência equivalente: um resistor só que substitui um grupo de resistores',
        'série': 'Ligação em fila: a mesma corrente passa por todos os resistores',
        paralelo: 'Ligação lado a lado: os resistores ficam entre os mesmos dois pontos e com a mesma tensão',
        'divisor de tensão': 'Dois resistores em série que dividem a tensão da fonte; a saída é tirada entre eles',
        'multímetro': 'Instrumento que mede tensão, corrente e resistência',
        'ânodo': 'Terminal positivo do LED (no Tinkercad, a perna dobrada)',
        'cátodo': 'Terminal negativo do LED (perna reta)'
    };
    const IGNORAR = 'svg, code, kbd, abbr, script, style, .caminho, .marca, .menu, .rodape-serigrafia, .abertura-titulo, .titulo, summary, input, .placa-serigrafia, .lcd, .formula, .dados, .mao, .exemplo ol, .bancada, .etiqueta';

    function marcarSiglas(raiz) {
        // Primeiro marca <abbr> já existentes no HTML (ex.: <abbr>SMD</abbr>)
        raiz.querySelectorAll('abbr').forEach((a) => {
            const chave = a.textContent.trim();
            const dica = a.getAttribute('title') || SIGLAS[chave];
            if (dica) {
                a.removeAttribute('title');
                a.dataset.termo = chave;
                a.dataset.dica = dica;
                a.tabIndex = 0;
            }
        });

        const andarilho = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
            acceptNode: (n) => (n.parentElement.closest(IGNORAR) || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
        });
        const nos = [];
        while (andarilho.nextNode()) nos.push(andarilho.currentNode);
        nos.forEach((no) => {
            const partes = E.segmentarSiglas(no.nodeValue, SIGLAS);
            if (partes.length === 1 && !partes[0].sigla) return;
            const frag = document.createDocumentFragment();
            partes.forEach((p) => {
                if (!p.sigla) { frag.append(p.texto); return; }
                const a = document.createElement('abbr');
                a.dataset.termo = p.sigla;
                a.dataset.dica = SIGLAS[p.sigla];
                a.textContent = p.texto;
                a.tabIndex = 0;
                frag.append(a);
            });
            no.replaceWith(frag);
        });
    }
    if (E) marcarSiglas($('main'));

    // Caixinha estilizada para siglas/termos (abre ao passar o mouse, focar ou clicar)
    (function iniciarBalaoSiglas() {
        const balao = document.createElement('div');
        balao.className = 'balao-sigla';
        balao.id = 'balao-sigla';
        balao.setAttribute('role', 'tooltip');
        balao.hidden = true;
        balao.innerHTML = '<strong class="balao-termo"></strong><span class="balao-texto"></span>';
        document.body.appendChild(balao);

        const elTermo = balao.querySelector('.balao-termo');
        const elTexto = balao.querySelector('.balao-texto');
        let alvoAtual = null;
        let fixado = false;

        function posicionar(alvo) {
            if (!alvo || balao.hidden) return;
            const r = alvo.getBoundingClientRect();
            const b = balao.getBoundingClientRect();
            const margem = 12;
            let topo = r.top - b.height - 10;
            let abaixo = false;
            if (topo < margem) {
                topo = r.bottom + 10;
                abaixo = true;
            }
            const centroX = r.left + r.width / 2;
            const esq = Math.min(window.innerWidth - b.width - margem, Math.max(margem, centroX - b.width / 2));
            const setaX = Math.min(b.width - 18, Math.max(18, centroX - esq));
            balao.style.left = `${Math.round(esq)}px`;
            balao.style.top = `${Math.round(topo)}px`;
            balao.style.setProperty('--seta-x', `${Math.round(setaX)}px`);
            balao.classList.toggle('abaixo', abaixo);
        }

        function mostrar(alvo, fixar = false) {
            if (!alvo || !alvo.dataset.dica) return;
            if (alvoAtual && alvoAtual !== alvo) alvoAtual.classList.remove('ativo');
            alvoAtual = alvo;
            if (fixar) fixado = true;
            alvo.classList.add('ativo');
            alvo.setAttribute('aria-describedby', 'balao-sigla');
            elTermo.textContent = alvo.dataset.termo || alvo.textContent;
            elTexto.textContent = alvo.dataset.dica;
            balao.hidden = false;
            posicionar(alvo);
        }

        function esconder() {
            if (alvoAtual) {
                alvoAtual.classList.remove('ativo');
                alvoAtual.removeAttribute('aria-describedby');
            }
            alvoAtual = null;
            fixado = false;
            balao.hidden = true;
        }

        document.addEventListener('pointerover', (e) => {
            if (e.pointerType !== 'mouse') return;
            const a = e.target.closest('abbr[data-dica]');
            if (a && !fixado) mostrar(a, false);
        });

        document.addEventListener('pointerout', (e) => {
            if (e.pointerType !== 'mouse' || fixado) return;
            const a = e.target.closest('abbr[data-dica]');
            if (a && a === alvoAtual && !a.contains(e.relatedTarget)) esconder();
        });

        document.addEventListener('focusin', (e) => {
            const a = e.target.closest('abbr[data-dica]');
            if (a) mostrar(a, false);
        });

        document.addEventListener('focusout', (e) => {
            const a = e.target.closest('abbr[data-dica]');
            if (a && !fixado) esconder();
        });

        document.addEventListener('click', (e) => {
            const a = e.target.closest('abbr[data-dica]');
            if (a) {
                e.preventDefault();
                if (alvoAtual === a && fixado) esconder();
                else mostrar(a, true);
                return;
            }
            if (!e.target.closest('.balao-sigla')) esconder();
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !balao.hidden) {
                esconder();
                return;
            }
            if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.matches('abbr[data-dica]')) {
                e.preventDefault();
                const a = document.activeElement;
                if (alvoAtual === a && fixado) esconder();
                else mostrar(a, true);
            }
        });

        window.addEventListener('scroll', () => { if (!balao.hidden) posicionar(alvoAtual); }, { passive: true });
        window.addEventListener('resize', () => { if (!balao.hidden) posicionar(alvoAtual); });
    })();


    const lista = $('#lista-siglas');
    if (lista) {
        Object.entries(SIGLAS).forEach(([termo, desc]) => {
            const card = document.createElement('article');
            card.className = 'g-card';
            card.setAttribute('role', 'listitem');
            card.innerHTML = '<h3 class="g-termo"></h3><p class="g-desc"></p>';
            card.querySelector('h3').textContent = termo;
            card.querySelector('p').textContent = desc;
            lista.appendChild(card);
        });
    }

    /* 2. Divisores: o desenho se traça quando aparece */
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); } }));
        document.querySelectorAll('.divisor').forEach((d) => io.observe(d));
    } else document.querySelectorAll('.divisor').forEach((d) => d.classList.add('visivel'));


    /* 4. Peças e montagens no estilo flat do PDF (ilustração, não captura de tela) */
    const T = {
        fonte: { w: 150, h: 100, t: { neg: [55, 100], pos: [75, 100] } },
        multimetro: { w: 130, h: 60, t: { v: [35, 60], com: [95, 60] } },
        resistor: { w: 90, h: 20, t: { a: [0, 10], b: [90, 10] } },
        resistorV: { w: 20, h: 90, t: { a: [10, 0], b: [10, 90] } },
        regulador: { w: 50, h: 90, t: { in: [12, 90], gnd: [25, 90], out: [38, 90] } },
        led: { w: 30, h: 70, t: { anodo: [4, 70], catodo: [22, 70] } }
    };
    const DESENHO = {
        fonte: (o) => `<rect width="150" height="100" rx="8" fill="#e4eaf1" stroke="#8ea2b7" stroke-width="2"/>
            <rect x="10" y="10" width="96" height="30" rx="3" fill="#fff" stroke="#5d6b7a" stroke-width="2"/><text x="58" y="31" class="m-lcd">${o.v || '0.0 V'}</text>
            <rect x="10" y="48" width="96" height="30" rx="3" fill="#fff" stroke="#5d6b7a" stroke-width="2"/><text x="58" y="69" class="m-lcd">${o.a || '0.00 A'}</text>
            <circle cx="128" cy="25" r="11" fill="#cfd6de" stroke="#5d6b7a" stroke-width="2"/><circle cx="128" cy="63" r="11" fill="#cfd6de" stroke="#5d6b7a" stroke-width="2"/>
            <rect x="10" y="84" width="130" height="8" rx="3" fill="#cfd6de"/>
            <circle cx="55" cy="100" r="6.5" fill="#26292c"/><circle cx="75" cy="100" r="6.5" fill="#d8392c"/>
            <text x="44" y="96" class="m-pino">−</text><text x="86" y="96" class="m-pino">+</text>`,
        multimetro: (o) => `<rect width="130" height="60" rx="8" fill="#f4b73f" stroke="#b07d14" stroke-width="2"/>
            <rect x="10" y="8" width="110" height="30" rx="3" fill="#eef2ec" stroke="#5a5a4a" stroke-width="2"/><text x="65" y="29" class="m-lcd">${o.v || '– – –'}</text>
            <circle cx="35" cy="60" r="6.5" fill="#d8392c"/><circle cx="95" cy="60" r="6.5" fill="#26292c"/>
            <text x="35" y="52" class="m-pino" text-anchor="middle">V</text><text x="95" y="52" class="m-pino" text-anchor="middle">COM</text>`,
        resistor: (o) => `<path d="M0 10H90" stroke="#9aa0a6" stroke-width="3"/><rect x="24" y="2" width="42" height="16" rx="8" fill="#e8cf9c" stroke="#a88a52" stroke-width="1.5"/>
            <path d="M33 2v16M41 2v16M49 2v16" stroke="#8b7b67" stroke-width="3.5"/><path d="M58 2v16" stroke="#c9a23c" stroke-width="3.5"/>
            ${o.rotulo ? `<text x="45" y="-8" class="m-rotulo" text-anchor="middle">${o.rotulo}</text>` : ''}`,
        resistorV: (o) => `<path d="M10 0V90" stroke="#9aa0a6" stroke-width="3"/><rect x="2" y="24" width="16" height="42" rx="8" fill="#e8cf9c" stroke="#a88a52" stroke-width="1.5"/>
            <path d="M2 33h16M2 41h16M2 49h16" stroke="#8b7b67" stroke-width="3.5"/><path d="M2 58h16" stroke="#c9a23c" stroke-width="3.5"/>
            ${o.rotulo ? `<text x="28" y="50" class="m-rotulo">${o.rotulo}</text>` : ''}`,
        regulador: () => `<text x="25" y="-8" class="m-rotulo" text-anchor="middle">LM7805</text>
            <rect width="50" height="30" rx="3" fill="#c3c9cf" stroke="#7b838b" stroke-width="2"/><circle cx="25" cy="13" r="6" fill="#f7f7f2" stroke="#7b838b" stroke-width="2"/>
            <rect x="2" y="26" width="46" height="42" rx="3" fill="#26292c"/><text x="25" y="46" class="m-reg">5V</text>
            <text x="12" y="63" class="m-pino-c">I</text><text x="25" y="63" class="m-pino-c">G</text><text x="38" y="63" class="m-pino-c">O</text>
            <path d="M12 68v22M25 68v22M38 68v22" stroke="#9aa0a6" stroke-width="3"/>`,
        led: (o) => `${o.aceso ? '<circle cx="15" cy="16" r="30" fill="#5fe07d" opacity=".35"/>' : ''}
            <path d="M8 34v16l-4 6v14M22 34v36" fill="none" stroke="#9aa0a6" stroke-width="3"/>
            <rect x="2" y="28" width="26" height="7" rx="2" fill="#2c8a3e"/>
            <path d="M5 30V12a10 10 0 0 1 20 0v18z" fill="${o.aceso ? '#7cf096' : '#3fb25a'}" stroke="#2c8a3e" stroke-width="2"/>
            <text x="-6" y="66" class="m-pino">+</text>`
    };
    const peca = (tipo, o = {}) => `<g transform="translate(${o.x || 0},${o.y || 0})">${DESENHO[tipo](o)}</g>`;

    // Cenas: peças (com a etapa em que entram) e fios (de, para, desvios, cor, etapa)
    const VERM = '#d8392c', PRETO = '#26292c', VERDE = '#2f9a4c';
    const CENAS = {
        q1: {
            pecas: [
                { id: 'f', tipo: 'fonte', x: 20, y: 40, v: '30.0 V', a: '1.00 A', etapa: 1 },
                { id: 'r1', tipo: 'resistorV', x: 300, y: 40, rotulo: 'R1 = ? Ω', etapa: 2 },
                { id: 'r2', tipo: 'resistorV', x: 300, y: 150, rotulo: 'R2 = 1000 Ω', etapa: 2 },
                { id: 'm', tipo: 'multimetro', x: 430, y: 56, etapa: 4, vSim: '12.0 V' }
            ],
            fios: [
                { de: 'f.pos', para: 'r1.a', via: [[95, 160], [200, 160], [200, 20], [310, 20]], cor: VERM, etapa: 3 },
                { de: 'r1.b', para: 'r2.a', cor: VERDE, etapa: 3 },
                { de: 'r2.b', para: 'f.neg', via: [[310, 275], [75, 275]], cor: PRETO, etapa: 3 },
                { de: 'm.v', para: [310, 140], via: [[465, 140]], cor: VERM, etapa: 4 },
                { de: 'm.com', para: [310, 255], via: [[525, 255]], cor: PRETO, etapa: 4 }
            ],
            sim: 5
        },
        q2: {
            pecas: [
                { id: 'f', tipo: 'fonte', x: 20, y: 60, v: '12.0 V', a: '1.00 A', etapa: 1 },
                { id: 'u', tipo: 'regulador', x: 240, y: 30, etapa: 1 },
                { id: 'r1', tipo: 'resistor', x: 340, y: 170, rotulo: 'R1 = ? Ω', etapa: 2 },
                { id: 'd', tipo: 'led', x: 482, y: 140, etapa: 2 }
            ],
            fios: [
                { de: 'f.pos', para: 'u.in', via: [[95, 175], [252, 175]], cor: VERM, etapa: 1 },
                { de: 'f.neg', para: 'u.gnd', via: [[75, 270], [265, 270]], cor: PRETO, etapa: 1 },
                { de: 'u.out', para: 'r1.a', via: [[278, 180]], cor: VERM, etapa: 2 },
                { de: 'r1.b', para: 'd.anodo', via: [[450, 180], [450, 230], [486, 230]], cor: VERDE, etapa: 2 },
                { de: 'd.catodo', para: [265, 270], via: [[504, 270]], cor: PRETO, etapa: 2 }
            ],
            sim: 3
        },
        q3: {
            pecas: [
                { id: 'f', tipo: 'fonte', x: 20, y: 40, v: '12.0 V', a: '1.00 A', etapa: 1 },
                { id: 'r1', tipo: 'resistorV', x: 300, y: 40, rotulo: 'R1 = Q1', etapa: 1 },
                { id: 'r2', tipo: 'resistorV', x: 300, y: 150, rotulo: 'R2 = 1000 Ω', etapa: 1 },
                { id: 'r3', tipo: 'resistor', x: 360, y: 130, rotulo: 'R3 = ? Ω', etapa: 2 },
                { id: 'd', tipo: 'led', x: 502, y: 120, etapa: 2 }
            ],
            fios: [
                { de: 'f.pos', para: 'r1.a', via: [[95, 160], [200, 160], [200, 20], [310, 20]], cor: VERM, etapa: 1 },
                { de: 'r1.b', para: 'r2.a', cor: VERDE, etapa: 1 },
                { de: 'r2.b', para: 'f.neg', via: [[310, 275], [75, 275]], cor: PRETO, etapa: 1 },
                { de: [310, 140], para: 'r3.a', cor: VERDE, etapa: 2 },
                { de: 'r3.b', para: 'd.anodo', via: [[470, 140], [470, 215], [506, 215]], cor: VERDE, etapa: 2 },
                { de: 'd.catodo', para: [310, 275], via: [[524, 275]], cor: PRETO, etapa: 2 }
            ],
            sim: 3
        }
    };

    function ponto(cena, ref) {
        if (Array.isArray(ref)) return ref;
        const [id, t] = ref.split('.');
        const p = cena.pecas.find((x) => x.id === id);
        const [dx, dy] = T[p.tipo].t[t];
        return [p.x + dx, p.y + dy];
    }

    function montagem(q, etapa, extra) {
        const c = CENAS[q];
        const sim = etapa >= c.sim;
        let fundo = '', fios = '', marcas = '', pecasSvg = '', nos = '';
        let n = 0;
        c.fios.filter((f) => f.etapa <= etapa).forEach((f) => {
            const pts = [ponto(c, f.de), ...(f.via || []), ponto(c, f.para)];
            const d = 'M' + pts.map((p) => p.join(' ')).join('L');
            const novo = f.etapa === etapa && !sim && extra !== 'dup';
            if (novo) fundo += `<path d="${d}" class="m-halo"/>`;
            fios += `<path d="${d}" stroke="${f.cor}" class="m-fio${novo ? ' novo' : ''}"/>`;
            if (novo) {
                // número no meio do trecho mais longo do fio
                let melhor = null, comp = -1;
                for (let i = 1; i < pts.length; i++) {
                    const l = Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
                    if (l > comp) { comp = l; melhor = [(pts[i][0] + pts[i - 1][0]) / 2, (pts[i][1] + pts[i - 1][1]) / 2]; }
                }
                n++;
                marcas += `<g class="m-n"><circle cx="${melhor[0]}" cy="${melhor[1]}" r="11"/><text x="${melhor[0]}" y="${melhor[1] + 4.5}">${n}</text></g>`;
            }
            [f.de, f.para].forEach((r) => { if (Array.isArray(r)) nos += `<circle cx="${r[0]}" cy="${r[1]}" r="4.5" fill="${f.cor}"/>`; });
        });
        c.pecas.filter((p) => p.etapa <= etapa).forEach((p) => {
            const novo = p.etapa === etapa && !sim && extra !== 'dup';
            if (novo) fundo += `<rect x="${p.x - 10}" y="${p.y - (p.rotulo && p.tipo === 'resistor' ? 28 : 10)}" width="${T[p.tipo].w + 20}" height="${T[p.tipo].h + (p.rotulo && p.tipo === 'resistor' ? 38 : 20)}" rx="10" class="m-nova"/>`;
            const o = { ...p };
            if (sim && p.vSim) o.v = p.vSim;
            if (sim && p.tipo === 'led') o.aceso = true;
            pecasSvg += peca(p.tipo, o);
        });
        let topo = '';
        if (sim) topo = '<g class="m-sim"><rect x="470" y="4" width="160" height="30" rx="6"/><path d="M484 11v16l12-8z"/><text x="562" y="24">Iniciar simulação</text></g>';
        if (extra === 'dup') topo = '<rect x="12" y="8" width="420" height="284" rx="8" class="m-selecao"/><g class="m-copia"><rect x="446" y="110" width="184" height="64" rx="8"/><text x="538" y="138">Ctrl+C › Ctrl+V</text><text x="538" y="160">e arraste a cópia</text></g>';
        return `<svg viewBox="0 0 640 300" role="img" aria-hidden="true" class="m-svg"><rect width="640" height="300" rx="10" class="m-area"/>${fundo}${fios}${nos}${pecasSvg}${marcas}${topo}</svg>`;
    }

    document.querySelectorAll('figure.montagem').forEach((fig) => {
        fig.insertAdjacentHTML('afterbegin', montagem(fig.dataset.q, Number(fig.dataset.etapa), fig.dataset.extra));
    });

    document.querySelectorAll('figure.peca').forEach((fig) => {
        const tipo = fig.dataset.peca === 'resistor' ? 'resistor' : fig.dataset.peca;
        const { w, h } = T[tipo];
        const topoExtra = tipo === 'resistor' || tipo === 'regulador' ? 26 : 0;
        const o = { v: fig.dataset.v, a: fig.dataset.a, rotulo: fig.dataset.rotulo, x: 12, y: 12 + topoExtra };
        fig.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 ${w + 24} ${h + 24 + topoExtra}" aria-hidden="true" class="m-svg">${peca(tipo, o)}</svg>`);
    });

    /* 3. Bancada do divisor (valores livres) */
    const svg = $('#bancada-svg');
    if (!E || !svg) return;
    const campos = ['vin', 'r1', 'r2', 'r3'].reduce((o, k) => ({ ...o, [k]: $('#b-' + k) }), {});
    const botaoCarga = $('#b-carga');
    const lcd = $('#bancada .lcd');
    const fmt = (v, u) => E.formatar(v, u);

    function atualizar() {
        const v = {};
        for (const k of Object.keys(campos)) v[k] = E.lerValor(campos[k].value);
        const comCarga = botaoCarga.getAttribute('aria-pressed') === 'true';
        const valido = v.vin > 0 && v.r1 > 0 && v.r2 > 0 && (!comCarga || v.r3 > 0);
        lcd.classList.toggle('erro', !valido);
        $('#bancada-carga').classList.toggle('desligada', !comCarga);
        campos.r3.disabled = !comCarga;
        if (!valido) {
            $('#b-vout').textContent = 'Confira os valores';
            $('#b-extra').textContent = 'use números maiores que zero';
            return;
        }
        const r = E.divisorTensao({ vin: v.vin, r1: v.r1, r2: v.r2, r3: comCarga ? v.r3 : null });
        $('#b-vout').textContent = fmt(r.vout, 'V');
        $('#b-extra').textContent = `I = ${fmt(r.i, 'A')}` + (comCarga ? ` · Re = ${fmt(r.re, 'Ω')}` : '');
        $('#txt-vin').textContent = fmt(v.vin, 'V');
        $('#txt-r1').textContent = fmt(v.r1, 'Ω');
        $('#txt-r2').textContent = fmt(v.r2, 'Ω');
        $('#txt-r3').textContent = fmt(v.r3 || 0, 'Ω');
        // mais corrente, elétrons mais rápidos (entre 0,4 s e 6 s por volta)
        svg.style.setProperty('--vel', Math.min(6, Math.max(0.4, 0.006 / r.i)) + 's');
    }
    Object.values(campos).forEach((c) => c.addEventListener('input', atualizar));
    botaoCarga.addEventListener('click', () => {
        const ligar = botaoCarga.getAttribute('aria-pressed') !== 'true';
        botaoCarga.setAttribute('aria-pressed', String(ligar));
        botaoCarga.textContent = ligar ? 'Desligar a carga R3' : 'Ligar a carga R3';
        atualizar();
    });
    atualizar();
})();
