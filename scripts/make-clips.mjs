// Crea le clip leggere per il sito dai trailer originali (src/assets/trailers, non in git).
// Uso: node scripts/make-clips.mjs [filtro]   es. "node scripts/make-clips.mjs jasmine" rifà solo quelle
// Clip in loop con dissolvenza (audio solo per l'hero, attivabile con Sound on), H.264 con faststart, in public/videos/.
// Una clip può essere un tratto continuo (start/dur) o un montaggio di inquadrature da più trailer (shots), con la musica continua di un trailer (audio).
// I trailer senza link Vimeo hanno anche una versione web completa (720p con audio) per il player.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const ffmpeg = require('@ffmpeg-installer/ffmpeg').path;

const SRC = 'src/assets/trailers';
const OUT = 'public/videos';
const only = process.argv[2];
// Durata di un file in secondi, letta dall'intestazione di ffmpeg
const duration = (file) => {
  let out = '';
  try {
    execFileSync(ffmpeg, ['-hide_banner', '-i', file], { stdio: 'pipe' });
  } catch (e) {
    out = String(e.stderr);
  }
  const [, h, m, sec] = out.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return +h * 3600 + +m * 60 + +sec;
};
const find = (prefix) => {
  const file = fs.readdirSync(SRC).find((f) => f.startsWith(prefix));
  if (!file) throw new Error(`Trailer non trovato: ${prefix}*`);
  return path.join(SRC, file);
};

// Hero: due montaggi del proprietario (dicembre 2026), ognuno in versione orizzontale e verticale montata apposta.
// La pagina mostra a ogni visita l'altro rispetto alla volta prima. Tutti e quattro aprono con lo stesso drone
// su Villa Arvedi, così il fermo immagine è uno solo per formato e l'alt della hero resta vero.
// Il master ha l'audio a circa -7 LUFS con picchi oltre 0: loudnorm lo porta a -16 LUFS, picco -1,5 dBTP.
const heroAudio = 'aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-1.5:LRA=11';

// Qualità dell'hero: un montaggio con un taglio ogni battito è il materiale più difficile da comprimere.
// Leggera riduzione della grana (hqdn3d) prima di scalare: il rumore dei trailer 1080p consumava i bit;
// aq-mode=3 protegge cieli e zone scure dalle bande; CRF più basso di prima (era 28 / 30, sgranato)
const heroQuality = { denoise: '2:1.5:3:3', x264: 'aq-mode=3:aq-strength=0.9' };

// Codec dell'hero, dal più efficiente: la pagina sceglie il primo che il dispositivo decodifica bene.
// AV1 e HEVC a 10 bit (meno bande nei cieli); richiedono un ffmpeg recente nel PATH (es. winget Gyan.FFmpeg).
// Livelli scelti con VMAF sul master (04/12/2026, versione 1 orizzontale, 21 s):
// H.264 CRF 25 = 12,4 MB / 94,6 · HEVC CRF 29 = 7,3 MB / 94,2 · AV1 CRF 34 = 8,4 MB / 95,3
const heroCodecs = {
  av1: ['-c:v', 'libsvtav1', '-preset', '4', '-crf', '34', '-g', '125', '-svtav1-params', 'tune=0', '-pix_fmt', 'yuv420p10le'],
  hevc: ['-c:v', 'libx265', '-preset', 'slow', '-crf', '28', '-x265-params', 'log-level=error:aq-mode=3', '-pix_fmt', 'yuv420p10le', '-tag:v', 'hvc1'],
  h264: ['-c:v', 'libx264', '-preset', 'veryslow', '-crf', '25', '-x264-params', heroQuality.x264, '-profile:v', 'high', '-pix_fmt', 'yuv420p'],
};
const hero = [1, 2].flatMap((n) =>
  [['h', '1080', '1920:1080'], ['v', 'vertical', '1080:1920']].flatMap(([f, name, scale]) =>
    Object.keys(heroCodecs).map((codec) => ({ out: `hero-${n}-${name}-${codec}.mp4`, src: `hero-${n}-${f}`, hero: codec, scale })),
  ),
);

// start/durata in secondi, scelti dai provini dei trailer
const clips = [
  // Hero: orizzontale per desktop, verticale per mobile (montate dal proprietario, nessun ritaglio), in tre codec
  ...hero,
  // Anteprime delle card film (desktop, al passaggio del mouse)
  { out: 'preview-imani-john.mp4', src: 'imani_e_john', start: 34, dur: 10, scale: '960:540', crf: 28 },
  { out: 'preview-johanna-come.mp4', src: 'johanna_e_c', start: 24, dur: 10, scale: '960:540', crf: 28 },
  { out: 'preview-daniel-josiane.mp4', src: 'daniel_e_josiane', start: 56, dur: 10, scale: '960:540', crf: 28 },
  { out: 'preview-jasmine-daniel.mp4', src: 'jasmine', start: 16, dur: 10, scale: '960:540', crf: 28 },
  { out: 'preview-alessandra-denis.mp4', src: 'alessandra_e_denis', start: 13.32, dur: 10, scale: '960:540', crf: 28 },
  { out: 'preview-tatiana-marco.mp4', src: 'tatiana_e_marco', start: 92.92, dur: 10, scale: '960:540', crf: 28 },
  // Un trailer senza link Vimeo può avere qui la sua versione web completa (ora sono tutti su Vimeo):
  // { out: 'trailer-<slug>.mp4', src: '<file>', full: true, scale: '1280:720', crf: 28, audio: true },
];

// Poster delle card film (fotogramma a "at" secondi)
const posters = [
  { out: 'src/assets/films/jasmine-daniel.jpg', src: 'jasmine', at: 30 },
  { out: 'src/assets/films/alessandra-denis.jpg', src: 'alessandra_e_denis', at: 3.3, vf: 'scale=1920:1080:flags=lanczos' },
  { out: 'src/assets/films/tatiana-marco.jpg', src: 'tatiana_e_marco', at: 93.9 },
  // Fermo immagine dell'hero: primo fotogramma della versione 1 (la 2 apre con la stessa inquadratura), così il video parte senza salti
  { out: 'src/assets/hero/hero-poster-desktop.jpg', src: 'hero-1-h', at: 0 },
  { out: 'src/assets/hero/hero-poster-mobile.jpg', src: 'hero-1-v', at: 0 },
];

// Posizione del ritaglio: fissa, oppure [da, a] con partenza e arrivo morbidi (smoothstep sul tempo dell'inquadratura)
const cropX = (x, dur) => {
  if (!Array.isArray(x)) return x;
  const [from, to] = x;
  return `(${from}+(${(to - from).toFixed(3)})*(st(0\\,clip(t/${dur.toFixed(2)}\\,0\\,1))*0+ld(0)*ld(0)*(3-2*ld(0))))`;
};

fs.mkdirSync(OUT, { recursive: true });
for (const clip of clips.filter((c) => !only || c.out.includes(only))) {
  const fade = 0.6;
  // Hero: file intero, senza dissolvenza dal nero all'inizio (il primo fotogramma è il fermo immagine)
  if (clip.hero) Object.assign(clip, { start: 0, dur: duration(find(clip.src)), noFadeIn: true, audio: true, abr: '64k', denoise: heroQuality.denoise });
  if (clip.shots) {
    // [trailer, inizio, battiti, x] -> [trailer, inizio, fine, x], tagli sul fotogramma più vicino al battito
    let beats = 0;
    clip.shots = clip.shots.map(([src, a, n, x]) => {
      const from = Math.round(beats * clip.audio.beat * 25) / 25;
      beats += n;
      const to = Math.round(beats * clip.audio.beat * 25) / 25;
      return [src, a, +(a + to - from).toFixed(2), x];
    });
    clip.dur = clip.shots.reduce((sum, [, a, b]) => sum + b - a, 0);
  }
  const filters = [
    clip.crop && `crop=${clip.crop}`,
    clip.denoise && `hqdn3d=${clip.denoise}`,
    `scale=${clip.scale}:flags=lanczos`,
    !clip.full && !clip.noFadeIn && `fade=t=in:st=0:d=${fade}`,
    !clip.full && `fade=t=out:st=${clip.dur - fade}:d=${fade}`,
  ].filter(Boolean);
  const audio = clip.full
    ? ['-c:a', 'aac', '-b:a', '128k']
    : ['-af', `${clip.hero ? heroAudio + ',aresample=48000,' : ''}afade=t=in:st=0:d=${clip.noFadeIn ? 0.05 : fade},afade=t=out:st=${clip.dur - fade}:d=${fade}`, '-c:a', 'aac', '-b:a', clip.abr ?? '96k'];
  const dest = path.join(OUT, clip.out);
  if (clip.shots) {
    // Montaggio: ogni inquadratura è un ingresso a sé, poi concat; la musica è un tratto continuo del trailer
    // Niente dissolvenza dal nero all'inizio: il primo fotogramma è il fermo immagine dell'hero, il video subentra senza scurirsi
    const n = clip.shots.length;
    const end = (clip.dur - fade).toFixed(2);
    const graph = [
      ...clip.shots.map(
        ([, a, b, x], i) => `[${i}:v]setpts=PTS-STARTPTS,${clip.crop ? `crop=${clip.crop.replace('{x}', cropX(x, b - a))},` : ''}${clip.denoise ? `hqdn3d=${clip.denoise},` : ''}scale=${clip.scale}:flags=lanczos,setsar=1,fps=25[v${i}]`,
      ),
      `${clip.shots.map((_, i) => `[v${i}]`).join('')}concat=n=${n}:v=1:a=0,fade=t=out:st=${end}:d=${fade}[v]`,
      `[${n}:a]afade=t=in:st=0:d=${fade},afade=t=out:st=${end}:d=${fade}[a]`,
    ].join(';');
    execFileSync(ffmpeg, [
      '-hide_banner', '-loglevel', 'error', '-y',
      ...clip.shots.flatMap(([src, a, b]) => ['-ss', String(a), '-t', (b - a).toFixed(2), '-i', find(src)]),
      '-ss', String(clip.audio.start), '-t', clip.dur.toFixed(2), '-i', find(clip.audio.src),
      '-filter_complex', graph, '-map', '[v]', '-map', '[a]',
      '-c:a', 'aac', '-b:a', clip.abr ?? '96k',
      '-c:v', 'libx264', '-preset', clip.preset ?? 'slow', '-crf', String(clip.crf),
      ...(clip.x264 ? ['-x264-params', clip.x264] : []),
      '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      dest,
    ]);
    console.log(clip.out, (fs.statSync(dest).size / 1024 / 1024).toFixed(2) + ' MB');
    continue;
  }
  const video = clip.hero
    ? heroCodecs[clip.hero]
    : ['-c:v', 'libx264', '-preset', clip.preset ?? 'slow', '-crf', String(clip.crf), '-profile:v', 'high', '-pix_fmt', 'yuv420p'];
  execFileSync(clip.hero && clip.hero !== 'h264' ? 'ffmpeg' : ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y',
    ...(clip.full ? [] : ['-ss', String(clip.start), '-t', String(clip.dur)]),
    '-i', find(clip.src),
    '-map', '0:v:0', ...(clip.audio ? ['-map', '0:a:0', ...audio] : ['-an']),
    '-vf', filters.join(','),
    ...video, '-movflags', '+faststart',
    dest,
  ]);
  console.log(clip.out, (fs.statSync(dest).size / 1024 / 1024).toFixed(2) + ' MB');
}

for (const poster of posters.filter((p) => !only || p.out.includes(only))) {
  fs.mkdirSync(path.dirname(poster.out), { recursive: true });
  execFileSync(ffmpeg, [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-ss', String(poster.at), '-i', find(poster.src), ...(poster.vf ? ['-vf', poster.vf] : []), '-frames:v', '1', '-q:v', '2', poster.out,
  ]);
  console.log(poster.out);
}
