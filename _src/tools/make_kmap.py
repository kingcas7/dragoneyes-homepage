#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""파트너십 구역의 우리나라 17개 시·도 지도(SVG 조각)를 만듭니다.

  python3 _src/tools/make_kmap.py     →  _src/pages/_kmap.html  (build.py 가 {KMAP} 자리에 넣습니다)

경계 자료: tools/kor17.geojson — Natural Earth 1:10m Admin 1(퍼블릭 도메인, 출처 표기 의무 없음)에서
우리나라 17개 시·도만 뽑은 것. 원본: github.com/nvkelso/natural-earth-vector (ne_10m_admin_1_states_provinces)
작은 섬은 그리지 않고, 울릉도·독도는 오른쪽 위 작은 상자에 따로 그립니다(지도 폭을 넓히지 않으려고).
글자 위치는 아래 LABEL 표에서 고칩니다(단위: 지도 좌표 px, 시·도 중심에서 옮기는 양).
"""
import json, math, pathlib

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / 'pages' / '_kmap.html'

W = 340                      # 지도 그림 폭(viewBox)
PAD_L, PAD_T = 15, 10        # 본토 왼쪽·위 여백
LON0, LAT0 = 125.95, 38.65   # 왼쪽 위 기준점
K = 103.0                    # 위도 1도 = K px
COS = math.cos(math.radians(36.2))
MIN_AREA = 12.0              # 이보다 작은 섬(px²)은 그리지 않음
TOL = 0.35                   # 선 단순화 허용 오차(px)

NAMES = {'KR-11': '서울', 'KR-26': '부산', 'KR-27': '대구', 'KR-28': '인천', 'KR-29': '광주', 'KR-30': '대전', 'KR-31': '울산',
         'KR-50': '세종', 'KR-41': '경기', 'KR-42': '강원', 'KR-43': '충북', 'KR-44': '충남', 'KR-45': '전북', 'KR-46': '전남',
         'KR-47': '경북', 'KR-48': '경남', 'KR-49': '제주'}
# 글자를 시·도 중심에서 옮기는 양(dx, dy). 세 번째 값이 True 면 중심에서 글자까지 가는 선을 긋습니다.
LABEL = {'서울': (0, -1, False), '인천': (-30, 17, True), '경기': (24, 30, False), '강원': (0, 0, False), '충북': (2, -6, False), '충남': (-16, -2, False),
         '세종': (0, -5, False), '대전': (2, 3, False), '경북': (4, -6, False), '대구': (0, 0, False), '울산': (0, 0, False), '부산': (-3, 1, False),
         '경남': (-6, -2, False), '전북': (0, 0, False), '전남': (4, 8, False), '광주': (0, -1, False), '제주': (0, 0, False)}
ORDER = ['강원', '경기', '충북', '충남', '경북', '전북', '경남', '전남', '제주', '인천', '서울', '세종', '대전', '대구', '울산', '부산', '광주']


def proj(lon, lat):
    return PAD_L + (lon - LON0) * COS * K, PAD_T + (LAT0 - lat) * K


def area_centroid(r):
    a = cx = cy = 0.0
    for (x1, y1), (x2, y2) in zip(r, r[1:] + r[:1]):
        c = x1 * y2 - x2 * y1
        a += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c
    a /= 2
    return abs(a), ((cx / (6 * a), cy / (6 * a)) if a else r[0])


def simplify(pts, tol):
    if len(pts) < 4:
        return pts
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    st = [(0, len(pts) - 1)]
    while st:
        a, b = st.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy)
        m, mi = 0.0, -1
        for i in range(a + 1, b):
            # 양 끝이 같은 점(닫힌 고리)이면 그 점에서 가장 먼 점으로 나눈다
            d = abs((pts[i][0] - x1) * dy - (pts[i][1] - y1) * dx) / L if L > 1e-9 else math.hypot(pts[i][0] - x1, pts[i][1] - y1)
            if d > m: m, mi = d, i
        if m > tol:
            keep[mi] = True; st += [(a, mi), (mi, b)]
    return [p for p, k in zip(pts, keep) if k]


def fmt(v):
    s = '%.1f' % v
    return s[:-2] if s.endswith('.0') else s


def main(labels=None):
    lab = dict(LABEL); lab.update(labels or {})
    feats = {}
    for f in json.loads((HERE / 'kor17.geojson').read_text(encoding='utf-8'))['features']:
        name = NAMES[f['properties']['iso_3166_2']]
        g = f['geometry']
        polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
        d, best = [], (0, None)
        for poly in polys:
            ring = [proj(x, y) for x, y in poly[0]]
            if ring[0] == ring[-1]: ring = ring[:-1]
            a, c = area_centroid(ring)
            if c[0] > W - 4 or c[0] < 2:           # 그림 밖(울릉도 등)은 여기서 그리지 않음
                continue
            if a > best[0]: best = (a, c)
            if a < MIN_AREA: continue
            s = simplify(ring + ring[:1], TOL)[:-1]
            if len(s) < 3: continue
            d.append('M' + 'L'.join('%s,%s' % (fmt(x), fmt(y)) for x, y in s) + 'Z')
        feats[name] = (''.join(d), best[1])
    H = math.ceil(max(float(t.split(',')[1]) for n in feats for t in feats[n][0].replace('M', 'L').replace('Z', '').split('L') if t) + 12)
    o = ['<svg class="kmap" viewBox="0 0 %d %d" role="img" aria-label="우리나라 17개 시·도 지도">' % (W, H), '<g class="rg">']
    for n in ORDER:
        o.append('<path d="%s"><title>%s</title></path>' % (feats[n][0], n))
    o.append('</g>')
    # 울릉도·독도: 실제 위치(동경 130.9°, 131.9°)는 그림 밖이라 오른쪽 위 상자에 따로 그립니다
    bx, by, bw, bh = W - 76, 8, 72, 40
    o.append('<g class="isl"><rect x="%d" y="%d" width="%d" height="%d" rx="7"/><circle cx="%d" cy="%d" r="3.4"/><circle cx="%d" cy="%d" r="1.7"/>'
             '<text x="%d" y="%d">울릉도</text><text x="%d" y="%d">독도</text></g>' % (bx, by, bw, bh, bx + 22, by + 15, bx + 52, by + 17, bx + 22, by + 32, bx + 52, by + 32))
    lines, texts = [], []
    for n in ORDER:
        cx, cy = feats[n][1]; dx, dy, lead = lab[n]
        if lead:
            lines.append('<path d="M%s,%sL%s,%s"/>' % (fmt(cx), fmt(cy), fmt(cx + dx * .62), fmt(cy + dy * .62)))
            lines.append('<circle cx="%s" cy="%s" r="1.8"/>' % (fmt(cx), fmt(cy)))
        texts.append('<text x="%s" y="%s">%s</text>' % (fmt(cx + dx), fmt(cy + dy + 4.5), n))
    o.append('<g class="ld">' + ''.join(lines) + '</g>')
    o.append('<g class="lb">' + ''.join(texts) + '</g>')
    o.append('</svg>')
    OUT.write_text('\n'.join(o) + '\n', encoding='utf-8')
    print('%s (%d바이트, %dx%d)' % (OUT, OUT.stat().st_size, W, H))
    return {n: tuple(round(v, 1) for v in feats[n][1]) for n in ORDER}


if __name__ == '__main__':
    print(main())
