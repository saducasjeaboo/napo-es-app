#!/usr/bin/env node
/**
 * Picks one desktop target and writes it to src/app-config.json.
 *
 * Usage: node scripts/prepare.js <public|admin|dev>
 *
 * The generated file is packaged inside the app, so the same shell can be
 * built as the public site app, the admin panel app or NES Dev without any
 * runtime switches or command-line arguments for the visitor to get wrong.
 */
const fs = require('fs');
const path = require('path');

const targetsDir = path.join(__dirname, '..', 'src', 'targets');
const target = process.argv[2];

if (!target) {
  console.error('Usage: node scripts/prepare.js <target>');
  process.exit(1);
}

const targetFile = path.join(targetsDir, target + '.json');
if (!fs.existsSync(targetFile)) {
  const available = fs
    .readdirSync(targetsDir)
    .filter((file) => file.endsWith('.json'))
    .map((file) => path.basename(file, '.json'))
    .join(', ');
  console.error('Unknown target "' + target + '". Available: ' + available);
  process.exit(1);
}

const config = Object.assign(JSON.parse(fs.readFileSync(targetFile, 'utf8')), { target });
fs.writeFileSync(
  path.join(__dirname, '..', 'src', 'app-config.json'),
  JSON.stringify(config, null, 2) + '\n'
);

console.log('Prepared "' + target + '": ' + config.title + ' -> ' + config.url);
