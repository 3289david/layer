import path from "path";
import fs from "fs";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./public/uploads";

export function ensureUploadDir() {
  const dir = path.resolve(UPLOAD_DIR);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function getUploadPath(filename: string): string {
  return path.join(ensureUploadDir(), filename);
}

export function getPublicUrl(filename: string): string {
  return `/uploads/${filename}`;
}
