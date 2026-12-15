const SERVICES = [
  {
    eyebrow: 'CUSTOM LAUNCHER',
    title: '커스텀 런처',
    body: '서버 전용 런처로 접속 과정을 줄입니다. 모드와 리소스팩 설치·업데이트를 런처가 처리하고, 서버 분위기에 맞춘 화면을 만듭니다. 모드 목록과 꾸미기는 웹에서 직접 작성합니다.',
    checks: ['모드·리소스팩 자동 설치', '업데이트 자동 반영', '원클릭 서버 접속'],
  },
  {
    eyebrow: 'SYSTEM',
    title: '시스템 개발',
    body: '기획한 콘텐츠를 Skript, 플러그인 등으로 구현합니다. 기획이 다 정리되지 않았다면 구현할 수 있는 방식부터 함께 맞춰 갑니다.',
    checks: ['Skript', '플러그인'],
  },
  {
    eyebrow: 'HOSTING',
    title: '서버 호스팅',
    body: '콘텐츠 규모에 맞춰 서버를 구축합니다.',
    checks: ['서버 구축·세팅', '대규모 인원 최적화', '마크 외 게임 서버'],
  },
];

export default function Services() {
  return (
    <section className='sec' id='services'>
      <div className='wrap'>
        <div className='sec-head'>
          <span className='eyebrow'>SERVICES</span>
          <h2>무엇을 만들어 드릴까요?</h2>
          <p>모든 의뢰는 웹에서 접수하고, 진행 상황은 웹과 Discord 티켓에서 확인합니다.</p>
        </div>
        <div className='services'>
          {SERVICES.map(s => (
            <article className='svc' key={s.title}>
              <div className='svc-body'>
                <span className='eyebrow'>{s.eyebrow}</span>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                <ul className='checks'>
                  {s.checks.map(c => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
