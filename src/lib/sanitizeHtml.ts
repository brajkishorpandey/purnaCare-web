const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'hr',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'span',
  'div',
]);

const VOID_TAGS = new Set(['br', 'hr']);

export function sanitizeRichHtml(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  let html = raw;
  html = html.replace(
    /<\s*(script|style|iframe|object|embed|svg|math|noscript|form|input|button|select|textarea)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi,
    '',
  );
  html = html.replace(
    /<\s*(script|style|iframe|object|embed|svg|math|noscript|form|input|button|select|textarea|meta|link)[^>]*\/?\s*>/gi,
    '',
  );
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/<\/?([a-zA-Z0-9]+)(\s[^>]*)?>/g, (full, tagRaw, attrsRaw = '') => {
    const tag = String(tagRaw).toLowerCase();
    const isClosing = full.startsWith('</');
    if (!ALLOWED_TAGS.has(tag)) return '';
    if (isClosing) {
      return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
    }
    if (VOID_TAGS.has(tag)) {
      return `<${tag} />`;
    }
    if (tag === 'a') {
      const hrefMatch = String(attrsRaw).match(
        /href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i,
      );
      const hrefRaw = (hrefMatch?.[1] || hrefMatch?.[2] || hrefMatch?.[3] || '').trim();
      const safeHref =
        hrefRaw.startsWith('https://') ||
        hrefRaw.startsWith('http://') ||
        hrefRaw.startsWith('mailto:') ||
        hrefRaw.startsWith('tel:') ||
        hrefRaw.startsWith('/')
          ? hrefRaw.replace(/"/g, '&quot;')
          : '';
      if (!safeHref) return '<a>';
      const external = safeHref.startsWith('http');
      return external
        ? `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">`
        : `<a href="${safeHref}">`;
    }
    return `<${tag}>`;
  });
  return html.trim();
}
