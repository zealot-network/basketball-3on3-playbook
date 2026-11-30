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

// Files that exist under public/ or app/. A missing image is still a 404.
const PUBLIC_FILES = new Set([
  '/favicon.ico',
  '/file.svg',
  '/globe.svg',
  '/llms.txt',
  '/next.svg',
  '/sitemap.xml',
  '/vercel.svg',
  '/window.svg',
]);

// Routes and public files the app actually serves. Anything else is a 404.
function isKnownPath(pathname: string): boolean {
  if (pathname === '/' || pathname === '/coach' || pathname === '/new') return true;
  if (PUBLIC_FILES.has(pathname)) return true;
  if (/^\/c\/[^/]+$/.test(pathname) || /^\/v\/[^/]+$/.test(pathname)) return true;
  if (pathname === '/api/unlock' || pathname === '/api/playbooks') return true;
  if (/^\/api\/playbooks\/[^/]+$/.test(pathname)) return true;
  if (/^\/api\/playbooks\/[^/]+\/beacon$/.test(pathname)) return true;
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
