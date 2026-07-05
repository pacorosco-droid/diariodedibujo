/**
 * Image Exporters Utility for Diario Creativo
 * Supports high-fidelity exports for PNG, JPEG, WebP, SVG, TIFF, and PSD (with CMYK support).
 */

import { Layer } from '../types';

/**
 * Encodes a canvas into a binary TIFF file (uncompressed, configurable DPI and RGB/CMYK).
 */
export function exportToTIFF(canvas: HTMLCanvasElement, dpi: number = 300, colorSpace: 'RGB' | 'CMYK' = 'RGB'): Blob {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Blob();
  const imgData = ctx.getImageData(0, 0, width, height);
  const rgba = imgData.data; // RGBA Uint8ClampedArray
  const isCMYK = colorSpace === 'CMYK';
  const samplesPerPixel = 4; // RGBA or CMYK, both 4 samples/pixel

  // Build the interleaved pixel data (convert to CMYK if needed)
  const numPixels = width * height;
  const pixels = new Uint8Array(numPixels * samplesPerPixel);
  if (isCMYK) {
    for (let i = 0; i < numPixels; i++) {
      const idx = i * 4;
      const r = rgba[idx] / 255;
      const g = rgba[idx + 1] / 255;
      const b = rgba[idx + 2] / 255;
      const k = 1 - Math.max(r, g, b);
      const c = k === 1 ? 0 : (1 - r - k) / (1 - k);
      const m = k === 1 ? 0 : (1 - g - k) / (1 - k);
      const y = k === 1 ? 0 : (1 - b - k) / (1 - k);
      pixels[idx] = Math.round(c * 255);
      pixels[idx + 1] = Math.round(m * 255);
      pixels[idx + 2] = Math.round(y * 255);
      pixels[idx + 3] = Math.round(k * 255);
    }
  } else {
    pixels.set(rgba);
  }

  const pixelDataOffset = 210;
  const buffer = new ArrayBuffer(pixelDataOffset + width * height * samplesPerPixel);
  const view = new DataView(buffer);

  // 1. Header (Little Endian)
  view.setUint16(0, 0x4949, true); // II - Intel little endian
  view.setUint16(2, 42, true);     // TIFF magic number
  view.setUint32(4, 48, true);     // Offset of first IFD

  // 2. Extra data values (BitsPerSample arrays, Resolutions)
  // Bits per sample array: [8, 8, 8, 8] (4 shorts = 8 bytes) at offset 8
  view.setUint16(8, 8, true);
  view.setUint16(10, 8, true);
  view.setUint16(12, 8, true);
  view.setUint16(14, 8, true);

  // X Resolution: dpi / 1 (2 longs = 8 bytes) at offset 16
  view.setUint32(16, dpi, true);
  view.setUint32(20, 1, true);

  // Y Resolution: dpi / 1 (2 longs = 8 bytes) at offset 24
  view.setUint32(24, dpi, true);
  view.setUint32(28, 1, true);

  // 3. Image File Directory (IFD) at offset 48
  const numEntries = 12;
  view.setUint16(48, numEntries, true);

  let entryOffset = 50;
  const writeEntry = (tag: number, type: number, count: number, valOrOffset: number) => {
    view.setUint16(entryOffset, tag, true);
    view.setUint16(entryOffset + 2, type, true);
    view.setUint32(entryOffset + 4, count, true);
    view.setUint32(entryOffset + 8, valOrOffset, true);
    entryOffset += 12;
  };

  // ImageWidth
  writeEntry(256, 4, 1, width);
  // ImageLength (Height)
  writeEntry(257, 4, 1, height);
  // BitsPerSample
  writeEntry(258, 3, 4, 8);
  // Compression: 1 (uncompressed)
  writeEntry(259, 3, 1, 1);
  // PhotometricInterpretation: 2 (RGB) or 5 (Separated/CMYK)
  writeEntry(262, 3, 1, isCMYK ? 5 : 2);
  // StripOffsets (where pixel data is stored)
  writeEntry(273, 4, 1, pixelDataOffset);
  // SamplesPerPixel
  writeEntry(277, 3, 1, samplesPerPixel);
  // RowsPerStrip: height
  writeEntry(278, 4, 1, height);
  // StripByteCounts: total byte size of image data
  writeEntry(279, 4, 1, width * height * samplesPerPixel);
  // XResolution
  writeEntry(282, 5, 1, 16);
  // YResolution
  writeEntry(283, 5, 1, 24);
  // ResolutionUnit: 2 (inches)
  writeEntry(296, 3, 1, 2);

  // Offset to next IFD (0 = end)
  view.setUint32(entryOffset, 0, true);

  // Copy raw pixel data
  const u8Buffer = new Uint8Array(buffer, pixelDataOffset);
  u8Buffer.set(pixels);

  return new Blob([buffer], { type: 'image/tiff' });
}

/**
 * Encodes a canvas into a valid, flat PSD file (planar format) with color profile
 * and resolution (DPI) support. If color profile is CMYK, it performs a real
 * conversion from RGB to CMYK.
 */
export function exportToPSD(canvas: HTMLCanvasElement, colorSpace: 'RGB' | 'CMYK' = 'RGB', dpi: number = 300): Blob {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Blob();
  const imgData = ctx.getImageData(0, 0, width, height);
  const pixels = imgData.data; // RGBA

  const numPixels = width * height;
  const isCMYK = colorSpace === 'CMYK';
  const numChannels = 4; // CMYK (Cyan, Magenta, Yellow, Black) or RGBA

  const headerSize = 26;
  const colorModeDataSize = 4;

  // Image Resources: one ResolutionInfo (0x03ED / 1005) block carrying the DPI
  const resolutionFixed = Math.round(dpi * 65536); // Fixed point 16.16
  const resourceDataSize = 16; // hRes(4) hResUnit(2) widthUnit(2) vRes(4) vResUnit(2) heightUnit(2)
  const resourceBlockSize = 4 /*8BIM*/ + 2 /*id*/ + 2 /*empty name, padded*/ + 4 /*size field*/ + resourceDataSize;
  const imageResourcesSize = 4 + resourceBlockSize; // length field + the block itself

  const layerAndMaskSize = 4;
  const imageDataHeaderSize = 2; // Compression (0 = raw)

  const totalSize = headerSize + colorModeDataSize + imageResourcesSize + layerAndMaskSize + imageDataHeaderSize + numPixels * numChannels;
  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);
  const u8 = new Uint8Array(buffer);

  // 1. PSD File Header (Big Endian)
  // Signature: '8BPS'
  view.setUint8(0, 56);  // '8'
  view.setUint8(1, 66);  // 'B'
  view.setUint8(2, 80);  // 'P'
  view.setUint8(3, 83);  // 'S'

  // Version: 1
  view.setUint16(4, 1, false);

  // Reserved (6 bytes of 0)
  for (let i = 6; i < 12; i++) view.setUint8(i, 0);

  // Number of channels
  view.setUint16(12, numChannels, false);

  // Height and Width
  view.setUint32(14, height, false);
  view.setUint32(18, width, false);

  // Depth (8 bits per channel)
  view.setUint16(22, 8, false);

  // Color Mode: 3 = RGB, 4 = CMYK
  view.setUint16(24, isCMYK ? 4 : 3, false);

  // 2. Color Mode Data Section (Length: 0)
  view.setUint32(26, 0, false);

  // 3. Image Resources Section (contains ResolutionInfo so DPI is honored by Photoshop/readers)
  let off = 30;
  view.setUint32(off, resourceBlockSize, false); off += 4; // section length (excludes this field)
  u8[off] = 56; u8[off + 1] = 66; u8[off + 2] = 73; u8[off + 3] = 77; off += 4; // '8BIM'
  view.setUint16(off, 0x03ed, false); off += 2; // ResolutionInfo resource ID
  view.setUint16(off, 0, false); off += 2; // empty Pascal name (len 0) + 1 pad byte
  view.setUint32(off, resourceDataSize, false); off += 4; // resource data size
  view.setUint32(off, resolutionFixed, false); off += 4; // hRes (fixed 16.16)
  view.setUint16(off, 1, false); off += 2; // hResUnit: 1 = pixels/inch
  view.setUint16(off, 1, false); off += 2; // widthUnit: 1 = inches
  view.setUint32(off, resolutionFixed, false); off += 4; // vRes (fixed 16.16)
  view.setUint16(off, 1, false); off += 2; // vResUnit: 1 = pixels/inch
  view.setUint16(off, 1, false); off += 2; // heightUnit: 1 = inches

  // 4. Layer and Mask Info Section (Length: 0)
  view.setUint32(off, 0, false); off += 4;

  // 5. Image Data Section
  // Compression = 0 (Raw plane data)
  view.setUint16(off, 0, false); off += 2;
  const pixelDataStart = off;

  // Write channel-by-channel (planar format)
  if (isCMYK) {
    // CMYK Planar: Cyan, Magenta, Yellow, Black
    const cOffset = pixelDataStart;
    const mOffset = pixelDataStart + numPixels;
    const yOffset = pixelDataStart + numPixels * 2;
    const kOffset = pixelDataStart + numPixels * 3;

    for (let i = 0; i < numPixels; i++) {
      const idx = i * 4;
      const r = pixels[idx] / 255;
      const g = pixels[idx + 1] / 255;
      const b = pixels[idx + 2] / 255;

      // RGB to CMYK conversion
      const k = 1 - Math.max(r, g, b);
      const c = k === 1 ? 0 : (1 - r - k) / (1 - k);
      const m = k === 1 ? 0 : (1 - g - k) / (1 - k);
      const y = k === 1 ? 0 : (1 - b - k) / (1 - k);

      u8[cOffset + i] = Math.round(c * 255);
      u8[mOffset + i] = Math.round(m * 255);
      u8[yOffset + i] = Math.round(y * 255);
      u8[kOffset + i] = Math.round(k * 255);
    }
  } else {
    // RGBA Planar: Red, Green, Blue, Alpha
    const rOffset = pixelDataStart;
    const gOffset = pixelDataStart + numPixels;
    const bOffset = pixelDataStart + numPixels * 2;
    const aOffset = pixelDataStart + numPixels * 3;

    for (let i = 0; i < numPixels; i++) {
      const idx = i * 4;
      u8[rOffset + i] = pixels[idx];     // R
      u8[gOffset + i] = pixels[idx + 1]; // G
      u8[bOffset + i] = pixels[idx + 2]; // B
      u8[aOffset + i] = pixels[idx + 3]; // A
    }
  }

  return new Blob([buffer], { type: 'image/vnd.adobe.photoshop' });
}

/**
 * Packages all separate canvas layers with transparency and exports them as a single SVG
 * with embedded <image> layers to preserve full layer-based transparency.
 */
export async function exportToSVG(
  layers: Layer[],
  width: number,
  height: number
): Promise<Blob> {
  let svgContent = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n`;

  // Draw each layer as a separate embedded image tag
  for (const layer of layers) {
    if (layer.visible) {
      const layerCvs = document.getElementById(`layer-canvas-${layer.id}`) as HTMLCanvasElement;
      if (layerCvs) {
        const dataUrl = layerCvs.toDataURL('image/png');
        svgContent += `  <image id="${layer.id}" x="0" y="0" width="${width}" height="${height}" opacity="${layer.opacity}" style="mix-blend-mode: ${layer.blendMode}" href="${dataUrl}" />\n`;
      }
    }
  }

  svgContent += `</svg>`;
  return new Blob([svgContent], { type: 'image/svg+xml' });
}

/**
 * Encodes a canvas into a minimal, single-page PDF file with the image embedded as a raw
 * (uncompressed) XObject, either in DeviceRGB or DeviceCMYK. The page's physical size is
 * computed from the pixel dimensions and the target DPI, so the print size comes out correct.
 */
export function exportToPDF(canvas: HTMLCanvasElement, dpi: number = 300, colorSpace: 'RGB' | 'CMYK' = 'RGB'): Blob {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Blob();
  const imgData = ctx.getImageData(0, 0, width, height);
  const rgba = imgData.data;

  const isCMYK = colorSpace === 'CMYK';
  const numPixels = width * height;
  const componentsPerPixel = isCMYK ? 4 : 3;
  const imageBytes = new Uint8Array(numPixels * componentsPerPixel);

  if (isCMYK) {
    for (let i = 0; i < numPixels; i++) {
      const idx = i * 4;
      const r = rgba[idx] / 255, g = rgba[idx + 1] / 255, b = rgba[idx + 2] / 255;
      const k = 1 - Math.max(r, g, b);
      const c = k === 1 ? 0 : (1 - r - k) / (1 - k);
      const m = k === 1 ? 0 : (1 - g - k) / (1 - k);
      const y = k === 1 ? 0 : (1 - b - k) / (1 - k);
      const o = i * 4;
      imageBytes[o] = Math.round(c * 255);
      imageBytes[o + 1] = Math.round(m * 255);
      imageBytes[o + 2] = Math.round(y * 255);
      imageBytes[o + 3] = Math.round(k * 255);
    }
  } else {
    for (let i = 0; i < numPixels; i++) {
      const idx = i * 4;
      const o = i * 3;
      imageBytes[o] = rgba[idx];
      imageBytes[o + 1] = rgba[idx + 1];
      imageBytes[o + 2] = rgba[idx + 2];
    }
  }

  // Physical page size in PDF points (1/72 inch), so the image prints at the given DPI
  const widthPt = (width / dpi) * 72;
  const heightPt = (height / dpi) * 72;

  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let cursor = 0;
  const push = (data: Uint8Array | string) => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data;
    parts.push(bytes);
    cursor += bytes.length;
  };
  const startObj = (num: number) => { offsets[num] = cursor; };

  push('%PDF-1.4\n');

  startObj(1);
  push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);

  startObj(2);
  push(`2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`);

  startObj(3);
  push(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${widthPt.toFixed(2)} ${heightPt.toFixed(2)}] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>\nendobj\n`);

  const contentStream = `q ${widthPt.toFixed(2)} 0 0 ${heightPt.toFixed(2)} 0 0 cm /Im0 Do Q`;
  startObj(4);
  push(`4 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`);

  startObj(5);
  const colorSpaceName = isCMYK ? 'DeviceCMYK' : 'DeviceRGB';
  push(`5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /${colorSpaceName} /BitsPerComponent 8 /Length ${imageBytes.length} >>\nstream\n`);
  push(imageBytes);
  push(`\nendstream\nendobj\n`);

  const xrefOffset = cursor;
  push(`xref\n0 6\n0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) {
    push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}

// --- Standard CRC32 (used by PNG chunk checksums) ---
let crcTable: number[] | null = null;
function crc32(bytes: Uint8Array): number {
  if (!crcTable) {
    crcTable = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      crcTable[n] = c;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Re-encodes a PNG Blob (as produced by canvas.toBlob) inserting a pHYs chunk so the file
 * carries the requested DPI (72 or 300, etc.) instead of no resolution info at all.
 */
export async function injectPngDpi(blob: Blob, dpi: number): Promise<Blob> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  const pxPerMeter = Math.round(dpi / 0.0254);

  // pHYs chunk: 4-byte length + 'pHYs' + 9 bytes data + 4-byte CRC
  const typeAndData = new Uint8Array(4 + 9);
  typeAndData.set(enc('pHYs'), 0);
  const dv = new DataView(typeAndData.buffer);
  dv.setUint32(4, pxPerMeter, false); // X pixels per unit
  dv.setUint32(8, pxPerMeter, false); // Y pixels per unit
  typeAndData[12] = 1; // unit specifier: 1 = meter

  const chunk = new Uint8Array(4 + 4 + 9 + 4);
  const chunkView = new DataView(chunk.buffer);
  chunkView.setUint32(0, 9, false); // data length
  chunk.set(typeAndData, 4);
  chunkView.setUint32(4 + typeAndData.length, crc32(typeAndData), false);

  // Insert right after the IHDR chunk: signature(8) + IHDR length(4) + 'IHDR'(4) + data(13) + crc(4) = 33
  const insertAt = 33;
  const out = new Uint8Array(buf.length + chunk.length);
  out.set(buf.subarray(0, insertAt), 0);
  out.set(chunk, insertAt);
  out.set(buf.subarray(insertAt), insertAt + chunk.length);

  return new Blob([out], { type: 'image/png' });

  function enc(s: string): Uint8Array {
    return new Uint8Array(s.split('').map(c => c.charCodeAt(0)));
  }
}

/**
 * Patches the JFIF APP0 density fields of a JPEG Blob (as produced by canvas.toBlob) so the
 * file reports the requested DPI instead of the browser's default value.
 */
export async function injectJpegDpi(blob: Blob, dpi: number): Promise<Blob> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  // Expect: FFD8 FFE0 <len:2> 'JFIF\0' <version:2> <units:1> <xdensity:2> <ydensity:2> ...
  const isJfif = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff && buf[3] === 0xe0 &&
    buf[6] === 0x4a && buf[7] === 0x46 && buf[8] === 0x49 && buf[9] === 0x46 && buf[10] === 0x00;
  if (!isJfif) return blob; // Best-effort: leave untouched if the encoder didn't write JFIF

  const out = new Uint8Array(buf); // copy
  const dv = new DataView(out.buffer);
  out[13] = 1; // units: 1 = dots per inch
  dv.setUint16(14, dpi, false);
  dv.setUint16(16, dpi, false);

  return new Blob([out], { type: 'image/jpeg' });
}
