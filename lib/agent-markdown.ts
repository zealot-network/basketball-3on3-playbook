const ORIGIN = 'https://basketball-3on3.vercel.app';

export function homepageMarkdown(): string {
  return `# Check-In — 3-on-3 Playbook

Animated half-court playbook for a youth 3-on-3 team. The homepage is the team's book: anyone can open it and run the plays. Two check-in sets, Spread and Top, each hold any number of set plays.

## When to use this

Use this site to watch the team's public 3-on-3 plays, see how a Spread or Top check-in runs, or find where a coach edits the book. It is an interactive playbook, not an API, SDK, or MCP server.

## Pages

- [Playbook](${ORIGIN}/) — watch the team's plays
- [New playbook](${ORIGIN}/new) — a visiting coach starts or imports their own book
- [Coach unlock](${ORIGIN}/coach) — the team's coach enters a code on this device to edit the homepage book
- [Sitemap](${ORIGIN}/sitemap.xml)
- [Agent guide](${ORIGIN}/llms.txt)
`;
}

export function notFoundMarkdown(): string {
  return `# Page not found

That URL is not part of the Check-In 3-on-3 playbook. The pages that exist are listed in the [sitemap](${ORIGIN}/sitemap.xml) and the [agent guide](${ORIGIN}/llms.txt).
`;
}
