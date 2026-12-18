import { CLASS_ELEMENT, CLASS_NAMES, STAGES, STYLE_NAMES } from '../shared/constants.ts';

export interface FallenHero {
  name: string;
  cls: number;
  stage: number;
  jumps: number;
  attacks: number;
  mountKills: number;
  flasks: number;
}

export interface RevenantProfile {
  title: string;
  taunt: string;
  style: number;
  source: 'ai' | 'fallback';
}

const MODEL = '@cf/meta/llama-3.2-3b-instruct';

const TITLES = ['the Ash-Sworn', 'Hollow Regent', 'of the Smothered Flame', 'the Twice-Burned', 'Cinder Thrall', 'the Unmourned', 'Kiln-Bound', 'the Crown\'s Echo'];
const TAUNTS = [
  'You carry my mistakes. Let me take them back!',
  'The crown remembers every hand that failed it!',
  'I fell here. So will you!',
  'My embers are cold. Yours will warm me!',
  'No bloodline outruns its ashes!',
  'Kneel, as I was made to kneel!',
];

function clean(text: unknown, max: number): string {
  return String(text ?? '').replace(/[^\x20-\x7e]/g, '').replace(/[<>&"`\\]/g, '').trim().slice(0, max);
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Style follows how the hero actually played, so a revenant fights like the player it was. */
function styleFromStats(hero: FallenHero): number {
  if (hero.mountKills >= 3) return 2;
  if (hero.flasks >= 3) return 1;
  return 0;
}

export function fallbackRevenant(hero: FallenHero): RevenantProfile {
  const h = hash(`${hero.name}|${hero.cls}|${hero.stage}|${hero.attacks}`);
  const title = TITLES[h % TITLES.length];
  return {
    title: title.startsWith('the') || title.startsWith('of') ? `${hero.name} ${title}` : `${title} ${hero.name}`,
    taunt: TAUNTS[(h >>> 8) % TAUNTS.length],
    style: styleFromStats(hero),
    source: 'fallback',
  };
}

function parse(raw: string, hero: FallenHero): RevenantProfile | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let data: { title?: unknown; taunt?: unknown; style?: unknown };
  try {
    data = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  const title = clean(data.title, 40);
  const taunt = clean(data.taunt, 90);
  if (title.length < 3 || taunt.length < 3) return null;
  const style = STYLE_NAMES.indexOf(String(data.style).toUpperCase());
  return { title, taunt, style: style >= 0 ? style : styleFromStats(hero), source: 'ai' };
}

/** One Workers AI call per party wipe. Any failure, including the daily neuron cap, falls back. */
export async function generateRevenant(ai: Ai | undefined, hero: FallenHero): Promise<RevenantProfile> {
  if (!ai) return fallbackRevenant(hero);
  const prompt =
    `A hero fell in a dark fantasy arcade brawler and rises as a corrupted revenant boss.\n` +
    `Hero name: ${clean(hero.name, 12)}. Class: ${CLASS_NAMES[hero.cls]} (${CLASS_ELEMENT[hero.cls]} magic).\n` +
    `Fell at: ${STAGES[hero.stage].name}. Attacks: ${hero.attacks}, jumps: ${hero.jumps}, ` +
    `kills from a mount: ${hero.mountKills}, magic flasks hoarded: ${hero.flasks}.\n` +
    `Reply with JSON only: {"title": string, "taunt": string, "style": "BERSERKER" | "POISONER" | "MOUNT_HUNTER"}.\n` +
    `title: a corrupted warlord title that includes the hero name, at most 5 words.\n` +
    `taunt: one short 16-bit arcade boss line, at most 12 words.\n` +
    `style: BERSERKER for attack-heavy heroes, POISONER for flask hoarders, MOUNT_HUNTER for mounted killers.`;
  try {
    const call = ai.run(MODEL, {
      messages: [
        { role: 'system', content: 'You write terse arcade game text. Output a single JSON object and nothing else.' },
        { role: 'user', content: prompt },
      ],
      max_tokens: 120,
    }) as Promise<{ response?: unknown }>;
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000));
    const out = await Promise.race([call, timeout]);
    if (!out) return fallbackRevenant(hero);
    const raw = typeof out.response === 'string' ? out.response : JSON.stringify(out.response ?? '');
    return parse(raw, hero) ?? fallbackRevenant(hero);
  } catch {
    return fallbackRevenant(hero);
  }
}
