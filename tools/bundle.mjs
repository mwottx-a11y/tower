// The travelling edition: one script, one stylesheet, the fonts, and a page. For phones, which would otherwise ask for a hundred files one import at a time.
//   npm run bundle        writes dist/   (fetches esbuild with npx; the game itself still needs no build)
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), out = root + 'dist/', bin = process.env.ESBUILD;
const esbuild = (...a) => execFileSync(bin || 'npx', bin ? a : ['--yes', 'esbuild@0.25', ...a], { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] });
rmSync(out, { recursive: true, force: true }); mkdirSync(out + 'css', { recursive: true });
const addons = 'three/addons=./vendor/three/addons', three = 'three=./vendor/three/three.module.min.js';
esbuild('src/main.js', '--bundle', '--format=esm', '--minify', '--target=es2022,safari16,chrome110', '--alias:' + addons, '--alias:' + three, '--legal-comments=eof', '--outfile=dist/game.js');
writeFileSync(out + 'css/all.css', ['base', 'hud', 'screens'].map(n => readFileSync(`${root}css/${n}.css`, 'utf8')).join('\n'));
cpSync(root + 'vendor/fonts', out + 'vendor/fonts', { recursive: true });
let html = readFileSync(root + 'index.html', 'utf8'), n = 0;
const swap = (from, to) => { const next = html.replace(from, to); if (next === html) throw new Error('index.html no longer contains ' + from); html = next; n++; };
swap(/<script type="importmap">.*?<\/script>\n?/s, '');
swap(/(<link rel="stylesheet" href="css\/\w+\.css">\n?)+/, '<link rel="stylesheet" href="css/all.css">\n<link rel="modulepreload" href="game.js">\n');
html = html.replace(/<link rel="modulepreload" href="(src|vendor)[^>]*>\n?/g, '');
swap('src/main.js', 'game.js');
writeFileSync(out + 'index.html', html);
for (const f of readdirSync(out, { recursive: true })) if (statSync(out + f).isFile()) console.log(f.padEnd(44), statSync(out + f).size, 'gz', gzipSync(readFileSync(out + f)).length);
