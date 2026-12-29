import { expect, test } from "vitest";
import { decodeScore, encodeScore } from "./file";
import { levelAt, read, SAMPLE_RATE } from "./score";

/** A quiet note that opens into a loud passage from 45 to 70 seconds, with a beat every half second. */
function song() {
  return Float32Array.from({ length: SAMPLE_RATE * 87 }, (_, i) => {
    const time = i / SAMPLE_RATE;
    const open = time >= 45 && time < 70;
    const beat = Math.sin(2 * Math.PI * 60 * time) * Math.exp(-(time % 0.5) * 9);
    const tone =
      Math.sin(2 * Math.PI * 220 * time) +
      Math.sin(2 * Math.PI * 3300 * time) * (open ? 0.6 : 0.05);
    return (open ? 0.35 : 0.09) * tone + (open ? 0.4 : 0) * beat;
  });
}

test("finds the passage where the song opens up, and keeps it in a file", async () => {
  const score = read(song());
  expect(score.duration).toBeCloseTo(87);
  expect(score.peak[0]).toBeCloseTo(45, 0);
  expect(score.peak[1]).toBeCloseTo(70, 0);
  expect(levelAt(score, 55)).toBeGreaterThan(levelAt(score, 20) * 2);

  const file = await encodeScore(score);
  expect(file.length).toBeLessThan(score.energy.length / 4);
  const back = await decodeScore(file.buffer);
  expect(back.peak[0]).toBeCloseTo(score.peak[0], 3);
  expect(back.level).toEqual(score.level);
  const off = back.energy.reduce(
    (most, value, i) => Math.max(most, Math.abs(value - score.energy[i])),
    0,
  );
  expect(off).toBeLessThan(6);
  await expect(decodeScore(new ArrayBuffer(64))).rejects.toThrow("not a score");
});
