import { notFound } from 'next/navigation';
import { resolveKey, DbUnavailable } from '@/lib/playbooks';
import { isUnlocked } from '@/lib/admin';
import Playbook from '@/components/Playbook';
import AdminGate from '@/components/AdminGate';
import Trouble from '@/components/Trouble';

export const dynamic = 'force-dynamic';

export default async function CoachPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;

  let found;
  try {
    found = await resolveKey(key);
  } catch (e) {
    if (e instanceof DbUnavailable) return <Trouble />;
    throw e;
  }

  // A view key must never open the editor.
  if (!found || found.mode !== 'edit') notFound();

  // The default (public) playbook additionally needs the coach code; every
  // other playbook is owned by its secret edit link alone.
  if (found.isDefault && !(await isUnlocked())) return <AdminGate />;

  return (
    <Playbook
      playKey={key}
      initialStore={found.data}
      initialVersion={found.version}
      readOnly={false}
      viewKey={found.viewKey}
      shareHref={found.isDefault ? '/' : undefined}
    />
  );
}
