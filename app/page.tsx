import { getDefault, getDefaultEditKey, DbUnavailable } from '@/lib/playbooks';
import { isUnlocked } from '@/lib/admin';
import Playbook from '@/components/Playbook';
import Trouble from '@/components/Trouble';
import CreateLanding from '@/components/CreateLanding';

export const dynamic = 'force-dynamic';

// The homepage IS the coach's playbook: anyone can open it and run the plays.
// Entering the coach code (at /coach) turns this same page into the editor.
export default async function Home() {
  let book;
  try {
    book = await getDefault();
  } catch (e) {
    if (e instanceof DbUnavailable) return <Trouble />;
    throw e;
  }

  // No default playbook yet (fresh install) — fall back to the create screen.
  if (!book) return <CreateLanding />;

  const unlocked = await isUnlocked();
  const playKey = unlocked ? ((await getDefaultEditKey()) ?? book.viewKey) : book.viewKey;

  // The team just shares this page's own URL; the raw /v/ link stays internal.
  return (
    <Playbook
      playKey={playKey}
      initialStore={book.data}
      initialVersion={book.version}
      readOnly={!unlocked}
      viewKey={unlocked ? book.viewKey : undefined}
      shareHref="/"
      unlockHref={unlocked ? undefined : '/coach'}
      newHref={unlocked ? undefined : '/new'}
    />
  );
}
