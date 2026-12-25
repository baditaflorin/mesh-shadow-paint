import { describe, expect, it } from "vitest";
import {
  assignPlaces,
  hueAt,
  lightToneForHue,
  PALETTE_HUES,
} from "../../src/features/shadow/palette";

const lamp = (id: string, since: number, place: number | null = null) => ({ id, since, place });

describe("Shadow Paint palette", () => {
  it("gives the first three phones red, green and blue", () => {
    const places = assignPlaces([lamp("c", 3), lamp("a", 1), lamp("b", 2)]);
    const names = ["a", "b", "c"].map((id) => lightToneForHue(hueAt(places.get(id)!, 0)).name);
    expect(names).toEqual(["Red", "Green", "Blue"]);
  });

  it("keeps a chosen color, and a new phone gets the first free one", () => {
    const places = assignPlaces([lamp("a", 5, 2), lamp("b", 1, 0), lamp("new", 9)]);
    expect(Object.fromEntries(places)).toEqual({ a: 2, b: 0, new: 1 });
  });

  it("lets the phone that had a color first keep it when two want the same", () => {
    const places = assignPlaces([lamp("late", 9, 4), lamp("early", 1, 4)]);
    expect(places.get("early")).toBe(4);
    expect(places.get("late")).toBe(0);
  });

  it("gives eight phones eight colors, and a ninth still gets one", () => {
    const phones = Array.from({ length: 9 }, (_, i) => lamp(`phone-${i}`, i));
    expect(new Set(assignPlaces(phones.slice(0, 8)).values()).size).toBe(PALETTE_HUES.length);
    expect(PALETTE_HUES[assignPlaces(phones).get("phone-8")!]).toBeDefined();
  });

  it("moves every phone on together, so rotated colors stay different", () => {
    expect(hueAt(0, 1)).toBe(120);
    expect(hueAt(7, 1)).toBe(0);
    expect(new Set(PALETTE_HUES.map((_, place) => hueAt(place, 3))).size).toBe(8);
  });

  it("exposes a human-readable label for every hue", () => {
    for (const hue of PALETTE_HUES) {
      const tone = lightToneForHue(hue);
      expect(tone.hue).toBe(hue);
      expect(tone.name.length).toBeGreaterThan(0);
      expect(tone.direction.length).toBeGreaterThan(0);
    }
  });
});
