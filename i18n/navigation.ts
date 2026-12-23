import {createNavigation} from 'next-intl/navigation';
import {routing} from './routing';

// Locale-aware Link and hooks. Using these instead of next/link keeps the
// locale prefix on every internal href without each component thinking about it.
export const {Link, redirect, usePathname, useRouter, getPathname} =
  createNavigation(routing);
