// 회사 활동 기록. 새 활동은 맨 위에 한 줄 추가합니다.
//   d     : 날짜 'YYYY-MM-DD' (날짜를 모르면 'YYYY-MM')
//   cat   : 협약 | 행사 | 보도 | 회사  (계약 소식은 올리지 않습니다. 2026-12-10 결정)
//   t     : 제목,  s : 한두 문장 설명(우리 말로 씀. 기사 문장을 옮겨 적지 않습니다)
//   links : 관련 기사 [{ n: 언론사, u: 주소 }] (선택)
//   ok    : true 인 것만 공개 사이트에 보입니다. false 는 시안에서만 '공개 전 확인'으로 보입니다.
window.DE_ACTIVITIES = [
  { d: '2026-11-25', cat: '협약', t: '인하대 최정철 교수와 표준 ESG 경영보고 플랫폼 실행합의', ok: true,
    s: '11월 업무협약의 다음 단계입니다. 표준 ESG 지표 체계를 디지털로 옮기고 플랫폼 개발과 사업화를 함께 시작했습니다.',
    links: [{ n: '힐링데일리', u: 'https://www.healingdaily.co.kr/news/articleView.html?idxno=3731' }] },
  { d: '2026-11-18', cat: '협약', t: '인하대 최정철 교수와 ESG 통합경영관리 플랫폼 업무협약', ok: true,
    s: 'AI 기반 ESG 통합경영관리 플랫폼을 함께 개발하고 사업화하기로 했습니다.',
    links: [{ n: '힐링데일리', u: 'https://www.healingdaily.co.kr/news/articleView.html?idxno=3703' }] },
  { d: '2026-11-07', cat: '보도', t: '오케이뉴스 인터뷰, AI와 장애인·시니어 일자리의 상생', ok: true,
    s: '최승현 사장이 AI로 장애인과 시니어의 일자리를 만드는 구상을 이야기했습니다.',
    links: [{ n: '오케이뉴스', u: 'https://www.oknews.news/news/articleView.html?idxno=16165' }] },
  { d: '2026-11-04', cat: '협약', t: '동국대학교와 산학협력 업무협약', ok: true,
    s: '동국대학교 문과대학, 글로벌인문융합대학원과 AI와 웹 컨텐츠 분야의 인재 양성에 협력합니다.',
    links: [{ n: '힐링데일리', u: 'https://www.healingdaily.co.kr/news/articleView.html?idxno=3644' }, { n: 'NF통신', u: 'http://www.newsfactdaily.com/news/articleView.html?idxno=645761' }, { n: '서울파이낸스', u: 'https://www.seoulfn.com/news/articleView.html?idxno=642433' }] },
  { d: '2026-10-15', cat: '협약', t: '학원안전공제회와 업무협약', ok: true,
    s: 'AI 기반 온라인 안전망과 취약계층 일자리를 함께 만들기로 했습니다.',
    links: [{ n: '힐링데일리', u: 'https://www.healingdaily.co.kr/news/articleView.html?idxno=3582' }] },
  { d: '2026-09-09', cat: '행사', t: '세종 정책 세미나, 강원·경남 25개 시·군 협력관 대상', ok: true,
    s: '세종에서 강원과 경남 25개 시·군 협력관에게 AI 기반 포용 일자리 모델을 소개했습니다.',
    links: [{ n: '힐링데일리', u: 'https://www.healingdaily.co.kr/news/articleView.html?idxno=3444' }, { n: 'NF통신', u: 'http://www.newsfactdaily.com/news/articleView.html?idxno=643281' }] },
  { d: '2026-09-04', cat: '협약', t: '한국장애인녹색재단과 업무협약', ok: true,
    s: 'AI 기반 유해컨텐츠 모니터링과 장애인 일자리 창출에 협력하기로 했습니다.',
    links: [{ n: '힐링데일리', u: 'https://www.healingdaily.co.kr/news/articleView.html?idxno=3423' }, { n: 'NF통신', u: 'http://www.newsfactdaily.com/news/articleView.html?idxno=643116' }] },
  { d: '2026-08-31', cat: '보도', t: '코리아타임스 인터뷰', ok: true,
    s: '불법 소프트웨어 단속 20년의 경험이 아이들을 지키는 AI로 이어진 이야기를 전했습니다.',
    links: [{ n: 'The Korea Times', u: 'https://www.koreatimes.co.kr/lifestyle/people-events/20260831/from-fighting-software-piracy-to-protecting-children-with-ai' }] },
  { d: '2026-08-25', cat: '행사', t: '국회 정책세미나에서 AI 모니터링 일자리 모델 발표', ok: true,
    s: '국회도서관에서 열린 정책세미나에서 최승현 사장이 AI가 찾고 사람이 판정하는 모델을 발표했습니다.',
    links: [{ n: '지이코노미', u: 'https://www.geconomy.co.kr/mobile/article.html?no=323046' }, { n: '웰페어뉴스', u: 'https://www.welfarenews.net/news/articleView.html?idxno=210184' }, { n: '뉴스프리존', u: 'https://www.newsfreezone.co.kr/news/articleView.html?idxno=705817' }, { n: '시사오늘', u: 'https://www.sisaon.co.kr/news/articleView.html?idxno=203863' }, { n: 'The Korea Times', u: 'https://koreatimes.co.kr/southkorea/politics/20260825/lawmakers-suggest-ai-monitoring-to-protect-children-create-jobs-for-vulnerable-groups' }] },
  { d: '2026-05', cat: '회사', t: '드래곤아이즈 주식회사 설립', ok: false, s: '' }
];
