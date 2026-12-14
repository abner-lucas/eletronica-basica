/**
 * Página de avaliação do LB-04: lê a entrega, mostra a nota automática por critério,
 * deixa o professor ajustar e guarda a turma neste navegador.
 */
(function () {
    'use strict';
    const $ = (s) => document.querySelector(s);
    const A = window.AvaliadorLB04, E = window.Eletronica;
    const CHAVE = 'eb:avaliacao:lb04';
    const virgula = (n) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');
    const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

    let leitura = null;      // { esquema, pcb, erros, temImagem, cor3d, arquivos }
    let resultado = null;    // saída de A.avaliar

    /* ---------- turma (localStorage) ---------- */
    function turma() { try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { return []; } }
    function gravarTurma(l) { try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) { alert('Não foi possível salvar neste navegador.'); } }

    /* ---------- ficha ---------- */
    const nomes = () => [$('#av-nome').value.trim(), $('#av-nome2').value.trim()];
    const fichaAtual = () => E.fichaAluno(...nomes());

    function mostrarFicha(f) {
        $('#fx-silk').textContent = f ? [f.serigrafia, f.serigrafia2].filter(Boolean).join(' | ') : '—';
        $('#fx-medida').textContent = f ? `${f.largura} × ${f.altura} mm` : '—';
        $('#fx-cor').textContent = f ? f.cor.nome : '—';
        $('#fx-amostra').style.background = f ? f.cor.hex : 'transparent';
    }

    /* ---------- leitura dos arquivos ---------- */
    async function lerEntrega(arquivos) {
        const jsons = [], imagens = [], nomesLidos = [], avisos = [];
        async function tratar(nome, obterTexto, obterBlob) {
            const n = nome.toLowerCase();
            if (n.endsWith('.json')) { jsons.push(await obterTexto()); nomesLidos.push(nome); }
            else if (/\.(png|jpe?g|webp)$/.test(n)) { imagens.push(await obterBlob()); nomesLidos.push(nome); }
        }
        for (const f of arquivos) {
            const n = f.name.toLowerCase();
            if (n.endsWith('.zip')) {
                const zip = await JSZip.loadAsync(f);
                for (const e of Object.values(zip.files)) {
                    if (e.dir || /__MACOSX/.test(e.name)) continue;
                    await tratar(e.name.split('/').pop(), () => e.async('string'), async () => new Blob([await e.async('uint8array')], { type: 'image/png' }));
                }
            } else if (n.endsWith('.rar')) avisos.push(`${f.name}: .rar não abre no navegador; extraia e solte os arquivos.`);
            else await tratar(f.name, () => f.text(), async () => f);
        }
        const lido = A.lerArquivos(jsons);
        lido.erros.push(...avisos);
        lido.arquivos = nomesLidos;
        lido.temImagem = imagens.length > 0;
        lido.cor3d = null;
        const img = $('#av-img');
        if (imagens.length) {
            const url = URL.createObjectURL(imagens[0]);
            $('#av-img-el').src = url;
            img.hidden = false;
            lido.cor3d = await corDaImagem(url);
            $('#av-img-legenda').textContent = `Cor estimada: ${lido.cor3d || '?'}`;
        } else img.hidden = true;
        return lido;
    }

    function corDaImagem(url) {
        return new Promise((ok) => {
            const im = new Image();
            im.onload = () => {
                const lado = 220, esc = lado / Math.max(im.width, im.height);
                const c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(im.width * esc)); c.height = Math.max(1, Math.round(im.height * esc));
                const ctx = c.getContext('2d');
                ctx.drawImage(im, 0, 0, c.width, c.height);
                // só o miolo da captura: as bordas costumam ser fundo e barra de ferramentas
                const x0 = Math.round(c.width * 0.15), y0 = Math.round(c.height * 0.15);
                ok(A.corDominante(ctx.getImageData(x0, y0, c.width - 2 * x0, c.height - 2 * y0).data).nome);
            };
            im.onerror = () => ok(null);
            im.src = url;
        });
    }

    /* ---------- avaliação ---------- */
    function avaliar() {
        const f = fichaAtual();
        mostrarFicha(f);
        if (!leitura) return;
        resultado = A.avaliar(leitura, f);
        $('#av-criterios').innerHTML = resultado.criterios.map((c) => `
            <tr data-id="${c.id}" class="${c.auto >= c.peso ? 'ok' : c.auto > 0 ? 'meio' : 'zero'}">
                <th scope="row">${esc(c.titulo)}<small>vale ${virgula(c.peso)}</small></th>
                <td>${esc(c.detalhe)}</td>
                <td class="auto">${virgula(c.auto)}</td>
                <td><input type="number" min="0" max="${c.peso}" step="0.05" value="${c.auto}" aria-label="Nota de ${esc(c.titulo)}"></td>
            </tr>`).join('');
        $('#av-resultado').hidden = false;
        const nota = (id) => resultado.criterios.find((c) => c.id === id);
        const confere = f && nota('tamanho').auto === nota('tamanho').peso;
        const conf = $('#fx-confere');
        conf.textContent = !f ? 'sem nome na placa' : confere ? 'tamanho confere ✓' : 'não confere: veja a dica ao lado';
        conf.className = !f ? '' : confere ? 'sim' : 'nao';
        alertas(f);
        somar();
    }

    function notaFinal() {
        let soma = 0;
        document.querySelectorAll('#av-criterios input').forEach((i) => { soma += Math.max(0, Math.min(+i.max, +i.value || 0)); });
        return Math.max(0, Math.min(10, soma + (+$('#av-ajuste').value || 0)));
    }
    function somar() { $('#av-nota').textContent = virgula(notaFinal()); }

    function listaAlertas(f) {
        const a = [...(leitura ? leitura.erros : [])];
        if (!f) a.push('Digite nome e sobrenome do aluno (e do colega, se for dupla) para comparar com a ficha.');
        if (resultado && resultado.assinatura) {
            const chave = nomes().join('|').toUpperCase();
            const igual = turma().filter((t) => t.assinatura === resultado.assinatura && t.nomes.join('|').toUpperCase() !== chave);
            if (igual.length) a.push(`Possível cópia: a placa tem a mesma disposição de peças e trilhas de ${igual.map((t) => t.nomes.filter(Boolean).join(' e ')).join('; ')}.`);
        }
        return a;
    }
    function alertas(f) {
        const a = listaAlertas(f);
        $('#av-alertas').innerHTML = a.map((t) => `<p>${esc(t)}</p>`).join('');
    }

    /* ---------- turma ---------- */
    function desenharTurma() {
        const l = turma();
        $('#av-vazio').hidden = l.length > 0;
        $('#av-turma').hidden = !l.length;
        $('#av-turma tbody').innerHTML = l.map((t, i) => `
            <tr><td>${esc(t.nomes.filter(Boolean).join(' e '))}</td><td>${virgula(t.nota)}</td>
            <td>${esc(t.alertas.join(' ') || '—')}</td>
            <td><button type="button" class="av-remover" data-i="${i}" aria-label="Remover ${esc(t.nomes[0])}">remover</button></td></tr>`).join('');
    }

    function csv() {
        const l = turma();
        const cab = ['Aluno', 'Colega', ...A.CRITERIOS.map((c) => `${c.titulo} (${String(c.peso).replace('.', ',')})`), 'Ajuste', 'Nota final', 'Observação', 'Alertas', 'Data'];
        const cel = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const num = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
        const linhas = l.map((t) => [t.nomes[0], t.nomes[1], ...A.CRITERIOS.map((c) => num(t.notas[c.id] ?? 0)), num(t.ajuste), num(t.nota), t.obs, t.alertas.join(' '), t.data].map(cel).join(';'));
        const blob = new Blob(['﻿' + [cab.map(cel).join(';'), ...linhas].join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'notas-lb04.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }

    /* ---------- eventos ---------- */
    const solta = $('#av-solta');
    async function receber(files) {
        if (!files || !files.length) return;
        $('#av-lista-arquivos').textContent = 'Lendo…';
        try {
            leitura = await lerEntrega([...files]);
            // Nomes vêm da serigrafia; só substitui o que o professor não digitou à mão
            const lidos = A.nomesDaSerigrafia(leitura.pcb);
            ['#av-nome', '#av-nome2'].forEach((s, i) => {
                const c = $(s);
                if (!c.value.trim() || c.dataset.auto === '1') { c.value = lidos[i] || ''; c.dataset.auto = '1'; }
            });
            $('#av-lista-arquivos').textContent = leitura.arquivos.length ? `Lidos: ${leitura.arquivos.join(', ')}` : 'Nenhum .json ou imagem encontrado.';
        } catch (e) {
            leitura = null;
            $('#av-lista-arquivos').textContent = 'Não foi possível abrir a entrega (arquivo corrompido ou formato diferente).';
        }
        avaliar();
    }
    $('#av-arquivos').addEventListener('change', (e) => receber(e.target.files));
    ['dragenter', 'dragover'].forEach((t) => solta.addEventListener(t, (e) => { e.preventDefault(); solta.classList.add('sobre'); }));
    ['dragleave', 'drop'].forEach((t) => solta.addEventListener(t, () => solta.classList.remove('sobre')));
    solta.addEventListener('drop', (e) => { e.preventDefault(); receber(e.dataTransfer.files); });

    ['#av-nome', '#av-nome2'].forEach((s) => $(s).addEventListener('input', (e) => { e.target.dataset.auto = '0'; avaliar(); }));
    $('#av-form').addEventListener('submit', (e) => e.preventDefault());
    $('#av-criterios').addEventListener('input', somar);
    $('#av-ajuste').addEventListener('input', somar);

    $('#av-salvar').addEventListener('click', () => {
        if (!resultado) return;
        const ns = nomes();
        if (!ns[0]) { alert('Digite o nome do aluno antes de salvar.'); return; }
        const notas = {};
        document.querySelectorAll('#av-criterios tr').forEach((tr) => { notas[tr.dataset.id] = +tr.querySelector('input').value || 0; });
        const item = {
            nomes: ns, notas, ajuste: +$('#av-ajuste').value || 0, nota: notaFinal(), obs: $('#av-obs').value.trim(),
            alertas: listaAlertas(fichaAtual()), assinatura: resultado.assinatura, data: new Date().toLocaleString('pt-BR')
        };
        const chave = ns.join('|').toUpperCase();
        const l = turma().filter((t) => t.nomes.join('|').toUpperCase() !== chave);
        l.push(item);
        l.sort((a, b) => a.nomes[0].localeCompare(b.nomes[0], 'pt-BR'));
        gravarTurma(l);
        desenharTurma();
        $('#av-salvar').textContent = 'Salvo ✓';
        setTimeout(() => { $('#av-salvar').textContent = 'Salvar na turma'; }, 1500);
    });

    $('#av-nova').addEventListener('click', () => {
        leitura = null; resultado = null;
        $('#av-form').reset();
        ['#av-nome', '#av-nome2'].forEach((s) => { $(s).dataset.auto = '1'; });
        $('#fx-confere').textContent = '—'; $('#fx-confere').className = '';
        $('#av-ajuste').value = 0; $('#av-obs').value = '';
        $('#av-lista-arquivos').textContent = '';
        $('#av-alertas').innerHTML = '';
        $('#av-resultado').hidden = true; $('#av-img').hidden = true;
        mostrarFicha(null);
        $('#av-solta').scrollIntoView({ block: 'center' });
    });

    $('#av-turma').addEventListener('click', (e) => {
        const b = e.target.closest('.av-remover');
        if (!b) return;
        const l = turma(); l.splice(+b.dataset.i, 1); gravarTurma(l); desenharTurma();
    });
    $('#av-csv').addEventListener('click', csv);
    $('#av-limpar-turma').addEventListener('click', () => {
        if (turma().length && confirm('Apagar todas as avaliações salvas neste navegador? Baixe a planilha antes.')) { gravarTurma([]); desenharTurma(); }
    });

    desenharTurma();
})();
