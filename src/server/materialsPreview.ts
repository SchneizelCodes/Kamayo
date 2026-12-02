export function canPreviewMaterials(environment: string | undefined, host: string | null): boolean {
  return environment === 'development' && /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host || '');
}

export function parseByteRange(header: string | null, size: number): { start: number; end: number } | null | 'invalid' {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2]) || size < 1) return 'invalid';
  const suffix = !match[1];
  const first = Number(match[1] || match[2]);
  const last = match[2] ? Number(match[2]) : size - 1;
  if (!Number.isSafeInteger(first) || !Number.isSafeInteger(last) || (suffix && first === 0)) return 'invalid';
  const start = suffix ? Math.max(0, size - first) : first;
  const end = suffix ? size - 1 : Math.min(last, size - 1);
  return start >= size || start > end ? 'invalid' : { start, end };
}
