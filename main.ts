// Cutest Cat Photo Contest — make.fun entry.
//
// Writes the finished kitten photograph to /output/entry.png.
// The image is shipped with this repository (cat.png): a tiny
// orange-and-white kitten with huge round curious eyes, head tilted
// slightly as it gazes straight into the camera, ears perked, nestled
// on a soft cream knitted blanket in gentle window light — one plain,
// warm, candid moment of a kitten that is hard to resist.
//
// Deterministic: Node 22 stdlib only, no network, no clock, no randomness.
// The program copies the shipped image and then reads it back to verify
// the gate limits (whole PNG, at most 1 MiB, at most 1024 x 1024 pixels).

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const MAX_DIMENSION = 1024;

// PNG signature (8 bytes) + IHDR chunk: length (4) + "IHDR" (4) +
// width (4, big-endian) + height (4, big-endian).
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function pngDimensions(buffer) {
  if (buffer.length < 33) {
    throw new Error("file too short to be a PNG");
  }
  if (!buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error("not a PNG file");
  }
  if (buffer.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("PNG is missing its IHDR chunk");
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function checkGate(buffer, label) {
  if (buffer.length === 0) {
    throw new Error(`${label} is empty`);
  }
  if (buffer.length > MAX_BYTES) {
    throw new Error(`${label} is ${buffer.length} bytes, over the 1 MiB limit`);
  }
  const { width, height } = pngDimensions(buffer);
  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    throw new Error(`${label} is ${width}x${height}, over the 1024x1024 limit`);
  }
  return { width, height };
}

function main() {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = join(here, "cat.png");
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const output = join(outputDir, "entry.png");

  const input = readFileSync(source);
  const inputDimensions = checkGate(input, "cat.png");

  mkdirSync(outputDir, { recursive: true });
  copyFileSync(source, output);

  // Read-back verification of exactly what was written.
  const written = readFileSync(output);
  if (!written.equals(input)) {
    throw new Error("entry.png differs from cat.png after copy");
  }
  if (statSync(output).size !== input.length) {
    throw new Error(
      `entry.png is ${statSync(output).size} bytes, expected ${input.length} bytes`,
    );
  }
  const dimensions = checkGate(written, "entry.png");
  if (dimensions.width !== inputDimensions.width || dimensions.height !== inputDimensions.height) {
    throw new Error("entry.png dimensions differ from cat.png after copy");
  }

  console.log(
    `Wrote ${output}: PNG ${dimensions.width}x${dimensions.height}, ${written.length} bytes (source ${input.length} bytes)`,
  );
}

main();
