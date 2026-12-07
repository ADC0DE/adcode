/* ADCODE · 병원 마케팅 서브페이지 — 외부 라이브러리 없음 */
(function () {
  var d = document;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || d).querySelectorAll(s)); };
  var wide = function () { return window.innerWidth > 1000; };

  /* 검정 띠(원장님의 생각)의 검색창에 차례로 입력되는 검색어 (5단계 순서: 찾는다 → 검색한다 → 비교한다 → 확신한다 → 예약한다) */
  var words = ['우리 동네 피부과', '야간진료 하는 소아과', '임플란트 치과 비교', '정형외과 리뷰', '내과 당일 예약'];

  /* ---- 1. 스크롤 등장: 화면에 들어오면 떠오르고, 벗어났다 돌아오면 다시 재생 ---- */
  var band = $('.md-thought');
  var bandRv = band ? $$('.md-rv', band) : [];
  var rv = $$('.md-rv').filter(function (el) { return bandRv.indexOf(el) < 0; });
  var show = function (el) { el.classList.add('is-in'); };
  var hide = function (el) { el.classList.remove('is-in'); };
  if (hasIO && !reduce) {
    var rvIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) show(e.target);
        else if (e.intersectionRatio === 0) hide(e.target);
      });
    }, { threshold: [0, 0.08], rootMargin: '0px 0px -5% 0px' });
    rv.forEach(function (el) { rvIO.observe(el); });
    /* 검정 띠는 첫 화면 맨 아래에 걸립니다. 요소를 하나씩 재면 아래로 내려가 있는 마지막 줄이 화면 밖으로 판정되므로,
       띠가 보이면 안의 요소를 한꺼번에 띄웁니다 */
    if (band) {
      new IntersectionObserver(function (es) {
        var e = es[es.length - 1];
        if (e.isIntersecting && e.intersectionRatio >= 0.15) bandRv.forEach(show);
        else if (e.intersectionRatio === 0) bandRv.forEach(hide);
      }, { threshold: [0, 0.15] }).observe(band);
    }
  } else {
    rv.concat(bandRv).forEach(show);
  }

  /* 구간이 화면에 있는 동안만 자동 진행을 돌리기 위한 도우미 */
  var watch = function (el, threshold, cb) {
    if (!el) return;
    if (!hasIO) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { threshold: threshold }).observe(el);
  };

  /* ---- 2. 모바일 메뉴 ---- */
  var gnb = $('#mdGnb');
  if (gnb) {
    var toggle = $('.md-gnb__toggle', gnb);
    var setMenu = function (open) {
      gnb.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    };
    toggle.addEventListener('click', function () { setMenu(!gnb.classList.contains('is-open')); });
    $('.md-gnb__nav', gnb).addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (wide()) setMenu(false); });
  }

  /* ---- 3-0. HERO: 배경 영상. 히어로가 보일 때만 재생하고, 버튼으로 멈출 수 있음 ---- */
  var hv = $('#mdHeroVideo'), hp = $('#mdHeroPause');
  if (hv && hp) {
    var heroOn = true, userPaused = reduce;   /* '움직임 줄이기' 설정이면 멈춘 채로 시작 */
    var playV = function () { var p = hv.play(); if (p && p.catch) p.catch(function () {}); };
    var syncV = function () {
      var label = hv.paused ? '배경 영상 재생' : '배경 영상 일시정지';
      hp.classList.toggle('is-paused', hv.paused);
      hp.setAttribute('aria-label', label); hp.setAttribute('title', label);
    };
    hv.muted = true;
    if (reduce) { hv.removeAttribute('autoplay'); hv.pause(); }
    hv.addEventListener('play', syncV); hv.addEventListener('pause', syncV);
    hp.addEventListener('click', function () {
      userPaused = !hv.paused;
      if (userPaused) hv.pause(); else playV();
    });
    watch($('.md-hero'), 0.02, function (on) {
      heroOn = on;
      if (!on) hv.pause(); else if (!userPaused) playV();
    });
    syncV();
  }

  /* ---- 3. 원장님의 생각: 검색창 타이핑 ---- */
  var typeEl = $('#mdType');
  if (typeEl && !reduce) {
    var wi = 0, ci = words[0].length, del = true, typeTimer = null, typeOn = false;
    var tick = function () {
      var w = words[wi];
      if (del) {
        ci--;
        typeEl.textContent = w.slice(0, ci);
        if (ci <= 0) { del = false; wi = (wi + 1) % words.length; typeTimer = setTimeout(tick, 420); return; }
        typeTimer = setTimeout(tick, 36);
      } else {
        ci++;
        typeEl.textContent = w.slice(0, ci);
        if (ci >= w.length) { del = true; typeTimer = setTimeout(tick, 1900); return; }
        typeTimer = setTimeout(tick, 95 + Math.random() * 70);
      }
    };
    watch($('.md-thought'), 0.2, function (on) {
      clearTimeout(typeTimer);
      typeOn = on;
      if (on) typeTimer = setTimeout(tick, 1900);
    });
    d.addEventListener('visibilitychange', function () {
      clearTimeout(typeTimer);
      if (!d.hidden && typeOn) typeTimer = setTimeout(tick, 600);
    });
  }

  /* ---- 4. PATIENT JOURNEY: 계단 높이 맞춤 + 한 단씩 강조 ---- */
  var stairs = $('#mdStairs');
  if (stairs) {
    var steps = $$('.md-step', stairs), jHead = $('.md-journey__head'), jClose = $('.md-journey__close');
    /* 3단은 제목 바로 아래, 2단은 본문 아래에서 시작하도록 계단의 기준 높이(--clear)를 맞춘다 */
    var fit = function () {
      stairs.style.removeProperty('--clear');
      stairs.style.minHeight = '';
      if (!wide() || !jHead) return;
      var rise = parseFloat(getComputedStyle(steps[1]).marginTop) - parseFloat(getComputedStyle(steps[2]).marginTop);
      var h2 = $('.md-h2', jHead), body = $('.md-body', jHead);
      var a = h2.offsetTop + h2.offsetHeight + (window.innerWidth > 1400 ? 44 : 32);
      var b = body ? body.offsetTop + body.offsetHeight + 24 - rise : 0;
      stairs.style.setProperty('--clear', Math.round(Math.max(a, b)) + 'px');
      /* 오른쪽 아래 맺음 문장이 4단 목록과 겹치지 않게 */
      if (jClose) stairs.style.minHeight = (steps[3].offsetTop + steps[3].offsetHeight + 28 + jClose.offsetHeight) + 'px';
    };
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(fit);

    if (!reduce) {
      var cur = steps.length - 1, jTimer = null, jHover = false;
      var setStep = function (i) {
        cur = i;
        steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
      };
      steps.forEach(function (s, k) {
        s.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { jHover = true; setStep(k); } });
      });
      stairs.addEventListener('pointerleave', function () { jHover = false; });
      watch(stairs, 0.35, function (on) {
        clearInterval(jTimer);
        if (!on) return;
        setStep(0);
        jTimer = setInterval(function () { if (!jHover) setStep((cur + 1) % steps.length); }, 2200);
      });
    }
  }

  /* ---- 5. WHY ADCODE: 원칙 세 개가 차례로. 탭을 누르면 자동 진행을 멈춤 ---- */
  var why = $('#mdWhy');
  if (why) {
    var wItems = $$('.md-why__item', why), wTabs = $$('.md-why__tab'), wBar = $('.md-why__bar');
    var wDur = [7000, 6500, 9500], wCur = 0, wTimer = null, wAuto = !reduce, wOn = false;
    var wRun = function () {
      clearTimeout(wTimer);
      if (wBar) { wBar.classList.remove('is-run'); void wBar.offsetWidth; }
      if (!wAuto || !wOn) return;
      if (wBar) { wBar.style.setProperty('--dur', wDur[wCur] + 'ms'); wBar.classList.add('is-run'); }
      wTimer = setTimeout(function () { wShow((wCur + 1) % wItems.length); }, wDur[wCur]);
    };
    var wShow = function (i) {
      wCur = i;
      wItems.forEach(function (el, k) {
        el.classList.toggle('is-on', k === i);
        if (k === i) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true');
      });
      wTabs.forEach(function (t, k) {
        t.setAttribute('aria-selected', k === i ? 'true' : 'false');
        t.tabIndex = k === i ? 0 : -1;
      });
      wRun();
    };
    wTabs.forEach(function (t, k) {
      t.addEventListener('click', function () { wAuto = false; wShow(k); });
      t.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : -9;
        if (n === -9) return;
        e.preventDefault();
        n = (n + wTabs.length) % wTabs.length;
        wAuto = false; wShow(n); wTabs[n].focus();
      });
    });
    watch(why, 0.4, function (on) { wOn = on; wRun(); });
  }

  /* ---- 6. CONTACT 메뉴: 호버 없을 때 빨간 하이라이트 순회 ---- */
  var menu = $('.md-menu');
  if (menu && !reduce) {
    var mItems = $$('a', menu);
    if (mItems.length) {
      var mCur = -1, mTimer = null, mHover = false;
      var mShow = function (i) {
        mCur = i;
        mItems.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
      };
      mItems.forEach(function (el, i) {
        el.addEventListener('pointerenter', function (e) {
          if (e.pointerType !== 'mouse') return;
          mHover = true;
          mShow(i);
        });
      });
      menu.addEventListener('pointerleave', function () { mHover = false; });
      watch(menu, 0.35, function (on) {
        clearInterval(mTimer);
        mTimer = null;
        if (!on) return;
        mShow(0);
        mTimer = setInterval(function () {
          if (!mHover) mShow((mCur + 1) % mItems.length);
        }, 1800);
      });
    }
  }
})();
