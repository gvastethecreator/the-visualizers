/** The matrix that takes the light of a piece from its own colour to another one. */
export const PLAIN = [1, 0, 0, 0, 1, 0, 0, 0, 1] as const;

export function tintOf(own: string, wanted: string | undefined): readonly number[] {
  if (!wanted) return PLAIN;
  const [from, to] = [polar(own), polar(wanted)];
  // Around the greys, so white stays white. A colour with less in it leaves the light paler.
  const angle = to.angle - from.angle;
  const pale = Math.min(1.15, to.amount / from.amount);
  const c = Math.cos(angle) * pale;
  const s = (Math.sin(angle) * pale) / Math.sqrt(3);
  const grey = (1 - c) / 3;
  return [c + grey, grey + s, grey - s, grey - s, c + grey, grey + s, grey + s, grey - s, c + grey];
}

/** Any colour that CSS knows, as an angle around the greys and how far from them. */
function polar(color: string) {
  const ink = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  ink.canvas.width = ink.canvas.height = 1;
  ink.fillStyle = color;
  ink.fillRect(0, 0, 1, 1);
  const [r, g, b] = [...ink.getImageData(0, 0, 1, 1).data].map((value) => (value / 255) ** 2.2);
  const x = r - (g + b) / 2;
  const y = ((g - b) * Math.sqrt(3)) / 2;
  return { angle: Math.atan2(y, x), amount: Math.hypot(x, y) / (Math.max(r, g, b) || 1) };
}
