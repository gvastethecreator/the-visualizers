#!/usr/bin/env node
/** `the-visualizers score song.mp3` writes `song.score` next to it. It needs ffmpeg. */
import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { extname } from "node:path";
import { encodeScore } from "./score/file";
import { read, SAMPLE_RATE } from "./score/score";
import { clock } from "./words";

const [command, ...files] = process.argv.slice(2);
if (command !== "score" || !files.length) {
  console.log(
    "Usage: the-visualizers score <song> [more songs]\nWrites <song>.score next to each one. It needs ffmpeg.",
  );
  process.exit(command ? 1 : 0);
}

for (const file of files) {
  try {
    const score = read(await samplesOf(file));
    const out = `${file.slice(0, file.length - extname(file).length)}.score`;
    const packed = await encodeScore(score);
    await writeFile(out, packed);
    const [from, to] = score.peak.map((at) => clock(at + 0.5));
    console.log(`${out}  ${Math.round(packed.length / 1024)} KB, peak from ${from} to ${to}`);
  } catch (error) {
    console.error(`${file}: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}

function samplesOf(file: string) {
  return new Promise<Float32Array>((resolve, reject) => {
    const args = [
      "-v",
      "error",
      "-i",
      file,
      "-vn",
      "-ac",
      "1",
      "-ar",
      String(SAMPLE_RATE),
      "-f",
      "f32le",
      "-",
    ];
    const ffmpeg = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    const parts: Buffer[] = [];
    let said = "";
    ffmpeg.stdout.on("data", (part: Buffer) => parts.push(part));
    ffmpeg.stderr.on("data", (part: Buffer) => (said += part.toString()));
    ffmpeg.on("error", () => reject(new Error("ffmpeg is not installed or not in the PATH.")));
    ffmpeg.on("close", (code) => {
      const all = Buffer.concat(parts);
      if (code || all.length < 4) return reject(new Error(said.trim() || "It has no sound."));
      resolve(
        new Float32Array(all.buffer.slice(all.byteOffset, all.byteOffset + (all.length & ~3))),
      );
    });
  });
}
