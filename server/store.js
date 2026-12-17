import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = path.join(__dirname, 'db.json');

// Serialize writes so rapid requests never interleave file writes
let writeQueue = Promise.resolve();

export async function readDb() {
  const raw = await fs.readFile(DB_PATH, 'utf-8');
  const parsed = JSON.parse(raw);
  return {
    budget: parsed.budget || {},
    goals: Array.isArray(parsed.goals) ? parsed.goals : [],
    transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
  };
}

export function writeDb(nextData) {
  writeQueue = writeQueue.then(async () => {
    const formatted = JSON.stringify(nextData, null, 2);
    await fs.writeFile(DB_PATH, `${formatted}\n`, 'utf-8');
    return nextData;
  });
  return writeQueue;
}
