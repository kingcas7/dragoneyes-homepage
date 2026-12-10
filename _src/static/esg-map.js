// ESG 공시 지도: 국경 자료(Natural Earth, 공개 자료)를 읽어 SVG로 그립니다. 다른 라이브러리는 쓰지 않습니다.
// 나라별 현황은 data/esg_world.js 한 곳에만 있습니다(window.DE_ESG).
(function () {
  // 국경 자료는 사이트 안에 둡니다(외부 서버가 멈춰도 지도가 나오게). 원본: world-atlas 2.0.2 의 countries-110m.json — Natural Earth 1:110m, 퍼블릭 도메인
  var SRC = '/data/countries-110m.json';
  var D = window.DE_ESG || { countries: [] }, BY = {};
  D.countries.forEach(function (c) { if (c.n != null) BY[+c.n] = c; });   // n 이 없는 곳(미국 캘리포니아주)은 나라 모양과 잇지 않음
  var LABEL = { A: '의무 시행 중', B: '의무화 예정', C: '자율 공시' };
  var NS = 'http://www.w3.org/2000/svg';

  function decode(t) {
    var s = t.transform.scale, tr = t.transform.translate;
    return t.arcs.map(function (a) { var x = 0, y = 0; return a.map(function (p) { x += p[0]; y += p[1]; return [x * s[0] + tr[0], y * s[1] + tr[1]]; }); });
  }
  function polys(geo, arcs) {
    var ps = geo.type === 'Polygon' ? [geo.arcs] : geo.arcs;
    return ps.map(function (poly) {
      return poly.map(function (r) {
        var pts = [];
        r.forEach(function (i) { var a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; pts = pts.concat(pts.length ? a.slice(1) : a); });
        return pts;
      });
    });
  }
  // Equal Earth 도법. c = 가운데 경도
  function rel(lon, c) { var l = lon - (c || 0); if (l > 180) l -= 360; if (l < -180) l += 360; return l; }
  function ee(lon, lat, c) { return eeRel(rel(lon, c), lat); }
  // l = 가운데 경도에서 잰 경도 차이(도). 지도 가장자리를 넘는 값(180 초과)도 그대로 받습니다
  function eeRel(l, lat) {
    var A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2;
    l = l * Math.PI / 180; var p = lat * Math.PI / 180, t = Math.asin(M * Math.sin(p)), t2 = t * t, t6 = t2 * t2 * t2;
    return [l * Math.cos(t) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))), -(t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)))];
  }
  function el(name, attrs, text) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }

  // box: [서쪽 경도, 남쪽 위도, 동쪽 경도, 북쪽 위도], W: 그림 너비
  function draw(svg, topo, o) {
    var arcs = decode(topo), c = o.center || 0, b = o.box;
    var p0 = ee(b[0], 0, c)[0], p1 = ee(b[2], 0, c)[0], yT = ee(c, b[3], c)[1], yB = ee(c, b[1], c)[1];
    var k = o.W / (p1 - p0), H = Math.round((yB - yT) * k);
    function PR(l, lat) { var q = eeRel(l, lat); return [(q[0] - p0) * k, (q[1] - yT) * k]; }
    function P(lon, lat) { return PR(rel(lon, c), lat); }
    svg.setAttribute('viewBox', '0 0 ' + o.W + ' ' + H);
    var gLand = el('g', { 'class': 'land' }), gOn = el('g', { 'class': 'on' });
    topo.objects.countries.geometries.forEach(function (g) {
      if (g.id === '010') return;                                   // 남극은 그리지 않음
      var ps = polys(g, arcs), d = '', any = false;
      ps.forEach(function (poly) {
        var ring0 = poly[0], lo = 999, hi = -999, la0 = 99, la1 = -99;
        ring0.forEach(function (pt) { var l = rel(pt[0], c); if (l < lo) lo = l; if (l > hi) hi = l; if (pt[1] < la0) la0 = pt[1]; if (pt[1] > la1) la1 = pt[1]; });
        var side = 0;
        if (hi - lo > 300) {                                          // 지도 가장자리를 가로지르는 조각
          if (!o.wrap) return;                                        // 기본은 건너뜀
          // 세계 지도: 자르지 않고 넓이가 큰 쪽에 통째로 붙여 그림(그린란드는 북미 옆에). 높은 위도라 그림 밖으로 나가지 않습니다
          var lo2 = 999, hi2 = -999, sum = 0;
          ring0.forEach(function (pt) { var l = rel(pt[0], c); if (l < 0) l += 360; if (l < lo2) lo2 = l; if (l > hi2) hi2 = l; sum += l; });
          if (hi2 - lo2 > 300) return;                                // 극을 감싸는 조각은 건너뜀
          side = sum / ring0.length > 180 ? -1 : 1;
        }
        if (o.clip && (hi + c < b[0] - 12 || lo + c > b[2] + 12 || la1 < b[1] - 12 || la0 > b[3] + 12)) return;
        any = true;
        poly.forEach(function (r) { d += 'M' + r.map(function (pt) {
          var l = rel(pt[0], c); if (side > 0 && l < 0) l += 360; if (side < 0 && l > 0) l -= 360;
          var q = PR(l, pt[1]); return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'Z'; });
      });
      if (!any) return;
      var info = BY[+g.id], path = el('path', { d: d, 'fill-rule': 'evenodd' });
      if (info) { path.setAttribute('class', 's' + info.s + (info.iso === 'KOR' ? ' kr' : '')); path.appendChild(el('title', {}, info.ko + ' · ' + LABEL[info.s] + (info.y ? ' · ' + info.y : ''))); gOn.appendChild(path); }
      else gLand.appendChild(path);
    });
    // 나라가 아닌 곳(미국 캘리포니아주)은 자료의 경계(poly)를 나라 위에 덧그림
    D.countries.forEach(function (x) {
      if (!x.poly) return; var qs = x.poly.map(function (pt) { return P(pt[0], pt[1]); });
      if (!qs.some(function (q) { return q[0] >= 0 && q[0] <= o.W && q[1] >= 0 && q[1] <= H; })) return;
      var sp = el('path', { d: 'M' + qs.map(function (q) { return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L') + 'Z', 'class': 's' + x.s + ' sub' });
      sp.appendChild(el('title', {}, x.ko + ' · ' + LABEL[x.s] + (x.y ? ' · ' + x.y : ''))); gOn.appendChild(sp);
    });
    svg.appendChild(gLand); svg.appendChild(gOn);
    // 지도 자료에 없는 작은 곳(홍콩, 싱가포르 등)은 점으로 표시
    var gDot = el('g', { 'class': 'dots' });
    D.countries.forEach(function (x) {
      if (!x.pt) return; var q = P(x.pt[0], x.pt[1]); if (q[0] < 0 || q[0] > o.W || q[1] < 0 || q[1] > H) return;
      var cdot = el('circle', { cx: q[0].toFixed(1), cy: q[1].toFixed(1), r: o.dot || 4, 'class': 's' + x.s }); cdot.appendChild(el('title', {}, x.ko + ' · ' + LABEL[x.s] + (x.y ? ' · ' + x.y : ''))); gDot.appendChild(cdot);
    });
    svg.appendChild(gDot);
    // 이름표
    var gLab = el('g', { 'class': 'labs' });
    (o.labels || []).forEach(function (L) {
      var info = D.countries.filter(function (x) { return x.iso === L.iso; })[0]; if (!info) return;
      var q = P(L.at[0], L.at[1]), tx = q[0] + (L.dx || 0), ty = q[1] + (L.dy || 0);
      if (L.dx || L.dy) gLab.appendChild(el('line', { x1: q[0].toFixed(1), y1: q[1].toFixed(1), x2: tx.toFixed(1), y2: (ty - 4).toFixed(1) }));
      gLab.appendChild(el('text', { x: tx.toFixed(1), y: ty.toFixed(1), 'text-anchor': L.anchor || 'middle', 'class': info.iso === 'KOR' ? 'kr' : '' }, L.text || info.ko));
    });
    svg.appendChild(gLab);
    svg.classList.add('ready');
  }

  // 세계 지도: 태평양을 가운데에 두어 대한민국이 가운데 쪽, 미주 대륙이 오른쪽에 옵니다. 가장자리는 대서양 한가운데(서경 30도)라 잘리는 대륙이 없습니다.
  // (대한민국을 정확히 가운데에 두면 가장자리가 서경 52.5도가 되어 브라질이 둘로 잘립니다)
  var WORLD = { box: [-30, -56, 330, 83], center: 150, W: 1000, dot: 3.2, wrap: true, labels: [
    { iso: 'KOR', at: [127.8, 36.4], dx: 46, dy: -34, anchor: 'start' },
    { iso: 'USA-CA', at: [-121.6, 36.6], dx: -34, dy: 52, anchor: 'end', text: '캘리포니아주' }   // 좁은 화면의 큰 글자에서도 일본, 대한민국 이름표와 겹치지 않는 자리
  ] };
  var ASIA = {
    box: [58, -47, 181, 54], center: 119.5, W: 640, clip: true, dot: 5.5, labels: [
      { iso: 'KOR', at: [127.8, 36.4], dx: 26, dy: -30, anchor: 'start' }, { iso: 'JPN', at: [138.8, 36.2], dx: 30, dy: 12, anchor: 'start' },
      { iso: 'CHN', at: [103, 34.5] }, { iso: 'IND', at: [79, 21.5] }, { iso: 'AUS', at: [134, -25.5] }, { iso: 'MNG', at: [103.5, 46.2] },
      { iso: 'IDN', at: [117, -12.4] }, { iso: 'PAK', at: [70.5, 29] },
      { iso: 'TWN', at: [121, 23.7], dx: 36, dy: 2, anchor: 'start' }, { iso: 'HKG', at: [114.2, 22.3], dx: 8, dy: 36, anchor: 'start' },
      { iso: 'PHL', at: [122.6, 12.2], dx: 36, dy: 6, anchor: 'start' }, { iso: 'VNM', at: [108.9, 12.2], dx: 12, dy: 34, anchor: 'start' },
      { iso: 'THA', at: [100.6, 15.6], dx: -44, dy: 14, anchor: 'end' }, { iso: 'MYS', at: [102, 4.4], dx: -46, dy: 22, anchor: 'end' },
      { iso: 'SGP', at: [103.8, 1.35], dx: -36, dy: 52, anchor: 'end' }, { iso: 'LKA', at: [79.2, 6.6], anchor: 'end' },
      { iso: 'NZL', at: [172.5, -41.5], dx: -8, dy: -44 }
    ]
  };
  // ── 범례 숫자, 아시아 ~ 오세아니아 표, 국내 일정 ─────────────────────────────
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  [].forEach.call(document.querySelectorAll('[data-esg-count]'), function (e) {
    var k = e.getAttribute('data-esg-count'), asia = e.hasAttribute('data-asia');
    e.textContent = D.countries.filter(function (c) { return c.s === k && (!asia || c.asia); }).length;
  });
  [].forEach.call(document.querySelectorAll('[data-esg-asof]'), function (e) { e.textContent = D.asof || ''; });
  var tb = document.getElementById('eg-asia-rows');
  if (tb) {
    // 권역 순서(동아시아, 동남아시아, 남아시아, 오세아니아)로 보이고, 자율 공시인 곳은 맨 아래에 모아 이름 밑에 권역을 적습니다. 줄 순서는 자료의 o
    var RN = {}, last = null;
    (D.regions || []).forEach(function (r) { RN[r[0]] = r[1]; });
    tb.innerHTML = D.countries.filter(function (c) { return c.asia; }).sort(function (a, b) { return ((a.s === 'C') - (b.s === 'C')) || ((a.o || 0) - (b.o || 0)); }).map(function (c) {
      var vol = c.s === 'C', key = vol ? 'C' : c.g, head = '';
      if (key !== last) { last = key; head = '<div class="eg-g">' + esc(vol ? LABEL.C : (RN[c.g] || '')) + '</div>'; }
      return head + '<div class="eg-r' + (c.iso === 'KOR' ? ' kr' : '') + '"><b>' + esc(c.ko) + (vol && RN[c.g] ? '<small>' + esc(RN[c.g]) + '</small>' : '') + '</b><span class="eg-s s' + c.s + '">' + LABEL[c.s] + '</span><p>' + esc(c.rule || '') + '</p><em>' + esc(c.y || '') + '</em></div>';
    }).join('');
  }
  var K = D.kr || {};
  function fill(id, html) { var e = document.getElementById(id); if (e) e.innerHTML = html; }
  fill('eg-kr-past', (K.past || []).map(function (k) { return '<li><time>' + esc(k.d) + '</time><h3>' + esc(k.t) + '</h3><p>' + esc(k.x) + '</p></li>'; }).join(''));
  fill('eg-kr-next', (K.next || []).map(function (k) { return '<div' + (k.soft ? ' class="soft"' : '') + '><time>' + esc(k.d) + '</time><span class="eg-st">' + esc(k.st) + '</span><h3>' + esc(k.t) + '</h3><p>' + esc(k.x) + '</p></div>'; }).join(''));
  fill('eg-kr-facts', (K.facts || []).map(function (k) { return '<li><b>' + esc(k.t) + '</b><span>' + esc(k.x) + '</span></li>'; }).join(''));
  fill('eg-kr-now', (K.now || []).map(function (k) { return '<div><b>' + esc(k.t) + '</b><span><strong>' + esc(k.who) + '</strong>' + esc(k.x) + '</span></div>'; }).join(''));
  [].forEach.call(document.querySelectorAll('[data-esg-src]'), function (e) { e.textContent = (D.src || {})[e.getAttribute('data-esg-src')] || ''; });
  var wl = document.getElementById('eg-world-list');
  if (wl) {
    wl.innerHTML = ['A', 'B', 'C'].map(function (k) {
      var L = D.countries.filter(function (c) { return c.s === k; }), seen = {}, names = [];
      L.forEach(function (c) { var g = c.grp || c.ko; if (!seen[g]) { seen[g] = 1; names.push(g); } });
      return '<div><b><i class="s' + k + '"></i>' + LABEL[k] + '<u>' + L.length + '곳</u></b><p>' + names.map(esc).join(', ') + '</p></div>';
    }).join('');
  }

  var targets = [['map-world', WORLD], ['map-asia', ASIA]].filter(function (t) { return document.getElementById(t[0]); });
  if (!targets.length) return;
  fetch(SRC).then(function (r) { return r.json(); }).then(function (topo) {
    targets.forEach(function (t) { draw(document.getElementById(t[0]), topo, t[1]); });
    if (location.hash.length > 1) { var h = document.getElementById(location.hash.slice(1)); if (h) h.scrollIntoView(); }   // 지도를 그린 뒤 찾아온 위치를 다시 맞춤
  }).catch(function () {
    targets.forEach(function (t) { var s = document.getElementById(t[0]); s.parentNode.classList.add('nomap'); });
  });
})();
