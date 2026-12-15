/* Alvor Odontologia Estética · site demonstrativo criado pela Kromus Marketing
   JavaScript leve, sem dependências. O conteúdo funciona inteiro sem este arquivo. */
(function () {
  'use strict';

  var doc = document;
  var raiz = doc.documentElement;
  var poucoMovimento = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* 1. Cabeçalho: ganha fundo assim que a página rola */
  var topo = doc.querySelector('[data-topo]');
  if (topo) {
    var estado = null;
    var atualizarTopo = function () {
      var solido = (window.pageYOffset || raiz.scrollTop || 0) > 40;
      if (solido !== estado) {
        topo.classList.toggle('is-solido', solido);
        estado = solido;
      }
    };
    atualizarTopo();
    window.addEventListener('scroll', atualizarTopo, { passive: true });
    window.addEventListener('load', atualizarTopo);
  }

  /* 2. Menu em tela cheia (telas menores) */
  var menu = doc.getElementById('menu');
  var botaoAbrir = doc.querySelector('[data-menu-abrir]');
  var botaoFechar = doc.querySelector('[data-menu-fechar]');

  if (menu && botaoAbrir && botaoFechar) {
    var espera = null;

    var abrirMenu = function () {
      window.clearTimeout(espera);
      menu.hidden = false;
      void menu.offsetWidth;
      menu.classList.add('is-open');
      raiz.classList.add('menu-aberto');
      botaoAbrir.setAttribute('aria-expanded', 'true');
      botaoFechar.focus();
    };

    var fecharMenu = function (devolverFoco) {
      if (menu.hidden) { return; }
      menu.classList.remove('is-open');
      raiz.classList.remove('menu-aberto');
      botaoAbrir.setAttribute('aria-expanded', 'false');
      espera = window.setTimeout(function () { menu.hidden = true; }, poucoMovimento ? 0 : 360);
      if (devolverFoco) { botaoAbrir.focus(); }
    };

    botaoAbrir.addEventListener('click', abrirMenu);
    botaoFechar.addEventListener('click', function () { fecharMenu(true); });

    menu.addEventListener('click', function (evento) {
      var alvo = evento.target;
      if (alvo && alvo.closest && alvo.closest('a[href^="#"]')) { fecharMenu(false); }
    });

    doc.addEventListener('keydown', function (evento) {
      if (menu.hidden) { return; }
      if (evento.key === 'Escape') {
        fecharMenu(true);
        return;
      }
      if (evento.key !== 'Tab') { return; }
      var itens = menu.querySelectorAll('a[href], button:not([disabled])');
      if (!itens.length) { return; }
      var primeiro = itens[0];
      var ultimo = itens[itens.length - 1];
      if (evento.shiftKey && doc.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && doc.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    });

    if (window.matchMedia) {
      var telaLarga = window.matchMedia('(min-width: 1100px)');
      var aoMudarLargura = function (consulta) { if (consulta.matches) { fecharMenu(false); } };
      if (telaLarga.addEventListener) {
        telaLarga.addEventListener('change', aoMudarLargura);
      } else if (telaLarga.addListener) {
        telaLarga.addListener(aoMudarLargura);
      }
    }
  }

  /* 3. Entrada suave dos blocos. Só esconde algo quando há como mostrar de volta. */
  var blocos = doc.querySelectorAll('[data-rev]');
  if (blocos.length && !poucoMovimento && 'IntersectionObserver' in window) {
    var observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add('is-in');
          observador.unobserve(entrada.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    raiz.classList.add('rev-on');
    Array.prototype.forEach.call(blocos, function (bloco) { observador.observe(bloco); });

    /* Rede de segurança: se algo impedir o observador, tudo aparece. */
    window.addEventListener('load', function () {
      window.setTimeout(function () {
        Array.prototype.forEach.call(blocos, function (bloco) {
          var caixa = bloco.getBoundingClientRect();
          if (caixa.top < window.innerHeight && caixa.bottom > 0) { bloco.classList.add('is-in'); }
        });
      }, 1200);
    });
  }

  /* 4. Marca no menu a seção que está na tela */
  var elos = doc.querySelectorAll('.nav a[href^="#"]');
  if (elos.length && 'IntersectionObserver' in window) {
    var porId = {};
    Array.prototype.forEach.call(elos, function (elo) {
      porId[elo.getAttribute('href').slice(1)] = elo;
    });
    var vigia = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        var elo = porId[entrada.target.id];
        if (!elo) { return; }
        if (entrada.isIntersecting) {
          elo.setAttribute('aria-current', 'true');
        } else {
          elo.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    Object.keys(porId).forEach(function (id) {
      var secao = doc.getElementById(id);
      if (secao) { vigia.observe(secao); }
    });
  }

  /* 5. Agendamento: monta a mensagem que abre pronta no WhatsApp.
        Nada é enviado por este site: a pessoa revisa e envia no próprio aplicativo.
        O envio continua sendo o do próprio formulário (GET em nova aba), só com o texto ajustado. */
  var formulario = doc.getElementById('form-agendar');
  var campoTexto = doc.getElementById('f-texto');
  if (formulario && campoTexto) {
    formulario.addEventListener('submit', function () {
      var campoNome = doc.getElementById('f-nome');
      var campoInteresse = doc.getElementById('f-interesse');
      var nome = campoNome ? (campoNome.value || '').replace(/\s+/g, ' ').trim() : '';
      var interesse = campoInteresse ? campoInteresse.value : '';
      var opcoes = formulario.querySelectorAll('input[name="periodo"]');
      var periodo = formulario.querySelector('input[name="periodo"]:checked');
      var partes = ['Olá!'];
      if (nome) { partes.push('Meu nome é ' + nome + '.'); }
      partes.push('Gostaria de agendar uma avaliação na Alvor.');
      if (interesse) { partes.push('Interesse: ' + interesse + '.'); }
      if (periodo) { partes.push('Período de preferência: ' + periodo.value + '.'); }
      campoTexto.value = partes.join(' ');

      /* O período já está no texto: sai do envio para o endereço ficar limpo. */
      Array.prototype.forEach.call(opcoes, function (opcao) { opcao.disabled = true; });
      window.setTimeout(function () {
        Array.prototype.forEach.call(opcoes, function (opcao) { opcao.disabled = false; });
      }, 0);
    });
  }
})();
