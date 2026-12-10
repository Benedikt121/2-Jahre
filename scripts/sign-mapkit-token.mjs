#!/usr/bin/env node
/**
 * Signiert aus deiner Apple MapKit JS .p8-Datei lokal ein ES256-JWT (1 Jahr gültig)
 * und schreibt es direkt als VITE_APPLE_MAPKIT_TOKEN in die gitignorierte .env-Datei.
 *
 * Aufruf:
 *   node scripts/sign-mapkit-token.mjs <pfad-zur.p8> <TEAM_ID> <KEY_ID>
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const [, , p8PathArg, teamId, keyIdArg] = process.argv;

if (!p8PathArg || !teamId) {
  console.error(
    'Aufruf: node scripts/sign-mapkit-token.mjs <pfad-zur.p8> <TEAM_ID> [KEY_ID]'
  );
  process.exit(1);
}

const p8Path = path.resolve(p8PathArg);
if (!fs.existsSync(p8Path)) {
  console.error(`Datei nicht gefunden: ${p8Path}`);
  process.exit(1);
}

// Key ID automatisch aus dem Apple-Dateinamen AuthKey_XXXXXXXXXX.p8 extrahieren, falls nicht angegeben
const match = path.basename(p8Path).match(/AuthKey_([A-Z0-9]+)\.p8$/i);
const keyId = keyIdArg || match?.[1];
if (!keyId) {
  console.error(
    'Konnte KEY_ID nicht aus dem Dateinamen lesen. Bitte als 3. Argument angeben.'
  );
  process.exit(1);
}

const privateKey = fs.readFileSync(p8Path, 'utf8');
const now = Math.floor(Date.now() / 1000);
const oneYear = 365 * 24 * 60 * 60;

const header = {
  alg: 'ES256',
  typ: 'JWT',
  kid: keyId,
};

const payload = {
  iss: teamId,
  iat: now,
  exp: now + oneYear,
};

const base64url = (input) =>
  Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

const signingInput = `${base64url(JSON.stringify(header))}.${base64url(
  JSON.stringify(payload)
)}`;

const signature = crypto.sign('sha256', Buffer.from(signingInput), {
  key: privateKey,
  dsaEncoding: 'ieee-p1363',
});

const jwt = `${signingInput}.${base64url(signature)}`;

const envPath = path.resolve('.env');
let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const line = `VITE_APPLE_MAPKIT_TOKEN=${jwt}`;

if (/^VITE_APPLE_MAPKIT_TOKEN=.*$/m.test(envContent)) {
  envContent = envContent.replace(/^VITE_APPLE_MAPKIT_TOKEN=.*$/m, line);
} else {
  envContent = `${envContent.trimEnd()}${envContent.trim() ? '\n' : ''}${line}\n`;
}

fs.writeFileSync(envPath, envContent, 'utf8');
console.log(`✓ MapKit JS Token (gültig 1 Jahr, kid=${keyId}) in .env gespeichert!`);
