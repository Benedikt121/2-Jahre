import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import ffmpegPath from 'ffmpeg-static';

const execFileAsync = promisify(execFile);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const VIDEOS_DIR = path.join(PROJECT_ROOT, 'public', 'assets', 'videos');
const BACKUP_DIR = path.join(PROJECT_ROOT, 'Planung', 'videos-raw-backup');

/**
 * Komprimiert ein Video in ein kompaktes, iOS-Safari-optimiertes MP4
 * (720p max. kurze Seite, H.264 yuv420p, AAC 128k, +faststart).
 */
export async function optimizeVideoFile(inputPath, outputMp4Path) {
  if (!ffmpegPath) {
    throw new Error('ffmpeg-static Binary wurde nicht gefunden.');
  }

  const tmpOut = `${outputMp4Path}.tmp.mp4`;

  const args = [
    '-y',
    '-i', inputPath,
    '-vf', "scale='if(gt(iw,ih),-2,min(720,iw))':'if(gt(iw,ih),min(720,ih),-2)'",
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '24',
    '-pix_fmt', 'yuv420p',
    '-profile:v', 'high',
    '-level', '4.0',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-ar', '44100',
    '-movflags', '+faststart',
    tmpOut,
  ];

  await execFileAsync(ffmpegPath, args, { maxBuffer: 10 * 1024 * 1024 });
  fs.renameSync(tmpOut, outputMp4Path);

  return fs.statSync(outputMp4Path).size;
}

async function runCli() {
  fs.mkdirSync(VIDEOS_DIR, { recursive: true });
  fs.mkdirSync(BACKUP_DIR, { recursive: true });

  const files = fs
    .readdirSync(VIDEOS_DIR)
    .filter((f) => /\.(mov|mp4|m4v)$/i.test(f) && !f.endsWith('.tmp.mp4'))
    .sort();

  if (files.length === 0) {
    console.log('Keine Videos in public/assets/videos/ gefunden.');
    return;
  }

  for (const file of files) {
    const fullPath = path.join(VIDEOS_DIR, file);
    const stat = fs.statSync(fullPath);
    const origMB = (stat.size / 1048576).toFixed(2);
    const baseName = file.replace(/\.[^.]+$/, '');
    const targetName = `${baseName}.mp4`;
    const targetPath = path.join(VIDEOS_DIR, targetName);

    // Bereits kleine MP4s (< 12 MB) überspringen, außer --force ist gesetzt
    const force = process.argv.includes('--force');
    if (!force && file.toLowerCase().endsWith('.mp4') && stat.size < 12 * 1024 * 1024) {
      console.log(`SKIP ${file.padEnd(32)} (${origMB} MB – bereits kompakt)`);
      continue;
    }

    // Roh-Original außerhalb von Git sichern
    const backupPath = path.join(BACKUP_DIR, file);
    if (!fs.existsSync(backupPath)) {
      fs.copyFileSync(fullPath, backupPath);
    }

    process.stdout.write(`OPT  ${file.padEnd(32)} (${origMB} MB) -> `);
    const newBytes = await optimizeVideoFile(backupPath, targetPath);
    const newMB = (newBytes / 1048576).toFixed(2);
    console.log(`${targetName} (${newMB} MB)`);

    // Ursprüngliche .mov/.m4v entfernen, wenn jetzt .mp4 vorliegt
    if (fullPath !== targetPath && fs.existsSync(fullPath)) {
      fs.rmSync(fullPath, { force: true });
    }
  }

  console.log('\nAlle Videos optimiert (Originale gesichert in Planung/videos-raw-backup/).');
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  runCli().catch((err) => {
    console.error('Video-Optimierung fehlgeschlagen:', err);
    process.exit(1);
  });
}
