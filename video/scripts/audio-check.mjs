// Measures each audio file: duration, peak, RMS and "brightness" (share of energy above ~5 kHz,
// estimated with a one-pole high-pass). Screechy sounds have high, long-lasting brightness.
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
const ffmpeg = join(process.cwd(), 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
const SR = 44100;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.mp3'))) {
  const wav = execFileSync(ffmpeg, ['-v', 'error', '-i', join(dir, f), '-ac', '1', '-ar', String(SR), '-c:a', 'pcm_s16le', '-f', 'wav', '-'], { maxBuffer: 1 << 30 });
  const at = wav.indexOf('data');
  const raw = wav.subarray(at + 8);
  const n = Math.floor(raw.length / 2);
  let peak = 0, sum = 0, hiSum = 0, prevX = 0, prevY = 0;
  const a = Math.exp((-2 * Math.PI * 5000) / SR); // one-pole high-pass at ~5 kHz
  let loudTail = 0; // samples after 150 ms that are still above -30 dBFS (long ringing)
  for (let i = 0; i < n; i++) {
    const x = raw.readInt16LE(i * 2) / 32768;
    const y = a * (prevY + x - prevX);
    prevX = x; prevY = y;
    peak = Math.max(peak, Math.abs(x));
    sum += x * x; hiSum += y * y;
    if (i > 0.15 * SR && Math.abs(x) > 0.0316) loudTail++;
  }
  const db = (v) => (20 * Math.log10(v || 1e-9)).toFixed(1);
  console.log(`${f.padEnd(26)} ${(n / SR).toFixed(2)}s  peak ${db(peak)} dB  rms ${db(Math.sqrt(sum / n))} dB  >5kHz ${((hiSum / sum) * 100).toFixed(1)}%  ringing ${(loudTail / SR * 1000).toFixed(0)} ms`);
}
