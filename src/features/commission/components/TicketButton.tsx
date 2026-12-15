export function TicketButton({ url }: { url: string }) {
  return (
    <a className='btn btn-discord' href={url} target='_blank' rel='noreferrer'>
      상담 티켓 열기
    </a>
  );
}
