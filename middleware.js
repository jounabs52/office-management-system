import { NextResponse } from 'next/server';
import { decrypt } from '@/lib/auth';

export async function middleware(request) {
  const path = request.nextUrl.pathname;

  // Fast path: Allow static files and assets immediately
  if (
    path.startsWith('/_next') ||
    path.startsWith('/static') ||
    path.includes('.')
  ) {
    return NextResponse.next();
  }

  // Fast path: Allow public API routes immediately without session check
  if (path === '/api/auth/login' || path === '/api/auth/logout') {
    return NextResponse.next();
  }

  // Check for session cookie once
  const sessionCookie = request.cookies.get('session')?.value;
  const isAuthenticated = sessionCookie ? await decrypt(sessionCookie) : null;

  // Fast path: Root redirect
  if (path === '/') {
    return NextResponse.redirect(
      new URL(isAuthenticated ? '/dashboard' : '/login', request.url)
    );
  }

  // Fast path: Login page handling
  if (path === '/login') {
    return isAuthenticated
      ? NextResponse.redirect(new URL('/dashboard', request.url))
      : NextResponse.next();
  }

  // All other routes require authentication
  if (!isAuthenticated) {
    const response = NextResponse.redirect(new URL('/login', request.url));
    // Clean up invalid session cookie
    if (sessionCookie) {
      response.cookies.delete('session');
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
