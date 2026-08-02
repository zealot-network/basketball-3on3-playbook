# Check-In — 3×3 Half-Court Playbook

An animated playbook for a 3-on-3 youth basketball team. Two check-in sets — **Spread**
(check-in on the right wing) and **Top** — each holding any number of set plays. Tap **Run**
and three numbered players run the play on an SVG half court: solid arrows for cuts, wavy
lines for dribbles, T-bars for screens, and a ball that actually flies on passes. Every play
can be mirrored to the other side of the court. A built-in editor lets the coach draw plays
with a finger: drag the formation, pick a player, choose an action, draw the path.

Live at **https://basketball-3on3.vercel.app**.

## How access works

There are no accounts. The homepage **is** the team's playbook — public, anyone can open
it and run the plays. One server-side code gates editing it, and visiting coaches can
spin up playbooks of their own:

| URL | Who | Can |
|-----|-----|-----|
| `/` | Anyone | Watch the team's plays run |
| `/coach` | The coach (enter the code once per device) | Turns `/` into the editor |
| `/new` | Any visiting coach — no code | Start or import their own playbook |
| `/c/<editKey>` | Owner of that playbook (secret link) | Edit it |
| `/v/<viewKey>` | Anyone with that link | Watch it |

The coach code is **not in this repository**. It lives in the `ADMIN_CODE` environment
variable on the server, is checked server-side with rate limiting, and the session cookie
stores only an HMAC derived from it. The code guards only the homepage playbook; other
playbooks are owned by their secret edit links.

## Stack

- **Next.js 16** (App Router) on Vercel
- **Neon Postgres** — playbook documents as JSONB, plus a revisions table (every save
  snapshots the previous version first, so no overwrite is final)
- The court/animation engine is dependency-free vanilla JS + SVG (`lib/engine.js`),
  mounted inside React by `components/Playbook.tsx`
- Saves are debounced, retried with backoff, guarded by optimistic concurrency
  (a stale tab can never silently clobber newer work from another device), and mirrored
  to `localStorage` until the server confirms

## Running it yourself

```bash
npm install
npx vercel link
npx vercel integration add neon        # provisions Postgres + env vars
npx vercel env pull .env.local --yes
node scripts/init-db.mjs               # creates tables
node scripts/migrate-indexes.mjs       # unique key indexes
node scripts/migrate-default.mjs       # creates the public homepage playbook
npx vercel env add ADMIN_CODE production   # pick your coach code
npm run dev
```
