/* Seixas Noronha Advogados
   Comportamento do site em JavaScript puro, sem dependências.
   Site demonstrativo criado pela Kromus Marketing. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  var hasIO = 'IntersectionObserver' in window;

  // Avisa o script do <head> de que este arquivo carregou. Se ele demorar demais, o <head>
  // volta a página para o modo sem JavaScript; aqui a classe "js" é reafirmada.
  window.SN_READY = true;
  root.classList.remove('no-js');
  root.classList.add('js');

  /* Cabeçalho ----------------------------------------------------------- */

  var header = $('[data-header]');

  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 40);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Menu em telas menores ----------------------------------------------- */

  var toggle = $('[data-menu-toggle]');
  var menu = $('[data-menu]');
  var menuLabel = $('[data-menu-label]');
  var outside = $$('main, .site-footer, .demo-strip');

  function menuIsOpen() { return root.classList.contains('menu-open'); }

  function setMenu(open, returnFocus) {
    if (!toggle || !menu) return;
    if (open && header) {
      root.style.setProperty('--menu-top', Math.max(0, Math.round(header.getBoundingClientRect().bottom)) + 'px');
    }
    root.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (menuLabel) menuLabel.textContent = open ? 'Fechar' : 'Menu';
    outside.forEach(function (el) { el.inert = open; });
    if (!open && returnFocus) toggle.focus();
  }

  if (toggle && menu) {
    toggle.addEventListener('click', function () { setMenu(!menuIsOpen()); });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a') && menuIsOpen()) setMenu(false);
    });

    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuIsOpen()) setMenu(false, true);
    });

    var wide = window.matchMedia('(min-width: 1041px)');
    var onWide = function (e) { if (e.matches && menuIsOpen()) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide);
    else if (wide.addListener) wide.addListener(onWide);
  }

  /* Indicação da seção atual no menu --------------------------------------
     A seção atual é a última cujo início já passou de uma linha de leitura no
     meio da tela. As fotos entre duas seções contam como parte da anterior. */

  var navLinks = $$('[data-nav]');
  var navSections = $$('main section[id]');
  var currentId = null;
  var currentFrame = 0;

  function setCurrent(id) {
    if (id === currentId) return;
    currentId = id;
    navLinks.forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  function readCurrent() {
    currentFrame = 0;
    var headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    // O limite em pixels mantém a linha perto do cabeçalho em janelas muito altas.
    var line = Math.min(window.innerHeight * 0.5, headerBottom + 420);
    var id = '';
    navSections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= line) id = section.id;
    });
    setCurrent(id);
  }

  function queueCurrent() {
    if (!currentFrame) currentFrame = window.requestAnimationFrame(readCurrent);
  }

  if (navLinks.length && navSections.length) {
    window.addEventListener('scroll', queueCurrent, { passive: true });
    window.addEventListener('resize', queueCurrent);
    window.addEventListener('load', queueCurrent);
    // A altura do conteúdo muda sem rolagem quando uma área ou uma pergunta abre.
    if ('ResizeObserver' in window && $('main')) new ResizeObserver(queueCurrent).observe($('main'));
    readCurrent();
  }

  /* Entrada suave dos blocos (só quando o <head> ativou a classe "motion") */

  if (hasIO && root.classList.contains('motion')) {
    $$('.partners-grid, .steps, .posts-grid').forEach(function (group) {
      $$('[data-reveal]', group).forEach(function (el, i) {
        el.style.setProperty('--delay', (i * 0.08).toFixed(2) + 's');
      });
    });

    // Fotos reveladas por recorte: enquanto o <picture> está recortado, o carregamento "lazy" do
    // navegador não enxerga a imagem, e ela só começaria a baixar depois de a animação terminar.
    // Por isso a foto é pedida um pouco antes de chegar à tela e a revelação espera a imagem pronta.
    var loadNow = function (img) {
      if (img && img.loading === 'lazy') img.loading = 'eager';
    };

    var showBlock = function (el) {
      var img = el.getAttribute('data-reveal') === 'image' ? $('img', el) : null;
      var done = false;
      var show = function () {
        if (done) return;
        done = true;
        el.classList.add('is-in');
      };
      if (!img) { show(); return; }
      var ready = function () {
        if (typeof img.decode === 'function') img.decode().then(show, show);
        else show();
      };
      loadNow(img);
      if (img.complete) ready();
      else {
        img.addEventListener('load', ready);
        img.addEventListener('error', show);
      }
      // Limite de espera: em conexão lenta a moldura abre mesmo sem a foto pronta.
      window.setTimeout(show, 1600);
    };

    var reveal = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        reveal.unobserve(entry.target);
        showBlock(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });

    var nearPhotos = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        nearPhotos.unobserve(entry.target);
        loadNow($('img', entry.target));
      });
    }, { rootMargin: '1200px 0px' });

    $$('[data-reveal]').forEach(function (el) {
      reveal.observe(el);
      if (el.getAttribute('data-reveal') === 'image') nearPhotos.observe(el);
    });
  }

  /* Áreas de atuação: índice em acordeão ----------------------------------
     Cada título vira um botão que abre o painel da área. Em telas largas, a
     foto fica em um palco fixo ao lado e acompanha a área aberta (ou a área
     sob o cursor). Sem JavaScript, todos os painéis ficam abertos. */

  var areasList = $('[data-areas-list]');
  var areasStage = $('[data-areas-stage]');

  if (areasList) {
    var areas = $$('[data-area]', areasList);
    var areaImgs = areasStage ? $$('[data-area-img]', areasStage) : [];
    var areaCaption = areasStage ? $('[data-area-caption]', areasStage) : null;
    var areaIndex = areasStage ? $('[data-area-index]', areasStage) : null;
    var lastOpen = $('.area.is-open', areasList) || areas[0];
    var shown = lastOpen;
    var holdFrame = 0;

    // Troca a foto do palco.
    var showArea = function (el) {
      if (!el || el === shown) return;
      shown = el;
      var key = el.getAttribute('data-area');
      areaImgs.forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-area-img') === key); });
      if (areaCaption) areaCaption.textContent = el.getAttribute('data-area-name');
      if (areaIndex) areaIndex.textContent = String(areas.indexOf(el) + 1);
    };

    // Em telas menores a foto fica dentro do painel: carrega antes de o painel abrir.
    var loadPhoto = function (el) {
      var photo = $('.area-photo', el);
      var img = photo && $('img', photo);
      if (img && img.loading === 'lazy' && window.getComputedStyle(photo).display !== 'none') img.loading = 'eager';
    };

    // Mantém o título clicado no mesmo ponto da tela enquanto um painel acima dele fecha.
    var hold = function (el) {
      var top = function () { return el.getBoundingClientRect().top + window.pageYOffset; };
      var last = top();
      var start = 0;
      var release = function () {
        root.style.scrollBehavior = '';
        root.style.overflowAnchor = '';
        doc.body.style.overflowAnchor = '';
      };
      window.cancelAnimationFrame(holdFrame);
      root.style.scrollBehavior = 'auto';
      root.style.overflowAnchor = 'none';
      doc.body.style.overflowAnchor = 'none';
      var tick = function (now) {
        if (!start) start = now;
        var current = top();
        if (current !== last) window.scrollBy(0, current - last);
        last = current;
        if (now - start < 900) holdFrame = window.requestAnimationFrame(tick);
        else release();
      };
      holdFrame = window.requestAnimationFrame(tick);
    };

    var setOpen = function (el, open) {
      el.classList.toggle('is-open', open);
      var button = $('.area-toggle', el);
      if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    var toggleArea = function (el) {
      if (el.classList.contains('is-open')) {
        setOpen(el, false);
        return;
      }
      var current = $('.area.is-open', areasList);
      if (current && areas.indexOf(current) < areas.indexOf(el)) hold(el);
      if (current) setOpen(current, false);
      loadPhoto(el);
      setOpen(el, true);
      lastOpen = el;
      showArea(el);
    };

    areas.forEach(function (el) {
      var title = $('.area-title', el);
      var panel = $('.area-panel', el);
      if (!title || !panel) return;

      var button = doc.createElement('button');
      button.type = 'button';
      button.className = 'area-toggle';
      button.id = panel.id + '-titulo';
      button.setAttribute('aria-expanded', el.classList.contains('is-open') ? 'true' : 'false');
      button.setAttribute('aria-controls', panel.id);

      var text = doc.createElement('span');
      text.className = 'area-toggle-text';
      text.textContent = title.textContent;
      var icon = doc.createElement('span');
      icon.className = 'area-icon';
      icon.setAttribute('aria-hidden', 'true');

      button.appendChild(text);
      button.appendChild(icon);
      title.textContent = '';
      title.appendChild(button);
      title.classList.add('has-toggle');

      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', button.id);

      button.addEventListener('click', function () { toggleArea(el); });
      el.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse') showArea(el);
      });
    });

    areasList.addEventListener('pointerleave', function () { showArea(lastOpen); });
    areasList.addEventListener('focusin', function (e) {
      var item = e.target.closest ? e.target.closest('[data-area]') : null;
      if (item) showArea(item);
    });
    areasList.addEventListener('focusout', function (e) {
      if (!e.relatedTarget || !areasList.contains(e.relatedTarget)) showArea(lastOpen);
    });

    if (hasIO) {
      var nearAreas = new IntersectionObserver(function (entries) {
        if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
        areas.forEach(loadPhoto);
        nearAreas.disconnect();
      }, { rootMargin: '600px 0px' });
      nearAreas.observe(areasList);
    } else {
      areas.forEach(loadPhoto);
    }
  }

  // "Falar sobre esta área" já deixa a área escolhida no formulário.
  var areaField = $('[data-area-field]');
  $$('[data-area-select]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (!areaField) return;
      var wanted = link.getAttribute('data-area-select');
      $$('option', areaField).forEach(function (opt) {
        if (opt.value === wanted || opt.textContent === wanted) areaField.value = opt.value;
      });
    });
  });

  /* Publicações: leitura em painel lateral -------------------------------- */

  function openReader(dialog) {
    if (!dialog || typeof dialog.showModal !== 'function' || dialog.open) return false;
    dialog.showModal();
    dialog.scrollTop = 0;
    return true;
  }

  $$('[data-dialog-open]').forEach(function (opener) {
    var dialog = doc.getElementById(opener.getAttribute('data-dialog-open'));
    if (!dialog || typeof dialog.showModal !== 'function') return;
    opener.setAttribute('aria-haspopup', 'dialog');
    opener.addEventListener('click', function (e) {
      e.preventDefault();
      openReader(dialog);
    });
  });

  $$('dialog.reader').forEach(function (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target.closest('[data-dialog-close]')) { dialog.close(); return; }
      if (e.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) dialog.close();
    });
  });

  if (/^#texto-/.test(window.location.hash)) {
    var linked = doc.getElementById(window.location.hash.slice(1));
    if (linked && linked.tagName === 'DIALOG') openReader(linked);
  }

  /* Horário de atendimento: aberto ou fechado agora (horário de Brasília) -- */

  var openStatus = $('[data-open-status]');
  var openText = $('[data-open-text]');

  if (openStatus && openText && window.Intl && Intl.DateTimeFormat) {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Sao_Paulo',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
      }).formatToParts(new Date());
      var now = {};
      parts.forEach(function (p) { now[p.type] = p.value; });

      var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(now.weekday);
      var minutes = (parseInt(now.hour, 10) % 24) * 60 + parseInt(now.minute, 10);
      var weekday = day >= 1 && day <= 5;
      var isOpen = weekday && minutes >= 9 * 60 && minutes < 18 * 60;
      var message;

      if (isOpen) message = 'Aberto agora, até as 18h';
      else if (weekday && minutes < 9 * 60) message = 'Fechado agora, abre hoje às 9h';
      else if (day === 5 || day === 6) message = 'Fechado agora, abre segunda às 9h';
      else message = 'Fechado agora, abre amanhã às 9h';

      if (day >= 0 && !isNaN(minutes)) {
        openText.textContent = message;
        openStatus.classList.toggle('is-open', isOpen);
        openStatus.hidden = false;
      }
    } catch (err) { /* sem Intl com fuso horário, a linha simplesmente não aparece */ }
  }

  /* Formulário de contato (somente interface) ----------------------------- */

  var phone = $('[data-phone]');
  if (phone) {
    phone.addEventListener('input', function () {
      var d = phone.value.replace(/\D/g, '').slice(0, 11);
      var out = '';
      if (d.length > 0) out = '(' + d.slice(0, 2);
      if (d.length > 2) {
        out += ') ';
        if (d.length > 10) out += d.slice(2, 7) + '-' + d.slice(7);
        else if (d.length > 6) out += d.slice(2, 6) + '-' + d.slice(6);
        else out += d.slice(2);
      }
      phone.value = out;
    });
  }

  var form = $('[data-contact-form]');

  if (form) {
    var formStatus = $('[data-form-status]', form);
    var rules = [
      {
        el: $('#f-nome', form), err: $('#e-nome', form),
        test: function (el) { return el.value.trim().length >= 3 ? '' : 'Informe o seu nome completo.'; }
      },
      {
        el: $('#f-email', form), err: $('#e-email', form),
        test: function (el) {
          return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(el.value.trim()) ? '' : 'Informe um e-mail válido, como nome@exemplo.com.br.';
        }
      },
      {
        el: $('#f-msg', form), err: $('#e-msg', form),
        test: function (el) { return el.value.trim().length >= 10 ? '' : 'Conte, em pelo menos uma frase, como podemos ajudar.'; }
      },
      {
        el: $('#f-lgpd', form), err: $('#e-lgpd', form),
        test: function (el) { return el.checked ? '' : 'Marque a caixa para autorizar o retorno do contato.'; }
      }
    ].filter(function (rule) { return rule.el && rule.err; });

    var check = function (rule) {
      var message = rule.test(rule.el);
      if (message) {
        rule.el.setAttribute('aria-invalid', 'true');
        rule.err.textContent = message;
        rule.err.hidden = false;
      } else {
        rule.el.removeAttribute('aria-invalid');
        rule.err.textContent = '';
        rule.err.hidden = true;
      }
      return !message;
    };

    rules.forEach(function (rule) {
      var isCheck = rule.el.type === 'checkbox';
      rule.el.addEventListener(isCheck ? 'change' : 'input', function () {
        if (rule.el.getAttribute('aria-invalid') === 'true') check(rule);
        if (formStatus) formStatus.hidden = true;
      });
      if (!isCheck) {
        rule.el.addEventListener('blur', function () {
          if (rule.el.value.trim() !== '') check(rule);
        });
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      rules.forEach(function (rule) {
        if (!check(rule) && !firstInvalid) firstInvalid = rule.el;
      });
      if (firstInvalid) {
        if (formStatus) formStatus.hidden = true;
        firstInvalid.focus();
        return;
      }
      form.reset();
      if (formStatus) {
        formStatus.innerHTML = '<strong>Preenchimento conferido.</strong> Este é um site demonstrativo: a mensagem não foi enviada nem armazenada.';
        formStatus.hidden = false;
        formStatus.focus();
      }
    });
  }
})();
