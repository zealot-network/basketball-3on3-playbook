import { redirect } from 'next/navigation';
import { isUnlocked } from '@/lib/admin';
import AdminGate from '@/components/AdminGate';

export const dynamic = 'force-dynamic';

export default async function CoachUnlock() {
  if (await isUnlocked()) redirect('/');
  return <AdminGate />;
}
