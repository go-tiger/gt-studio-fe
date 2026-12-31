'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/admin/commissions', label: '의뢰' },
  { href: '/admin/requests', label: '수정 요청' },
  { href: '/launcher', label: '런처 서버' },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className='tabs admin-nav' aria-label='관리 메뉴'>
      {LINKS.map(link => (
        <Link
          key={link.href}
          className='tab'
          href={link.href}
          aria-current={pathname.replace(/\/$/, '') === link.href ? 'page' : undefined}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
