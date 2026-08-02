import { isUnlocked } from '@/lib/admin';
import AdminGate from '@/components/AdminGate';
import CreateLanding from '@/components/CreateLanding';

export const dynamic = 'force-dynamic';

// Creating playbooks is coach business; players and parents only ever open
// /v/ links, which stay code-free.
export default async function Home() {
  if (!(await isUnlocked())) return <AdminGate />;
  return <CreateLanding />;
}
