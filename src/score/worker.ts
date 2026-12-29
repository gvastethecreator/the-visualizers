import { read } from "./score";

self.onmessage = ({ data }: MessageEvent<Float32Array>) => {
  const score = read(data);
  self.postMessage(score, { transfer: [score.energy.buffer, score.level.buffer] });
};
