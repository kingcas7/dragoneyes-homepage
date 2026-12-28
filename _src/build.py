#!/usr/bin/env python3
"""드래곤아이즈 홈페이지 만들기.

_src/pages 의 본문에 공용 머리(메뉴)와 바닥글을 씌워 정적 파일로 냅니다.
  python3 _src/build.py            미리보기용으로 _site/ 에 만듭니다
  python3 _src/build.py --out .    공개 위치(저장소 맨 위)에 만듭니다

고치는 곳
  본문           _src/pages/*.html
  메뉴, 바닥글   이 파일의 NAV, FOOT, 그리고 shell()
  왜 ESG 보고서인가  _src/pages/_why.html (첫 화면과 ESG 쪽이 같은 원본을 씁니다)
  모양           _src/static/site.css
  회사 활동      _src/static/data/activities.js
  ESG 공시 현황  _src/static/data/esg_world.js
"""
import argparse, datetime, hashlib, pathlib, re, shutil, sys

SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parent
BASE = 'https://dragoneyes.co.kr'
APP = 'https://app.dragoneyes.co.kr'
LIVE = APP + '/event?c=8c5fee4016'          # 라이브 체험(QR 과 같은 주소)
ESG_LOGIN = APP + '/esg/login'
INVITE_API = APP + '/api/apply/inquiry-invite/request'   # 도입 문의 쪽에서 안내 메일을 요청하는 주소(앱이 메일을 보내고 이 사이트로 되돌려 보냅니다)
CO = '드래곤아이즈 주식회사'
# 개인정보처리방침: 위탁 업체 표기를 고쳤으므로 새 버전(v1.1)입니다.
# 시행일 = 공지일(새 방침을 처음 공개하는 날) + 7일 (2026-12-10 결정, 방침 8항 '시행 7일 전부터 공지').
# 새 홈페이지를 공개하는 날, PRIVACY_NOTICE 에 그날 날짜를 'YYYY-MM-DD' 로 적습니다. 시행일은 자동으로 계산합니다.
# 비어 있으면 미리보기에서는 '공개일 7일 뒤'로 보이고, 공개 위치로는 만들지 않습니다.
# 이 버전을 처음 공개할 때 공지일이 오늘보다 앞이면(7일 공지를 못 채움) 공개 위치로 만들지 않습니다.
PRIVACY_VERSION = 'v1.1'
PRIVACY_NOTICE = '2026-12-10'
PRIVACY_NOTICE_DAYS = 7
PRIVACY_PREV = 'v1.0(2026년 7월 19일 시행)'

# 새 사이트에서 쓰지 않는 옛 파일 — 공개 위치로 만들 때 지웁니다(2026-12-10 결정). 미리보기(_site)에는 영향이 없습니다.
OBSOLETE = ['style.css', 'assets/img/dragoneyes_alt.webp', 'assets/img/dragoneyes_card.webp', 'assets/img/kchain_card.webp']

NAV = [('mon', '모니터링', '/products/dragoneyes/'), ('esg', 'C&amp;C OntoESG AI', '/products/esg/'), ('studio', '스튜디오', '/products/studio/'),
       ('kchain', 'K-Chain', '/products/kchain/'), ('pt', '파트너십', '/partners.html'), ('act', '회사 활동', '/activities.html'), ('about', '회사소개', '/about.html')]
FOOT = [('회사소개', '/about.html'), ('회사 활동', '/activities.html'), ('도입 안내', '/inquiry.html'), ('일자리 지원', '/apply.html'),
        ('이용약관', '/terms.html'), ('개인정보처리방침', '/privacy.html'), ('결제 및 환불정책', '/refund.html')]

ASK = ('도입 문의', '/inquiry.html')
ACT_JS = '''<script>
(function(){
  var f=document.getElementById('filter'),t=document.getElementById('timeline'),cur='';
  function draw(){
    f.innerHTML=[''].concat(DE.cats()).map(function(c){return '<button type="button" aria-pressed="'+(c===cur)+'" data-c="'+c+'">'+(c||'전체')+'</button>'}).join('');
    DE.timeline(t,cur);
  }
  f.onclick=function(e){var b=e.target.closest('button');if(!b)return;cur=b.dataset.c;draw()};
  draw();
})();
</script>'''
RECENT_JS = '<script>DE.recent(document.getElementById("recent"),3)</script>'

# path: 공개 주소 / src: 본문 파일 / nav: 메뉴에서 켜질 항목 / cta: 머리와 모바일 아래 단추 / pre, post: site.js 앞뒤에 넣을 스크립트
PAGES = [
    dict(path='/', src='home.html', title='드래곤아이즈 | 사람과 함께 일하는 AI Agent 솔루션',
         desc='드래곤아이즈는 사람과 함께 일하는 AI Agent 솔루션을 만듭니다. 취약계층 재택 일자리를 만드는 온라인 모니터링과 ESG 솔루션 C&C OntoESG AI, 스튜디오, K-Chain을 소개합니다.',
         pre=['/data/activities.js'], post=RECENT_JS),
    dict(path='/products/dragoneyes/', src='monitoring.html', nav='mon', title='드래곤아이즈 모니터링 | 드래곤아이즈',
         desc='AI Agent가 찾고 장애인과 시니어 재택 요원이 판정하는 온라인 모니터링입니다. 온라인 안전 모니터링에 더해 우리회사 키워드 모니터링까지 맡길 수 있습니다.'),
    dict(path='/products/esg/', src='esg.html', nav='esg', cta=('ESG 컨설팅 문의', '#ask'), title='C&C OntoESG AI · ESG 컨설팅 | 드래곤아이즈',
         desc='드래곤아이즈 주식회사의 ESG 솔루션 C&C OntoESG AI는 국제 표준을 준수하고, 최고 수준의 ESG 전문가들이 컨설턴트로 참여합니다. 국내 공시 의무화 일정과 나라별 공시 현황, 기업에 맞춘 세 가지 컨설팅을 안내합니다.',
         pre=['/data/esg_world.js'], post='<script src="/esg-map.js?v={v}"></script>'),
    dict(path='/products/studio/', src='studio.html', nav='studio', cta=('스튜디오 문의', '#ask'), title='드래곤아이즈 스튜디오 | 드래곤아이즈',
         desc='아마추어 작가가 자기 이야기를 드라마, 영화, 쇼츠의 가이드 영상으로 만들어 볼 수 있는 서비스입니다.'),
    dict(path='/products/kchain/', src='kchain.html', nav='kchain', cta=('K-Chain 문의', '#ask'), title='K-Chain | 드래곤아이즈',
         desc='농수산물 유통의 통합 거버넌스 서비스입니다. 생산자부터 소비자, 국세청과 지자체까지 모든 관계자를 전자 전표로 잇습니다.'),
    dict(path='/partners.html', src='partners.html', nav='pt', cta=('파트너십 문의', '#ask'), title='파트너십 | 드래곤아이즈',
         desc='전국 17개 시·도에서 드래곤아이즈 모니터링과 C&C OntoESG AI를 함께 제안할 총판과 파트너를 찾습니다.'),
    dict(path='/activities.html', src='activities.html', nav='act', title='회사 활동 | 드래곤아이즈',
         desc='드래곤아이즈의 협약과 행사, 보도 소식을 날짜순으로 기록합니다.', pre=['/data/activities.js'], post=ACT_JS),
    dict(path='/about.html', src='about.html', nav='about', title='회사소개 | 드래곤아이즈',
         desc='드래곤아이즈 주식회사는 사람과 함께 일하는 AI Agent 솔루션을 만듭니다. 회사 정보와 하는 일, 연락처를 안내합니다.',
         pre=['/data/activities.js'], post=RECENT_JS),
    dict(path='/inquiry.html', src='inquiry.html', cta=('도입 문의', '#ask'), title='모니터링 도입 안내 | 드래곤아이즈',
         desc='드래곤아이즈를 활용해서 중증장애인을 고용할 시 장애인고용부담금 최소 30% ~ 최대 66% 절감. 우리회사 키워드 모니터링과 도입 절차, 제공 서비스를 안내합니다.'),
    dict(path='/apply.html', src='apply.html', cta=('일자리 지원', '#ask'), title='모니터링 일자리 지원 | 드래곤아이즈',
         desc='집에서 온라인으로 아이와 어르신을 지키는 일입니다. 장애인, 시니어, 취약계층을 위한 모니터링 일자리의 지원 대상과 방법을 안내합니다.'),
    dict(path='/terms.html', src='terms.html', fab=False, title='이용약관 | 드래곤아이즈', desc='드래곤아이즈 서비스 이용약관입니다.'),
    dict(path='/privacy.html', src='privacy.html', fab=False, title='개인정보처리방침 | 드래곤아이즈', desc='드래곤아이즈 주식회사의 개인정보처리방침입니다.'),
    dict(path='/refund.html', src='refund.html', fab=False, title='결제 및 환불정책 | 드래곤아이즈', desc='드래곤아이즈 서비스의 결제 및 환불정책입니다.'),
    dict(path='/404.html', src='404.html', fab=False, title='페이지를 찾을 수 없습니다 | 드래곤아이즈', desc='찾으시는 페이지가 없습니다.', noindex=True),
]
# 예전 주소는 새 주소로 넘겨 줍니다
MOVED = {'/dragoneyes.html': '/products/dragoneyes/', '/kchain.html': '/products/kchain/'}


def esc(s):
    return s.replace('&', '&amp;').replace('"', '&quot;').replace('<', '&lt;')


def clean(body):
    """시안에서만 쓰던 메모와 '연결 예정' 표시는 공개 파일에 넣지 않습니다."""
    body = re.sub(r'<div class="w"><p class="ad-note">.*?</p></div>\n?', '', body, flags=re.S)
    body = re.sub(r'\s*<p class="ad-note">.*?</p>', '', body, flags=re.S)
    body = re.sub(r'<span class="ad-soon">.*?</span>', '', body, flags=re.S)
    assert 'ad-note' not in body and 'ad-soon' not in body
    body = re.sub(r'(data-go="\w+") href="#"', r'\1 href="mailto:support@dragoneyes.co.kr"', body)   # 스크립트가 꺼져 있어도 이메일로 연결
    return body


def public_activities(js):
    """회사 활동 자료에서 ok: false(공개 전 확인) 항목을 빼고 냅니다."""
    head, arr = js.split('window.DE_ACTIVITIES = [', 1)
    arr = arr.rsplit('];', 1)[0]
    items = re.findall(r'\{ d: .*?\}(?=,\s*\{ d: |\s*$)', arr, flags=re.S)
    keep = [x for x in items if re.search(r'\bok: true\b', x)]
    assert items and len(keep) <= len(items)
    return 'window.DE_ACTIVITIES = [\n  ' + ',\n  '.join(keep) + '\n];\n', len(items) - len(keep)


def kdate(d):
    return '%d년 %d월 %d일' % (d.year, d.month, d.day)


def privacy_dates(publish):
    """개인정보처리방침의 머리 줄과 변경 안내 문장을 만듭니다. 시행일 = 공지일 + PRIVACY_NOTICE_DAYS."""
    if not PRIVACY_NOTICE:
        if publish:
            sys.exit('개인정보처리방침 공지일(PRIVACY_NOTICE)에 공개하는 날짜를 적은 뒤에 공개 위치로 만들 수 있습니다. 시행일은 %d일 뒤로 자동 계산합니다.' % PRIVACY_NOTICE_DAYS)
        return ('버전 %s · 시행일 공개일 %d일 뒤(공개하는 날 날짜가 정해집니다)' % (PRIVACY_VERSION, PRIVACY_NOTICE_DAYS),
                '공지일과 시행일은 공개하는 날 정해집니다(시행일은 공지일 %d일 뒤).' % PRIVACY_NOTICE_DAYS)
    notice = datetime.date.fromisoformat(PRIVACY_NOTICE)
    eff = notice + datetime.timedelta(days=PRIVACY_NOTICE_DAYS)
    if publish:
        live = ROOT / 'privacy.html'
        first = not (live.exists() and ('버전 ' + PRIVACY_VERSION) in live.read_text(encoding='utf-8'))
        if first and notice < datetime.date.today():
            sys.exit('개인정보처리방침 %s 을 처음 공개하는데 공지일(%s)이 오늘보다 앞입니다. PRIVACY_NOTICE 를 실제 공개하는 날짜로 고치세요.' % (PRIVACY_VERSION, PRIVACY_NOTICE))
    return ('버전 %s · 공지일 %s · 시행일 %s' % (PRIVACY_VERSION, kdate(notice), kdate(eff)),
            '이 방침(%s)은 %s에 공지했고 %s부터 시행합니다.' % (PRIVACY_VERSION, kdate(notice), kdate(eff)))


def shell(p, body, v):
    cta = p.get('cta', ASK)
    nav = ''.join('<a href="%s"%s>%s</a>' % (h, ' aria-current="page"' if p.get('nav') == k else '', n) for k, n, h in NAV)
    foot = ''.join('<a href="%s">%s</a>' % (h, n) for n, h in FOOT)
    url = BASE + p['path']
    pre = ''.join('<script src="%s?v=%s"></script>\n' % (s, v) for s in p.get('pre', []))
    post = p.get('post', '').replace('{v}', v)
    fab = '<a class="fab pill gr lg" href="%s">%s</a>\n' % (cta[1], cta[0]) if p.get('fab', True) else ''
    # 사진(/img/*.jpg)이 있는 쪽에만 붙인다 — 사진은 모두 AI로 만든 연출 이미지(스튜디오 작품 10). 실제 사진을 쓰게 되면 이 조건을 고칠 것
    ainote = '<p class="cr ai">사진은 이해를 돕기 위해 AI로 만든 연출 이미지입니다.</p>' if re.search(r'<img[^>]+src="/img/[^"]+\.jpg"', body) else ''
    return f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(p['title'])}</title>
<meta name="description" content="{esc(p['desc'])}">
{'<meta name="robots" content="noindex">' if p.get('noindex') else '<link rel="canonical" href="' + url + '">'}
<meta property="og:type" content="website">
<meta property="og:site_name" content="드래곤아이즈">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="{esc(p['title'])}">
<meta property="og:description" content="{esc(p['desc'])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}/assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/assets/favicon.png">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/wanteddev/wanted-sans@v1.0.3/packages/wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.min.css">
<link rel="stylesheet" href="https://hangeul.pstatic.net/hangeul_static/css/maru-buri.css">
<link rel="stylesheet" href="/site.css?v={v}">
</head>
<body>
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="top"><div class="w">
  <a href="/"><img src="/assets/logo_mark.png" alt="드래곤아이즈"></a>
  <nav id="nav" aria-label="주 메뉴">{nav}<a class="nav-login" href="{APP}">로그인</a></nav>
  <div class="r"><a href="{APP}">로그인</a><a class="pill nv" href="{cta[1]}">{cta[0]}</a><button class="menu" type="button" aria-controls="nav" aria-expanded="false" aria-label="메뉴 열기"><i></i><i></i><i></i></button></div>
</div></header>
<main id="main">
{body.strip()}
</main>
<footer id="foot"><div class="w">
  <div><img src="/assets/logo_mark.png" alt="드래곤아이즈"><p class="co"><span>{CO}</span><span>대표이사 정미옥</span><span>사업자등록번호 238-86-03926</span></p><p class="co"><span>서울특별시 동작구 시흥대로 606, 오피스동 411호</span><span>대표전화 070-5100-0994</span><span>support@dragoneyes.co.kr</span></p><p class="cr">© 2026 {CO}</p>{ainote}</div>
  <nav aria-label="바닥 메뉴">{foot}</nav>
</div></footer>
{fab}{pre}<script src="/site.js?v={v}"></script>
{post}
</body>
</html>
'''


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=str(ROOT / '_site'))
    ap.add_argument('--api', default=INVITE_API, help='안내 메일 요청 주소. 미리보기에서 시험용 서버로 바꿀 때만 씁니다.')
    args = ap.parse_args()
    out = pathlib.Path(args.out).resolve()
    publish = out == ROOT
    assert not publish or args.api == INVITE_API, '공개 파일에는 시험용 주소를 넣지 않습니다.'
    pmeta, pnote = privacy_dates(publish)
    kmap = (SRC / 'pages' / '_kmap.html').read_text(encoding='utf-8').strip()   # 우리나라 시·도 지도 — tools/make_kmap.py 로 만듭니다
    why = (SRC / 'pages' / '_why.html').read_text(encoding='utf-8').strip()     # '왜 ESG 경영보고서를 만들어야 합니까' 구역 — 첫 화면과 ESG 쪽이 같이 씁니다
    out.mkdir(parents=True, exist_ok=True)
    st = SRC / 'static'
    h = hashlib.sha1()
    for f in sorted(st.rglob('*')):
        if f.is_file() and f.suffix in ('.css', '.js'):
            h.update(f.read_bytes())
    v = h.hexdigest()[:8]
    for f in st.rglob('*'):                       # 공용 파일(모양, 스크립트, 사진) 복사
        if f.is_file() and not f.name.startswith('.'):
            d = out / f.relative_to(st)
            d.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(f, d)
    for name in ('favicon.png',):                 # 지금 쓰는 파비콘은 그대로 씁니다
        if not (out / 'assets' / name).exists():
            shutil.copyfile(ROOT / 'assets' / name, out / 'assets' / name)
    js, dropped = public_activities((st / 'data' / 'activities.js').read_text(encoding='utf-8'))
    (out / 'data' / 'activities.js').write_text(js, encoding='utf-8')
    for p in PAGES:
        body = (SRC / 'pages' / p['src']).read_text(encoding='utf-8').replace('{LIVE}', LIVE).replace('{ESG_LOGIN}', ESG_LOGIN).replace('{INVITE_API}', args.api).replace('{APP}', APP).replace('{PRIVACY_META}', pmeta).replace('{PRIVACY_NOTE}', pnote).replace('{PRIVACY_PREV}', PRIVACY_PREV).replace('{KMAP}', kmap)
        body = body.replace('{WHY}', why.replace('{ESG}', '' if p['path'] == '/products/esg/' else '/products/esg/'))   # ESG 쪽 안에서는 같은 쪽의 자리로, 다른 쪽에서는 ESG 쪽으로
        d = out / (p['path'].lstrip('/') + 'index.html' if p['path'].endswith('/') else p['path'].lstrip('/'))
        d.parent.mkdir(parents=True, exist_ok=True)
        d.write_text(shell(p, clean(body), v), encoding='utf-8')
    for old, new in MOVED.items():
        (out / old.lstrip('/')).write_text(
            f'<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><meta http-equiv="refresh" content="0; url={new}"><link rel="canonical" href="{BASE}{new}"><meta name="robots" content="noindex"><title>{CO}</title></head>'
            f'<body><p>페이지가 이동했습니다. <a href="{new}">{new}</a></p><script>location.replace("{new}")</script></body></html>\n', encoding='utf-8')
    if publish:
        for name in OBSOLETE:
            f = ROOT / name
            if f.is_file():
                f.unlink()
                if not any(f.parent.iterdir()):
                    f.parent.rmdir()
    today = datetime.date.today().isoformat()
    urls = ''.join(f'  <url><loc>{BASE}{p["path"]}</loc><lastmod>{today}</lastmod></url>\n' for p in PAGES if not p.get('noindex'))
    (out / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + '</urlset>\n', encoding='utf-8')
    (out / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n', encoding='utf-8')
    print(f'{len(PAGES)}쪽을 {out} 에 만들었습니다 (v={v}, 공개 전 확인 활동 {dropped}건 제외)')


if __name__ == '__main__':
    main()
