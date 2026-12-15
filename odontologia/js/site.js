/* Serena Odontologia. Site demonstrativo criado pela Kromus Marketing.
   JavaScript puro, sem dependências. Tudo aqui é melhoria: sem ele o site continua legível e os links funcionam. */
(function () {
  'use strict';

  var doc = document;
  var raiz = doc.documentElement;
  var ZAP = 'https://wa.me/5513900000000';
  var CLINICA = 'Serena Odontologia';
  var MSG_PADRAO = 'Olá! Quero agendar uma avaliação na ' + CLINICA + '.';

  function um(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function todos(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function linkZap(msg) { return ZAP + '?text=' + encodeURIComponent(msg); }
  function prefere(consulta) { return !!(window.matchMedia && window.matchMedia(consulta).matches); }

  var poucoMovimento = prefere('(prefers-reduced-motion: reduce)');
  var temObservador = 'IntersectionObserver' in window;

  /* 1. Links de WhatsApp já com a mensagem pronta */
  todos('a[data-zap]').forEach(function (a) {
    a.href = linkZap(a.getAttribute('data-zap') || MSG_PADRAO);
  });

  /* 2. Topo: sombra ao rolar e menu do celular */
  var topo = um('.topo');
  var nav = um('#nav');
  var botaoMenu = um('.menu-botao');

  function aoRolar() {
    if (topo) { topo.classList.toggle('rolou', window.scrollY > 12); }
  }
  aoRolar();
  window.addEventListener('scroll', aoRolar, { passive: true });

  function menuAberto() {
    return !!botaoMenu && botaoMenu.getAttribute('aria-expanded') === 'true';
  }

  function menu(abrir, devolverFoco) {
    if (!botaoMenu || !nav) { return; }
    nav.classList.toggle('aberto', abrir);
    raiz.classList.toggle('menu-aberto', abrir);
    botaoMenu.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    var rotulo = um('.sr', botaoMenu);
    if (rotulo) { rotulo.textContent = abrir ? 'Fechar menu' : 'Abrir menu'; }
    if (abrir) {
      /* O foco vai para o primeiro link, sem rolar a página. Se o menu ainda não estiver visível, tenta de novo logo depois. */
      var primeiro = um('a', nav);
      void nav.offsetHeight;
      if (primeiro) {
        primeiro.focus({ preventScroll: true });
        if (doc.activeElement !== primeiro) {
          window.setTimeout(function () {
            if (menuAberto()) { primeiro.focus({ preventScroll: true }); }
          }, 80);
        }
      }
    } else if (devolverFoco) {
      botaoMenu.focus();
    }
  }

  if (botaoMenu && nav) {
    botaoMenu.addEventListener('click', function () { menu(!menuAberto(), false); });
    nav.addEventListener('click', function (ev) {
      if (ev.target.closest && ev.target.closest('a')) { menu(false, false); }
    });
    doc.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && menuAberto()) { menu(false, true); }
    });
    doc.addEventListener('click', function (ev) {
      if (menuAberto() && topo && !topo.contains(ev.target)) { menu(false, false); }
    });
    /* Pelo teclado: se o foco sair do topo, o menu fecha, para não cobrir o conteúdo que recebeu o foco */
    doc.addEventListener('focusin', function (ev) {
      if (menuAberto() && topo && !topo.contains(ev.target)) { menu(false, false); }
    });
    if (window.matchMedia) {
      var largo = window.matchMedia('(min-width: 1200px)');
      var aoMudar = function (m) { if (m.matches && menuAberto()) { menu(false, false); } };
      if (largo.addEventListener) { largo.addEventListener('change', aoMudar); }
      else if (largo.addListener) { largo.addListener(aoMudar); }
    }
  }

  /* 3. Marca no menu a seção que está na tela */
  var linksMenu = todos('.nav__lista a[href^="#"]');
  if (linksMenu.length && temObservador) {
    var linkPorId = {};
    linksMenu.forEach(function (a) { linkPorId[a.getAttribute('href').slice(1)] = a; });
    var espia = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) { return; }
        linksMenu.forEach(function (a) { a.removeAttribute('aria-current'); });
        var ativo = linkPorId[en.target.id];
        if (ativo) { ativo.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    todos('main > section').forEach(function (secao) { espia.observe(secao); });
  }

  /* 4. Formulário que monta a mensagem do WhatsApp */
  var form = um('#form-agendar');
  if (form) {
    var previa = um('#previa-msg', form);
    var campoTexto = um('#f-text', form);
    var avisoSabado = um('#aviso-sabado', form);
    var avisoUrgencia = um('#aviso-urgencia', form);
    var periodos = todos('input[name="periodo"]', form);

    var marcado = function (nome) { return um('input[name="' + nome + '"]:checked', form); };
    var limpa = function (valor, max) { return String(valor || '').replace(/\s+/g, ' ').trim().slice(0, max); };

    var ajusta = function () {
      var dia = marcado('dia');
      var trat = marcado('tratamento');
      var sabado = !!dia && dia.value === 'Sábado';
      periodos.forEach(function (p) {
        var bloqueia = sabado && p.hasAttribute('data-fora-sabado');
        if (bloqueia && p.checked) { p.checked = false; }
        p.disabled = bloqueia;
      });
      if (avisoSabado) { avisoSabado.hidden = !sabado; }
      if (avisoUrgencia) { avisoUrgencia.hidden = !(trat && trat.value === 'Dor ou urgência'); }
    };

    var montaMensagem = function () {
      var partes = [];
      var nome = limpa(form.elements.nome.value, 60);
      var plano = limpa(form.elements.plano.value, 40);
      var trat = marcado('tratamento');
      var dia = marcado('dia');
      var periodo = marcado('periodo');

      partes.push(nome ? 'Olá! Meu nome é ' + nome + '.' : 'Olá!');
      partes.push((trat ? trat.getAttribute('data-frase') : 'Quero agendar uma avaliação') + ' na ' + CLINICA + '.');
      if (dia && periodo) {
        partes.push('Tenho preferência ' + dia.getAttribute('data-frase') + ', ' + periodo.getAttribute('data-frase') + '.');
      } else if (dia) {
        partes.push('Tenho preferência ' + dia.getAttribute('data-frase') + '.');
      } else if (periodo) {
        partes.push('Tenho preferência ' + periodo.getAttribute('data-so') + '.');
      }
      if (plano) { partes.push('Meu convênio é ' + plano + '.'); }
      if (form.elements.primeira.checked) { partes.push('É a minha primeira vez na clínica.'); }
      return partes.join(' ');
    };

    var atualiza = function () {
      ajusta();
      var msg = montaMensagem();
      if (previa && previa.textContent !== msg) { previa.textContent = msg; }
      if (campoTexto) { campoTexto.value = msg; }
      return msg;
    };

    form.addEventListener('input', atualiza);
    form.addEventListener('change', atualiza);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var url = linkZap(atualiza() || MSG_PADRAO);
      form.setAttribute('data-ultimo-link', url);
      /* Nada é enviado por este site: só abrimos o WhatsApp com o texto pronto para a pessoa confirmar. */
      try { window.open(url, '_blank', 'noopener'); } catch (erro) { window.location.href = url; }
    });
    atualiza();
  }

  /* 5. Galeria: foto ampliada em <dialog> */
  var quadro = um('#ampliar');
  var fotos = todos('[data-ampliar]');
  if (quadro && fotos.length && typeof quadro.showModal === 'function') {
    var fotoGrande = um('img', quadro);
    var legenda = um('figcaption', quadro);
    var atual = 0;
    var origem = null;

    var mostra = function (indice) {
      atual = (indice + fotos.length) % fotos.length;
      var link = fotos[atual];
      var mini = um('img', link);
      fotoGrande.src = link.getAttribute('href');
      fotoGrande.alt = mini ? mini.alt : '';
      legenda.textContent = link.getAttribute('data-legenda') + ' (' + (atual + 1) + ' de ' + fotos.length + ')';
    };

    fotos.forEach(function (link, indice) {
      link.addEventListener('click', function (ev) {
        ev.preventDefault();
        origem = link;
        mostra(indice);
        quadro.showModal();
      });
    });
    quadro.addEventListener('click', function (ev) {
      var passo = ev.target.closest('[data-passo]');
      if (passo) { mostra(atual + Number(passo.getAttribute('data-passo'))); return; }
      if (ev.target.closest('[data-fechar]') || !ev.target.closest('img, figcaption')) { quadro.close(); }
    });
    quadro.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowLeft') { mostra(atual - 1); }
      if (ev.key === 'ArrowRight') { mostra(atual + 1); }
    });
    quadro.addEventListener('close', function () {
      if (origem) { origem.focus(); origem = null; }
    });
  }

  /* 6. Botão flutuante do celular: some quando já existe um botão de agendar na tela */
  var flutuante = um('.flutuante');
  if (flutuante && !temObservador) { flutuante.classList.remove('oculto'); }
  if (flutuante && temObservador) {
    var naTela = [];
    var vigia = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        var i = naTela.indexOf(en.target);
        if (en.isIntersecting && i === -1) { naTela.push(en.target); }
        if (!en.isIntersecting && i !== -1) { naTela.splice(i, 1); }
      });
      flutuante.classList.toggle('oculto', naTela.length > 0);
    });
    [um('.hero__acoes .btn--primario'), um('#agendar'), um('.rodape__chamada')].forEach(function (alvo) {
      if (alvo) { vigia.observe(alvo); }
    });
  }

  /* 7. Dúvidas: uma resposta aberta por vez, também em navegadores sem <details name> */
  var duvidas = todos('.faq details');
  if (duvidas.length && !('name' in doc.createElement('details'))) {
    duvidas.forEach(function (item) {
      item.addEventListener('toggle', function () {
        if (!item.open) { return; }
        duvidas.forEach(function (outro) { if (outro !== item) { outro.open = false; } });
      });
    });
  }

  /* 8. Entrada suave dos blocos, só para quem não pediu menos movimento */
  var blocos = todos('[data-revelar]');
  if (blocos.length && temObservador && !poucoMovimento) {
    raiz.classList.add('anima');
    var revela = new IntersectionObserver(function (entradas) {
      var ordem = 0;
      entradas.forEach(function (en) {
        var el = en.target;
        var ficouParaTras = en.boundingClientRect.bottom < 0;
        if (!en.isIntersecting && !ficouParaTras) { return; }
        revela.unobserve(el);
        if (en.isIntersecting) {
          el.style.transitionDelay = (Math.min(ordem, 4) * 80) + 'ms';
          ordem += 1;
        }
        el.classList.add('visto');
        window.setTimeout(function () {
          el.style.transitionDelay = '';
          el.removeAttribute('data-revelar');
        }, 1400);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    blocos.forEach(function (el) { revela.observe(el); });
  }
})();
