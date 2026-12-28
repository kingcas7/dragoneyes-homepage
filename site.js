// 회사 활동 그리기: 첫 화면의 '최근 활동'과 회사 활동 페이지가 같은 자료(data/activities.js)를 씁니다.
(function () {
  var A = (window.DE_ACTIVITIES || []).slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });
  var KIND = { '협약': 'k2', '행사': 'k3', '보도': 'k5' };

  // 단추 연결: 주소를 여기 한 곳에만 적습니다. data-go="inquiry" / "apply" / "esg" 단추가 이 주소로 갑니다.
  // 비어 있으면 대표 이메일로 연결됩니다.
  var LINKS = {
    inquiry: '/inquiry.html#ask',   // 도입 문의 신청: 도입 문의 쪽의 안내 메일 신청 칸
    apply: 'https://app.dragoneyes.co.kr/apply',     // 모니터링 일자리 지원서 작성: 앱의 지원 화면
    esg: ''        // ESG 컨설팅 문의 (ESG 문의 양식과 연결할 자리)
  };
  [].forEach.call(document.querySelectorAll('[data-go]'), function (a) {
    a.href = LINKS[a.getAttribute('data-go')] || 'mailto:support@dragoneyes.co.kr';
  });
  // 도입 문의 신청 칸: 안내 종류를 고르고 이메일을 넣으면 앱이 그 안내 메일을 보내고 이 쪽으로 되돌려 보냅니다(주소의 sent 값이 결과).
  (function () {
    var form = document.getElementById('ask-form');
    if (!form) return;
    var box = document.getElementById('ask-sent'), staff = document.getElementById('ask-staff');
    var NAME = { monitoring: '장애인고용 일자리 문의', senior: '시니어 일자리 제안', gov: '지자체 복지 일자리 제안' };
    var MSG = {
      ok: ['ok', '안내 메일을 보냈습니다.', '메일의 신청 버튼에서 기본 정보를 남겨 주세요. 메일이 보이지 않으면 스팸함을 확인해 주세요.'],
      again: ['ok', '오늘 같은 주소로 이미 보내 드렸습니다.', '메일함과 스팸함을 확인해 주세요. 메일이 보이지 않으면 전화나 이메일로 알려 주세요.'],
      email: ['no', '이메일 주소를 다시 확인해 주세요.', ''],
      limit: ['no', '지금은 안내 메일을 보내지 못했습니다.', '요청이 많습니다. 전화나 이메일로 문의해 주세요.'],
      fail: ['no', '안내 메일을 보내지 못했습니다.', '잠시 뒤 다시 시도하시거나 전화, 이메일로 문의해 주세요.']
    };
    var base = staff ? staff.getAttribute('href') : '';
    function pick(k) {
      [].forEach.call(document.querySelectorAll('.ad-need [data-only]'), function (li) { li.hidden = li.getAttribute('data-only') !== k; });
      if (staff) staff.href = base + (k === 'monitoring' ? '' : '?kind=' + k);
    }
    [].forEach.call(form.elements.kind, function (r) { r.addEventListener('change', function () { pick(r.value); }); });
    var q = new URLSearchParams(location.search), k = q.get('k'), m = MSG[q.get('sent')];
    if (NAME[k]) { form.elements.kind.value = k; }
    pick(form.elements.kind.value);
    if (m && box) {
      box.className = 'ad-sent ' + m[0];
      box.textContent = '';
      var b = document.createElement('b'); b.textContent = (q.get('sent') === 'ok' && NAME[k] ? NAME[k] + ' ' : '') + m[1];
      box.appendChild(b);
      if (m[2]) box.appendChild(document.createTextNode(m[2]));
      box.hidden = false;
      history.replaceState(null, '', location.pathname + '#ask');   // 새로 고쳐도 같은 안내가 다시 뜨지 않게
      setTimeout(function () { box.focus({ preventScroll: true }); }, 50);
    }
    form.addEventListener('submit', function () {
      var btn = form.querySelector('button[type=submit]');
      setTimeout(function () { btn.disabled = true; btn.textContent = '보내는 중'; }, 0);
    });
    window.addEventListener('pageshow', function (e) {   // 뒤로 가기로 돌아왔을 때 버튼을 되살립니다
      if (!e.persisted) return;
      var btn = form.querySelector('button[type=submit]'); btn.disabled = false; btn.textContent = '안내 메일 받기';
    });
  })();
  // 모바일 메뉴: ☰ 단추로 열고, 메뉴를 고르거나 Esc 를 누르면 닫힙니다.
  var top = document.querySelector('.top'), mb = document.querySelector('.menu');
  function menu(open) {
    top.classList.toggle('open', open); mb.setAttribute('aria-expanded', open); mb.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }
  if (top && mb) {
    mb.addEventListener('click', function () { menu(!top.classList.contains('open')); });
    top.querySelector('nav').addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
  }
  // 아홉 단계(_why.html): 단추를 누르면 그 단계의 설명이 열립니다. 넓은 화면은 가로 단계 줄, 좁은 화면은 접히는 목록입니다.
  // 스크립트가 꺼져 있으면 아홉 단계가 모두 펼쳐진 목록으로 보입니다.
  [].forEach.call(document.querySelectorAll('.why'), function (sec) {
    var bs = [].slice.call(sec.querySelectorAll('.w9-b')), ps = [].slice.call(sec.querySelectorAll('.w9-p'));
    if (!bs.length || bs.length !== ps.length) return;
    function show(i, moved) {
      var b = bs[i], y = b.getBoundingClientRect().top;
      bs.forEach(function (x, k) { x.classList.toggle('on', k === i); x.setAttribute('aria-expanded', k === i); ps[k].classList.toggle('on', k === i); });
      var d = b.getBoundingClientRect().top - y;                 // 좁은 화면: 위쪽 설명이 접혀도 누른 단추가 제자리에 있게
      if (d) window.scrollBy({ top: d, behavior: 'instant' });
      if (moved) {
        b.focus({ preventScroll: true });
        var t = b.getBoundingClientRect().top;                   // 다음 단계로 넘어갈 때 그 단추가 화면 밖이면 보이는 자리로
        if (t < 76 || t > window.innerHeight * .5) window.scrollBy({ top: t - 92, behavior: 'smooth' });
      }
    }
    sec.classList.add('js');
    bs.forEach(function (b, i) {
      b.addEventListener('click', function () { show(i); });
      b.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -1;
        if (k >= 0 && k < bs.length) { e.preventDefault(); show(k, true); }
      });
    });
    [].forEach.call(sec.querySelectorAll('[data-next]'), function (n, i) {
      n.addEventListener('click', function () { show((i + 1) % bs.length, true); });
    });
    show(0);
  });
  // 모바일 아래 고정 단추: 화면에 다른 문의 단추나 바닥글이 보이는 동안에는 숨깁니다.
  var fab = document.querySelector('.fab');
  if (fab && 'IntersectionObserver' in window) {
    var seen = [], stops = document.querySelectorAll('.hero .btns,.ad-top .btns,.why-b,.ad-ask,.ad-doors,.try,.band,#foot');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var i = seen.indexOf(e.target); if (e.isIntersecting && i < 0) seen.push(e.target); if (!e.isIntersecting && i >= 0) seen.splice(i, 1); });
      fab.classList.toggle('on', !seen.length);
    });
    [].forEach.call(stops, function (el) { io.observe(el); });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shown() { return A.filter(function (x) { return x.ok; }); }
  function day(d, full) { var p = d.split('-'); return full ? p.join('.') : (+p[1]) + '월' + (p[2] ? ' ' + (+p[2]) + '일' : ''); }
  function row(x, full) {
    return '<div class="ac-r"><div class="ac-m"><span class="ac-d">' + day(x.d, full) + '</span><span class="ac-c ' + (KIND[x.cat] || 'k4') + '">' + esc(x.cat) + '</span></div><div><h3>' + esc(x.t) +
      '</h3>' + (x.s ? '<p>' + esc(x.s) + '</p>' : '') +
      (x.links && x.links.length ? '<p class="ac-l"><span>관련 기사</span>' + x.links.map(function (l) { return '<a href="' + esc(l.u) + '" target="_blank" rel="noopener">' + esc(l.n) + '</a>'; }).join('') + '</p>' : '') + '</div></div>';
  }
  window.DE = {
    cats: function () { var have = shown().map(function (x) { return x.cat; }); return ['협약', '행사', '보도', '회사'].filter(function (k) { return have.indexOf(k) >= 0; }); },
    recent: function (el, n) {
      var v = shown().slice(0, n);
      if (!v.length) { var s = el.closest('section'); if (s) s.style.display = 'none'; return; }
      el.innerHTML = v.map(function (x) { return row(x, true); }).join('');
    },
    timeline: function (el, cat) {
      var v = shown().filter(function (x) { return !cat || x.cat === cat; });
      if (!v.length) { el.innerHTML = '<p class="ac-n">아직 올라온 활동이 없습니다.</p>'; return; }
      var by = {}, years = [];
      v.forEach(function (x) { var y = x.d.slice(0, 4); if (!by[y]) { by[y] = []; years.push(y); } by[y].push(x); });
      el.innerHTML = years.map(function (y) { return '<section class="ac-y"><b>' + y + '</b><div>' + by[y].map(function (x) { return row(x); }).join('') + '</div></section>'; }).join('');
    }
  };
})();
