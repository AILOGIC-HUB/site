"use strict";
/*
 * Página /seja-parceiro: cenários de corretagem, calculadora, menu, compartilhar
 * e o movimento da página.
 *
 * A fonte é src/seja-parceiro.ts. O site carrega assets/seja-parceiro/seja-parceiro.js,
 * gerado por "npm run build:seja-parceiro". Não edite o .js à mão.
 *
 * Regras do movimento:
 * - nada fica escondido sem o script: cada efeito só esconde o que ele mesmo vai mostrar;
 * - quem pede menos movimento no sistema (prefers-reduced-motion) vê a página parada.
 */
(() => {
    // Os 9 cenários de divisão da corretagem: a tabela e a calculadora leem esta lista.
    const CENARIOS = [
        ['A capta o imóvel; B apresenta o cliente e atende', [['A', 40], ['B', 40], ['Hub', 20]]],
        ['Um parceiro capta o imóvel, apresenta o cliente e atende', [['Parceiro', 80], ['Hub', 20]]],
        ['A capta o imóvel e atende; Hub apresenta o cliente', [['A', 50], ['Hub', 50]]],
        ['A capta o imóvel; Hub apresenta o cliente; B atende', [['A', 50], ['B', 25], ['Hub', 25]]],
        ['A capta o imóvel e apresenta o cliente; B apenas atende', [['A', 60], ['B', 20], ['Hub', 20]]],
        ['A capta o imóvel; B indica o cliente; C atende', [['A', 50], ['B', 10], ['C', 20], ['Hub', 20]]],
        ['Hub capta o imóvel e apresenta o cliente; A atende', [['Hub', 75], ['A', 25]]],
        ['Hub capta o imóvel; A apresenta o cliente e atende', [['Hub', 50], ['A', 50]]],
        ['Hub capta o imóvel; A indica o cliente; B atende', [['Hub', 65], ['A', 10], ['B', 25]]],
    ];
    const COR_PADRAO = '#52647b';
    const CORES = {
        A: '#53d5ff',
        B: '#258cf1',
        C: '#81a8e8',
        Parceiro: '#53d5ff',
        Hub: COR_PADRAO,
    };
    const raiz = document.documentElement;
    const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const comMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const temObservador = 'IntersectionObserver' in window;
    const real = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
    /* ---------- utilitários ---------- */
    const um = (seletor, base = document) => base.querySelector(seletor);
    const todos = (seletor, base = document) => Array.from(base.querySelectorAll(seletor));
    function cria(tag, classe = '', texto = '') {
        const el = document.createElement(tag);
        if (classe)
            el.className = classe;
        if (texto)
            el.textContent = texto;
        return el;
    }
    /** Desacelera no fim (ease-out cúbico). */
    const suave = (t) => 1 - Math.pow(1 - t, 3);
    /** Vai de 0 a 1 em `duracao` ms, chamando `passo` a cada quadro. Devolve uma função que cancela. */
    function anima(duracao, passo, fim) {
        if (semMovimento || duracao <= 0) {
            passo(1);
            fim === null || fim === void 0 ? void 0 : fim();
            return () => undefined;
        }
        let quadro = 0;
        const inicio = performance.now();
        const tique = (agora) => {
            const t = Math.min(1, Math.max(0, (agora - inicio) / duracao));
            passo(suave(t));
            if (t < 1)
                quadro = requestAnimationFrame(tique);
            else
                fim === null || fim === void 0 ? void 0 : fim();
        };
        quadro = requestAnimationFrame(tique);
        return () => cancelAnimationFrame(quadro);
    }
    /** Avisa uma única vez quando cada elemento entra na tela (em lotes, na ordem em que aparecem). */
    function aoVer(alvos, opcoes, visto) {
        if (!alvos.length)
            return;
        if (!temObservador) {
            visto([...alvos]);
            return;
        }
        const observador = new IntersectionObserver((entradas) => {
            const lote = entradas
                .filter((e) => e.isIntersecting)
                .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
                .map((e) => e.target);
            lote.forEach((el) => observador.unobserve(el));
            if (lote.length)
                visto(lote);
        }, opcoes);
        alvos.forEach((el) => observador.observe(el));
    }
    const naTela = (el) => {
        const r = el.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
    };
    /* ---------- cenários e calculadora ---------- */
    function montaCenarios() {
        const matriz = um('#matrix');
        const seletor = um('#scenario');
        if (!matriz || !seletor)
            return;
        CENARIOS.forEach(([descricao, partes], i) => {
            const linha = cria('div', 'matrix-row');
            const texto = cria('p');
            texto.append(cria('span', 'matrix-num', `${String(i + 1).padStart(2, '0')} / `), descricao);
            const lado = cria('div');
            const barra = cria('div', 'bar');
            const legenda = cria('div', 'legend');
            partes.forEach(([nome, percentual], j) => {
                var _a;
                const cor = (_a = CORES[nome]) !== null && _a !== void 0 ? _a : COR_PADRAO;
                const faixa = cria('span');
                faixa.style.width = `${percentual}%`;
                faixa.style.background = cor;
                faixa.style.transitionDelay = `${j * 140}ms`;
                barra.append(faixa);
                const item = cria('span');
                const ponto = cria('i');
                ponto.style.background = cor;
                item.append(ponto, `${nome} ${percentual}%`);
                legenda.append(item);
            });
            lado.append(barra, legenda);
            linha.append(texto, lado);
            matriz.append(linha);
            seletor.add(new Option(`${i + 1}. ${descricao}`, String(i)));
        });
        // As barras crescem quando a linha aparece.
        if (semMovimento)
            return;
        matriz.classList.add('anima');
        aoVer(todos('.matrix-row', matriz), { threshold: 0.4 }, (lote) => {
            lote.forEach((linha, i) => window.setTimeout(() => linha.classList.add('cheio'), i * 90));
        });
    }
    function calculadora() {
        const campo = um('#commission');
        const seletor = um('#scenario');
        const saida = um('#result');
        if (!campo || !seletor || !saida)
            return;
        let valores = [];
        let mostrados = [];
        let cenarioNaTela = -1;
        let cancela = () => undefined;
        const atualiza = (duracao = 450) => {
            var _a;
            var _b;
            const total = Math.max(0, Number(campo.value) || 0);
            const indice = Number(seletor.value) || 0;
            const partes = (_b = (_a = CENARIOS[indice]) === null || _a === void 0 ? void 0 : _a[1]) !== null && _b !== void 0 ? _b : [];
            if (indice !== cenarioNaTela) {
                cenarioNaTela = indice;
                mostrados = partes.map(() => 0);
                valores = partes.map(([nome, percentual], i) => {
                    const caixa = cria('div', 'calc-out');
                    caixa.style.animationDelay = `${i * 70}ms`;
                    const valor = cria('b');
                    caixa.append(cria('span', '', `${nome} · ${percentual}%`), valor);
                    return valor;
                });
                saida.replaceChildren(...valores.map((v) => { var _a; return (_a = v.parentElement) !== null && _a !== void 0 ? _a : v; }));
            }
            const de = mostrados.slice();
            const para = partes.map(([, percentual]) => (total * percentual) / 100);
            cancela();
            saida.setAttribute('aria-busy', 'true'); // o leitor de tela só anuncia o valor final
            cancela = anima(duracao, (t) => {
                para.forEach((fim, i) => {
                    var _a;
                    const inicio = (_a = de[i]) !== null && _a !== void 0 ? _a : 0;
                    const atual = inicio + (fim - inicio) * t;
                    mostrados[i] = atual;
                    const el = valores[i];
                    if (el)
                        el.textContent = real.format(atual);
                });
            }, () => saida.removeAttribute('aria-busy'));
        };
        campo.addEventListener('input', () => atualiza());
        seletor.addEventListener('change', () => atualiza());
        atualiza(0);
        // Na primeira vez que a calculadora aparece, os valores sobem do zero.
        const caixa = saida.closest('.calc');
        if (!semMovimento && caixa && !naTela(caixa)) {
            aoVer([caixa], { threshold: 0.35 }, () => {
                cancela();
                mostrados = mostrados.map(() => 0);
                atualiza(900);
            });
        }
    }
    /* ---------- menu, perfil e compartilhar ---------- */
    function menu() {
        const botao = um('.menu');
        const links = um('#navlinks');
        if (!botao || !links)
            return;
        const define = (aberto) => {
            links.classList.toggle('open', aberto);
            botao.setAttribute('aria-expanded', String(aberto));
            botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
            botao.textContent = aberto ? '×' : '☰';
        };
        botao.addEventListener('click', () => define(!links.classList.contains('open')));
        todos('a', links).forEach((a) => a.addEventListener('click', () => define(false)));
        document.addEventListener('keydown', (ev) => {
            if (ev.key === 'Escape' && links.classList.contains('open')) {
                define(false);
                botao.focus();
            }
        });
    }
    function perfil() {
        const nota = um('#profile-text');
        const cadastros = todos('[data-cadastro]');
        todos('[data-profile]').forEach((a) => a.addEventListener('click', () => {
            var _a;
            const escolhido = (_a = a.dataset.profile) !== null && _a !== void 0 ? _a : '';
            cadastros.forEach((b) => b.classList.toggle('ghost', b.dataset.cadastro !== escolhido));
            if (nota)
                nota.textContent = `Perfil escolhido: ${escolhido}. O cadastro abre no Hub, em uma nova aba.`;
        }));
    }
    function compartilhar() {
        const botao = um('#share');
        const aviso = um('#share-status');
        if (!botao || !aviso)
            return;
        botao.addEventListener('click', async () => {
            const manual = 'Copie o endereço da página na barra do navegador.';
            if (!/^https?:$/.test(location.protocol)) {
                aviso.textContent = 'Publique a página em um endereço web para compartilhar o link.';
                return;
            }
            try {
                if (typeof navigator.share === 'function') {
                    await navigator.share({ title: document.title, url: location.href });
                    aviso.textContent = '';
                }
                else if (navigator.clipboard) {
                    await navigator.clipboard.writeText(location.href);
                    aviso.textContent = 'Link copiado.';
                }
                else {
                    aviso.textContent = manual;
                }
            }
            catch (erro) {
                // Fechar a janela de compartilhar não é erro.
                aviso.textContent = erro instanceof DOMException && erro.name === 'AbortError' ? '' : manual;
            }
        });
    }
    /* ---------- movimento ---------- */
    /** A seta dos botões vira um elemento próprio, para se mexer quando o mouse passa. */
    function setas() {
        todos('.btn').forEach((botao) => {
            var _a, _b;
            var _c, _d;
            const ultimo = botao.lastChild;
            if (ultimo instanceof HTMLSpanElement && /^[↗↓]$/.test((_c = (_a = ultimo.textContent) === null || _a === void 0 ? void 0 : _a.trim()) !== null && _c !== void 0 ? _c : '')) {
                ultimo.classList.add('seta');
                ultimo.classList.toggle('baixo', (_d = (_b = ultimo.textContent) === null || _b === void 0 ? void 0 : _b.includes('↓')) !== null && _d !== void 0 ? _d : false);
                ultimo.setAttribute('aria-hidden', 'true');
                return;
            }
            if (!(ultimo instanceof Text))
                return;
            const partes = /^([\s\S]*?)\s*([↗↓])\s*$/.exec(ultimo.data);
            const [, texto, simbolo] = partes !== null && partes !== void 0 ? partes : [];
            if (texto === undefined || simbolo === undefined)
                return;
            ultimo.data = texto;
            const seta = cria('span', simbolo === '↓' ? 'seta colada baixo' : 'seta colada', simbolo);
            seta.setAttribute('aria-hidden', 'true');
            botao.append(seta);
        });
    }
    /** Blocos que entram suavemente quando chegam na tela. O topo (hero) entra só com CSS. */
    const REVELA = [
        '.strip .stat',
        '.section .eyebrow',
        '.section h2',
        '.section .sub',
        '.copy > p',
        '.copy > .actions',
        '.copy > .bullets',
        '.copy > .chat',
        '.photo',
        '.dashboard',
        '.caption',
        '.tile',
        '.role-card',
        '.protection',
        '.operation-note',
        '.step',
        '.big-number',
        '.example > div',
        '.matrix',
        '.calc',
        '.faq details',
        '.section .wrap > .actions',
        '.section .wrap > .fine',
        '.final-cta .wrap > *',
        '.footer .wrap > *',
    ];
    function revela() {
        if (semMovimento || !temObservador)
            return;
        const candidatos = todos(REVELA.join(','));
        const conjunto = new Set(candidatos);
        // Quem está dentro de outro bloco da lista entra junto com ele.
        const blocos = candidatos.filter((el) => {
            for (let pai = el.parentElement; pai; pai = pai.parentElement)
                if (conjunto.has(pai))
                    return false;
            return true;
        });
        const escondidos = [];
        blocos.forEach((el) => {
            // O que já está à vista (ou ficou para cima) não pisca: fica como está.
            if (el.getBoundingClientRect().top < window.innerHeight)
                el.classList.add('visto');
            else {
                el.setAttribute('data-rv', '');
                escondidos.push(el);
            }
        });
        aoVer(escondidos, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }, (lote) => {
            lote.forEach((el, i) => {
                if (!(el instanceof HTMLElement))
                    return;
                const atraso = Math.min(i, 5) * 90;
                el.style.setProperty('--rd', `${atraso}ms`);
                el.classList.add('visto');
                // Terminada a entrada, o bloco volta às regras normais (o hover dos cartões, por exemplo).
                window.setTimeout(() => {
                    el.removeAttribute('data-rv');
                    el.style.removeProperty('--rd');
                }, atraso + 1500);
            });
        });
    }
    /** Percentuais que contam do zero ("80%", "Até 80%", "40%"). */
    function contadores() {
        if (semMovimento || !temObservador)
            return;
        const preparados = [];
        todos('.big-number, .example b, .stat b').forEach((el) => {
            if (naTela(el))
                return;
            const no = Array.from(el.childNodes).find((n) => n instanceof Text && /\d+%/.test(n.data));
            const achado = no ? /^([\s\S]*?)(\d+)(%[\s\S]*)$/.exec(no.data) : null;
            const [, antes, numero, depois] = achado !== null && achado !== void 0 ? achado : [];
            if (!no || antes === undefined || numero === undefined || depois === undefined)
                return;
            // Guarda a largura do número cheio para o texto ao lado não se mexer durante a contagem.
            el.style.minWidth = `${Math.ceil(el.getBoundingClientRect().width)}px`;
            no.data = `${antes}0${depois}`;
            preparados.push({ el, no, antes, fim: Number(numero), depois });
        });
        aoVer(preparados.map((p) => p.el), { threshold: 0.6 }, (lote) => {
            lote.forEach((el, i) => {
                const p = preparados.find((x) => x.el === el);
                if (!p)
                    return;
                window.setTimeout(() => {
                    anima(1300, (t) => {
                        p.no.data = `${p.antes}${Math.round(p.fim * t)}${p.depois}`;
                    }, () => p.el.style.removeProperty('min-width'));
                }, i * 140);
            });
        });
    }
    /** A conversa de exemplo com o Sam acontece na tela: a pergunta, "digitando…", a resposta. */
    function conversa() {
        const chat = um('.chat');
        if (!chat || semMovimento || !temObservador || naTela(chat))
            return;
        const falas = todos('.bubble', chat);
        if (falas.length < 2)
            return;
        chat.classList.add('cena');
        aoVer([chat], { threshold: 0.55 }, () => {
            let espera = 350;
            falas.forEach((fala) => {
                if (fala.classList.contains('me')) {
                    window.setTimeout(() => fala.classList.add('fala'), espera);
                }
                else {
                    const pontos = cria('div', 'typing');
                    pontos.setAttribute('aria-hidden', 'true');
                    pontos.append(cria('i'), cria('i'), cria('i'));
                    window.setTimeout(() => {
                        pontos.style.left = `${fala.offsetLeft}px`;
                        pontos.style.top = `${fala.offsetTop}px`;
                        chat.append(pontos);
                    }, espera);
                    espera += 1400;
                    window.setTimeout(() => {
                        pontos.remove();
                        fala.classList.add('fala');
                    }, espera);
                }
                espera += 800;
            });
        });
    }
    /** Perguntas e cenários abrem e fecham deslizando, em vez de pular. */
    function sanfonas() {
        if (semMovimento || typeof Element.prototype.animate !== 'function')
            return;
        todos('.faq details, details.matrix').forEach((caixa) => {
            const titulo = um('summary', caixa);
            if (!titulo)
                return;
            let animacao = null;
            titulo.addEventListener('click', (ev) => {
                ev.preventDefault();
                const fechando = caixa.open && !caixa.classList.contains('fechando');
                const de = caixa.offsetHeight;
                animacao === null || animacao === void 0 ? void 0 : animacao.cancel();
                caixa.classList.toggle('fechando', fechando);
                if (!fechando)
                    caixa.open = true;
                const estilo = getComputedStyle(caixa);
                const bordas = parseFloat(estilo.paddingTop) + parseFloat(estilo.paddingBottom) +
                    parseFloat(estilo.borderTopWidth) + parseFloat(estilo.borderBottomWidth);
                const para = fechando ? titulo.offsetHeight + bordas : caixa.offsetHeight;
                caixa.style.overflow = 'hidden';
                const atual = caixa.animate({ height: [`${de}px`, `${para}px`] }, { duration: Math.min(560, 240 + Math.abs(para - de) * 0.3), easing: 'cubic-bezier(.2,.7,.2,1)' });
                animacao = atual;
                atual.onfinish = () => {
                    if (animacao !== atual)
                        return;
                    if (fechando)
                        caixa.open = false;
                    caixa.classList.remove('fechando');
                    caixa.style.overflow = '';
                    animacao = null;
                };
            });
        });
    }
    /** Um brilho discreto acompanha o mouse dentro dos cartões. */
    function brilhoDosCartoes() {
        if (!comMouse || semMovimento)
            return;
        todos('.tile, .role-card').forEach((cartao) => {
            cartao.addEventListener('pointermove', (ev) => {
                const r = cartao.getBoundingClientRect();
                cartao.style.setProperty('--mx', `${Math.round(ev.clientX - r.left)}px`);
                cartao.style.setProperty('--my', `${Math.round(ev.clientY - r.top)}px`);
            });
        });
    }
    /** O que acompanha a rolagem: barra de leitura, cabeçalho, foto do topo e o botão fixo do celular. */
    function rolagem() {
        const barra = cria('div', 'progress');
        barra.setAttribute('aria-hidden', 'true');
        document.body.prepend(barra);
        const nav = um('.nav');
        const hero = um('.hero');
        const flutuante = um('.float');
        flutuante === null || flutuante === void 0 ? void 0 : flutuante.classList.add('movel');
        // O botão fixo do celular sai de cena quando os botões de cadastro já estão na tela.
        const chamadas = new Set();
        if (temObservador && flutuante) {
            const observador = new IntersectionObserver((entradas) => {
                entradas.forEach((e) => (e.isIntersecting ? chamadas.add(e.target) : chamadas.delete(e.target)));
                pede();
            });
            todos('#participar .actions, .final-cta .actions').forEach((el) => observador.observe(el));
        }
        let pedido = 0;
        const mede = () => {
            pedido = 0;
            const y = window.scrollY;
            const maximo = raiz.scrollHeight - window.innerHeight;
            barra.style.transform = `scaleX(${maximo > 0 ? Math.min(1, y / maximo) : 0})`;
            nav === null || nav === void 0 ? void 0 : nav.classList.toggle('scrolled', y > 40);
            if (hero) {
                const fimDoHero = hero.offsetTop + hero.offsetHeight;
                if (!semMovimento && y < fimDoHero)
                    hero.style.setProperty('--py', `${Math.min(80, y * 0.18).toFixed(1)}px`);
                flutuante === null || flutuante === void 0 ? void 0 : flutuante.classList.toggle('on', y > fimDoHero * 0.55 && chamadas.size === 0);
            }
        };
        function pede() {
            if (!pedido)
                pedido = requestAnimationFrame(mede);
        }
        window.addEventListener('scroll', pede, { passive: true });
        window.addEventListener('resize', pede);
        mede();
    }
    /** O menu marca a seção que está sendo lida. */
    function espiaSecoes() {
        if (!temObservador)
            return;
        const links = todos('.navlinks a[href^="#"]');
        const porSecao = new Map();
        links.forEach((a) => {
            const secao = document.getElementById(a.hash.slice(1));
            if (secao)
                porSecao.set(secao, a);
        });
        const marca = (ativo) => {
            links.forEach((a) => {
                a.classList.toggle('active', a === ativo);
                if (a === ativo)
                    a.setAttribute('aria-current', 'location');
                else
                    a.removeAttribute('aria-current');
            });
        };
        // Vale a seção que cruza o meio da tela. No topo (hero), nenhuma fica marcada.
        const observador = new IntersectionObserver((entradas) => {
            entradas.forEach((e) => {
                if (!e.isIntersecting)
                    return;
                const link = porSecao.get(e.target);
                if (link || e.target.classList.contains('hero'))
                    marca(link);
            });
        }, { rootMargin: '-45% 0px -54% 0px' });
        todos('main > section').forEach((secao) => observador.observe(secao));
    }
    /* ---------- início ---------- */
    // Cada parte roda isolada: se uma falhar, as outras continuam.
    const partes = [
        montaCenarios,
        calculadora,
        menu,
        perfil,
        compartilhar,
        setas,
        revela,
        contadores,
        conversa,
        sanfonas,
        brilhoDosCartoes,
        rolagem,
        espiaSecoes,
    ];
    partes.forEach((parte) => {
        try {
            parte();
        }
        catch (erro) {
            console.error(`[seja-parceiro] ${parte.name}:`, erro);
        }
    });
})();
