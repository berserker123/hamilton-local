// Homepage notice (Frank 2026-12-28): a small square button in the hero that opens a short note about January.
// It goes away by itself after NOTICE_END. Do not say that Frank is away from home.
import { nzDateString } from './festive-window.mjs';

export const NOTICE_START = '2026-12-28';
export const NOTICE_END = '2027-01-31';
export const NOTICE_EMAIL = 'adminhamiltonlocal@gmail.com';

export function noticeOn(now = Date.now()) {
  const d = nzDateString(now);
  return d >= NOTICE_START && d <= NOTICE_END;
}
