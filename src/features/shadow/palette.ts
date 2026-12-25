// The eight colors of a room, in the order in which new phones get them. Red, green and blue come
// first: three phones make white light together. A phone holds a place in this list; the room's
// rotation counter moves everybody on by the same number of places.

export const PALETTE_HUES = [0, 120, 240, 45, 180, 315, 90, 270] as const;

type PaletteHue = (typeof PALETTE_HUES)[number];

/** Human labels make the lighting state useful at a glance. `ink` is readable on the color. */
export const LIGHT_TONES = {
  0: { hue: 0, name: "Red", direction: "Warm edge light", ink: "#fff" },
  45: { hue: 45, name: "Amber", direction: "Soft key light", ink: "#000" },
  90: { hue: 90, name: "Citrine", direction: "Bright fill light", ink: "#000" },
  120: { hue: 120, name: "Green", direction: "Cool edge light", ink: "#000" },
  180: { hue: 180, name: "Cyan", direction: "Clean fill light", ink: "#000" },
  240: { hue: 240, name: "Blue", direction: "Deep contour light", ink: "#fff" },
  270: { hue: 270, name: "Violet", direction: "Low-key accent light", ink: "#fff" },
  315: { hue: 315, name: "Orchid", direction: "Soft contour light", ink: "#fff" },
} as const satisfies Record<
  PaletteHue,
  { hue: PaletteHue; name: string; direction: string; ink: string }
>;

export type LightTone = (typeof LIGHT_TONES)[PaletteHue];

/** One light panel in the room: the place it holds or wants (null: not chosen yet), since when. */
export type Lamp = { id: string; place: number | null; since: number };

/**
 * Who has which place. Two phones never share one while a place is free: if both want the same,
 * the one that had it first keeps it and the other gets the first free place. Every phone works
 * this out from the same shared list, so they all agree.
 */
export function assignPlaces(lamps: Lamp[]): Map<string, number> {
  const inOrder = [...lamps].sort((a, b) => a.since - b.since || (a.id < b.id ? -1 : 1));
  const places = new Map<string, number>();
  const taken = new Set<number>();
  for (const { id, place } of inOrder) {
    if (place === null || taken.has(place)) continue;
    places.set(id, place);
    taken.add(place);
  }
  for (const { id } of inOrder) {
    if (places.has(id)) continue;
    const free = PALETTE_HUES.findIndex((_, index) => !taken.has(index));
    // More phones than colors: start again from the first.
    const place = free === -1 ? places.size % PALETTE_HUES.length : free;
    places.set(id, place);
    taken.add(place);
  }
  return places;
}

export function hueAt(place: number, rotationCounter: number): PaletteHue {
  return PALETTE_HUES[(place + rotationCounter) % PALETTE_HUES.length]!;
}

export function lightToneForHue(hue: number): LightTone {
  return LIGHT_TONES[hue as PaletteHue] ?? LIGHT_TONES[0];
}
