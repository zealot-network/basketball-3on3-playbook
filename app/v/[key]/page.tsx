import { notFound, redirect } from 'next/navigation';
import { resolveKey, DbUnavailable } from '@/lib/playbooks';
import Playbook from '@/components/Playbook';
import Trouble from '@/components/Trouble';

export const dynamic = 'force-dynamic';

export default async function ViewPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;

  let found;
  try {
    found = await resolveKey(key);
  } catch (e) {
    if (e instanceof DbUnavailable) return <Trouble />;
    throw e;
  }

  if (!found) notFound();

  // A coach who hand-edits /c/ to /v/ must not be shown a page that looks
  // shareable — that would tempt them into sharing their editing key.
  if (found.mode !== 'view') redirect(`/c/${key}`);

  return (
    <Playbook playKey={key} initialStore={found.data} initialVersion={found.version} readOnly />
  );
}
