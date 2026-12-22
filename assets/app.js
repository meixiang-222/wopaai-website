(function () {
  var BASE = 'https://wopaai.com/download/';
  var BUILDS = {
    winX64: { file: '我怕AI-2.16.0-安装版-x64.exe', label: '下载 Windows 版', fine: 'v2.16.0 · 110.8 MB · Windows 10/11 64 位' },
    winArm: { file: '我怕AI-2.16.0-安装版-arm64.exe', label: '下载 Windows ARM64 版', fine: 'v2.16.0 · 102.5 MB · Windows 10/11 ARM64' },
    macArm: { file: '我怕AI-2.16.0-macOS-arm64.zip', label: '下载 macOS 版', fine: 'v2.16.0 · 140.5 MB · macOS（Apple 芯片）' },
    macX64: { file: '我怕AI-2.16.0-macOS-x64.zip', label: '下载 macOS 版', fine: 'v2.16.0 · 145.8 MB · macOS（Intel）' },
    linux: { file: '我怕AI-2.16.0-Linux-x86_64.AppImage', label: '下载 Linux 版', fine: 'v2.16.0 · 116.2 MB · Linux x64' }
  };

  var ua = navigator.userAgent;
  var btn = document.getElementById('downloadBtn');
  var fine = document.getElementById('heroFine');
  var note = document.getElementById('osNote');

  function apply(build, noteText) {
    if (btn) {
      btn.href = BASE + build.file;
      btn.textContent = build.label;
    }
    if (fine) fine.textContent = build.fine;
    if (note && noteText) {
      note.textContent = noteText;
      note.hidden = false;
    }
  }

  function detectArch(done) {
    var uad = navigator.userAgentData;
    if (uad && uad.getHighEntropyValues) {
      uad.getHighEntropyValues(['architecture']).then(function (v) { done(v.architecture || ''); }, function () { done(''); });
    } else {
      done('');
    }
  }

  function markCurrent(os) {
    var card = document.querySelector('.platformCard[data-os="' + os + '"]');
    if (!card) return;
    card.classList.add('isCurrent');
    var badge = document.createElement('span');
    badge.className = 'platformBadge';
    badge.textContent = '你的系统';
    card.appendChild(badge);
  }

  var isAndroid = /Android/i.test(ua);
  var isIOS = /iPhone|iPad|iPod/i.test(ua);

  if (/Windows/i.test(ua)) {
    markCurrent('windows');
    detectArch(function (arch) {
      if (arch === 'arm') apply(BUILDS.winArm, '检测到 Windows ARM64，已选 ARM64 原生版。');
    });
  } else if (/Mac OS X|Macintosh/i.test(ua)) {
    markCurrent('macos');
    detectArch(function (arch) {
      if (arch === 'x86') apply(BUILDS.macX64, '检测到 macOS，已选 Intel 版。');
      else if (arch === 'arm') apply(BUILDS.macArm, '检测到 macOS，已选 Apple 芯片版。');
      else apply(BUILDS.macArm, '检测到 macOS：默认给你 Apple 芯片版，Intel 版在下面的平台列表里。');
    });
  } else if (/Linux/i.test(ua) && !isAndroid) {
    markCurrent('linux');
    apply(BUILDS.linux, '检测到 Linux，已选 x64 版。');
  } else if (isAndroid || isIOS) {
    if (note) {
      note.textContent = '检测到你在用手机：我怕AI只有桌面版，请回到电脑上下载安装。';
      note.hidden = false;
    }
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* 复制失败就保持原样 */ }
    document.body.removeChild(ta);
  }

  document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.getAttribute('data-copy-target'));
      if (!target) return;
      var text = target.textContent.trim();
      var done = function () {
        var old = btn.textContent;
        btn.textContent = '已复制';
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
      } else {
        fallbackCopy(text, done);
      }
    });
  });

  var reveals = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('isVisible'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('isVisible');
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
  reveals.forEach(function (el) { io.observe(el); });
})();
