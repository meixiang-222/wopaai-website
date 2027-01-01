/* AI 工具榜（官网展示版；数据来自 assets/board-data.js，与桌面端 2.21.0 同源）：只做搜索、分类筛选与置顶，不含任何第三方外链或跳转 */
(function () {
  'use strict';
  var DATA = window.WOPAAI_BOARD;
  if (!DATA || !DATA.tools) return;

  var CATS = DATA.cats || [];
  var LABELS = {};
  var CAT_RANK = {};
  CATS.forEach(function (c) { LABELS[c.id] = c.label + ' ' + c.short; });
  var CHIPS = CATS.filter(function (c) { return c.id === 'ai-agent'; }).concat(CATS.filter(function (c) { return c.id !== 'ai-agent'; }));
  CHIPS.forEach(function (c, i) { CAT_RANK[c.id] = i; });

  var TOOLS = DATA.tools.map(function (a) {
    return {
      key: a[0], cat: a[1], name: a[2], desc: a[3],
      agent: a[4] === 'a', web: a[5] === 1, overseas: a[6] === 'o',
      agentId: a[7], icon: a[8]
    };
  });
  var BY_KEY = {};
  TOOLS.forEach(function (t) { BY_KEY[t.key] = t; });

  var RUNNING = { codex: 1, claude: 1, antigravity: 1, 'grok-build': 1, zcode: 1, 'minimax-code': 1 };
  var LIVE_STATE = {};
  var PIN_KEY = 'wopaaiReplicaPins';
  var PIN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
  var ENERGY_SPARKS = '<i class="clientEnergySpark"></i><i class="clientEnergySpark"></i><i class="clientEnergySpark"></i><i class="clientEnergySpark"></i><i class="clientEnergySpark"></i>';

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
    var hay = (tool.name + ' ' + tool.desc + ' ' + (LABELS[tool.cat] || '') + ' ' + kind + ' ' + region).toLowerCase();
    for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
    return true;
  }
  function stateOf(tool) {
    if (tool.web) return null;
    if (tool.agent) {
      if (LIVE_STATE[tool.agentId]) return LIVE_STATE[tool.agentId];
      return RUNNING[tool.agentId] ? 'running' : 'notInstalled';
    }
    return tool.agentId ? 'notInstalled' : null;
  }
  function cardHtml(tool, pinned) {
    var st = stateOf(tool);
    var attrs = ' type="button" class="aiToolCard" data-key="' + esc(tool.key) + '" data-name="' + esc(tool.name) + '" data-origin="' + (tool.agent ? 'agent' : 'tool') + '"';
    if (tool.agent) attrs += ' data-agent="' + esc(tool.agentId) + '"';
    if (st) attrs += ' data-status="' + st + '"';
    if (pinned) attrs += ' data-pinned="true"';
    var tag = tool.web ? '<span class="aiToolTag" data-kind="web">网页版</span>' : '<span class="aiToolTag" data-kind="desktop">桌面版</span>';
    var reg = '<span class="clientTag" data-region="' + (tool.overseas ? 'overseas' : 'domestic') + '"' + (tool.overseas ? ' data-tip="需要开启AI加速器使用"' : '') + '>' + (tool.overseas ? '国际' : '国内') + '</span>';
    var ctl = '';
    if (st) {
      var running = st === 'running';
      var installed = st !== 'notInstalled';
      var label = installed ? (running ? '停止 ' + tool.name : '启动 ' + tool.name) : tool.name + ' 还没安装，可在「我怕AI」客户端里安装';
      ctl = '<span class="clientSwitch" role="switch" aria-checked="' + (running ? 'true' : 'false') + '" aria-busy="false" aria-label="' + esc(label) + '" data-state="' + st + '" tabindex="' + (installed ? '0' : '-1') + '"><span class="clientEnergyFill"></span>' + ENERGY_SPARKS + '</span>';
    }
    return '<button' + attrs + '>' +
      '<span class="aiToolIcon"><img src="' + esc(tool.icon) + '" alt="' + esc(tool.name) + '" draggable="false" decoding="async" loading="lazy"></span>' +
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
    var grid = root.querySelector('.aiToolGrid');
    if (!grid) return;
    var input = root.querySelector('.aiToolsSearchInput');
    var allBtn = root.querySelector('.aiToolsSearchAll');
    var allCount = root.querySelector('.aiToolsSearchAllCount');
    var chipsWrap = root.querySelector('.aiToolsChips');
    var empty = root.querySelector('.aiToolsEmpty');
    var scroller = root.querySelector('.boardScroll');
    var state = { cat: root.getAttribute('data-cat') || 'all', query: '' };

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
      } else {
        grid.hidden = false;
        if (empty) empty.hidden = true;
        var html = [];
        for (var j = 0; j < ranked.length; j++) html.push(cardHtml(ranked[j], pins.indexOf(ranked[j].key) > -1));
        grid.innerHTML = html.join('');
        applyPinOrder(grid, pins);
      }
      if (clearBtn) clearBtn.hidden = !state.query;
      if (scroller && resetScroll !== false) scroller.scrollTop = 0;
    }

    function togglePin(card) {
      var key = card.getAttribute('data-key');
      if (!key) return;
      var pins = readPins();
      var at = pins.indexOf(key);
      if (at > -1) pins.splice(at, 1); else pins.unshift(key);
      writePins(pins);
      applyPinOrder(grid, pins);
    }
    function openCard(card) {
      var tool = BY_KEY[card.getAttribute('data-key')];
      if (!tool) return;
      if (tool.agent && !tool.web) {
        window.location.href = '/agents/#agent-' + encodeURIComponent(tool.agentId);
      }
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
      var sw = t.closest ? t.closest('.clientSwitch') : null;
      if (sw && grid.contains(sw)) { ev.preventDefault(); ev.stopPropagation(); toggleSwitch(sw); return; }
      var card = t.closest ? t.closest('.aiToolCard') : null;
      if (card && grid.contains(card)) { ev.preventDefault(); openCard(card); }
    });
    grid.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ' && ev.key !== 'Spacebar') return;
      var t = ev.target;
      if (t && t.classList && (t.classList.contains('aiToolPin') || t.classList.contains('clientSwitch'))) {
        ev.preventDefault(); ev.stopPropagation();
        t.click();
      }
    });

    render(false);
  }

  var roots = document.querySelectorAll('.awApp[data-board]');
  for (var i = 0; i < roots.length; i++) mount(roots[i]);
})();
