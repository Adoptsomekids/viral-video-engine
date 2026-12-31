#!/usr/bin/env node
// preparar.mjs: revisa que este todo para hacer videos. Con --instalar baja ffmpeg y con --voces las voces de los personajes, todo a ~/.herramientas-video (sin permisos de administrador).
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buscarChrome } from './comun/chrome.mjs';
import { buscarFfmpeg, CARPETA } from './comun/ffmpeg.mjs';
import { LUGAR, PESO, bajar, instalado } from './comun/locutor.mjs';

const nodo = Number(process.versions.node.split('.')[0]);
if (process.argv.includes('--instalar') && !buscarFfmpeg()) {
  mkdirSync(CARPETA, { recursive: true });
  if (!existsSync(join(CARPETA, 'package.json'))) writeFileSync(join(CARPETA, 'package.json'), '{ "name": "herramientas-video", "private": true }\n');
  console.log(`Bajando ffmpeg (unos 80 MB) a ${CARPETA} ...`);
  const r = spawnSync('npm install ffmpeg-static@5 --no-audit --no-fund --loglevel=error', { cwd: CARPETA, shell: true, stdio: 'inherit' });
  if (r.status !== 0 || !buscarFfmpeg()) console.error('No se pudo bajar ffmpeg con npm. Alternativa en Windows: winget install Gyan.FFmpeg   |   Mac: brew install ffmpeg   |   Linux: sudo apt install ffmpeg');
}
if (process.argv.includes('--voces') && !instalado()) {
  console.log(`Bajando las voces (${PESO}, una sola vez) a ${LUGAR} ... Con una conexion lenta puede tardar varios minutos; si se corta, el mismo comando sigue desde donde quedo.`);
  try { await bajar(); } catch (e) { console.error('ERROR ' + e.message); }
}
const uv = spawnSync('uv --version', { shell: true, encoding: 'utf8' });
const filas = [
  ['Node 22 o mas', nodo >= 22, process.version, 'Instalalo desde https://nodejs.org'],
  ['Chrome o Edge', !!buscarChrome(), buscarChrome(), 'Instala Google Chrome'],
  ['ffmpeg', !!buscarFfmpeg(), buscarFfmpeg(), `node "${process.argv[1]}" --instalar`],
  ['Voces (opcional, para que los personajes hablen)', instalado(), LUGAR, `${PESO}, una sola vez: node "${process.argv[1]}" --voces`],
  ['uv (opcional: subtitulos automaticos)', uv.status === 0, (uv.stdout || '').trim(), 'Windows: winget install astral-sh.uv   |   Mac/Linux: https://docs.astral.sh/uv/'],
];
for (const [n, ok, donde, como] of filas) console.log(`${ok ? 'OK    ' : 'FALTA '} ${n}: ${ok ? donde : como}`);
process.exitCode = filas.slice(0, 3).every((f) => f[1]) ? 0 : 1;
