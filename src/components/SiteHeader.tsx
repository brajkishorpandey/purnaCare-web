'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { clearSession, getToken } from '@/lib/api';

export function SiteHeader() {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    setSignedIn(Boolean(getToken()));
  }, []);

  return (
    <header className="border-b border-[var(--line)] bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-xl font-semibold tracking-tight text-[var(--brand-dark)]">
          PurnaCare
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          {signedIn ? (
            <>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/dashboard/profile">Profile</Link>
              <button
                className="rounded-full bg-[var(--brand)] px-4 py-2 text-white"
                onClick={() => {
                  clearSession();
                  window.location.href = '/';
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/auth/login">Sign in</Link>
              <Link
                href="/auth/sign-up"
                className="rounded-full bg-[var(--brand)] px-4 py-2 text-white"
              >
                Create free account
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
