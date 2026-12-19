'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function ProfileRedirectPage() {
  const router = useRouter();
  const { isAuthenticated, isAdmin, isSupplier, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (isAdmin) router.replace('/admin/profile');
    else if (isSupplier) router.replace('/supplier/profile');
    else router.replace('/user/profile');
  }, [loading, isAuthenticated, isAdmin, isSupplier, router]);

  return (
    <main className="max-w-xl mx-auto px-4 py-20 text-center text-xs text-slate-400">
      Redirecting to your role profile...
    </main>
  );
}
