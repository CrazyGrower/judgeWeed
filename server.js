import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { openDb } from './src/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'judgeweed.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

export const db = openDb(DB_PATH);
