import { notFound } from 'next/navigation';
import { resolveKey, DbUnavailable } from '@/lib/playbooks';
import { isUnlocked } from '@/lib/admin';
import Playbook from '@/components/Playbook';
import AdminGate from '@/components/AdminGate';
import Trouble from '@/components/Trouble';

export const dynamic = 'force-dynamic';

export default async function CoachPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;

  if (!(await isUnlocked())) return <AdminGate />;

  let found;
  try {
    found = await resolveKey(key);
  } catch (e) {
    if (e instanceof DbUnavailable) return <Trouble />;
    throw e;
  }

  // A view key must never open the editor.
  if (!found || found.mode !== 'edit') notFound();

  return (
    <Playbook
      playKey={key}
      initialStore={found.data}
      initialVersion={found.version}
      readOnly={false}
      viewKey={found.viewKey}
    />
  );
}
