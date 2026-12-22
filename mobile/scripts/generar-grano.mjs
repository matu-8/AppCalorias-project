// Genera las texturas del granulado de las tarjetas de vidrio: assets/images/grano-claro.png
// (puntos negros) y grano-oscuro.png (puntos blancos). Son mosaicos de 128×128 que se repiten.
//
// Ruido de un píxel con la curva de la maqueta: alfa = clamp(1.2 × ruido − 0.3). La opacidad final
// (10 %) se aplica en la tarjeta. Para otro grano, cambiá los valores y corré:
//   node scripts/generar-grano.mjs
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const LADO = 128;
const SEMILLA = 7;

/** Generador pseudoaleatorio con semilla, para que la textura salga igual cada vez. */
function aleatorio(semilla) {
  let a = semilla;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const crcTabla = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = crcTabla[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function trozo(tipo, datos) {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([largo, cuerpo, crc]);
}

function png([r, g, b]) {
  const azar = aleatorio(SEMILLA);
  const filas = Buffer.alloc(LADO * (1 + LADO * 4));
  let i = 0;
  for (let y = 0; y < LADO; y++) {
    filas[i++] = 0; // sin filtro
    for (let x = 0; x < LADO; x++) {
      const alfa = Math.min(1, Math.max(0, 1.2 * azar() - 0.3));
      filas[i++] = r;
      filas[i++] = g;
      filas[i++] = b;
      filas[i++] = Math.round(alfa * 255);
    }
  }
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(LADO, 0);
  cabecera.writeUInt32BE(LADO, 4);
  cabecera.set([8, 6, 0, 0, 0], 8); // 8 bits por canal, RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    trozo('IHDR', cabecera),
    trozo('IDAT', deflateSync(filas, { level: 9 })),
    trozo('IEND', Buffer.alloc(0)),
  ]);
}

const carpeta = join(import.meta.dirname, '..', 'assets', 'images');
writeFileSync(join(carpeta, 'grano-claro.png'), png([0, 0, 0]));
writeFileSync(join(carpeta, 'grano-oscuro.png'), png([255, 255, 255]));
console.log('Texturas generadas en', carpeta);
