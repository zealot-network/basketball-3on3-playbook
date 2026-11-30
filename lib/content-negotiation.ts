// Content negotiation for agent clients. Browsers send text/html (often with
// */*) and stay on HTML. A client gets Markdown only when it names
// text/markdown and does not prefer text/html.

type MediaRange = { type: string; q: number };

export function prefersMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  const ranges = parseAccept(accept);
  const markdown = quality(ranges, 'text/markdown');
  if (!markdown.explicit || markdown.q <= 0) return false;
  const html = quality(ranges, 'text/html');
  return markdown.q >= html.q;
}

function parseAccept(header: string): MediaRange[] {
  const ranges: MediaRange[] = [];
  for (const part of header.split(',')) {
    const bits = part
      .split(';')
      .map((bit) => bit.trim())
      .filter(Boolean);
    const type = bits[0]?.toLowerCase();
    if (!type) continue;
    let q = 1;
    for (const bit of bits.slice(1)) {
      const [key, value] = bit.split('=').map((piece) => piece.trim());
      if (key?.toLowerCase() !== 'q') continue;
      const parsed = Number(value);
      if (!Number.isNaN(parsed)) q = parsed;
    }
    ranges.push({ type, q });
  }
  return ranges;
}

// The most specific matching range wins, per RFC 9110. An exact type beats
// type/*, which beats */*.
function quality(ranges: MediaRange[], mime: string): { q: number; explicit: boolean } {
  const [wantType, wantSub] = mime.split('/');
  let bestSpec = -1;
  let bestQ = 0;
  for (const range of ranges) {
    const [type, sub] = range.type.split('/');
    let spec = -1;
    if (type === wantType && sub === wantSub) spec = 3;
    else if (type === wantType && sub === '*') spec = 2;
    else if (type === '*' && sub === '*') spec = 1;
    if (spec > bestSpec || (spec === bestSpec && range.q > bestQ)) {
      bestSpec = spec;
      bestQ = range.q;
    }
  }
  return { q: bestSpec < 0 ? 0 : bestQ, explicit: bestSpec === 3 };
}
