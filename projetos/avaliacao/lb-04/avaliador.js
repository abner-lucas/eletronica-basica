/**
 * Avaliador do LB-04 (seletor de LEDs) a partir dos arquivos exportados do EasyEDA Std.
 * Lógica pura: roda no navegador (window.AvaliadorLB04) e no Node (testes).
 *
 * Formato EasyEDA Std: documento JSON com `shape: string[]`, cada forma é "TIPO~campo~campo…";
 * componentes (LIB) trazem as formas internas separadas por "#@$". Unidade: 10 mil = 0,254 mm.
 */
(function (raiz, fabrica) {
    if (typeof module === 'object' && module.exports) module.exports = fabrica();
    else raiz.AvaliadorLB04 = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    const MM = 0.254;
    const CAMADA = { topo: '1', baixo: '2', silkTopo: '3', silkBaixo: '4', contorno: '10', multi: '11' };

    // Ligações esperadas, por tipo de peça em cada rede (independe da numeração dos pinos)
    const REDES_ESPERADAS = ['D+P', 'D+SW', 'R+SW', 'R+SW', 'LED+R', 'LED+R', 'LED+LED+P'];
    const PECAS_ESPERADAS = { P: 1, D: 1, SW: 1, R: 2, LED: 2 };

    const CRITERIOS = [
        { id: 'arquivos', titulo: 'Arquivos entregues (esquema, PCB e 3D)', peso: 0.5 },
        { id: 'pecas', titulo: 'As sete peças no esquema', peso: 1 },
        { id: 'ligacoes', titulo: 'Ligações do circuito', peso: 2 },
        { id: 'furo', titulo: 'Só peças de furo', peso: 1.5 },
        { id: 'tamanho', titulo: 'Tamanho da placa da ficha', peso: 1 },
        { id: 'nome', titulo: 'Nome(s) na serigrafia', peso: 1 },
        { id: 'trilhas', titulo: 'Todas as ligações com trilha', peso: 1.5 },
        { id: 'curto', titulo: 'Nenhuma trilha encostando em outra rede', peso: 0.5 },
        { id: 'cor', titulo: 'Cor da placa no 3D', peso: 1 }
    ];

    const CORES_FICHA = ['Verde', 'Vermelho', 'Preto', 'Roxo', 'Amarelo', 'Branco']; // as de logica.js CORES_PLACA
    const nomeFicha = (f) => [f.serigrafia, f.serigrafia2].filter(Boolean).join(' e ');

    const semAcento = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');
    const normalizar = (t) => semAcento(t).toUpperCase().replace(/[^A-Z ]/g, ' ').replace(/\s+/g, ' ').trim();
    const numeros = (t) => (String(t || '').match(/-?\d+(?:\.\d+)?/g) || []).map(Number);

    function hash(texto) {
        let h = 2166136261;
        for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
        return h.toString(16).padStart(8, '0');
    }

    /* ---------- leitura dos documentos ---------- */

    // Acha todo objeto com `shape` (o JSON pode vir solto, dentro de "schematics" ou com dataStr em texto)
    function acharDocumentos(obj, saida = []) {
        if (!obj || typeof obj !== 'object') return saida;
        if (typeof obj.dataStr === 'string') { try { acharDocumentos(JSON.parse(obj.dataStr), saida); } catch (e) { /* ignora */ } }
        if (Array.isArray(obj.shape) && obj.shape.every((s) => typeof s === 'string')) { saida.push(obj); return saida; }
        for (const v of Object.values(obj)) if (v && typeof v === 'object') acharDocumentos(v, saida);
        return saida;
    }

    function tipoDocumento(doc) {
        const t = String(doc.head && doc.head.docType);
        if (t === '3') return 'pcb';
        if (t === '1') return 'esquema';
        if (doc.shape.some((s) => /^(PAD|TRACK|VIA)~/.test(s))) return 'pcb';
        if (doc.shape.some((s) => /^LIB~/.test(s) && /#@\$P~/.test(s))) return 'esquema';
        return null;
    }

    function pacoteDe(cpara) { const m = /(?:^|`)package`([^`]*)/.exec(cpara || ''); return m ? m[1] : ''; }

    function prefixoDe(texto, cpara) {
        if (texto) return texto;
        const m = /(?:^|`)pre`([^`?]+)`/.exec(cpara || '');
        return m ? m[1] : '';
    }

    function tipoPeca(prefixo, pacote) {
        const p = String(prefixo || '').toUpperCase(), k = String(pacote || '').toUpperCase();
        if (/^LED/.test(p) || /LED/.test(k)) return 'LED';
        if (/^(SW|S|K)\d/.test(p) || /(^|[^A-Z])SW|SK-12/.test(k)) return 'SW';
        if (/^D\d/.test(p) || /DO-41|SOD|1N40|DIODE/.test(k)) return 'D';
        if (/^R\d/.test(p) || /AXIAL|^R_|RES/.test(k)) return 'R';
        if (/^(P|J|CN|U|H)\d/.test(p) || /CONN|HDR|KF|BORNE|TERMINAL/.test(k)) return 'P';
        return '?';
    }

    function lerEsquema(doc) {
        const pecas = [];
        for (const s of doc.shape) {
            if (!s.startsWith('LIB~')) continue;
            const [cab, ...subs] = s.split('#@$');
            const f = cab.split('~');
            const t = subs.find((x) => x.startsWith('T~P~'));
            const textoP = t ? (t.split('~').find((c) => /^[A-Z]{1,4}\d+$/.test(c)) || '') : '';
            const pacote = pacoteDe(f[3]);
            const prefixo = prefixoDe(textoP, f[3]);
            const tipo = tipoPeca(prefixo, pacote);
            if (tipo !== '?') pecas.push({ prefixo, pacote, tipo });
        }
        return { pecas };
    }

    function lerPcb(doc) {
        const pecas = [], pads = [], trilhas = [], vias = [], textos = [], contorno = [];
        const ponto = (x, y) => contorno.push([x, y]);

        function forma(s, peca) {
            const f = s.split('~');
            switch (f[0]) {
                case 'PAD': {
                    const pad = { x: +f[2], y: +f[3], w: +f[4], h: +f[5], camada: f[6], rede: f[7] || '', numero: f[8], furo: +f[9] || 0, peca };
                    pads.push(pad); if (peca) peca.pads.push(pad);
                    break;
                }
                case 'TRACK': {
                    const n = numeros(f[4]), pts = [];
                    for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
                    if (f[2] === CAMADA.contorno) pts.forEach(([x, y]) => ponto(x, y));
                    else if (!peca && (f[2] === CAMADA.topo || f[2] === CAMADA.baixo) && pts.length > 1) trilhas.push({ largura: +f[1] || 1, camada: f[2], rede: f[3] || '', pts });
                    break;
                }
                case 'VIA': vias.push({ x: +f[1], y: +f[2], d: +f[3] || 2, rede: f[4] || '' }); break;
                case 'TEXT':
                    if (peca && f[1] === 'P') peca.prefixoTexto = f[10];
                    else if (!peca && (f[7] === CAMADA.silkTopo || f[7] === CAMADA.silkBaixo) && f[10]) textos.push(f[10]);
                    break;
                case 'RECT':
                    if (f[5] === CAMADA.contorno) { const x = +f[1], y = +f[2]; ponto(x, y); ponto(x + +f[3], y + +f[4]); }
                    break;
                case 'CIRCLE':
                    if (f[5] === CAMADA.contorno) { const x = +f[1], y = +f[2], r = +f[3]; ponto(x - r, y - r); ponto(x + r, y + r); }
                    break;
                case 'ARC':
                    if (f[2] === CAMADA.contorno) {
                        const n = numeros(f[4]);
                        if (n.length >= 2) { ponto(n[0], n[1]); ponto(n[n.length - 2], n[n.length - 1]); }
                    }
                    break;
                default: break;
            }
        }

        for (const s of doc.shape) {
            if (s.startsWith('LIB~')) {
                const [cab, ...subs] = s.split('#@$');
                const f = cab.split('~');
                const peca = { x: +f[1], y: +f[2], rotacao: f[4] || '0', pacote: pacoteDe(f[3]), cpara: f[3], pads: [] };
                subs.forEach((x) => forma(x, peca));
                peca.prefixo = prefixoDe(peca.prefixoTexto, peca.cpara);
                peca.tipo = tipoPeca(peca.prefixo, peca.pacote);
                pecas.push(peca);
            } else forma(s, null);
        }

        let medida = null;
        if (contorno.length) {
            const xs = contorno.map((p) => p[0]), ys = contorno.map((p) => p[1]);
            medida = { largura: (Math.max(...xs) - Math.min(...xs)) * MM, altura: (Math.max(...ys) - Math.min(...ys)) * MM };
        }
        return { pecas, pads, trilhas, vias, textos, medida };
    }

    /** Recebe o texto de cada .json entregue e separa esquema e PCB. */
    function lerArquivos(textos) {
        const r = { esquema: null, pcb: null, erros: [] };
        for (const t of textos) {
            let obj;
            try { obj = JSON.parse(t); } catch (e) { r.erros.push('Um arquivo .json não pôde ser lido.'); continue; }
            for (const doc of acharDocumentos(obj)) {
                const tipo = tipoDocumento(doc);
                if (tipo === 'pcb' && !r.pcb) r.pcb = lerPcb(doc);
                else if (tipo === 'esquema' && !r.esquema) r.esquema = lerEsquema(doc);
            }
        }
        return r;
    }

    /* ---------- geometria e conectividade ---------- */

    function distPontoSeg(p, a, b) {
        const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
        let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
    }
    function cruzam(a, b, c, d) {
        const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
        return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
    }
    function distSegSeg(a, b, c, d) {
        if (cruzam(a, b, c, d)) return 0;
        return Math.min(distPontoSeg(a, c, d), distPontoSeg(b, c, d), distPontoSeg(c, a, b), distPontoSeg(d, a, b));
    }
    const segmentos = (pts) => pts.slice(1).map((p, i) => [pts[i], p]);
    const distPontoTrilha = (p, t) => Math.min(...segmentos(t.pts).map(([a, b]) => distPontoSeg(p, a, b)));
    function distTrilhas(t, u) {
        let m = Infinity;
        for (const [a, b] of segmentos(t.pts)) for (const [c, d] of segmentos(u.pts)) m = Math.min(m, distSegSeg(a, b, c, d));
        return m;
    }

    /** Agrupa o cobre que se toca: pads, trilhas e vias. */
    function conectividade(pcb) {
        const nos = [
            ...pcb.pads.map((p) => ({ k: 'pad', o: p })),
            ...pcb.trilhas.map((t) => ({ k: 'trilha', o: t })),
            ...pcb.vias.map((v) => ({ k: 'via', o: v }))
        ];
        const pai = nos.map((_, i) => i);
        const achar = (i) => (pai[i] === i ? i : (pai[i] = achar(pai[i])));
        const unir = (i, j) => { pai[achar(i)] = achar(j); };
        const TOL = 0.5; // 5 mil de folga numérica

        const naCamada = (pad, camada) => pad.camada === CAMADA.multi || pad.camada === camada;
        const raioPad = (p) => Math.min(p.w, p.h) / 2;
        function tocam(a, b) {
            if (a.k === 'pad' && b.k === 'pad') return false;
            if (a.k === 'trilha' && b.k === 'trilha') return a.o.camada === b.o.camada && distTrilhas(a.o, b.o) <= (a.o.largura + b.o.largura) / 2 + TOL;
            if (a.k === 'via' && b.k === 'via') return false;
            if (a.k !== 'trilha' && b.k !== 'trilha') return Math.hypot(a.o.x - b.o.x, a.o.y - b.o.y) <= raioPad(a.k === 'pad' ? a.o : b.o) + (a.k === 'via' ? a.o.d : b.o.d) / 2;
            const t = a.k === 'trilha' ? a.o : b.o, outro = a.k === 'trilha' ? b : a;
            if (outro.k === 'pad' && !naCamada(outro.o, t.camada)) return false;
            const r = outro.k === 'pad' ? raioPad(outro.o) : outro.o.d / 2;
            return distPontoTrilha([outro.o.x, outro.o.y], t) <= r + t.largura / 2 + TOL;
        }
        for (let i = 0; i < nos.length; i++) for (let j = i + 1; j < nos.length; j++) if (tocam(nos[i], nos[j])) unir(i, j);

        const redes = {};
        pcb.pads.forEach((p, i) => { if (p.rede) (redes[p.rede] = redes[p.rede] || []).push(i); });
        const incompletas = Object.entries(redes).filter(([, idx]) => idx.length > 1 && new Set(idx.map(achar)).size > 1).map(([n]) => n);
        const totalRedes = Object.values(redes).filter((idx) => idx.length > 1).length;

        const porGrupo = {};
        pcb.pads.forEach((p, i) => { if (p.rede) (porGrupo[achar(i)] = porGrupo[achar(i)] || new Set()).add(p.rede); });
        const curtos = Object.values(porGrupo).filter((s) => s.size > 1).map((s) => [...s].sort());
        return { totalRedes, incompletas, curtos };
    }

    /* ---------- cor dominante da captura 3D ---------- */

    /** rgba: bytes RGBA (ImageData.data). Devolve o nome da cor mais provável da placa. */
    function corDominante(rgba) {
        const cont = { Vermelho: 0, Amarelo: 0, Verde: 0, Azul: 0, Roxo: 0 };
        let saturados = 0, total = 0, claros = 0, escuros = 0;
        for (let i = 0; i < rgba.length; i += 4) {
            const r = rgba[i] / 255, g = rgba[i + 1] / 255, b = rgba[i + 2] / 255;
            const max = Math.max(r, g, b), min = Math.min(r, g, b), v = max, s = max ? (max - min) / max : 0;
            total++;
            if (s < 0.3 || v < 0.18) { if (v > 0.8) claros++; else if (v < 0.22) escuros++; continue; }
            saturados++;
            let h;
            if (max === r) h = ((g - b) / (max - min)) % 6; else if (max === g) h = (b - r) / (max - min) + 2; else h = (r - g) / (max - min) + 4;
            h = (h * 60 + 360) % 360;
            const nome = h < 20 || h >= 335 ? 'Vermelho' : h < 70 ? 'Amarelo' : h < 170 ? 'Verde' : h < 250 ? 'Azul' : 'Roxo';
            cont[nome]++;
        }
        if (!total) return { nome: null, parcela: 0 };
        if (saturados / total < 0.12) {
            if (claros >= escuros) return { nome: 'Branco', parcela: claros / total };
            return { nome: 'Preto', parcela: escuros / total };
        }
        const [nome, n] = Object.entries(cont).sort((a, b) => b[1] - a[1])[0];
        return { nome, parcela: n / total };
    }

    /* ---------- avaliação ---------- */

    const arred = (x) => Math.round(x * 100) / 100;

    /**
     * entrada: { esquema, pcb, temImagem, cor3d } (de lerArquivos + imagem); ficha: Eletronica.fichaAluno(...)
     * Devolve a nota automática de cada critério, com o detalhe que justifica.
     */
    function avaliar(entrada, ficha) {
        const { esquema, pcb } = entrada;
        const res = {};
        const por = (id, frac, detalhe) => { const c = CRITERIOS.find((k) => k.id === id); res[id] = { auto: arred(c.peso * Math.max(0, Math.min(1, frac))), detalhe }; };

        // 1. arquivos
        const falta = [!esquema && 'esquema', !pcb && 'PCB', !entrada.temImagem && 'captura 3D'].filter(Boolean);
        por('arquivos', (!!esquema * 0.4 + !!pcb * 0.4 + !!entrada.temImagem * 0.2), falta.length ? `Falta: ${falta.join(', ')}.` : 'Esquema, PCB e captura 3D encontrados.');

        // 2. peças do esquema
        if (esquema) {
            const n = {}; esquema.pecas.forEach((p) => { n[p.tipo] = (n[p.tipo] || 0) + 1; });
            const erro = Object.keys(PECAS_ESPERADAS).reduce((s, k) => s + Math.abs((n[k] || 0) - PECAS_ESPERADAS[k]), 0);
            por('pecas', 1 - erro / 7, `${esquema.pecas.length} peça(s): ${esquema.pecas.map((p) => p.prefixo || p.tipo).join(', ') || 'nenhuma'}.`);
        } else por('pecas', 0, 'Sem esquema.');

        if (!pcb) {
            ['ligacoes', 'furo', 'tamanho', 'nome', 'trilhas', 'curto'].forEach((id) => por(id, 0, 'Sem PCB.'));
        } else {
            // 3. ligações (redes vindas do esquema, gravadas nos pads)
            const redes = {};
            pcb.pads.forEach((p) => { if (p.rede && p.peca) (redes[p.rede] = redes[p.rede] || []).push(p.peca.tipo); });
            const achadas = Object.values(redes).filter((t) => t.length > 1).map((t) => t.sort().join('+'));
            const sobra = [...achadas];
            let certas = 0;
            REDES_ESPERADAS.forEach((e) => { const i = sobra.indexOf(e); if (i >= 0) { certas++; sobra.splice(i, 1); } });
            por('ligacoes', certas / REDES_ESPERADAS.length, `${certas} de ${REDES_ESPERADAS.length} ligações certas${sobra.length ? `; a mais ou erradas: ${sobra.join(', ')}` : ''}.`);

            // 4. furo
            const comPads = pcb.pecas.filter((p) => p.pads.length);
            const smd = comPads.filter((p) => !p.pads.every((d) => d.camada === CAMADA.multi && d.furo > 0));
            por('furo', comPads.length ? 1 - smd.length / comPads.length : 0,
                comPads.length ? (smd.length ? `SMD: ${smd.map((p) => `${p.prefixo || p.tipo} (${p.pacote})`).join(', ')}.` : `${comPads.length} peças, todas de furo.`) : 'Nenhuma peça na PCB.');

            // 5. tamanho
            if (!pcb.medida) por('tamanho', 0, 'Contorno da placa não encontrado.');
            else {
                const { largura: L, altura: A } = pcb.medida;
                const mm1 = (v) => v.toFixed(1).replace(".", ","); const txt = `Placa ${mm1(L)} × ${mm1(A)} mm`;
                const perto = (a, b) => Math.abs(a - b) <= 1;
                const ok = ficha && ((perto(L, ficha.largura) && perto(A, ficha.altura)) || (perto(L, ficha.altura) && perto(A, ficha.largura)));
                if (ok) por('tamanho', 1, `${txt}; confere com a ficha (${ficha.largura} × ${ficha.altura} mm).`);
                else {
                    // A ficha depende do nome exatamente como o aluno digitou; se não conferir, vale meio ponto se o tamanho for de alguma ficha
                    const faixa = (l, a) => l >= 54 && l <= 71 && a >= 37 && a <= 49;
                    const deFicha = faixa(L, A) || faixa(A, L);
                    por('tamanho', deFicha ? 0.5 : 0, `${txt}; ${ficha ? `a ficha de ${nomeFicha(ficha)} pede ${ficha.largura} × ${ficha.altura} mm` : 'sem nome para calcular a ficha'}. ${deFicha ? 'O tamanho é de uma ficha (55–70 × 38–48 mm): se o aluno usou o nome completo, digite-o para conferir.' : 'Fora da faixa das fichas.'}`);
                }
            }

            // 6. nome
            const silk = pcb.textos.map(normalizar);
            const txtSilk = pcb.textos.length ? `Serigrafia: ${pcb.textos.join(' | ')}.` : 'Nenhum texto na serigrafia.';
            if (!ficha) por('nome', 0, `${txtSilk} Nenhum nome (nome e sobrenome) encontrado.`);
            else {
                const linhas = [ficha.serigrafia, ficha.serigrafia2].filter(Boolean);
                const achou = linhas.filter((l) => silk.some((t) => t === l || t.includes(l)));
                por('nome', achou.length / linhas.length, `${txtSilk} Esperado: ${linhas.join(' | ')}.`);
            }

            // 7 e 8. trilhas e curtos
            const c = conectividade(pcb);
            if (!pcb.trilhas.length) { por('trilhas', 0, 'Nenhuma trilha.'); por('curto', 0, 'Nenhuma trilha.'); }
            else {
                por('trilhas', c.totalRedes ? 1 - c.incompletas.length / c.totalRedes : 0,
                    c.incompletas.length ? `${c.incompletas.length} de ${c.totalRedes} redes sem trilha completa: ${c.incompletas.join(', ')}.` : `As ${c.totalRedes} redes estão ligadas por trilha.`);
                por('curto', c.curtos.length ? 0 : 1, c.curtos.length ? `Redes encostadas: ${c.curtos.map((g) => g.join(' com ')).join('; ')}.` : 'Nenhum curto encontrado.');
            }
        }

        // 9. cor 3D (estimada pela imagem; o professor confirma olhando)
        if (!entrada.temImagem) por('cor', 0, 'Sem captura 3D.');
        else if (ficha && entrada.cor3d === ficha.cor.nome) por('cor', 1, `Cor estimada na imagem: ${entrada.cor3d}; confere com a ficha.`);
        else {
            const deFicha = CORES_FICHA.includes(entrada.cor3d);
            por('cor', deFicha ? 0.5 : 0, `Cor estimada na imagem: ${entrada.cor3d || '?'}${ficha ? `; a ficha de ${nomeFicha(ficha)} pede ${ficha.cor.nome}` : ''}. ${deFicha ? 'É cor de ficha (não é o azul padrão).' : 'Não é cor de ficha.'} Confira na imagem.`);
        }

        const criterios = CRITERIOS.map((c) => ({ ...c, ...res[c.id] }));
        const total = arred(criterios.reduce((s, c) => s + c.auto, 0));
        return { criterios, total, assinatura: assinatura(pcb) };
    }

    /** Impressão digital da disposição das peças: igual em duas entregas = arquivo copiado. */
    function assinatura(pcb) {
        if (!pcb || !pcb.pecas.length) return null;
        const pos = pcb.pecas.map((p) => `${Math.round(p.x * 10)},${Math.round(p.y * 10)},${p.rotacao}`).sort().join(';');
        const tr = pcb.trilhas.map((t) => t.pts.map((q) => q.map((v) => Math.round(v * 10)).join(',')).join(' ')).sort().join(';');
        return hash(pos + '|' + tr);
    }

    /** Nomes escritos na serigrafia: textos livres com duas ou mais palavras só de letras (no máximo dois, um por aluno). */
    function nomesDaSerigrafia(pcb) {
        if (!pcb) return [];
        return [...new Set(pcb.textos.map(normalizar).filter((t) => /^[A-Z]+( [A-Z]+)+$/.test(t) && t.length <= 40))].slice(0, 2);
    }

    return { CRITERIOS, REDES_ESPERADAS, lerArquivos, avaliar, nomesDaSerigrafia, corDominante, conectividade, tipoPeca };
});
