/* Monteiro Valença Advogados. Site demonstrativo criado pela Kromus Marketing.
   JavaScript puro, sem bibliotecas. As seções, as áreas de atuação, as dúvidas
   e os canais de contato aparecem sem este arquivo. Ele acrescenta as abas, o
   menu do celular, a entrada suave, as janelas de artigo e a montagem da
   mensagem do WhatsApp (os artigos completos e o formulário dependem dele). */
(function () {
  'use strict';

  var doc = document;
  var raiz = doc.documentElement;
  var WHATSAPP = 'https://wa.me/5513900000000';
  var reduzMovimento = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function um(seletor, contexto) { return (contexto || doc).querySelector(seletor); }
  function todos(seletor, contexto) { return Array.prototype.slice.call((contexto || doc).querySelectorAll(seletor)); }
  function rolarAte(el) {
    if (el) el.scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---------- Topo: sombra ao rolar ---------- */
  var topo = um('[data-topo]');
  function aoRolar() {
    if (topo) topo.classList.toggle('rolou', window.scrollY > 8);
  }
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  /* ---------- Menu no celular ---------- */
  var menu = um('[data-menu]');
  var menuBotao = um('[data-menu-botao]');
  function definirMenu(aberto) {
    if (!menu || !menuBotao) return;
    if (aberto) menu.setAttribute('data-aberto', ''); else menu.removeAttribute('data-aberto');
    menuBotao.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    var rotulo = um('.so-leitor', menuBotao);
    if (rotulo) rotulo.textContent = aberto ? 'Fechar menu' : 'Abrir menu';
  }
  if (menu && menuBotao) {
    menuBotao.addEventListener('click', function () {
      definirMenu(!menu.hasAttribute('data-aberto'));
    });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) definirMenu(false);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.hasAttribute('data-aberto')) {
        definirMenu(false);
        menuBotao.focus();
      }
    });
    doc.addEventListener('click', function (e) {
      if (menu.hasAttribute('data-aberto') && topo && !topo.contains(e.target)) definirMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1140) definirMenu(false);
    });
  }

  /* ---------- Links do WhatsApp com a mensagem já escrita ---------- */
  todos('a[data-msg]').forEach(function (a) {
    a.href = WHATSAPP + '?text=' + encodeURIComponent(a.getAttribute('data-msg'));
  });

  /* ---------- Áreas de atuação em abas ---------- */
  var caixaAbas = um('[data-abas]');
  var abas = caixaAbas ? todos('[role="tab"]', caixaAbas) : [];

  function painelDe(aba) { return doc.getElementById(aba.getAttribute('aria-controls')); }

  function ativarAba(aba, focar) {
    abas.forEach(function (outra) {
      var ativa = outra === aba;
      outra.setAttribute('aria-selected', ativa ? 'true' : 'false');
      if (ativa) outra.removeAttribute('tabindex'); else outra.setAttribute('tabindex', '-1');
      var painel = painelDe(outra);
      if (painel) painel.hidden = !ativa;
    });
    if (focar) aba.focus();
  }

  function abrirArea(slug, rolar) {
    var aba = doc.getElementById('aba-' + slug);
    if (!aba) return false;
    ativarAba(aba, false);
    if (rolar) {
      rolarAte(caixaAbas);
      var painel = painelDe(aba);
      if (painel) painel.focus({ preventScroll: true });
    }
    return true;
  }

  if (abas.length) {
    var inicial = abas.filter(function (a) { return a.getAttribute('aria-selected') === 'true'; })[0] || abas[0];
    ativarAba(inicial, false);

    abas.forEach(function (aba, indice) {
      aba.addEventListener('click', function () { ativarAba(aba, false); });
      aba.addEventListener('keydown', function (e) {
        var destino = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') destino = abas[(indice + 1) % abas.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') destino = abas[(indice - 1 + abas.length) % abas.length];
        else if (e.key === 'Home') destino = abas[0];
        else if (e.key === 'End') destino = abas[abas.length - 1];
        if (destino) {
          e.preventDefault();
          ativarAba(destino, true);
        }
      });
    });

    /* Links "Qual é a sua situação?" e do rodapé abrem a aba certa */
    doc.addEventListener('click', function (e) {
      var link = e.target.closest('[data-aba-alvo]');
      if (!link) return;
      var slug = link.getAttribute('data-aba-alvo');
      if (abrirArea(slug, true)) {
        e.preventDefault();
        if (window.history && history.replaceState) {
          try { history.replaceState(null, '', '#area-' + slug); } catch (erro) { /* file:// em alguns navegadores */ }
        }
      }
    });

    /* Endereço com #area-... abre a aba correspondente */
    var abrirPeloEndereco = function () {
      var m = /^#area-([a-z]+)$/.exec(window.location.hash || '');
      if (m) abrirArea(m[1], true);
    };
    window.addEventListener('hashchange', abrirPeloEndereco);
    abrirPeloEndereco();

    /* Depois que a página carrega, adianta as fotos das outras abas para a troca ser imediata */
    window.addEventListener('load', function () {
      window.setTimeout(function () {
        todos('.painel img[loading="lazy"]', caixaAbas).forEach(function (img) { img.loading = 'eager'; });
      }, 1200);
    });
  }

  /* ---------- Formulário: links que já escolhem assunto ou forma de atendimento ---------- */
  var form = um('[data-form-whats]');
  doc.addEventListener('click', function (e) {
    var link = e.target.closest('[data-area], [data-preferencia]');
    if (!link || !form) return;
    var area = link.getAttribute('data-area');
    var preferencia = link.getAttribute('data-preferencia');
    if (area) {
      var seletor = um('select[name="area"]', form);
      if (seletor) seletor.value = area;
    }
    if (preferencia) {
      todos('input[name="preferencia"]', form).forEach(function (radio) {
        radio.checked = radio.value === preferencia;
      });
    }
  });

  /* ---------- Formulário: validação e mensagem para o WhatsApp ---------- */
  function mascaraTelefone(valor) {
    var d = valor.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }

  if (form) {
    var status = um('.form-status', form);
    var obrigatorios = [
      { campo: um('#f-nome', form), erro: um('#f-nome-erro', form), minimo: 2 },
      { campo: um('#f-msg', form), erro: um('#f-msg-erro', form), minimo: 5 }
    ].filter(function (item) { return item.campo && item.erro; });

    var validar = function (item) {
      var ok = item.campo.value.trim().length >= item.minimo;
      if (ok) item.campo.removeAttribute('aria-invalid'); else item.campo.setAttribute('aria-invalid', 'true');
      item.erro.hidden = ok;
      return ok;
    };

    obrigatorios.forEach(function (item) {
      item.campo.addEventListener('input', function () {
        if (item.campo.getAttribute('aria-invalid') === 'true') validar(item);
      });
      item.campo.addEventListener('blur', function () {
        if (item.campo.value.trim().length) validar(item);
      });
    });

    var telefone = um('#f-tel', form);
    if (telefone) {
      telefone.addEventListener('input', function () {
        telefone.value = mascaraTelefone(telefone.value);
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var primeiroErro = null;
      obrigatorios.forEach(function (item) {
        if (!validar(item) && !primeiroErro) primeiroErro = item.campo;
      });
      if (primeiroErro) {
        if (status) status.textContent = '';
        primeiroErro.focus();
        return;
      }
      var dados = new FormData(form);
      var nome = String(dados.get('nome') || '').trim();
      var fone = String(dados.get('telefone') || '').trim();
      var area = String(dados.get('area') || '').trim();
      var preferencia = String(dados.get('preferencia') || '').trim();
      var relato = String(dados.get('mensagem') || '').trim();

      var linhas = ['Olá! Meu nome é ' + nome + ' e vim pelo site do escritório.'];
      linhas.push('Assunto: ' + (area || 'ainda não sei a área'));
      if (preferencia) linhas.push('Atendimento: ' + preferencia.toLowerCase());
      if (fone) linhas.push('Telefone: ' + fone);
      linhas.push('', relato);

      var link = WHATSAPP + '?text=' + encodeURIComponent(linhas.join('\n'));
      form.setAttribute('data-ultimo-link', link);
      window.open(link, '_blank', 'noopener');
      if (status) status.textContent = 'Mensagem pronta. Confira o texto e toque em enviar no WhatsApp.';
    });
  }

  /* ---------- Artigos em janela ---------- */
  var gatilhoArtigo = null;
  todos('[data-abrir-artigo]').forEach(function (botao) {
    botao.addEventListener('click', function () {
      var janela = doc.getElementById(botao.getAttribute('data-abrir-artigo'));
      if (!janela || typeof janela.showModal !== 'function') return;
      gatilhoArtigo = botao;
      janela.showModal();
      janela.scrollTop = 0;
      raiz.classList.add('janela-aberta');
    });
  });
  todos('dialog.leitura').forEach(function (janela) {
    janela.addEventListener('click', function (e) {
      if (e.target === janela) janela.close();
    });
    todos('[data-fechar]', janela).forEach(function (botao) {
      botao.addEventListener('click', function () { janela.close(); });
    });
    janela.addEventListener('close', function () {
      raiz.classList.remove('janela-aberta');
      if (gatilhoArtigo) gatilhoArtigo.focus();
      gatilhoArtigo = null;
    });
  });

  /* ---------- Menu: destaca a seção que está na tela ---------- */
  if ('IntersectionObserver' in window && menu) {
    var linksMenu = todos('a[href^="#"]', menu);
    var marcar = function (id) {
      linksMenu.forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    var espia = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) marcar(entrada.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    todos('main > section[id]').forEach(function (secao) { espia.observe(secao); });
  }

  /* ---------- Barra fixa do celular: some quando já há um botão de contato na tela ---------- */
  var barra = um('[data-barra-movel]');
  if (barra) {
    if ('IntersectionObserver' in window) {
      var naTela = { hero: true, form: false };
      var atualizarBarra = function () {
        if (!naTela.hero && !naTela.form) barra.setAttribute('data-visivel', '');
        else barra.removeAttribute('data-visivel');
      };
      var observar = function (el, chave) {
        if (!el) { naTela[chave] = false; return; }
        new IntersectionObserver(function (entradas) {
          naTela[chave] = entradas[entradas.length - 1].isIntersecting;
          atualizarBarra();
        }, { threshold: 0 }).observe(el);
      };
      observar(um('.hero-botoes'), 'hero');
      observar(form, 'form');
      atualizarBarra();
    } else {
      barra.setAttribute('data-visivel', '');
    }
  }

  /* ---------- Entrada suave das seções ---------- */
  if (!reduzMovimento && 'IntersectionObserver' in window) {
    var alvos = todos('[data-revelar]');
    raiz.classList.add('anima');
    var revelar = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add('visto');
        revelar.unobserve(entrada.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    alvos.forEach(function (el) {
      var irmaos = el.parentElement ? todos(':scope > [data-revelar]', el.parentElement) : [];
      var posicao = irmaos.indexOf(el);
      if (irmaos.length > 1 && posicao > 0) el.style.transitionDelay = Math.min(posicao, 5) * 70 + 'ms';
      revelar.observe(el);
    });
  }
})();
