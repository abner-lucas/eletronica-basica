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
    const IGNORAR = 'svg, code, kbd, abbr, script, style, .caminho, .marca, .menu, .rodape-serigrafia, .abertura-titulo, .titulo, summary, input, .placa-serigrafia, .lcd, .formula, .exemplo ol, .bancada, .etiqueta';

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
