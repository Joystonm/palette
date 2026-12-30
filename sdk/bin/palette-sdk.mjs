#!/usr/bin/env node
import { Palette } from "../src/index.js";

const [, , command, ...args] = process.argv;
const task = args.join(" ").trim();

if (command !== "prepare" || !task) {
  console.error('Usage: palette-sdk prepare "Describe the task"');
  process.exit(1);
}

const palette = new Palette();
try {
  const prepared = await palette.prepare(task);
  console.log(JSON.stringify(prepared, null, 2));
} finally {
  await palette.close();
}
