import data from './data/garage.json';
import type { Status } from './theme';

export type Part = { name: string; brand: string; price: number };
export type Component = {
  id: string;
  name: string;
  short: string;
  health: number;
  remainingKm: number;
  tips: string[];
  parts: Part[];
};
export type Car = {
  id: string;
  make: string;
  model: string;
  year: number;
  engine: string;
  mileage: number;
  vinVerified: boolean;
  components: Component[];
  spending: { month: string; value: number }[];
};

export const cars = data.cars as Car[];
export const insights = data.insights as string[];

export function statusOf(health: number): Status {
  if (health >= 50) return 'ok';
  if (health >= 25) return 'warn';
  return 'critical';
}

export const statusLabel: Record<Status, string> = {
  ok: 'W normie',
  warn: 'Wkrótce serwis',
  critical: 'Wymaga uwagi',
};

// Shape + word alongside colour, so severity never relies on hue alone.
export const statusIcon: Record<Status, 'checkmark-circle' | 'warning' | 'alert-circle'> = {
  ok: 'checkmark-circle',
  warn: 'warning',
  critical: 'alert-circle',
};

/** The component that needs attention first: lowest health. */
export function mostUrgent(components: Component[]): Component {
  return components.reduce((a, b) => (b.health < a.health ? b : a));
}

/** Typical distance between replacements, used after "mark as replaced". */
export const serviceIntervalKm: Record<string, number> = {
  oil: 15000,
  brakes: 40000,
  battery: 80000,
  tyres: 45000,
};

export function overallScore(components: Component[]): number {
  return Math.round(components.reduce((s, c) => s + c.health, 0) / components.length);
}

export function pickRandom<T>(items: T[], avoid?: T): T {
  if (items.length < 2) return items[0];
  let next = items[Math.floor(Math.random() * items.length)];
  while (next === avoid) next = items[Math.floor(Math.random() * items.length)];
  return next;
}

export const formatKm = (km: number) => `${km.toLocaleString('pl-PL').replace(/,/g, ' ')} km`;
export const formatPln = (v: number) => `${v} zł`;
