import TicketStatus from './TicketStatus';

const STEPS = [
  {
    title: '웹에서 의뢰 접수',
    body: 'Discord로 로그인해 의뢰를 접수합니다. 접수하려면 GT\u00a0Studio Discord 서버에 참여해야 하고, 접수하면 상담용 티켓이 만들어집니다.',
  },
  {
    title: '웹에서 설정 작성',
    body: '모드, 파일, 꾸미기를 웹에서 채웁니다. 정해지지 않은 것은 티켓에서 함께 정해도 됩니다.',
  },
  { title: '작업과 결제', body: '작업이 시작되면 설정이 잠기고, 진행 상황은 티켓으로 알려\u00a0드립니다.' },
  { title: '설치 파일 받기', body: '완성된 런처를 받고, 이후 변경은 수정 요청으로 보냅니다.' },
];

export default function Process() {
  return (
    <section className='sec dark' id='process'>
      <div className='wrap'>
        <div className='sec-head'>
          <span className='eyebrow'>진행 과정</span>
          <h2>의뢰부터 설치 파일까지 네 단계</h2>
          <p>웹에서 접수한 의뢰는 Discord 티켓과 연결되어, 두 곳에서 같은 의뢰를 볼 수 있습니다.</p>
        </div>
        <ol className='steps'>
          {STEPS.map(s => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
        <TicketStatus />
      </div>
    </section>
  );
}
