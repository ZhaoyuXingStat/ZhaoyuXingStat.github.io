import path from 'node:path';
import { createHash } from 'node:crypto';

export const supportedPhotoExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.tif', '.tiff']);
const help = 'Use YYYY[-MM[-DD]]__Location__01[__Exact caption].jpg; for example 2025-12__Los-Angeles__01.jpg. Put the image directly in content/photos/.';
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function parsePhotoFilename(filename) {
  const fail = (reason) => { throw new Error(`Photo filename "${filename}": ${reason}\n${help}`); };
  const extension = path.extname(filename).toLowerCase();
  if (!supportedPhotoExtensions.has(extension)) fail('unsupported image format. Supported: JPG, JPEG, PNG, WebP, AVIF, TIF, TIFF.');
  const parts = path.basename(filename, path.extname(filename)).split('__');
  if (parts.length < 3 || parts.length > 4) fail('expected three fields separated by double underscores, with an optional fourth caption field.');
  const [date, location, number, exactCaption] = parts;
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(date);
  if (!match) fail('date must be YYYY, YYYY-MM, or YYYY-MM-DD. Do not invent an unknown month or day.');
  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : 0;
  const day = match[3] ? Number(match[3]) : 0;
  if (year < 1 || (match[2] && (month < 1 || month > 12))) fail('invalid calendar year or month.');
  if (match[3]) {
    const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const days = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (day < 1 || day > days[month - 1]) fail('invalid calendar day for this month.');
  }
  if (!location.trim() || location !== location.trim() || /[<>:"/\\|?*\u0000-\u001f]/u.test(location)) fail('location must be nonempty and cannot contain filesystem-reserved characters.');
  if (!/^\d+$/.test(number) || !Number.isSafeInteger(Number(number)) || Number(number) < 1) fail('the sequence number must be a positive integer such as 01 or 02.');
  if (exactCaption !== undefined && (!exactCaption.trim() || exactCaption !== exactCaption.trim())) fail('the optional caption cannot be empty or begin/end with spaces.');
  if (exactCaption !== undefined && /[<>:"/\\|?*\u0000-\u001f]/u.test(exactCaption)) fail('the caption cannot contain filesystem-reserved characters.');
  const title = location.replace(/-/g, ' ');
  const sequence = Number(number);
  const defaultCaption = day ? `${months[month - 1]} ${day}, ${match[1]}` : month ? `${months[month - 1]} ${match[1]}` : match[1];
  const slug = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();
  const identity = `${date}\0${title.normalize('NFC')}\0${sequence}`;
  const id = `${date}-${slug || `photo-${createHash('sha256').update(title).digest('hex').slice(0, 8)}`}-${String(sequence).padStart(2, '0')}`;
  return {
    id, identity, filename, title, caption: exactCaption ?? defaultCaption,
    date, year: match[1], month, day, sequence,
    dateSort: year * 10000 + month * 100 + day,
  };
}

export function comparePhotos(a, b) {
  return b.dateSort - a.dateSort || a.title.localeCompare(b.title, 'en') || a.sequence - b.sequence || a.filename.localeCompare(b.filename, 'en');
}
