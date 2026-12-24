import Link from 'next/link';
import type { ComponentProps } from 'react';
import { notePush } from '@/nav/nav';

/** A link that opens a page on top of home, whose back arrow returns here. */
export const Go = ({ href, onClick, ...rest }: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) => (
  <Link href={href} onClick={(e) => { notePush(href); onClick?.(e); }} {...rest} />
);
