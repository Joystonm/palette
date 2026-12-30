import { cpSync, mkdirSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const mcpRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const projectRoot = path.resolve(mcpRoot, "..");
const sourceJson = path.join(projectRoot, "src", "data", "skills.json");
const sourceDownloads = path.join(projectRoot, "skills", "downloads");
const targetData = path.join(mcpRoot, "data");
const targetJson = path.join(targetData, "skills.json");
const targetDownloads = path.join(targetData, "downloads");

if (!existsSync(sourceJson) || !statSync(sourceJson).isFile()) {
  throw new Error(`Missing source data at ${sourceJson}`);
}
if (!existsSync(sourceDownloads) || !statSync(sourceDownloads).isDirectory()) {
  throw new Error(`Missing source downloads at ${sourceDownloads}`);
}

mkdirSync(targetData, { recursive: true });
cpSync(sourceJson, targetJson);
cpSync(sourceDownloads, targetDownloads, { recursive: true });
console.log(`Snapshotted skill index and ${existsSync(targetDownloads) ? "downloads" : "files"} into ${targetData}`);
