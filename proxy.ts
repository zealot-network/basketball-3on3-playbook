import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { homepageMarkdown, notFoundMarkdown } from '@/lib/agent-markdown';
import { prefersMarkdown } from '@/lib/content-negotiation';

const MARKDOWN_HEADERS = {
  'Content-Type': 'text/markdown; charset=utf-8',
  Vary: 'Accept',
  'Cache-Control': 'no-store',
};

function markdown(body: string, status: number) {
  return new NextResponse(body, { status, headers: MARKDOWN_HEADERS });
}

// Routes and public files the app actually serves. Anything else is a 404.
function isKnownPath(pathname: string): boolean {
  if (pathname === '/' || pathname === '/coach' || pathname === '/new') return true;
  if (pathname === '/llms.txt' || pathname === '/sitemap.xml' || pathname === '/favicon.ico') return true;
  if (/^\/c\/[^/]+$/.test(pathname) || /^\/v\/[^/]+$/.test(pathname)) return true;
  if (pathname === '/api/unlock' || pathname === '/api/playbooks') return true;
  if (/^\/api\/playbooks\/[^/]+$/.test(pathname)) return true;
  if (/^\/api\/playbooks\/[^/]+\/beacon$/.test(pathname)) return true;
  if (/^\/[^/]+\.(?:svg|png|jpg|jpeg|gif|webp|ico)$/.test(pathname)) return true;
  return false;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (prefersMarkdown(request.headers.get('accept'))) {
    if (pathname === '/') return markdown(homepageMarkdown(), 200);
    if (!isKnownPath(pathname)) return markdown(notFoundMarkdown(), 404);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
