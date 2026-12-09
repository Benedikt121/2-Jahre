import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { optimizeVideoFile } from './optimize-videos.mjs';

const PORT = Number(process.env.PORT || 5179);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const IMAGES_DIR = path.join(PROJECT_ROOT, 'public', 'assets', 'images');
const VIDEOS_DIR = path.join(PROJECT_ROOT, 'public', 'assets', 'videos');
const MOODBOARD_DIR = path.join(PROJECT_ROOT, 'Planung', 'wohnung-moodboard');
const VIDEO_BACKUP_DIR = path.join(PROJECT_ROOT, 'Planung', 'videos-raw-backup');

fs.mkdirSync(IMAGES_DIR, { recursive: true });
fs.mkdirSync(VIDEOS_DIR, { recursive: true });
fs.mkdirSync(MOODBOARD_DIR, { recursive: true });
fs.mkdirSync(VIDEO_BACKUP_DIR, { recursive: true });

const SECTIONS = [
  {
    id: 'slide3',
    title: 'Slide 3 · Discord-Profilbilder',
    slots: [
      { id: 'discord-bene', label: 'Discord Profilbild · Bene', kind: 'image', multi: false },
      { id: 'discord-tati', label: 'Discord Profilbild · Tatollini', kind: 'image', multi: false },
    ],
  },
  {
    id: 'slide5',
    title: 'Slide 5 · Berlin (25.–27.10.24)',
    slots: [
      { id: 'berlin', label: 'Berlin Polaroid-Fotos (mehrere wählbar)', kind: 'image', multi: true },
      { id: 'berlin-ski-aggu', label: 'Ski-Aggu Konzert-Video (Polaroid)', kind: 'video', multi: false },
    ],
  },
  {
    id: 'slide6',
    title: 'Slide 6 · Tag 1 Düsseldorf (13.12.24)',
    slots: [
      { id: 'duesseldorf-holo', label: 'Gemeinsames Foto (Holo-Karte)', kind: 'image', multi: false },
    ],
  },
  {
    id: 'slide9',
    title: 'Slide 9 · Konzerte & Festival (Clips)',
    slots: [
      { id: 'konzert-01-ski-aggu-24', label: 'Ski Aggu · 26.10.24 Berlin', kind: 'video', multi: false },
      { id: 'konzert-02-soundclash', label: 'Soundclash · 13.12.24 Düsseldorf', kind: 'video', multi: false },
      { id: 'konzert-03-eli-preiss-25', label: 'Eli Preiss · 08.03.25 Stuttgart', kind: 'video', multi: false },
      { id: 'konzert-04-sampagne-25', label: 'Sampagne · 28.03.25 Berlin Pop-up (Bild)', kind: 'image', multi: false },
      { id: 'konzert-05-levin-liam-25', label: 'Levin Liam · 18.04.25 Berlin', kind: 'video', multi: false },
      { id: 'konzert-06-bhz-25', label: 'BHZ · 29.04.25 Berlin', kind: 'video', multi: false },
      { id: 'konzert-07-pashanim-25', label: 'Pashanim · 15.05.25 Stuttgart', kind: 'video', multi: false },
      { id: 'konzert-08-splash-25', label: 'Splash! · 03.–05.07.25 (mehrere Videos)', kind: 'video', multi: true },
      { id: 'konzert-09-ski-aggu-25', label: 'Ski Aggu · 26.07.25 Berlin', kind: 'video', multi: false },
      { id: 'konzert-10-paula-hartmann-25', label: 'Paula Hartmann · 01.08.25 Berlin', kind: 'video', multi: false },
      { id: 'konzert-11-cro-25', label: 'Cro · 09.08.25 Berlin', kind: 'video', multi: false },
      { id: 'konzert-12-jassin-25', label: 'Jassin · 10.12.25 Stuttgart', kind: 'video', multi: false },
      { id: 'konzert-13-01099-25', label: '01099 · 20.12.25 Berlin', kind: 'video', multi: false },
      { id: 'konzert-14-rin-26', label: 'Rin · 22.07.26 Ludwigsburg', kind: 'video', multi: false },
      { id: 'konzert-15-bhz-26', label: 'BHZ · 27.08.26 Berlin', kind: 'video', multi: false },
      { id: 'konzert-16-sampagne-26', label: 'Sampagne · 23.09.26 Stuttgart', kind: 'video', multi: false },
      { id: 'konzert-17-eli-preiss-26', label: 'Eli Preiss · 26.10.26 Stuttgart', kind: 'video', multi: false },
    ],
  },
  {
    id: 'slide10',
    title: 'Slide 10 · Unsere Reisen (Galerien)',
    slots: [
      { id: 'reise-strassburg', label: 'Straßburg · 14.07.25 (mehrere Fotos)', kind: 'image', multi: true },
      { id: 'reise-hamburg', label: 'Hamburg · 12.–14.12.25 (mehrere Fotos)', kind: 'image', multi: true },
      { id: 'reise-rom', label: 'Rom · 18.–22.08.26 (mehrere Fotos)', kind: 'image', multi: true },
    ],
  },
  {
    id: 'slide11-dates',
    title: 'Slide 11 · Pack 1: Dates (5 Karten)',
    slots: [
      { id: 'card-date-01-weihnachtsmarkt', label: '1 · Weihnachtsmarkt Berlin', kind: 'image', multi: false },
      { id: 'card-date-02-strassburg', label: '2 · Straßburg Städtetrip', kind: 'image', multi: false },
      { id: 'card-date-03-sushi', label: '3 · Veganes Sushi (14.02.26)', kind: 'image', multi: false },
      { id: 'card-date-04-bento-cake', label: '4 · Bento Cake-Workshop', kind: 'image', multi: false },
      { id: 'card-date-05-kunsthaus', label: '5 ★ Holo · Kunst-Haus & Udon', kind: 'image', multi: false },
    ],
  },
  {
    id: 'slide11-food',
    title: 'Slide 11 · Pack 2: Essen (5 Karten)',
    slots: [
      { id: 'card-food-01-maison-karl', label: '1 · Maison Karl (Cheesecake)', kind: 'image', multi: false },
      { id: 'card-food-02-doen-doen', label: '2 · Doen Doen (Burger)', kind: 'image', multi: false },
      { id: 'card-food-03-twosizes', label: '3 · TwoSizes (Tiramisu)', kind: 'image', multi: false },
      { id: 'card-food-04-kicho', label: '4 · Kicho (Udon)', kind: 'image', multi: false },
      { id: 'card-food-05-mariuccia', label: '5 ★ Holo · Mariuccia (Pizza)', kind: 'image', multi: false },
    ],
  },
  {
    id: 'slide11-watch',
    title: 'Slide 11 · Pack 3: Serien & Filme (5 Karten)',
    slots: [
      { id: 'card-watch-01-in-time', label: '1 · In Time', kind: 'image', multi: false },
      { id: 'card-watch-02-spiderman', label: '2 · Spider-Man: Brand New Day', kind: 'image', multi: false },
      { id: 'card-watch-03-om-shanti-om', label: '3 · Om Shanti Om', kind: 'image', multi: false },
      { id: 'card-watch-04-friends', label: '4 · Friends', kind: 'image', multi: false },
      { id: 'card-watch-05-greys-anatomy', label: "5 ★ Holo · Grey's Anatomy", kind: 'image', multi: false },
    ],
  },
  {
    id: 'slide12',
    title: 'Slide 12 · Plattenspieler (6 Cover)',
    slots: [
      { id: 'vinyl-01-btw', label: '01 · btw – Levin Liam', kind: 'image', multi: false },
      { id: 'vinyl-02-august', label: '02 · august – 01099', kind: 'image', multi: false },
      { id: 'vinyl-03-geld', label: '03 · GELD – Longus Mongus', kind: 'image', multi: false },
      { id: 'vinyl-04-hunde', label: '04 · Hunde – Levin Liam', kind: 'image', multi: false },
      { id: 'vinyl-05-reiche-eltern', label: '05 · Reiche Eltern – Makko', kind: 'image', multi: false },
      { id: 'vinyl-06-wein-in-wien', label: '06 · Wein in Wien – Eli Preiss', kind: 'image', multi: false },
    ],
  },
  {
    id: 'slide13-moodboard',
    title: 'Slide 13 · Wohnzimmer-Inspiration (Pinterest)',
    slots: [
      { id: 'mood-room', label: 'Raum-Bilder (einfach alle hier rein – mehrere wählbar)', kind: 'image', dir: 'moodboard', multi: true },
    ],
  },
  {
    id: 'slide13-14',
    title: 'Slide 13 & 14 · Wohnung, Finale & Icon',
    slots: [
      { id: 'room-photo', label: 'Wohnzimmer · Gerahmtes Foto', kind: 'image', multi: false },
      { id: 'finale-avatar-bene', label: 'Finale · Dein Profilbild (Top Artist)', kind: 'image', multi: false },
      { id: 'finale-message', label: 'Finale · Persönliches Video', kind: 'video', multi: false },
      { id: 'app-icon', label: 'Optional · App-Icon (quadratisch)', kind: 'image', multi: false },
    ],
  },
];

const SLOT_MAP = new Map();
for (const sec of SECTIONS) {
  for (const s of sec.slots) SLOT_MAP.set(s.id, s);
}

function getSlotDir(slot) {
  if (slot.dir === 'moodboard') return MOODBOARD_DIR;
  return slot.kind === 'video' ? VIDEOS_DIR : IMAGES_DIR;
}

function getSlotFiles(slot) {
  const dir = getSlotDir(slot);
  const all = fs.readdirSync(dir).filter((f) => f !== '.gitkeep');
  if (slot.multi) {
    const re = new RegExp(`^${slot.id}-(\\d+)\\.[^.]+$`, 'i');
    return all.filter((f) => re.test(f)).sort();
  }
  const re = new RegExp(`^${slot.id}\\.[^.]+$`, 'i');
  return all.filter((f) => re.test(f));
}

function getStatus() {
  const status = {};
  for (const [id, slot] of SLOT_MAP.entries()) {
    status[id] = getSlotFiles(slot);
  }
  return status;
}

const HTML = `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>2 Jahre · Asset-Uploader</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #09090b; color: #fafafa; font-family: -apple-system, BlinkMacSystemFont, sans-serif; padding: 16px 14px 48px; }
    header { max-width: 520px; margin: 0 auto 18px; }
    h1 { font-size: 20px; margin: 0 0 4px; letter-spacing: -0.02em; }
    .sub { font-size: 13px; color: rgba(255,255,255,.55); margin: 0; }
    main { max-width: 520px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
    details { border: 1px solid rgba(255,255,255,.12); border-radius: 16px; background: rgba(255,255,255,.025); overflow: hidden; }
    summary { list-style: none; padding: 14px 16px; font-weight: 600; font-size: 14px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; }
    summary::-webkit-details-marker { display: none; }
    .badge { font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 99px; background: rgba(255,255,255,.08); color: rgba(255,255,255,.7); }
    .badge.done { background: rgba(34,197,94,.18); color: #86efac; }
    .slots { display: flex; flex-direction: column; gap: 8px; padding: 0 12px 12px; }
    .slot { border: 1px solid rgba(255,255,255,.1); border-radius: 12px; padding: 10px 12px; background: rgba(0,0,0,.25); transition: border-color .15s; }
    .slot.armed { border-color: rgba(255,255,255,.45); }
    .slot-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .slot-title { font-size: 13px; font-weight: 500; }
    .slot-meta { font-size: 11px; color: rgba(255,255,255,.45); margin-top: 2px; font-family: ui-monospace, monospace; word-break: break-all; }
    .actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .btn { flex-shrink: 0; padding: 7px 11px; border-radius: 10px; border: none; background: #fff; color: #09090b; font-size: 12px; font-weight: 600; cursor: pointer; display: inline-block; font-family: inherit; }
    .btn.has { background: rgba(255,255,255,.12); color: #fff; }
    .btn.paste { background: rgba(255,255,255,.08); color: rgba(255,255,255,.9); border: 1px solid rgba(255,255,255,.14); }
    .paste-box { margin-top: 8px; padding: 8px 10px; border-radius: 10px; border: 1px dashed rgba(255,255,255,.3); background: rgba(255,255,255,.04); font-size: 12px; color: rgba(255,255,255,.75); outline: none; display: none; }
    .paste-box.show { display: block; }
    input[type=file] { display: none; }
    .prog { margin-top: 8px; font-size: 11px; color: #a1a1aa; display: none; }
    .bar { height: 4px; background: rgba(255,255,255,.12); border-radius: 99px; overflow: hidden; margin-top: 4px; }
    .fill { height: 100%; width: 0%; background: #4ade80; transition: width .12s; }
  </style>
</head>
<body>
  <header>
    <h1>2 Jahre · Asset-Uploader</h1>
    <p class="sub">Wähle eine Kategorie – Dateien (oder Zwischenablage via <strong>Einfügen</strong> / <strong>Strg+V</strong>) werden automatisch umbenannt in <code>public/assets/</code> gespeichert.</p>
  </header>
  <main id="app"></main>
  <script>
    const SECTIONS = ${JSON.stringify(SECTIONS)};
    let STATUS = {};
    let ARMED = null;

    function extFromMime(mime, kind) {
      const map = {
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp',
        'image/avif': '.avif',
        'image/gif': '.gif',
        'image/heic': '.heic',
        'video/mp4': '.mp4',
        'video/quicktime': '.mov',
        'video/webm': '.webm',
      };
      return map[mime] || (kind === 'video' ? '.mp4' : '.png');
    }

    async function fetchStatus() {
      const r = await fetch('/api/status');
      STATUS = await r.json();
      render();
    }

    function uploadOne(slotId, file, onProgress) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const name = file.name || ('clipboard' + extFromMime(file.type, 'image'));
        xhr.open('POST', '/api/upload?slot=' + encodeURIComponent(slotId) + '&name=' + encodeURIComponent(name));
        xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
        xhr.onload = () => xhr.status === 200 ? resolve(JSON.parse(xhr.responseText)) : reject(new Error('HTTP ' + xhr.status));
        xhr.onerror = () => reject(new Error('Netzwerkfehler'));
        xhr.send(file);
      });
    }

    async function handleFiles(slot, files, prog, ptext, fill) {
      const list = [...files].filter(Boolean);
      if (!list.length) return;
      prog.style.display = 'block';
      fill.style.width = '0%';
      try {
        for (let i = 0; i < list.length; i++) {
          ptext.textContent = 'Lädt ' + (i + 1) + '/' + list.length + '…';
          await uploadOne(slot.id, list[i], (pct) => {
            fill.style.width = pct + '%';
            ptext.textContent = pct >= 100 && slot.kind === 'video'
              ? 'Optimiere Video für iOS (720p MP4)…'
              : 'Lädt ' + (i + 1) + '/' + list.length + ' (' + pct + '%)';
          });
        }
        ptext.textContent = 'Gespeichert!';
        await fetchStatus();
      } catch (err) {
        ptext.textContent = 'Fehler: ' + err.message;
      }
    }

    function extractClipboardFiles(clipboardData, slot) {
      const out = [];
      if (!clipboardData) return out;
      const items = [...(clipboardData.items || [])];
      for (const item of items) {
        if (item.kind === 'file') {
          const f = item.getAsFile();
          if (!f) continue;
          const okKind = slot.kind === 'video'
            ? f.type.startsWith('video/')
            : f.type.startsWith('image/') || !f.type;
          if (okKind) {
            const named = f.name ? f : new File([f], 'clipboard' + extFromMime(f.type, slot.kind), { type: f.type });
            out.push(named);
          }
        }
      }
      return out;
    }

    window.addEventListener('paste', (e) => {
      if (!ARMED) return;
      const files = extractClipboardFiles(e.clipboardData, ARMED.slot);
      if (!files.length) return;
      e.preventDefault();
      handleFiles(ARMED.slot, files, ARMED.prog, ARMED.ptext, ARMED.fill);
    });

    function render() {
      const openIds = new Set([...document.querySelectorAll('details[open]')].map(d => d.dataset.id));
      const app = document.getElementById('app');
      app.innerHTML = '';

      for (const sec of SECTIONS) {
        const filled = sec.slots.filter(s => (STATUS[s.id] || []).length > 0).length;
        const det = document.createElement('details');
        det.dataset.id = sec.id;
        if (openIds.has(sec.id)) det.open = true;

        const sum = document.createElement('summary');
        sum.innerHTML = '<span>' + sec.title + '</span><span class="badge ' + (filled === sec.slots.length ? 'done' : '') + '">' + filled + ' / ' + sec.slots.length + '</span>';
        det.appendChild(sum);

        const wrap = document.createElement('div');
        wrap.className = 'slots';

        for (const slot of sec.slots) {
          const files = STATUS[slot.id] || [];
          const has = files.length > 0;
          const card = document.createElement('div');
          card.className = 'slot';

          const metaText = has
            ? '✓ ' + (files.length <= 2 ? files.join(', ') : files.length + ' Dateien (' + files[0] + ' …)')
            : (slot.dir === 'moodboard' ? 'Planung/wohnung-moodboard/' : slot.kind === 'video' ? 'videos/' : 'images/') + slot.id + (slot.multi ? '-01…' : '');

          card.innerHTML =
            '<div class="slot-top">' +
              '<div>' +
                '<div class="slot-title">' + slot.label + '</div>' +
                '<div class="slot-meta">' + metaText + '</div>' +
              '</div>' +
              '<div class="actions">' +
                (slot.kind === 'image' ? '<button type="button" class="btn paste">Einfügen</button>' : '') +
                '<label class="btn ' + (has ? 'has' : '') + '">' +
                  (slot.multi ? (has ? '+ Mehr' : 'Wählen') : (has ? 'Ersetzen' : 'Wählen')) +
                  '<input type="file" ' + (slot.multi ? 'multiple ' : '') + 'accept="' + (slot.kind === 'video' ? 'video/*,.mov,.mp4' : 'image/*,.heic,.webp,.png,.jpg,.jpeg') + '" />' +
                '</label>' +
              '</div>' +
            '</div>' +
            '<div class="paste-box" contenteditable="true" spellcheck="false">Hier tippen → Einsetzen (oder Strg+V)</div>' +
            '<div class="prog"><span class="ptext"></span><div class="bar"><div class="fill"></div></div></div>';

          const input = card.querySelector('input');
          const pasteBtn = card.querySelector('.paste');
          const pasteBox = card.querySelector('.paste-box');
          const prog = card.querySelector('.prog');
          const ptext = card.querySelector('.ptext');
          const fill = card.querySelector('.fill');

          const armSlot = () => {
            document.querySelectorAll('.slot.armed').forEach(el => el.classList.remove('armed'));
            card.classList.add('armed');
            ARMED = { slot, prog, ptext, fill };
          };

          card.addEventListener('click', armSlot);

          input.onchange = () => handleFiles(slot, input.files, prog, ptext, fill);

          pasteBox.addEventListener('paste', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const pasted = extractClipboardFiles(e.clipboardData, slot);
            pasteBox.textContent = 'Hier tippen → Einsetzen (oder Strg+V)';
            if (!pasted.length) {
              prog.style.display = 'block';
              ptext.textContent = 'Kein passendes ' + (slot.kind === 'video' ? 'Video' : 'Bild') + ' in der Zwischenablage.';
              return;
            }
            pasteBox.classList.remove('show');
            handleFiles(slot, pasted, prog, ptext, fill);
          });

          if (pasteBtn) pasteBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            armSlot();
            if (navigator.clipboard && navigator.clipboard.read) {
              try {
                const items = await navigator.clipboard.read();
                const collected = [];
                for (const item of items) {
                  const matchType = item.types.find(t =>
                    slot.kind === 'video' ? t.startsWith('video/') : t.startsWith('image/')
                  );
                  if (matchType) {
                    const blob = await item.getType(matchType);
                    collected.push(new File([blob], 'clipboard' + extFromMime(matchType, slot.kind), { type: matchType }));
                  }
                }
                if (collected.length) {
                  await handleFiles(slot, collected, prog, ptext, fill);
                  return;
                }
                prog.style.display = 'block';
                ptext.textContent = 'Kein passendes ' + (slot.kind === 'video' ? 'Video' : 'Bild') + ' in der Zwischenablage.';
                return;
              } catch {
                // Fallback über Paste-Feld (z. B. über http:// am iPhone)
              }
            }
            pasteBox.classList.add('show');
            pasteBox.focus();
          });

          wrap.appendChild(card);
        }

        det.appendChild(wrap);
        app.appendChild(det);
      }
    }

    fetchStatus();
  </script>
</body>
</html>`;

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(HTML);
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/status') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(getStatus()));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/upload') {
    const slotId = url.searchParams.get('slot') || '';
    const origName = url.searchParams.get('name') || '';
    const slot = SLOT_MAP.get(slotId);
    if (!slot) {
      res.writeHead(400);
      res.end('Unknown slot');
      return;
    }

    const dir = getSlotDir(slot);
    const rawExt = path.extname(origName).toLowerCase();
    const defaultExt = slot.kind === 'video' ? '.mp4' : '.jpg';
    const ext = /^\.[a-z0-9]{2,5}$/.test(rawExt) ? rawExt : defaultExt;

    if (slot.kind === 'video') {
      let baseTarget = slot.id;
      if (slot.multi) {
        const existing = getSlotFiles(slot);
        let maxNum = 0;
        for (const f of existing) {
          const m = f.match(/-(\d+)\.[^.]+$/);
          if (m) maxNum = Math.max(maxNum, Number(m[1]));
        }
        baseTarget = `${slot.id}-${String(maxNum + 1).padStart(2, '0')}`;
      }
      const rawBackupPath = path.join(VIDEO_BACKUP_DIR, `${baseTarget}${ext}`);
      const targetName = `${baseTarget}.mp4`;
      const finalMp4Path = path.join(VIDEOS_DIR, targetName);
      const ws = fs.createWriteStream(rawBackupPath);
      req.pipe(ws);

      ws.on('finish', async () => {
        try {
          console.log(`OPTIMIZING VIDEO: ${baseTarget}${ext} -> ${targetName} ...`);
          if (!slot.multi) {
            for (const oldFile of getSlotFiles(slot)) {
              if (oldFile !== targetName) {
                fs.rmSync(path.join(VIDEOS_DIR, oldFile), { force: true });
              }
            }
          }
          const bytes = await optimizeVideoFile(rawBackupPath, finalMp4Path);
          const mb = (bytes / 1048576).toFixed(2);
          console.log(`SAVED & OPTIMIZED: ${targetName} (${mb} MB)`);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ saved: targetName, sizeMB: mb }));
        } catch (err) {
          console.error('OPTIMIZE_ERROR:', err);
          res.writeHead(500);
          res.end('Video optimization error');
        }
      });

      ws.on('error', (err) => {
        console.error('WRITE_ERROR:', err);
        res.writeHead(500);
        res.end('Write error');
      });
      return;
    }

    let targetName;
    if (slot.multi) {
      const existing = getSlotFiles(slot);
      let maxNum = 0;
      for (const f of existing) {
        const m = f.match(/-(\d+)\.[^.]+$/);
        if (m) maxNum = Math.max(maxNum, Number(m[1]));
      }
      targetName = `${slot.id}-${String(maxNum + 1).padStart(2, '0')}${ext}`;
    } else {
      for (const oldFile of getSlotFiles(slot)) {
        fs.rmSync(path.join(dir, oldFile), { force: true });
      }
      targetName = `${slot.id}${ext}`;
    }

    const destPath = path.join(dir, targetName);
    const ws = fs.createWriteStream(destPath);
    req.pipe(ws);

    ws.on('finish', () => {
      console.log(`SAVED: ${targetName}`);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ saved: targetName }));
    });

    ws.on('error', (err) => {
      console.error('WRITE_ERROR:', err);
      res.writeHead(500);
      res.end('Write error');
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\nAsset-Uploader läuft auf Port ${PORT}:`);
  console.log(`  ➜ Local:   http://localhost:${PORT}`);
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs || []) {
      if (a.family === 'IPv4' && !a.internal) {
        console.log(`  ➜ ${name}: http://${a.address}:${PORT}`);
      }
    }
  }
  console.log('\nBeenden mit Strg+C\n');
});
