// 회사 활동 그리기: 첫 화면의 '최근 활동'과 회사 활동 페이지가 같은 자료(data/activities.js)를 씁니다.
(function () {
  var A = (window.DE_ACTIVITIES || []).slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });
  var KIND = { '협약': 'k2', '행사': 'k3', '보도': 'k5' };

  // 단추 연결: 주소를 여기 한 곳에만 적습니다. data-go="inquiry" / "apply" / "esg" 단추가 이 주소로 갑니다.
  // 비어 있으면 대표 이메일로 연결됩니다.
  var LINKS = {
    inquiry: '',   // 도입 문의 신청 (이메일 도입 문의와 연결할 자리)
    apply: '',     // 모니터링 일자리 지원서 작성 (앱의 지원 화면과 연결할 자리)
    esg: ''        // ESG 컨설팅 문의 (ESG 문의 양식과 연결할 자리)
  };
  [].forEach.call(document.querySelectorAll('[data-go]'), function (a) {
    a.href = LINKS[a.getAttribute('data-go')] || 'mailto:support@dragoneyes.co.kr';
  });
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
  // 모바일 아래 고정 단추: 화면에 다른 문의 단추나 바닥글이 보이는 동안에는 숨깁니다.
  var fab = document.querySelector('.fab');
  if (fab && 'IntersectionObserver' in window) {
    var seen = [], stops = document.querySelectorAll('.hero .btns,.ad-top .btns,.ad-ask,.ad-doors,.try,.band,#foot');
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
