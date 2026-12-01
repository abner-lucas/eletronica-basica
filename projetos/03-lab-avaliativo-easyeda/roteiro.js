/**
 * LB-04 · ficha individual, siglas e vista 3D interativa.
 * Tema, menu e animações de rolagem vêm de ../../script.js; cálculos de ../../logica.js.
 */
(function () {
    'use strict';
    const E = window.Eletronica;
    const $ = (s) => document.querySelector(s);
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ------------------------------------------------------
       1. Siglas: lista única, marcada em todas as ocorrências
       ------------------------------------------------------ */
    const SIGLAS = {
        PCB: 'Placa de circuito impresso (printed circuit board)',
        SMD: 'Componente de montagem em superfície, sem furo (surface-mount device)',
        DRC: 'Checagem automática de regras do projeto (design rule check)',
        LED: 'Diodo emissor de luz (light-emitting diode)',
        '3D': 'Vista em três dimensões',
        PNG: 'Formato de arquivo de imagem',
        mm: 'Milímetro',
        serigrafia: 'Camada de tinta com textos e contornos impressa sobre a placa (TopSilkLayer)',
        pegada: 'Desenho dos furos e ilhas de cobre de um componente na placa (footprint)',
        trilha: 'Caminho de cobre que liga dois pontos na placa (track)',
        trilhas: 'Caminhos de cobre que ligam os pontos na placa (tracks)',
        borne: 'Conector com parafuso onde entram os fios da fonte',
        'ânodo': 'Terminal positivo do diodo ou do LED (lado sem barra no símbolo)',
        'cátodo': 'Terminal negativo do diodo ou do LED (lado da barra no símbolo)'
    };
    const IGNORAR = 'svg, code, kbd, abbr, script, style, .caminho, .ficha-saida, .marca, .menu, .rodape-serigrafia, .abertura-titulo, .titulo, summary, input, .placa-serigrafia, .lcd';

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

    const GLOSSARIO = [
        {
            termo: 'PCB',
            cat: 'placa',
            etiqueta: 'Printed Circuit Board',
            desc: 'Placa de circuito impresso: a base isolante (geralmente fibra de vidro) onde ficam os furos, as trilhas de cobre e a máscara colorida.',
            onde: 'Passos 06 a 10 · aba da placa',
            svg: '<svg viewBox="0 0 56 40"><rect x="6" y="6" width="44" height="28" rx="3" fill="#14804f" stroke="#8fd18f" stroke-width="1.5"/><circle cx="12" cy="12" r="2.2" fill="#d9dcd6"/><circle cx="44" cy="12" r="2.2" fill="#d9dcd6"/><circle cx="12" cy="28" r="2.2" fill="#d9dcd6"/><circle cx="44" cy="28" r="2.2" fill="#d9dcd6"/><path d="M16 22h10l4-5h10" fill="none" stroke="#e9a466" stroke-width="2.4" stroke-linecap="round"/><circle cx="16" cy="22" r="2.6" fill="#e9a466"/><circle cx="40" cy="17" r="2.6" fill="#e9a466"/></svg>'
        },
        {
            termo: 'trilha',
            cat: 'placa',
            etiqueta: 'Track · Tecla W',
            desc: 'Caminho de cobre gravado na placa que substitui o fio e conduz a corrente elétrica de um furo (pad) até outro.',
            onde: 'Passo 08 · Ferramentas PCB → Track',
            svg: '<svg viewBox="0 0 56 40"><path d="M11 28h12l10-16h12" fill="none" stroke="#ff5a4a" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="11" cy="28" r="4.5" fill="#c7ccd1"/><circle cx="11" cy="28" r="2" fill="#121512"/><circle cx="45" cy="12" r="4.5" fill="#c7ccd1"/><circle cx="45" cy="12" r="2" fill="#121512"/></svg>'
        },
        {
            termo: 'pegada',
            cat: 'placa',
            etiqueta: 'Footprint · Furos',
            desc: 'Desenho físico dos furos, ilhas metálicas e contorno na medida exata das perninhas reais do componente que será soldado.',
            onde: 'Passo 04 · Gerenciador de pegada',
            svg: '<svg viewBox="0 0 56 40"><rect x="17" y="13" width="22" height="14" fill="none" stroke="#ffcc00" stroke-width="1.6"/><line x1="12" y1="20" x2="17" y2="20" stroke="#ffcc00" stroke-width="1.6"/><line x1="39" y1="20" x2="44" y2="20" stroke="#ffcc00" stroke-width="1.6"/><circle cx="10" cy="20" r="5" fill="#c7ccd1"/><circle cx="10" cy="20" r="2.2" fill="#121512"/><circle cx="46" cy="20" r="5" fill="#c7ccd1"/><circle cx="46" cy="20" r="2.2" fill="#121512"/></svg>'
        },
        {
            termo: 'serigrafia',
            cat: 'placa',
            etiqueta: 'TopSilkLayer · Text',
            desc: 'Camada de tinta (branca na placa real, amarela no editor 2D) impressa por cima da máscara para mostrar nomes, símbolos e polaridades.',
            onde: 'Passo 09 · Camadas → TopSilkLayer',
            svg: '<svg viewBox="0 0 56 40"><rect x="6" y="7" width="44" height="26" rx="3" fill="none" stroke="#ffcc00" stroke-width="1.4" stroke-dasharray="3 2"/><text x="28" y="24" fill="#ffcc00" font-family="monospace" font-size="11" font-weight="700" text-anchor="middle">NOME</text></svg>'
        },
        {
            termo: 'DRC',
            cat: 'placa',
            etiqueta: 'Design Rule Check',
            desc: 'Inspetor automático do EasyEDA: avisa se ficou faltando alguma trilha (Incomplete Connection) ou se duas trilhas estão em curto.',
            onde: 'Passo 10 · Barra superior → DRC',
            svg: '<svg viewBox="0 0 56 40"><circle cx="24" cy="19" r="10" fill="none" stroke="#ffe39a" stroke-width="2"/><line x1="31" y1="26" x2="42" y2="34" stroke="#ffe39a" stroke-width="2.6" stroke-linecap="round"/><path d="M19 19l3.5 3.5 7-7" fill="none" stroke="#4fd283" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        },
        {
            termo: '3D',
            cat: 'placa',
            etiqueta: 'Visualização 3D',
            desc: 'Maquete tridimensional interativa que permite girar a placa, conferir a altura das peças e escolher a cor da máscara de solda.',
            onde: 'Passo 11 · Botão 3D → Cor da placa',
            svg: '<svg viewBox="0 0 56 40"><polygon points="28,6 48,15 28,24 8,15" fill="#2fa266" stroke="#eef1e8" stroke-width="1.2"/><polygon points="8,15 28,24 28,33 8,24" fill="#0e5f3d" stroke="#eef1e8" stroke-width="1.2"/><polygon points="48,15 28,24 28,33 48,24" fill="#0b4f33" stroke="#eef1e8" stroke-width="1.2"/></svg>'
        },
        {
            termo: 'SMD',
            cat: 'pecas',
            etiqueta: 'Surface-Mount Device',
            desc: 'Componente minúsculo soldado direto na superfície, sem atravessar a placa. Neste laboratório trocamos todos os SMD por peças de furo (THT).',
            onde: 'Passo 04 · Trocar SMD por furo',
            svg: '<svg viewBox="0 0 56 40"><rect x="7" y="13" width="11" height="14" rx="1.5" fill="#d95829"/><rect x="38" y="13" width="11" height="14" rx="1.5" fill="#d95829"/><rect x="15" y="15" width="26" height="10" fill="#23272a" stroke="#e9ece4" stroke-width="1.2"/><text x="28" y="23" fill="#e9ece4" font-family="monospace" font-size="7.5" text-anchor="middle">102</text></svg>'
        },
        {
            termo: 'LED',
            cat: 'pecas',
            etiqueta: 'Light-Emitting Diode',
            desc: 'Diodo emissor de luz: só acende quando a corrente entra pelo ânodo (+) e sai pelo cátodo (−), sempre protegido por um resistor.',
            onde: 'Passos 03 a 05 · LED1 e LED2',
            svg: '<svg viewBox="0 0 56 40"><line x1="8" y1="22" x2="20" y2="22" stroke="#eef1e8" stroke-width="2"/><polygon points="20,13 20,31 35,22" fill="#ff4b3a" stroke="#eef1e8" stroke-width="1.6" stroke-linejoin="round"/><line x1="35" y1="13" x2="35" y2="31" stroke="#eef1e8" stroke-width="2.4"/><line x1="35" y1="22" x2="48" y2="22" stroke="#eef1e8" stroke-width="2"/><path d="M37 11l6-6M42 15l6-6" stroke="#ffe39a" stroke-width="1.8" stroke-linecap="round"/></svg>'
        },
        {
            termo: 'borne',
            cat: 'pecas',
            etiqueta: 'Conector · P1',
            desc: 'Conector azul com dois parafusos onde prendemos os fios positivo (+, pino 1) e negativo (−, pino 2) da fonte de alimentação.',
            onde: 'Passos 03 e 05 · CONN-TH_2P-P5.00',
            svg: '<svg viewBox="0 0 56 40"><rect x="11" y="7" width="34" height="26" rx="3" fill="#2f7fd0" stroke="#eef1e8" stroke-width="1.3"/><circle cx="21" cy="20" r="5.5" fill="#c7ccd1"/><line x1="17.5" y1="22" x2="24.5" y2="18" stroke="#333" stroke-width="1.6"/><circle cx="35" cy="20" r="5.5" fill="#c7ccd1"/><line x1="31.5" y1="22" x2="38.5" y2="18" stroke="#333" stroke-width="1.6"/></svg>'
        },
        {
            termo: 'ânodo',
            cat: 'pecas',
            etiqueta: 'Polo Positivo (+)',
            desc: 'Terminal por onde a corrente entra no diodo ou no LED. No símbolo é a base do triângulo (sem barra); no LED real é a perna mais longa.',
            onde: 'Passo 05 · Entrada de D1 e dos LEDs',
            svg: '<svg viewBox="0 0 56 40"><line x1="8" y1="20" x2="21" y2="20" stroke="#ff5a4a" stroke-width="2.8"/><polygon points="21,11 21,29 36,20" fill="#ff5a4a" stroke="#ffe39a" stroke-width="1.8"/><line x1="36" y1="11" x2="36" y2="29" stroke="#7a8a80" stroke-width="2.2"/><line x1="36" y1="20" x2="48" y2="20" stroke="#7a8a80" stroke-width="1.8"/><text x="13" y="13" fill="#ffe39a" font-family="monospace" font-size="12" font-weight="700">+</text></svg>'
        },
        {
            termo: 'cátodo',
            cat: 'pecas',
            etiqueta: 'Polo Negativo (−)',
            desc: 'Terminal por onde a corrente sai do diodo ou do LED. No símbolo é o lado da barra vertical; no diodo real é marcado por uma faixa prateada.',
            onde: 'Passo 05 · Lado da barra de D1 e LEDs',
            svg: '<svg viewBox="0 0 56 40"><line x1="8" y1="20" x2="21" y2="20" stroke="#7a8a80" stroke-width="1.8"/><polygon points="21,11 21,29 36,20" fill="none" stroke="#7a8a80" stroke-width="1.8"/><line x1="36" y1="10" x2="36" y2="30" stroke="#ffe39a" stroke-width="3.4"/><line x1="36" y1="20" x2="48" y2="20" stroke="#ff5a4a" stroke-width="2.8"/><text x="41" y="13" fill="#ffe39a" font-family="monospace" font-size="12" font-weight="700">−</text></svg>'
        },
        {
            termo: 'mm',
            cat: 'arquivos',
            etiqueta: 'Milímetro · Unidade',
            desc: 'Unidade de medida padrão das placas de circuito: cada 2,54 mm corresponde à distância padrão entre dois pinos vizinhos (100 mils).',
            onde: 'Passo 06 · Largura e Altura da placa',
            svg: '<svg viewBox="0 0 56 40"><rect x="6" y="12" width="44" height="16" rx="2" fill="#e6cf9f" stroke="#23272a" stroke-width="1.2"/><path d="M12 12v8M18 12v5M24 12v8M30 12v5M36 12v8M42 12v5" stroke="#23272a" stroke-width="1.4"/><text x="28" y="26" fill="#23272a" font-family="monospace" font-size="7.5" font-weight="700" text-anchor="middle">mm</text></svg>'
        },
        {
            termo: 'PNG',
            cat: 'arquivos',
            etiqueta: 'Imagem / Captura',
            desc: 'Formato de imagem sem perda de qualidade usado para salvar a captura da vista 3D da sua placa pronta.',
            onde: 'Passo 13 · Captura da vista 3D',
            svg: '<svg viewBox="0 0 56 40"><rect x="10" y="8" width="36" height="24" rx="3" fill="none" stroke="#eef1e8" stroke-width="1.6"/><circle cx="37" cy="15" r="2.4" fill="#ffe39a"/><path d="M11 28l10-9 8 6 7-5 9 8" fill="none" stroke="#4fd283" stroke-width="1.8" stroke-linejoin="round"/></svg>'
        }
    ];

    const lista = $('#lista-siglas');
    if (lista) {
        GLOSSARIO.forEach((item) => {
            const card = document.createElement('article');
            card.className = 'g-card';
            card.dataset.categoria = item.cat;
            card.setAttribute('role', 'listitem');
            card.innerHTML = `
                <div class="g-topo">
                    <div class="g-arte" aria-hidden="true">${item.svg}</div>
                    <div class="g-titulos">
                        <span class="g-badge">${item.etiqueta}</span>
                        <h3 class="g-termo">${item.termo}</h3>
                    </div>
                </div>
                <p class="g-desc">${item.desc}</p>
                <p class="g-onde">${item.onde}</p>
            `;
            lista.appendChild(card);
        });

        const botoesFiltro = document.querySelectorAll('.glossario-filtro');
        botoesFiltro.forEach((btn) => {
            btn.addEventListener('click', () => {
                const filtro = btn.dataset.gfiltro;
                botoesFiltro.forEach((b) => {
                    const ativo = b === btn;
                    b.classList.toggle('ativo', ativo);
                    b.setAttribute('aria-pressed', String(ativo));
                });
                lista.querySelectorAll('.g-card').forEach((c) => {
                    c.hidden = filtro !== 'todos' && c.dataset.categoria !== filtro;
                });
            });
        });
    }

    /* ------------------------------------------------------
       2. Ficha individual (gerada sob comando e zerada ao editar ou recarregar)
       ------------------------------------------------------ */
    const formFicha = $('#ficha-form');
    const campo = $('#ficha-nome');
    const campo2 = $('#ficha-nome2');
    const aviso = $('#ficha-aviso');
    let ficha = null;
    const ouvintesFicha = [];

    // Remove qualquer valor antigo salvo no navegador em versões anteriores e limpa o campo ao carregar
    try { localStorage.removeItem('eb:lb04:nome'); } catch (e) { /* sem armazenamento */ }
    campo.value = ''; campo2.value = '';

    // Guarda o texto padrão original de cada elemento [data-ficha] para restaurar ao zerar
    document.querySelectorAll('[data-ficha]').forEach((el) => {
        el.setAttribute('data-padrao', el.textContent);
    });

    function valorCampoFicha(f, k) {
        if (!f) return null;
        if (k === 'cor') return f.cor.nome;
        if (k === 'pcb_projeto') return `PCB_${f.projeto}`;
        if (k === 'serigrafias') return [f.serigrafia, f.serigrafia2].filter(Boolean).join('\n');
        return f[k];
    }

    function renderizarFicha(novaFicha) {
        ficha = novaFicha;
        document.querySelectorAll('[data-ficha]').forEach((el) => {
            const k = el.getAttribute('data-ficha');
            const padrao = el.getAttribute('data-padrao') || '—';
            const val = valorCampoFicha(ficha, k);
            el.textContent = val !== null && val !== undefined ? val : padrao;
        });
        document.querySelectorAll('[data-ficha-cor]').forEach((el) => {
            el.style.background = ficha ? ficha.cor.hex : 'transparent';
        });
        $('#v3d-medida').textContent = ficha ? `${ficha.largura} × ${ficha.altura} MM` : '— × — MM';
        ouvintesFicha.forEach((f) => f(ficha));
    }

    // Ao editar o nome na caixa, zera imediatamente as informações até clicar em "Gerar ficha"
    [campo, campo2].forEach((c) => c.addEventListener('input', () => {
        aviso.hidden = true;
        if (ficha !== null) renderizarFicha(null);
    }));

    formFicha.addEventListener('submit', (e) => {
        e.preventDefault();
        const gerada = E.fichaAluno(campo.value, campo2.value);
        aviso.hidden = Boolean(gerada);
        renderizarFicha(gerada);
    });

    formFicha.addEventListener('reset', () => {
        aviso.hidden = true;
        renderizarFicha(null);
    });

    renderizarFicha(null);

    // Divisores: o resistor se desenha quando aparece
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); } }));
        document.querySelectorAll('.divisor').forEach((d) => io.observe(d));
    } else document.querySelectorAll('.divisor').forEach((d) => d.classList.add('visivel'));

    /* ------------------------------------------------------
       3. Vista 3D (three.js): placa com o nome do aluno
       ------------------------------------------------------ */
    const caixa = $('#v3d');
    const canvas = $('#v3d-canvas');
    const T = window.THREE;
    let gl = null;
    try { gl = T && (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')); } catch (e) { gl = null; }
    if (!T || !gl) { $('.v3d-fallback').hidden = false; return; }

    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const cena = new T.Scene();
    const camera = new T.PerspectiveCamera(32, 4 / 3, 1, 1000);
    camera.position.set(0, 66, 82);
    camera.lookAt(0, 0, 0);
    cena.add(new T.HemisphereLight(0xffffff, 0x334433, 0.85));
    const sol = new T.DirectionalLight(0xffffff, 0.75);
    sol.position.set(40, 80, 50);
    cena.add(sol);

    const raiz = new T.Group();
    cena.add(raiz);
    const mat = (cor, extra = {}) => new T.MeshStandardMaterial({ color: cor, roughness: 0.55, metalness: 0.05, ...extra });

    // Placa (dimensões reais em mm vindas da ficha; padrão 50 × 32)
    const matPlaca = mat(0x1d6b3c);
    const placa = new T.Mesh(new T.BoxGeometry(1, 1.6, 1), matPlaca);
    raiz.add(placa);

    // Serigrafia: textura de canvas com o nome
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 256;
    const texNome = new T.CanvasTexture(cv);
    const nome = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: texNome, transparent: true }));
    nome.rotation.x = -Math.PI / 2;
    raiz.add(nome);
    function desenharNome(texto, texto2) {
        const c = cv.getContext('2d');
        c.clearRect(0, 0, cv.width, cv.height);
        c.fillStyle = '#ffffff';
        c.font = '600 84px Arial, Helvetica, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        if (texto2) { c.fillText(texto, cv.width / 2, 64, cv.width - 20); c.fillText(texto2, cv.width / 2, 192, cv.width - 20); }
        else c.fillText(texto, cv.width / 2, cv.height / 2, cv.width - 20);
        texNome.needsUpdate = true;
    }

    // Peças (cada uma num grupo para a animação de montagem)
    const pecas = [];
    const peca = () => { const g = new T.Group(); g.userData.base = new T.Vector3(); raiz.add(g); pecas.push(g); return g; };
    const matPerna = mat(0xbfc4c8, { metalness: 0.7 });
    const cil = (r, h, m, seg = 20) => new T.Mesh(new T.CylinderGeometry(r, r, h, seg), m);

    const borne = peca();
    const corpoBorne = new T.Mesh(new T.BoxGeometry(7.5, 10, 10.6), mat(0x2f7fd0));
    corpoBorne.position.y = 5; borne.add(corpoBorne);
    [-2.54, 2.54].forEach((dz) => { const f = cil(1.5, 0.4, mat(0xc7ccd1, { metalness: 0.6 })); f.position.set(0, 10.2, dz); borne.add(f); });

    // Componente axial deitado no eixo x (resistor ou diodo), furos a 10,16 mm
    function axial(corCorpo, faixas, raio) {
        const g = peca();
        const corpo = cil(raio, 6.2, mat(corCorpo)); corpo.rotation.z = Math.PI / 2; corpo.position.y = 2.2; g.add(corpo);
        faixas.forEach(([dx, cor, larg]) => { const f = cil(raio + 0.05, larg, mat(cor)); f.rotation.z = Math.PI / 2; f.position.set(dx, 2.2, 0); g.add(f); });
        [-1, 1].forEach((s) => {
            const h = cil(0.3, 1.9, matPerna, 8); h.rotation.z = Math.PI / 2; h.position.set(s * 4.1, 2.2, 0); g.add(h);
            const v = cil(0.3, 2.2, matPerna, 8); v.position.set(s * 5.08, 1.1, 0); g.add(v);
        });
        return g;
    }
    const corResistor = [[-1.8, 0x7a3b12, 0.55], [-0.7, 0x1a1a1a, 0.55], [0.4, 0xd02a22, 0.55], [2.1, 0xc9a03a, 0.55]];
    const r1 = axial(0xe6cf9f, corResistor, 1.25);
    const r2 = axial(0xe6cf9f, corResistor, 1.25);
    const d1 = axial(0x1c1c1c, [[2.3, 0xd8d8d8, 0.9]], 1.3); // faixa prata = cátodo

    // Chave deslizante: corpo metálico + alavanca
    const sw = peca();
    const corpoSw = new T.Mesh(new T.BoxGeometry(8.6, 4, 3.6), mat(0xd9dcdf, { metalness: 0.6, roughness: 0.35 }));
    corpoSw.position.y = 2; sw.add(corpoSw);
    const alavanca = new T.Mesh(new T.BoxGeometry(1.6, 3.2, 1.6), mat(0x222222));
    alavanca.position.set(-1.2, 5.4, 0); sw.add(alavanca);

    function ledPeca(cor) {
        const g = peca();
        const m = mat(cor, { transparent: true, opacity: 0.92, emissive: 0x000000 });
        const aba = cil(2.9, 1, m, 28); aba.position.y = 1.5; g.add(aba);
        const corpo = cil(2.5, 5, m, 28); corpo.position.y = 4.5; g.add(corpo);
        const topo = new T.Mesh(new T.SphereGeometry(2.5, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m); topo.position.y = 7; g.add(topo);
        const luz = new T.PointLight(cor, 0, 40); luz.position.y = 9; g.add(luz);
        g.userData.material = m; g.userData.luz = luz; g.userData.cor = cor;
        return g;
    }
    const led1 = ledPeca(0xd9262c);
    const led2 = ledPeca(0x1fae4b);

    // Trilhas de cobre em "L", recalculadas a cada mudança de tamanho
    const matTrilha = mat(0xd9a05b, { metalness: 0.5, roughness: 0.4 });
    let trilhas = [];
    function segmento(a, b) {
        const dx = b[0] - a[0], dz = b[1] - a[1], comp = Math.hypot(dx, dz);
        if (comp < 0.01) return;
        const t = new T.Mesh(new T.BoxGeometry(comp + 0.8, 0.12, 0.8), matTrilha);
        t.position.set((a[0] + b[0]) / 2, 0.86, (a[1] + b[1]) / 2);
        t.rotation.y = -Math.atan2(dz, dx);
        raiz.add(t); trilhas.push(t);
    }
    const caminho = (...pts) => pts.slice(1).forEach((p, i) => segmento(pts[i], p));

    function montarPlaca(f) {
        const L = f ? f.largura : 62, A = f ? f.altura : 42;
        placa.scale.set(L, 1, A);
        matPlaca.color.set(f ? f.cor.hex : '#1d6b3c');
        const x0 = -L / 2;
        const pos = {
            borne: [x0 + 6, -2], d1: [x0 + 20, -8], sw: [x0 + 34, -8],
            r1: [x0 + 48, -13], r2: [x0 + 48, 2], led1: [L / 2 - 7, -13], led2: [L / 2 - 7, 2]
        };
        [[borne, 'borne'], [d1, 'd1'], [sw, 'sw'], [r1, 'r1'], [r2, 'r2'], [led1, 'led1'], [led2, 'led2']]
            .forEach(([g, k]) => { g.userData.base.set(pos[k][0], 0.8, pos[k][1]); g.position.copy(g.userData.base); });
        nome.scale.set(Math.min(L - 12, 42), 10, 1);
        nome.position.set(0, 0.82, A / 2 - 7.5);
        desenharNome(f ? f.serigrafia : 'SEU NOME AQUI', f && f.serigrafia2);
        trilhas.forEach((t) => { raiz.remove(t); t.geometry.dispose(); });
        trilhas = [];
        const [bx, bz] = pos.borne, [dx, dz] = pos.d1, [sx, sz] = pos.sw;
        const retorno = A / 2 - 1.8; // pela borda, longe dos nomes
        caminho([bx, bz - 2.54], [bx + 4, bz - 2.54], [bx + 4, dz], [dx - 5.08, dz]);   // borne + → ânodo D1
        caminho([dx + 5.08, dz], [sx, dz]);                                              // cátodo D1 → chave (meio)
        caminho([sx - 2.5, sz], [sx - 2.5, pos.r1[1]], [pos.r1[0] - 5.08, pos.r1[1]]);    // chave → R1
        caminho([sx + 2.5, sz], [sx + 2.5, pos.r2[1]], [pos.r2[0] - 5.08, pos.r2[1]]);    // chave → R2
        caminho([pos.r1[0] + 5.08, pos.r1[1]], [pos.led1[0] - 1.27, pos.led1[1]]);
        caminho([pos.r2[0] + 5.08, pos.r2[1]], [pos.led2[0] - 1.27, pos.led2[1]]);
        caminho([pos.led1[0] + 1.27, pos.led1[1]], [L / 2 - 2.5, pos.led1[1]], [L / 2 - 2.5, retorno],
            [bx, retorno], [bx, bz + 2.54]);                                              // cátodos → borne −
        caminho([pos.led2[0] + 1.27, pos.led2[1]], [L / 2 - 2.5, pos.led2[1]]);
    }
    ouvintesFicha.push((f) => { montarPlaca(f); pedir(); });
    montarPlaca(ficha);

    // Animação de montagem: trilhas → peças caindo no lugar → nome
    let inicioMontagem = reduzir ? -1e9 : performance.now();
    $('#v3d-montar').addEventListener('click', () => { inicioMontagem = performance.now(); pedir(); });

    // Fonte e chave: a chave escolhe qual LED acende
    let energia = false, posChave = 0;
    function atualizarLeds() {
        [led1, led2].forEach((l, i) => {
            const on = energia && posChave === i;
            l.userData.material.emissive.set(on ? l.userData.cor : 0x000000);
            l.userData.material.emissiveIntensity = on ? 0.9 : 0;
            l.userData.luz.intensity = on ? 2.2 : 0;
        });
        alavanca.position.x = posChave === 0 ? -1.2 : 1.2;
        pedir();
    }
    const botaoEnergia = $('#v3d-energia');
    botaoEnergia.addEventListener('click', () => {
        energia = !energia;
        botaoEnergia.setAttribute('aria-pressed', String(energia));
        botaoEnergia.textContent = energia ? 'Desligar a fonte' : 'Ligar a fonte';
        atualizarLeds();
    });
    $('#v3d-chave').addEventListener('click', () => { posChave = 1 - posChave; atualizarLeds(); });

    // Girar arrastando (só ao arrastar na horizontal: a rolagem vertical continua livre)
    let rotY = -0.5, rotX = 0, arrastando = false, px = 0, py = 0, alvoY = rotY;
    caixa.addEventListener('pointerdown', (e) => { arrastando = true; px = e.clientX; py = e.clientY; caixa.setPointerCapture(e.pointerId); });
    caixa.addEventListener('pointermove', (e) => {
        if (!arrastando) return;
        alvoY += (e.clientX - px) * 0.01; rotX = Math.max(-0.35, Math.min(0.45, rotX + (e.clientY - py) * 0.005));
        px = e.clientX; py = e.clientY; pedir();
    });
    ['pointerup', 'pointercancel'].forEach((t) => caixa.addEventListener(t, () => { arrastando = false; }));

    function redimensionar() {
        const r = caixa.getBoundingClientRect();
        renderer.setSize(r.width, r.height, false);
        camera.aspect = r.width / r.height;
        camera.updateProjectionMatrix();
    }
    new ResizeObserver(() => { redimensionar(); pedir(); }).observe(caixa);

    const suave = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    let raf = 0, visivel = true;
    function quadro(agora) {
        raf = 0;
        const t = (agora - inicioMontagem) / 1000;
        trilhas.forEach((tr, i) => { tr.visible = t > 0.3 + i * 0.03; });
        pecas.forEach((p, i) => {
            const k = suave((t - 0.9 - i * 0.22) / 0.6);
            p.position.y = p.userData.base.y + (1 - k) * 30;
            p.visible = k > 0;
        });
        nome.material.opacity = suave((t - 2.6) / 0.6);
        if (!arrastando && !reduzir) alvoY += 0.0025;          // giro lento contínuo
        rotY += (alvoY - rotY) * 0.15;
        raiz.rotation.set(rotX, rotY, 0);
        renderer.render(cena, camera);
        const animando = t < 4 || Math.abs(alvoY - rotY) > 0.001 || !reduzir;
        if (visivel && animando) pedir();
    }
    function pedir() { if (!raf && visivel) raf = requestAnimationFrame(quadro); }
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) pedir(); }).observe(caixa);
    document.addEventListener('visibilitychange', () => { visivel = !document.hidden; if (visivel) pedir(); });
    redimensionar();
    pedir();
})();
