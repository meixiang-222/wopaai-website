/* 首页 AI 工具榜交互：首屏复刻 + 页面内嵌榜单共用（数据来自 assets/board-data.js，与桌面端 2.20.0 同源） */
(function () {
  'use strict';
  var DATA = window.WOPAAI_BOARD;
  if (!DATA || !DATA.tools) return;

  var CATS = DATA.cats || [];
  var LABELS = {};
  var CAT_RANK = {};
  CATS.forEach(function (c, i) { LABELS[c.id] = c.label + ' ' + c.short; CAT_RANK[c.id] = i; });
  var CHIPS = CATS.filter(function (c) { return c.id === 'ai-agent'; }).concat(CATS.filter(function (c) { return c.id !== 'ai-agent'; }));

  var TOOLS = DATA.tools.map(function (a) {
    return {
      key: a[0], cat: a[1], name: a[2], desc: a[3], url: a[4],
      agent: a[5] === 'a', web: a[6] === 1, overseas: a[7] === 'o',
      agentId: a[8], icon: a[9]
    };
  });
  var BY_KEY = {};
  TOOLS.forEach(function (t) { BY_KEY[t.key] = t; });

  var RUNNING = { codex: 1, claude: 1, antigravity: 1, 'grok-build': 1, zcode: 1, 'minimax-code': 1 };
  var LIVE_STATE = {};
  var PIN_KEY = 'wopaaiReplicaPins';
  var PIN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
  var WEB_ICON = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 11.5 11.5 4.5"/><path d="M6 4.5h5.5V10"/></svg>';
  var ENERGY_SPARKS = '<i class="clientEnergySpark"></i><i class="clientEnergySpark"></i><i class="clientEnergySpark"></i><i class="clientEnergySpark"></i><i class="clientEnergySpark"></i>';
  var WEB_SPARKS = '<i class="clientWebSpark"></i><i class="clientWebSpark"></i><i class="clientWebSpark"></i><i class="clientWebSpark"></i>';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function readPins() {
    try {
      var list = JSON.parse(localStorage.getItem(PIN_KEY) || '[]');
      if (!Array.isArray(list)) return [];
      var out = [];
      list.forEach(function (k) { if (typeof k === 'string' && BY_KEY[k] && out.indexOf(k) < 0) out.push(k); });
      return out;
    } catch (e) { return []; }
  }
  function writePins(list) {
    try { localStorage.setItem(PIN_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function tokensOf(query) {
    var q = String(query || '').trim().toLowerCase();
    return q ? q.split(/\s+/) : [];
  }
  function matches(tool, tokens) {
    if (!tokens.length) return true;
    var kind = tool.web ? '网页版 网页' : '桌面版 桌面';
    var region = tool.overseas ? '国际' : '国内';
    var hay = (tool.name + ' ' + tool.desc + ' ' + tool.url + ' ' + (LABELS[tool.cat] || '') + ' ' + kind + ' ' + region).toLowerCase();
    for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
    return true;
  }
  function stateOf(tool) {
    if (!tool.agentId) return null;
    if (tool.agent) {
      if (LIVE_STATE[tool.agentId]) return LIVE_STATE[tool.agentId];
      return RUNNING[tool.agentId] ? 'running' : 'notInstalled';
    }
    return tool.web ? null : 'notInstalled';
  }
  function cardHtml(tool, pinned, eager) {
    var st = stateOf(tool);
    var attrs = ' type="button" class="aiToolCard" data-key="' + esc(tool.key) + '" data-name="' + esc(tool.name) + '" data-origin="' + (tool.agent ? 'agent' : 'tool') + '" data-url="' + esc(tool.url) + '"';
    if (tool.agent) attrs += ' data-agent="' + esc(tool.agentId) + '"';
    if (st) attrs += ' data-status="' + st + '"';
    if (pinned) attrs += ' data-pinned="true"';
    var tag = tool.web ? '<span class="aiToolTag" data-kind="web">网页版</span>' : '<span class="aiToolTag" data-kind="desktop">桌面版</span>';
    var reg = '<span class="clientTag" data-region="' + (tool.overseas ? 'overseas' : 'domestic') + '"' + (tool.overseas ? ' data-tip="需要开启AI加速器使用"' : '') + '>' + (tool.overseas ? '国际' : '国内') + '</span>';
    var ctl;
    if (st) {
      var running = st === 'running';
      var installed = st !== 'notInstalled';
      var label = installed ? (running ? '停止 ' + tool.name : '启动 ' + tool.name) : tool.name + ' 还没安装，点开卡片去下载';
      ctl = '<span class="clientSwitch" role="switch" aria-checked="' + (running ? 'true' : 'false') + '" aria-busy="false" aria-label="' + esc(label) + '" data-state="' + st + '" tabindex="' + (installed ? '0' : '-1') + '"><span class="clientEnergyFill"></span>' + ENERGY_SPARKS + '</span>';
    } else {
      ctl = '<span class="clientWebMark aiToolWebMark" role="button" tabindex="0" aria-label="打开 ' + esc(tool.name) + ' 网页">' + WEB_ICON + WEB_SPARKS + '</span>';
    }
    return '<button' + attrs + '>' +
      '<span class="aiToolIcon"><img src="' + esc(tool.icon) + '" alt="' + esc(tool.name) + '" draggable="false" decoding="async"' + (eager ? '' : ' loading="lazy"') + '></span>' +
      '<span class="aiToolMeta"><span class="aiToolNameRow"><strong class="aiToolName">' + esc(tool.name) + '</strong></span>' +
      '<span class="aiToolDescRow"><span class="aiToolDesc">' + esc(tool.desc) + '</span></span></span>' +
      '<span class="aiToolTags">' + tag + reg + '</span>' +
      '<span class="aiToolCtl">' + ctl + '</span>' +
      '<span class="aiToolPin" role="button" tabindex="0" aria-pressed="' + (pinned ? 'true' : 'false') + '" aria-label="' + (pinned ? '取消置顶 ' : '置顶 ') + esc(tool.name) + '">' + PIN_SVG + '</span>' +
      '</button>';
  }
  function chipsHtml() {
    return CHIPS.map(function (c) {
      var n = TOOLS.filter(function (t) { return t.cat === c.id; }).length;
      return '<button type="button" role="tab" class="aiToolChip" data-cat="' + esc(c.id) + '" aria-selected="false" tabindex="0">' + esc(c.short) + '<span class="aiToolChipCount">' + n + '</span></button>';
    }).join('');
  }
  function applyPinOrder(grid, pins) {
    var cards = [].slice.call(grid.children);
    var head = [], rest = [];
    cards.forEach(function (card, i) {
      if (card.classList && card.classList.contains('aiToolCard') && card.getAttribute('data-order') === null) card.setAttribute('data-order', String(i));
    });
    cards.sort(function (a, b) { return Number(a.getAttribute('data-order')) - Number(b.getAttribute('data-order')); });
    cards.forEach(function (card) {
      if (!card.classList || !card.classList.contains('aiToolCard')) return;
      var key = card.getAttribute('data-key');
      var on = typeof key === 'string' && pins.indexOf(key) > -1;
      var pin = card.querySelector('.aiToolPin');
      if (pin) {
        pin.classList.toggle('isPinned', on);
        pin.setAttribute('aria-pressed', on ? 'true' : 'false');
        pin.setAttribute('aria-label', (on ? '取消置顶 ' : '置顶 ') + (card.getAttribute('data-name') || ''));
      }
      if (on) card.setAttribute('data-pinned', 'true'); else card.removeAttribute('data-pinned');
      (on ? head : rest).push(card);
    });
    head.sort(function (a, b) { return pins.indexOf(a.getAttribute('data-key')) - pins.indexOf(b.getAttribute('data-key')); });
    var frag = document.createDocumentFragment();
    head.concat(rest).forEach(function (c) { frag.appendChild(c); });
    grid.appendChild(frag);
  }

  function mount(root) {
    var mode = root.getAttribute('data-board') || 'hero';
    var grid = root.querySelector('.aiToolGrid');
    if (!grid) return;
    var input = root.querySelector('.aiToolsSearchInput');
    var allBtn = root.querySelector('.aiToolsSearchAll');
    var allCount = root.querySelector('.aiToolsSearchAllCount');
    var chipsWrap = root.querySelector('.aiToolsChips');
    var rank = root.querySelector('.rankBoard');
    var empty = root.querySelector('.aiToolsEmpty');
    var scroller = mode === 'hero' ? document.getElementById('awScroll') : root.querySelector('.boardScroll');
    var state = { cat: root.getAttribute('data-cat') || (mode === 'hero' ? 'ai-agent' : 'all'), query: '' };

    if (input) {
      input.removeAttribute('readonly');
      input.removeAttribute('tabindex');
      input.readOnly = false;
    }
    if (allBtn) allBtn.removeAttribute('tabindex');

    var clearBtn = root.querySelector('.aiToolsSearchClear');
    if (!clearBtn && input && allBtn) {
      clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'aiToolsSearchClear';
      clearBtn.setAttribute('aria-label', '清空搜索');
      clearBtn.hidden = true;
      clearBtn.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 3 6 6M9 3l-6 6"/></svg>';
      allBtn.parentNode.insertBefore(clearBtn, allBtn);
    }
    if (!empty && mode === 'hero') {
      empty = document.createElement('div');
      empty.className = 'aiToolsEmpty';
      empty.setAttribute('role', 'status');
      empty.hidden = true;
      empty.innerHTML = '<span class="aiToolsEmptyIcon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4 4"/></svg></span><strong>没有找到相关工具</strong><p>换个关键词试试，或清除筛选查看全部 ' + TOOLS.length + ' 款工具。</p><button type="button" class="aiToolsEmptyBtn">查看全部工具</button>';
      grid.parentNode.insertBefore(empty, grid);
    }
    if (empty) {
      var emptyBtn = empty.querySelector('.aiToolsEmptyBtn');
      if (emptyBtn) emptyBtn.addEventListener('click', function () {
        state.query = ''; state.cat = 'all';
        if (input) { input.value = ''; input.focus(); }
        render();
      });
    }
    if (chipsWrap) chipsWrap.innerHTML = chipsHtml();

    function render(resetScroll) {
      var searched = TOOLS.filter(function (t) { return matches(t, tokensOf(state.query)); });
      var matched = state.cat === 'all' ? searched : searched.filter(function (t) { return t.cat === state.cat; });
      var ranked = matched.slice().sort(function (a, b) {
        var ra = CAT_RANK[a.cat] == null ? 99 : CAT_RANK[a.cat];
        var rb = CAT_RANK[b.cat] == null ? 99 : CAT_RANK[b.cat];
        return ra - rb;
      });
      var pins = readPins();
      if (allCount) allCount.textContent = String(searched.length);
      if (allBtn) allBtn.setAttribute('aria-pressed', state.cat === 'all' ? 'true' : 'false');
      if (chipsWrap) {
        var chipEls = chipsWrap.querySelectorAll('.aiToolChip');
        for (var i = 0; i < chipEls.length; i++) {
          var cid = chipEls[i].getAttribute('data-cat');
          chipEls[i].setAttribute('aria-selected', state.cat === cid ? 'true' : 'false');
          var cs = chipEls[i].querySelector('.aiToolChipCount');
          if (cs) {
            var n = 0;
            for (var k = 0; k < searched.length; k++) if (searched[k].cat === cid) n++;
            cs.textContent = String(n);
          }
        }
      }
      if (matched.length === 0) {
        grid.innerHTML = '';
        grid.hidden = true;
        if (empty) empty.hidden = false;
        if (rank) rank.hidden = true;
      } else {
        grid.hidden = false;
        if (empty) empty.hidden = true;
        var html = [];
        for (var j = 0; j < ranked.length; j++) html.push(cardHtml(ranked[j], pins.indexOf(ranked[j].key) > -1, mode === 'hero' && j < 8));
        grid.innerHTML = html.join('');
        applyPinOrder(grid, pins);
        if (rank) rank.hidden = !(state.cat === 'ai-agent');
      }
      if (clearBtn) clearBtn.hidden = !state.query;
      if (scroller && resetScroll !== false) scroller.scrollTop = 0;
      root.dispatchEvent(new CustomEvent('boardrender', { bubbles: true }));
    }

    function togglePin(card) {
      var key = card.getAttribute('data-key');
      if (!key) return;
      var pins = readPins();
      var at = pins.indexOf(key);
      if (at > -1) pins.splice(at, 1); else pins.unshift(key);
      writePins(pins);
      document.dispatchEvent(new CustomEvent('wopaai:pins'));
    }
    function openUrl(url, mark) {
      if (!url) return;
      try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (e) {}
      if (mark && mark.classList) {
        mark.classList.add('isFlashing');
        window.setTimeout(function () { mark.classList.remove('isFlashing'); }, 850);
      }
    }
    function openCard(card) {
      var tool = BY_KEY[card.getAttribute('data-key')];
      if (!tool) return;
      if (tool.agent && !tool.web) {
        window.location.href = '/agents/#agent-' + encodeURIComponent(tool.agentId);
        return;
      }
      openUrl(tool.url, card.querySelector('.aiToolWebMark'));
    }
    function toggleSwitch(sw) {
      var card = sw.closest('.aiToolCard');
      if (!card) return;
      var st = sw.getAttribute('data-state');
      if (st === 'notInstalled') return;
      var agentId = card.getAttribute('data-agent') || '';
      var next = st === 'running' ? 'notRunning' : 'running';
      LIVE_STATE[agentId] = next;
      var running = next === 'running';
      var name = card.getAttribute('data-name') || '';
      sw.setAttribute('aria-checked', running ? 'true' : 'false');
      sw.setAttribute('data-state', next);
      sw.setAttribute('aria-label', (running ? '停止 ' : '启动 ') + name);
      if (card.hasAttribute('data-status')) card.setAttribute('data-status', next);
      sw.classList.remove('isSettled');
      void sw.offsetWidth;
      sw.classList.add('isSettled');
      window.setTimeout(function () { sw.classList.remove('isSettled'); }, 560);
    }

    if (input) {
      input.addEventListener('input', function () { state.query = input.value; render(); });
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && state.query) { ev.preventDefault(); state.query = ''; input.value = ''; render(); }
      });
    }
    if (clearBtn) clearBtn.addEventListener('click', function () {
      state.query = '';
      if (input) { input.value = ''; input.focus(); }
      render();
    });
    if (allBtn) allBtn.addEventListener('click', function () { state.cat = 'all'; render(); });
    if (chipsWrap) chipsWrap.addEventListener('click', function (ev) {
      var chip = ev.target.closest ? ev.target.closest('.aiToolChip') : null;
      if (chip && chipsWrap.contains(chip)) { state.cat = chip.getAttribute('data-cat'); render(); }
    });
    grid.addEventListener('click', function (ev) {
      var t = ev.target;
      var pin = t.closest ? t.closest('.aiToolPin') : null;
      if (pin && grid.contains(pin)) { ev.preventDefault(); ev.stopPropagation(); togglePin(pin.closest('.aiToolCard')); return; }
      var mark = t.closest ? t.closest('.aiToolWebMark') : null;
      if (mark && grid.contains(mark)) {
        ev.preventDefault(); ev.stopPropagation();
        var mcard = mark.closest('.aiToolCard');
        var mtool = mcard ? BY_KEY[mcard.getAttribute('data-key')] : null;
        if (mtool) openUrl(mtool.url, mark);
        return;
      }
      var sw = t.closest ? t.closest('.clientSwitch') : null;
      if (sw && grid.contains(sw)) { ev.preventDefault(); ev.stopPropagation(); toggleSwitch(sw); return; }
      var card = t.closest ? t.closest('.aiToolCard') : null;
      if (card && grid.contains(card)) { ev.preventDefault(); openCard(card); }
    });
    grid.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
      var t = ev.target;
      if (t && t.classList && (t.classList.contains('aiToolPin') || t.classList.contains('clientWebMark') || t.classList.contains('clientSwitch'))) {
        ev.preventDefault(); ev.stopPropagation();
        t.click();
      }
    });
    document.addEventListener('wopaai:pins', function () {
      if (grid.children.length) applyPinOrder(grid, readPins());
    });

    render(false);
  }

  var roots = document.querySelectorAll('.awApp[data-board]');
  for (var i = 0; i < roots.length; i++) mount(roots[i]);
})();
