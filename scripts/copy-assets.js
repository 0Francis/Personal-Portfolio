import { cp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const destination = resolve(root, 'dist/assets/images');
await mkdir(destination, { recursive: true });
await cp(resolve(root, 'assets/images'), destination, { recursive: true });
