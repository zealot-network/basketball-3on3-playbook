import type { Playbook } from './playbook-data';

export type PlaybookHandle = {
  applyServerStore(next: unknown): boolean;
  getStore(): Playbook;
  destroy(): void;
};

export function mountPlaybook(
  root: HTMLElement,
  opts: {
    initialStore?: unknown;
    readOnly?: boolean;
    onSave?: (next: unknown) => void;
  }
): PlaybookHandle;
