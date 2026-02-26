import fs from "fs";
import path from "path";

const logPath = path.join(process.cwd(), "logs", "security.log");

export function writeLog(event: string, email: string) {
  const entry = `${new Date().toISOString()} | ${event} | ${email}\n`;
  fs.appendFileSync(logPath, entry);
}