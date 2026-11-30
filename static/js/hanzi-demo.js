/* HanziWriter 演示逻辑
 * 依赖：/js/hanzi-writer.min.js（3.7.3，站内自托管）
 * 字库：/hanzi-data/<字>.json（站内自托管，缺失时回退 jsDelivr）
 */
(function () {
  'use strict';

  var root = document.getElementById('hanzi-demo');
  if (!root || typeof window.HanziWriter === 'undefined') return;

  var CDN_DATA = 'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/';
  var dataBase = root.getAttribute('data-base') || '';
  var commonChars = (root.getAttribute('data-common') || '永').split('');
  var initial = root.getAttribute('data-initial') || commonChars[0] || '永';

  var animEl = document.getElementById('hz-anim');
  var quizEl = document.getElementById('hz-quiz');
  var statusEl = document.getElementById('hz-status');
  var currentEl = document.getElementById('hz-current');
  var charsEl = document.getElementById('hz-chars');
  var playBtn = document.getElementById('hz-play');
  var startBtn = document.getElementById('hz-start');
  var resetBtn = document.getElementById('hz-reset');
  var customInput = document.getElementById('hz-custom-input');
  var customBtn = document.getElementById('hz-custom-btn');

  var animWriter = null;
  var quizWriter = null;
  var currentChar = initial;
  var quizActive = false;
  var lastSize = 0;

  /* ---------- 工具 ---------- */

  function setStatus(text, kind) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.className = 'hz-status' + (kind ? ' is-' + kind : '');
  }

  function gridSize(el) {
    var w = el ? el.clientWidth : 240;
    if (!w) w = 240;
    return Math.max(150, Math.min(Math.round(w), 280));
  }

  // 字形数据：先试站内自托管，没有再回退 CDN
  function loadCharData(char, onComplete, onError) {
    var localUrl = dataBase + encodeURIComponent(char) + '.json';
    var cdnUrl = CDN_DATA + encodeURIComponent(char) + '.json';

    function fromCdn() {
      fetch(cdnUrl, { mode: 'cors' })
        .then(function (res) {
          if (!res.ok) throw new Error('cdn ' + res.status);
          return res.json();
        })
        .then(onComplete)
        .catch(function (err) {
          if (typeof onError === 'function') onError(err);
        });
    }

    fetch(localUrl)
      .then(function (res) {
        if (!res.ok) throw new Error('local ' + res.status);
        return res.json();
      })
      .then(onComplete)
      .catch(fromCdn);
  }

  /* ---------- 初始化 ---------- */

  function build() {
    var size = gridSize(animEl);
    lastSize = size;

    animWriter = window.HanziWriter.create(animEl, currentChar, {
      width: size,
      height: size,
      padding: 8,
      showCharacter: true,
      showOutline: true,
      strokeColor: '#111827',
      outlineColor: '#e8e8ea',
      highlightColor: '#bfdbfe',
      strokeAnimationSpeed: 1,
      strokeHighlightSpeed: 2,
      delayBetweenStrokes: 260,
      charDataLoader: loadCharData,
      onLoadCharDataError: function () {
        setStatus('这个字的笔顺数据没取到，换一个字试试', 'error');
      }
    });

    quizWriter = window.HanziWriter.create(quizEl, currentChar, {
      width: size,
      height: size,
      padding: 8,
      showCharacter: false,
      showOutline: true,
      strokeColor: '#111827',
      outlineColor: '#e8e8ea',
      highlightColor: '#bfdbfe',
      drawingColor: '#dc2626',
      drawingWidth: 6,
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 260,
      charDataLoader: loadCharData,
      onLoadCharDataError: function () {
        setStatus('这个字的笔顺数据没取到，换一个字试试', 'error');
      }
    });

    setStatus('点「播放笔顺」看动画，点「开始书写」自己写一遍');
  }

  /* ---------- 交互 ---------- */

  function syncButtons(char) {
    if (!charsEl) return;
    var btns = charsEl.querySelectorAll('.hz-char-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-char') === char;
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function selectChar(char) {
    char = (char || '').trim().slice(0, 1);
    if (!char) return;

    if (quizActive && quizWriter) {
      quizWriter.cancelQuiz();
      quizActive = false;
    }

    currentChar = char;
    if (currentEl) currentEl.textContent = char;
    syncButtons(char);
    setStatus('正在加载「' + char + '」的笔顺…');

    if (!animWriter || !quizWriter) return;

    Promise.all([
      animWriter.setCharacter(char),
      quizWriter.setCharacter(char)
    ]).then(function () {
      setStatus('已切换到「' + char + '」，点「播放笔顺」看写法，或点「开始书写」自己练');
    }).catch(function () {
      setStatus('「' + char + '」暂时没有笔顺数据，换个常用字试试', 'error');
    });
  }

  function play() {
    if (!animWriter) return;
    if (quizActive) {
      quizWriter.cancelQuiz();
      quizActive = false;
    }
    setStatus('正在演示笔顺…');
    animWriter.animateCharacter({
      onComplete: function () {
        setStatus('演示完了，轮到你了 —— 点「开始书写」');
      }
    });
  }

  function startQuiz() {
    if (!quizWriter) return;
    quizActive = true;
    setStatus('请按正确笔顺书写，第一笔从哪起？');

    quizWriter.quiz({
      showHintAfterMisses: 2,
      highlightOnComplete: true,
      onCorrectStroke: function (data) {
        setStatus('第 ' + (data.strokeNum + 1) + ' 笔，对了！还剩 ' + data.strokesRemaining + ' 笔');
      },
      onMistake: function (data) {
        setStatus('这一笔方向或起笔位置不对，再想想（本笔已错 ' + data.mistakesOnStroke + ' 次）', 'error');
      },
      onComplete: function (data) {
        quizActive = false;
        var n = data.totalMistakes;
        setStatus(n === 0 ? '完美！一笔没错，全对。' : '写完了！一共错了 ' + n + ' 次。', 'done');
      }
    });
  }

  function resetQuiz() {
    if (!quizWriter) return;
    if (quizActive) {
      quizWriter.cancelQuiz();
      quizActive = false;
    }
    quizWriter.setCharacter(currentChar).then(function () {
      setStatus('已重置，点「开始书写」重新练一遍');
    });
  }

  /* ---------- 绑定 ---------- */

  function renderCharButtons() {
    if (!charsEl) return;
    var frag = document.createDocumentFragment();
    commonChars.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hz-char-btn';
      b.textContent = c;
      b.setAttribute('data-char', c);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { selectChar(c); });
      frag.appendChild(b);
    });
    charsEl.appendChild(frag);
  }

  renderCharButtons();
  syncButtons(currentChar);
  if (currentEl) currentEl.textContent = currentChar;
  build();

  if (playBtn) playBtn.addEventListener('click', play);
  if (startBtn) startBtn.addEventListener('click', startQuiz);
  if (resetBtn) resetBtn.addEventListener('click', resetQuiz);

  if (customBtn && customInput) {
    customBtn.addEventListener('click', function () {
      var v = customInput.value.trim();
      if (!v) return;
      selectChar(v);
      customInput.value = '';
    });
    customInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        customBtn.click();
      }
    });
  }

  // 尺寸变化：只更新画布，不重建，避免打断练习
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (!animWriter || !quizWriter) return;
      var size = gridSize(animEl);
      if (size === lastSize) return;
      lastSize = size;
      try {
        animWriter.updateDimensions({ width: size, height: size, padding: 8 });
        quizWriter.updateDimensions({ width: size, height: size, padding: 8 });
      } catch (e) { /* 忽略尺寸更新异常 */ }
    }, 200);
  });
})();
