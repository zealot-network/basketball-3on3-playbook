export type Point = { x: number; y: number };

export type Action =
  | { type: 'pass'; to: number }
  | { type: 'cut' | 'dribble' | 'screen'; player: number; path: Point[] };

export type Step = { actions: Action[] };

export type Play = {
  id: string;
  name: string;
  formation: Point[];
  ballStart: number;
  steps: Step[];
};

export type PlaySet = { id: string; name: string; plays: Play[] };
export type Playbook = { v: number; sets: PlaySet[] };

export function uid(): string;
export function seedData(): Playbook;
export function validStore(d: unknown): d is Playbook;
