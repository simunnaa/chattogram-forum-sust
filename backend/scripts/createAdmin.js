require('dotenv').config({ quiet: true });
const readline = require('node:readline/promises');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const { Admin } = require('../models');
const { validatePassword } = require('../lib/validation');
async function createAdmin({ username, password, name, role = 'superadmin' }) {
  if (typeof username !== 'string' || !/^[a-zA-Z0-9._-]{3,64}$/.test(username.trim())) throw new Error('Use a username of 3–64 letters, numbers, dots, underscores or hyphens.');
  validatePassword(password);
  const normalized = username.trim().toLowerCase();
  if (await Admin.exists({ username: normalized })) throw new Error('This admin already exists; the bootstrap command never resets an existing password.');
  const admin = await Admin.create({ username: normalized, name: (name || normalized).trim(), password: await bcrypt.hash(password, 12), role, active: true });
  return { id: String(admin._id), username: admin.username, role: admin.role };
}
function hiddenPassword(prompt) {
  return new Promise((resolve, reject) => {
    const input = process.stdin, output = process.stdout;
    if (!input.isTTY) return reject(new Error('Set ADMIN_PASSWORD in your private environment when stdin is not a terminal.'));
    output.write(prompt); input.setRawMode(true); input.resume(); input.setEncoding('utf8');
    let value = '';
    const finish = () => { input.setRawMode(false); input.pause(); input.removeListener('data', listener); output.write('\n'); };
    const listener = chunk => { for (const char of chunk) {
      if (char === '\u0003') { finish(); reject(new Error('Cancelled.')); return; }
      if (char === '\r' || char === '\n') { finish(); resolve(value); return; }
      if (char === '\u007f' || char === '\b') { value = value.slice(0, -1); continue; }
      if (char >= ' ') value += char;
    } };
    input.on('data', listener);
  });
}
async function main() {
  let username = process.env.ADMIN_USERNAME, password = process.env.ADMIN_PASSWORD, name = process.env.ADMIN_NAME;
  if ((!username || !name) && process.stdin.isTTY) {
    const reader = readline.createInterface({ input: process.stdin, output: process.stdout });
    if (!username) username = await reader.question('Admin username: ');
    if (!name) name = await reader.question('Display name: ');
    reader.close();
  }
  if (!password) password = await hiddenPassword('Admin password (hidden; 12+ characters, uppercase, lowercase and number): ');
  await connectDB();
  const result = await createAdmin({ username, password, name });
  console.log(`Admin ${result.username} created. Remove ADMIN_PASSWORD from the environment after bootstrap.`);
}
if (require.main === module) main().catch(error => { console.error(`Could not create admin: ${error.message}`); process.exitCode = 1; }).finally(() => mongoose.disconnect());
module.exports = { createAdmin };
