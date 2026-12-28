import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
for (const part of ['backend', 'frontend']) {
  const target = `${root}/${part}/.env`;
  if (existsSync(target)) console.log(`${part}/.env already exists; kept unchanged.`);
  else { let contents = readFileSync(`${root}/${part}/.env.example`, 'utf8');
    if (part === 'backend') contents = contents.replace(/^SESSION_SECRET=$/m, 'SESSION_SECRET=' + randomBytes(48).toString('hex'));
    writeFileSync(target, contents, { mode: 0o600 }); console.log(`Created ${part}/.env.`); }
}
console.log('\nNext: set MONGO_URI in backend/.env, start MongoDB, then run npm run create-admin.');
console.log('Optional development examples: npm run seed. Start both applications: npm run dev.');
