/* Clínica Meridiana · site demonstrativo (Kromus Marketing)
   JS vanilla, sem dependências. Todo o conteúdo funciona sem este arquivo:
   aqui ficam apenas as melhorias de interação. */
(function () {
  'use strict';

  var d = document;
  var raiz = d.documentElement;
  var WHATSAPP = 'https://wa.me/5513900000000';

  function $(sel, ctx) { return (ctx || d).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || d).querySelectorAll(sel)); }
  function criar(tag, classe, texto) {
    var el = d.createElement(tag);
    if (classe) el.className = classe;
    if (texto != null) el.textContent = texto;
    return el;
  }

  /* ---------- Topo e menu ---------- */

  var topo = $('#topo');
  var menuBtn = $('.menu-btn');
  var nav = $('#menu');

  function menuAberto() { return topo.classList.contains('menu-aberto'); }

  function alternarMenu(abrir, devolverFoco) {
    topo.classList.toggle('menu-aberto', abrir);
    menuBtn.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    if (!abrir && devolverFoco) menuBtn.focus();
  }

  if (topo && menuBtn && nav) {
    menuBtn.addEventListener('click', function () { alternarMenu(!menuAberto(), false); });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) alternarMenu(false, false);
    });

    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuAberto()) alternarMenu(false, true);
    });

    d.addEventListener('click', function (e) {
      // e.target === topo: toque no véu que cobre a página (pseudo-elemento do topo)
      if (menuAberto() && (e.target === topo || !topo.contains(e.target))) alternarMenu(false, false);
    });

    if (window.matchMedia) {
      var mqLargo = window.matchMedia('(min-width: 1120px)');
      var aoMudar = function (e) { if (e.matches) alternarMenu(false, false); };
      if (mqLargo.addEventListener) mqLargo.addEventListener('change', aoMudar);
    }

    var marcarRolagem = function () {
      topo.classList.toggle('topo--rolou', window.scrollY > 24);
    };
    marcarRolagem();
    window.addEventListener('scroll', marcarRolagem, { passive: true });
  }

  /* ---------- Especialidades (abas) ---------- */

  var abas = $('[data-abas]');
  var ativarAba = null;

  if (abas) {
    var lista = $('[role="tablist"]', abas);
    var tabs = $$('[role="tab"]', abas);
    var paineis = tabs.map(function (t) { return d.getElementById(t.getAttribute('aria-controls')); });

    ativarAba = function (i, focar, animar) {
      tabs.forEach(function (t, j) {
        var ativa = j === i;
        t.setAttribute('aria-selected', ativa ? 'true' : 'false');
        t.tabIndex = ativa ? 0 : -1;
        paineis[j].hidden = !ativa;
        paineis[j].classList.toggle('entrando', ativa && !!animar);
      });
      if (focar) tabs[i].focus();
    };

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { ativarAba(i, false, true); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = (i + 1) % tabs.length;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = tabs.length - 1;
        if (n !== null) {
          e.preventDefault();
          ativarAba(n, true, true);
        }
      });
    });

    if (window.matchMedia) {
      var mqVertical = window.matchMedia('(min-width: 980px)');
      var orientar = function () {
        lista.setAttribute('aria-orientation', mqVertical.matches ? 'vertical' : 'horizontal');
      };
      orientar();
      if (mqVertical.addEventListener) mqVertical.addEventListener('change', orientar);
    }

    ativarAba(0, false, false);

    var abrirPorHash = function (hash) {
      for (var i = 0; i < paineis.length; i++) {
        if ('#' + paineis[i].id === hash) {
          ativarAba(i, false, false);
          return true;
        }
      }
      return false;
    };

    d.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#esp-"]');
      if (!a) return;
      if (abrirPorHash(a.getAttribute('href'))) {
        e.preventDefault();
        $('#especialidades').scrollIntoView();
      }
    });

    if (location.hash.indexOf('#esp-') === 0 && abrirPorHash(location.hash)) {
      $('#especialidades').scrollIntoView();
    }
  }

  /* ---------- Agendamento em etapas ---------- */

  var form = $('#form-agendar');
  var escolherEspecialidade = null;

  if (form) {
    var SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
    var SEMANA_CURTA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    var HORARIOS = {
      semana: [
        ['Manhã', ['7h30', '9h00', '10h30']],
        ['Tarde', ['13h30', '15h00', '16h30']],
        ['Noite', ['18h00', '19h00']]
      ],
      sabado: [
        ['Manhã', ['8h30', '10h00', '11h30']]
      ]
    };
    var OUTRA_DATA = 'outra data, a combinar';

    var caixaDias = $('[data-dias]', form);
    var caixaHoras = $('[data-horas]', form);
    var resumo = $('[data-resumo]', form);
    var passoEsp = $('#passo-esp');
    var passoDia = $('#passo-dia');
    var passoHora = $('#passo-hora');

    var chip = function (nome, valor, conteudo, extra) {
      var label = criar('label', 'chip');
      var input = criar('input');
      input.type = 'radio';
      input.name = nome;
      input.value = valor;
      if (extra) Object.keys(extra).forEach(function (k) { input.setAttribute(k, extra[k]); });
      var span = criar('span');
      if (typeof conteudo === 'string') span.textContent = conteudo;
      else conteudo.forEach(function (no) { span.appendChild(no); });
      label.appendChild(input);
      label.appendChild(span);
      return label;
    };

    /* Próximos sete dias de atendimento, a partir de amanhã (domingo fechado). */
    var montarDias = function () {
      caixaDias.textContent = '';
      var agora = new Date();
      var dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
      var feitos = 0;
      while (feitos < 7) {
        dia.setDate(dia.getDate() + 1);
        var semana = dia.getDay();
        if (semana === 0) continue;
        var extenso = SEMANA[semana] + ', ' + dia.getDate() + ' de ' + MESES[dia.getMonth()];
        caixaDias.appendChild(chip('dia', extenso, [
          criar('span', 'dia__sem', SEMANA_CURTA[semana]),
          criar('span', 'dia__num', String(dia.getDate())),
          criar('span', 'dia__mes', MESES_CURTOS[dia.getMonth()])
        ], { 'aria-label': extenso, 'data-sabado': semana === 6 ? '1' : '0' }));
        feitos++;
      }
      caixaDias.appendChild(chip('dia', OUTRA_DATA, [criar('span', 'dia__outra', 'Outra data')], { 'data-sabado': '0' }));
    };

    var montarHoras = function (sabado) {
      var atual = valor('horario');
      caixaHoras.textContent = '';
      (sabado ? HORARIOS.sabado : HORARIOS.semana).forEach(function (grupo) {
        var bloco = criar('div', 'horas__grupo');
        bloco.appendChild(criar('p', 'horas__rotulo', grupo[0]));
        var linha = criar('div', 'chips');
        grupo[1].forEach(function (h) {
          var c = chip('horario', h, h);
          if (h === atual) $('input', c).checked = true;
          linha.appendChild(c);
        });
        bloco.appendChild(linha);
        caixaHoras.appendChild(bloco);
      });
      if (sabado) caixaHoras.appendChild(criar('p', 'horas__nota', 'Aos sábados, o atendimento vai das 8h às 13h.'));
      caixaHoras.setAttribute('data-modo', sabado ? 'sabado' : 'semana');
    };

    var valor = function (nome) {
      var marcado = $('input[name="' + nome + '"]:checked', form);
      return marcado ? marcado.value : '';
    };

    var frase = function (esp, dia, hora) {
      var partes = [];
      if (esp) partes.push(esp);
      if (dia) partes.push(dia === OUTRA_DATA ? 'em outra data, a combinar' : dia);
      var texto = partes.join(', ');
      if (hora) texto += (texto ? ', ' : '') + 'às ' + hora;
      return texto;
    };

    var faltas = function (esp, dia, hora) {
      var lista = [];
      if (!esp) lista.push('a especialidade');
      if (!dia) lista.push('o dia');
      if (!hora) lista.push('o horário');
      if (lista.length < 2) return lista.join('');
      return lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1];
    };

    var atualizar = function () {
      var esp = valor('especialidade');
      var dia = valor('dia');
      var hora = valor('horario');
      passoEsp.classList.toggle('feito', !!esp);
      passoDia.classList.toggle('feito', !!dia);
      passoHora.classList.toggle('feito', !!hora);
      if (esp) passoEsp.classList.remove('falta');
      if (dia) passoDia.classList.remove('falta');
      if (hora) passoHora.classList.remove('falta');
      resumo.classList.remove('falta');
      if (!esp && !dia && !hora) {
        resumo.textContent = 'Selecione a especialidade, o dia e o horário para montar o seu pedido.';
      } else if (esp && dia && hora) {
        resumo.textContent = 'Seu pedido: ' + frase(esp, dia, hora) + '.';
      } else {
        resumo.textContent = 'Seu pedido: ' + frase(esp, dia, hora) + '. Falta escolher ' + faltas(esp, dia, hora) + '.';
      }
    };

    montarDias();
    montarHoras(false);
    atualizar();

    form.addEventListener('change', function (e) {
      var alvo = e.target;
      if (alvo && alvo.name === 'dia') {
        var sabado = alvo.getAttribute('data-sabado') === '1';
        if ((caixaHoras.getAttribute('data-modo') === 'sabado') !== sabado) montarHoras(sabado);
      }
      atualizar();
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var esp = valor('especialidade');
      var dia = valor('dia');
      var hora = valor('horario');

      if (!esp || !dia || !hora) {
        passoEsp.classList.toggle('falta', !esp);
        passoDia.classList.toggle('falta', !dia);
        passoHora.classList.toggle('falta', !hora);
        resumo.classList.add('falta');
        resumo.textContent = 'Antes de enviar, escolha ' + faltas(esp, dia, hora) + '.';
        var primeiro = !esp ? passoEsp : (!dia ? passoDia : passoHora);
        var campo = $('input', primeiro);
        if (campo) campo.focus();
        return;
      }

      var mensagem = [
        esp === 'Exames'
          ? 'Olá! Gostaria de agendar exames na Clínica Meridiana.'
          : 'Olá! Gostaria de agendar uma consulta na Clínica Meridiana.',
        '',
        'Especialidade: ' + esp,
        'Dia: ' + dia,
        'Horário de preferência: ' + hora,
        '',
        'Aguardo a confirmação.'
      ].join('\n');

      var url = WHATSAPP + '?text=' + encodeURIComponent(mensagem);
      form.setAttribute('data-ultimo-link', url);
      try {
        window.open(url, '_blank', 'noopener');
      } catch (erro) {
        location.href = url;
      }
    });

    escolherEspecialidade = function (nome) {
      var alvo = $$('input[name="especialidade"]', form).filter(function (i) { return i.value === nome; })[0];
      if (alvo) {
        alvo.checked = true;
        atualizar();
      }
    };
  }

  /* Botões "Agendar em X" já levam a especialidade escolhida. */
  d.addEventListener('click', function (e) {
    var gatilho = e.target.closest('[data-agendar]');
    if (gatilho && escolherEspecialidade) escolherEspecialidade(gatilho.getAttribute('data-agendar'));
  });

  /* ---------- Janelas (dialog) ---------- */

  var suportaDialog = typeof HTMLDialogElement === 'function' && typeof HTMLDialogElement.prototype.showModal === 'function';

  function fecharNoFundo(dialogo) {
    dialogo.addEventListener('click', function (e) {
      if (e.target === dialogo) dialogo.close();
    });
  }

  /* Galeria da estrutura */
  var lightbox = $('#lightbox');
  var miniaturas = $$('a[data-galeria]');

  if (lightbox && miniaturas.length && suportaDialog) {
    var foto = $('img', lightbox);
    var legenda = $('.lightbox__legenda', lightbox);
    var conta = $('.lightbox__conta', lightbox);
    var indice = 0;

    var mostrar = function (i) {
      indice = (i + miniaturas.length) % miniaturas.length;
      var link = miniaturas[indice];
      var mini = $('img', link);
      foto.src = link.getAttribute('href');
      foto.alt = mini ? mini.alt : '';
      legenda.textContent = link.getAttribute('data-legenda') || '';
      conta.textContent = (indice + 1) + ' de ' + miniaturas.length;
    };

    miniaturas.forEach(function (link, i) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        mostrar(i);
        lightbox.showModal();
      });
    });

    $('[data-ant]', lightbox).addEventListener('click', function () { mostrar(indice - 1); });
    $('[data-prox]', lightbox).addEventListener('click', function () { mostrar(indice + 1); });
    $('[data-fechar]', lightbox).addEventListener('click', function () { lightbox.close(); });

    lightbox.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') mostrar(indice - 1);
      else if (e.key === 'ArrowRight') mostrar(indice + 1);
    });

    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.tagName === 'FIGURE') lightbox.close();
    });
  }

  /* Artigos de saúde */
  if (suportaDialog) {
    $$('a[data-artigo]').forEach(function (link) {
      var artigo = d.getElementById(link.getAttribute('data-artigo'));
      if (!artigo) return;
      link.addEventListener('click', function (e) {
        e.preventDefault();
        artigo.showModal();
        artigo.scrollTop = 0;
      });
    });

    $$('dialog.artigo').forEach(function (artigo) {
      fecharNoFundo(artigo);
      $$('[data-fechar]', artigo).forEach(function (botao) {
        botao.addEventListener('click', function (e) {
          var seguir = botao.hasAttribute('data-agendar');
          if (!seguir) e.preventDefault();
          artigo.close();
        });
      });
    });

    if (location.hash.indexOf('#artigo-') === 0) {
      var inicial = d.getElementById(location.hash.slice(1));
      if (inicial && inicial.showModal) inicial.showModal();
    }
  }

  /* ---------- Seção atual no menu ---------- */

  if ('IntersectionObserver' in window && nav) {
    var links = {};
    $$('a[href^="#"]', nav).forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var secoes = Object.keys(links).map(function (id) { return d.getElementById(id); }).filter(Boolean);

    var espiao = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        var link = links[entrada.target.id];
        if (!link) return;
        if (entrada.isIntersecting) {
          Object.keys(links).forEach(function (id) { links[id].removeAttribute('aria-current'); });
          link.setAttribute('aria-current', 'true');
        } else if (link.getAttribute('aria-current')) {
          link.removeAttribute('aria-current');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    secoes.forEach(function (s) { espiao.observe(s); });
  }

  /* ---------- Entrada suave ao rolar (melhoria progressiva) ----------
     O conteúdo é visível por padrão. A animação só é ligada quando o
     navegador aceita movimento e tem IntersectionObserver; o que já está
     na tela ao carregar nunca é escondido. */

  try {
    var aceitaMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    if (aceitaMovimento && 'IntersectionObserver' in window) {
      var itens = $$('[data-revelar]');
      var limite = window.innerHeight * 0.95;
      var pendentes = itens.filter(function (el) {
        if (el.getBoundingClientRect().top < limite) {
          el.classList.add('visto');
          return false;
        }
        return true;
      });

      if (pendentes.length) {
        var revelador = new IntersectionObserver(function (entradas) {
          entradas.forEach(function (entrada) {
            if (entrada.isIntersecting) {
              entrada.target.classList.add('visto');
              revelador.unobserve(entrada.target);
            }
          });
        }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });

        pendentes.forEach(function (el) { revelador.observe(el); });
        raiz.classList.add('anima');
      }
    }
  } catch (erro) {
    raiz.classList.remove('anima');
  }
})();
