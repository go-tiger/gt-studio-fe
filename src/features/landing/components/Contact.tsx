import Link from 'next/link';
import { CONTACT_EMAIL } from '@/shared/lib/site';

export default function Contact() {
  return (
    <section className='contact' id='contact'>
      <div className='wrap'>
        <div>
          <h2>만들고 싶은 런처가 있다면 의뢰를 접수해 주세요</h2>
          <p>모드 목록이 정리되지 않았어도 괜찮습니다.</p>
        </div>
        <div className='contact-actions'>
          <Link className='btn btn-main' href='/commissions/new'>
            의뢰 접수하기
          </Link>
          <Link className='btn btn-line' href='/commissions'>
            내 의뢰 보기
          </Link>
          <span className='mail'>이메일 · {CONTACT_EMAIL}</span>
        </div>
      </div>
    </section>
  );
}
