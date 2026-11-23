/**
 * LABORATÓRIO LUZ NOTURNA COM LDR E BC548 - interações da página
 * (o tema, o menu e as animações vêm de ../../script.js; os cálculos de ../../logica.js)
 */
(function () {
    'use strict';
    const E = window.Eletronica;
    const $ = (s) => document.querySelector(s);

    // Imprimir / salvar PDF
    document.querySelectorAll('[data-imprimir]').forEach((b) => b.addEventListener('click', () => window.print()));

    /* ------------------------------------------------------
       1. Bancada interativa: divisor com LDR + transistor BC548
       ------------------------------------------------------ */
    const bancada = $('#bancada-ldr');
    if (bancada && E) {
        const OPCOES_R1 = [10e3, 22e3, 47e3, 100e3, 220e3];
        const rangeLuz = $('#ldr-luz');
        const selR1 = $('#ldr-r1');
        const selModo = $('#ldr-modo');
        const led = $('#ldr-led');
        const cursor = $('#ldr-cursor');

        OPCOES_R1.forEach((v) => {
            const o = document.createElement('option');
            o.value = v;
            o.textContent = E.formatar(v, 'Ω');
            selR1.appendChild(o);
        });
        selR1.value = 47e3;

        const LARG = 364;
        const V_TOPO = 20, V_BASE = 78;     // faixa vertical do gráfico de V_DIV (0..5 V)
        const IC_TOPO = 116, IC_BASE = 154; // faixa vertical do gráfico de I_C (0..icMax)

        function rotuloAmbiente(luz) {
            if (luz <= 15) return 'noite / sombra forte';
            if (luz <= 40) return 'crepúsculo / penumbra';
            if (luz <= 70) return 'ambiente interno';
            return 'luz intensa / sol';
        }

        function desenharCurvas(r1, modo) {
            const passos = 100;
            let dV = '', dIc = '';
            for (let i = 0; i <= passos; i++) {
                const p = (i / passos) * 100;
                const s = E.sensorLuz({ luz: p, r1, modo });
                const x = (i / passos) * LARG;
                const yV = V_BASE - (s.vDiv / 5) * (V_BASE - V_TOPO);
                const yIc = IC_BASE - s.brilho * (IC_BASE - IC_TOPO);
                dV += `${i ? 'L' : 'M'}${x.toFixed(1)} ${yV.toFixed(1)}`;
                dIc += `${i ? 'L' : 'M'}${x.toFixed(1)} ${yIc.toFixed(1)}`;
            }
            $('#ldr-curva-v').setAttribute('d', dV);
            $('#ldr-curva-ic').setAttribute('d', dIc);
        }

        function atualizar() {
            const luz = Number(rangeLuz.value);
            const r1 = Number(selR1.value);
            const modo = selModo.value;
            const s = E.sensorLuz({ luz, r1, modo });

            rangeLuz.style.setProperty('--p', `${luz}%`);
            $('#ldr-luz-saida').textContent = `${luz}% · ${rotuloAmbiente(luz)}`;

            const rotulosEstado = {
                saturado: 'saturado · LED aceso',
                ativa: 'região ativa · meia-luz',
                corte: 'em corte · LED apagado'
            };
            $('#ldr-estado').textContent = rotulosEstado[s.estado];
            $('#ldr-ic').textContent = E.formatar(s.iColetor, 'A');
            $('#ldr-extra').textContent = `R_LDR = ${E.formatar(s.rLdr, 'Ω')} · V_DIV = ${E.formatar(s.vDiv, 'V')}`;

            $('#ldr-r-val').textContent = E.formatar(s.rLdr, 'Ω');
            $('#ldr-vdiv-val').textContent = E.formatar(s.vDiv, 'V');
            $('#ldr-ib-val').textContent = E.formatar(s.iBase, 'A');
            $('#ldr-vce-val').textContent = E.formatar(s.vColetor, 'V');

            // Brilho proporcional no LED virtual
            led.classList.toggle('aceso', s.brilho > 0.05);
            led.style.opacity = s.brilho > 0.05 ? String(0.35 + 0.65 * s.brilho) : '1';

            desenharCurvas(r1, modo);
            const xCursor = ((luz / 100) * LARG).toFixed(1);
            cursor.setAttribute('x1', xCursor);
            cursor.setAttribute('x2', xCursor);

            const limiar = Math.round(s.limiarLuz);
            if (modo === 'noturno') {
                $('#ldr-dica').textContent = `Modo noturno (R1 = ${E.formatar(r1, 'Ω')}): o BC548 começa a conduzir quando a luz cai abaixo de ~${limiar}% (R_LDR ≥ ${E.formatar(s.rLdrLimiar, 'Ω')}).`;
            } else {
                $('#ldr-dica').textContent = `Modo diurno (R1 = ${E.formatar(r1, 'Ω')}): lógica invertida! O BC548 conduz quando a luz sobe acima de ~${limiar}% (R_LDR ≤ ${E.formatar(s.rLdrLimiar, 'Ω')}).`;
            }
        }

        rangeLuz.addEventListener('input', atualizar);
        selR1.addEventListener('change', atualizar);
        selModo.addEventListener('change', atualizar);
        atualizar();
    }

    /* ------------------------------------------------------
       2. Diário de autoacompanhamento (salvo no navegador)
       ------------------------------------------------------ */
    const lista = $('#checklist');
    if (lista) {
        const ITENS = [
            'Testei a variação de luz, o valor de R1 e o modo diurno/noturno na bancada virtual',
            'Desenhei o esquema elétrico com o divisor (R1 + LDR1), R2, BC548 e LED1 + R3',
            'Conferi os 3 pinos do BC548 (1 = Coletor, 2 = Base, 3 = Emissor) no Footprint Manager',
            'Posicionei os componentes na placa de 58 × 42 mm mantendo o LDR longe do LED',
            'Tracei as trilhas sem cruzamentos e verifiquei o DRC sem erros',
            'Inspecionei a placa em 3D e testei pelo menos um dos experimentos de bancada'
        ];
        const CHAVE = 'ifpa_ldr_bc548_checklist_v1';
        let marcados = [];
        try { marcados = JSON.parse(localStorage.getItem(CHAVE) || '[]'); } catch (e) { marcados = []; }

        const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(marcados)); } catch (e) { /* sem armazenamento */ } };
        const atualizarStatus = () => {
            const feitos = ITENS.filter((_, i) => marcados[i]).length;
            $('#check-status').textContent = `${feitos} de ${ITENS.length} etapas exploradas`;
            $('#check-barra').style.width = `${(feitos / ITENS.length) * 100}%`;
        };

        ITENS.forEach((texto, i) => {
            const li = document.createElement('li');
            const rotulo = document.createElement('label');
            const caixa = document.createElement('input');
            caixa.type = 'checkbox';
            caixa.checked = Boolean(marcados[i]);
            caixa.addEventListener('change', () => { marcados[i] = caixa.checked; salvar(); atualizarStatus(); });
            const span = document.createElement('span');
            span.textContent = texto;
            rotulo.append(caixa, span);
            li.appendChild(rotulo);
            lista.appendChild(li);
        });

        $('#check-limpar').addEventListener('click', () => {
            marcados = [];
            lista.querySelectorAll('input').forEach((c) => { c.checked = false; });
            try { localStorage.removeItem(CHAVE); } catch (e) { /* sem armazenamento */ }
            atualizarStatus();
        });
        atualizarStatus();
    }
})();
