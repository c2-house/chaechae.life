'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { ChevronRightIcon, ChevronLeftIcon } from '@/public/icons';

interface Props {
  currentPage: number;
  totalPages: number;
}

export default function Pagination({ currentPage, totalPages }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function direction(delta: -1 | 1) {
    const prev = delta < 0;
    const number = currentPage + delta;
    const params = new URLSearchParams(searchParams);
    params.set('page', String(number));
    const label = prev ? '이전 페이지' : '다음 페이지';
    const Icon = prev ? ChevronLeftIcon : ChevronRightIcon;
    const classes = 'flex min-h-11 items-center gap-1 rounded-xl px-2';
    const content = (
      <>
        <Icon aria-hidden className={`h-6 w-6 fill-current ${prev ? '' : 'order-last'}`} />
        <Image
          alt=""
          src={`/images/avatar/${prev ? 'eko' : 'mingke'}-1.webp`}
          width={30}
          height={30}
          className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5"
        />
      </>
    );
    if (number < 1 || number > totalPages) {
      return (
        <span className={classes + ' opacity-40'} aria-hidden>
          {content}
        </span>
      );
    }
    return (
      <Link
        aria-label={label}
        rel={prev ? 'prev' : 'next'}
        href={`${pathname}?${params}`}
        className={
          classes +
          ' group hover:bg-slate-100 focus-visible:outline-indigo-600 active:bg-indigo-100'
        }
      >
        {content}
      </Link>
    );
  }

  return (
    <nav aria-label="페이지 이동" className="flex items-center justify-center gap-4">
      {direction(-1)}
      <span>
        {currentPage} / {totalPages}
      </span>
      {direction(1)}
    </nav>
  );
}
