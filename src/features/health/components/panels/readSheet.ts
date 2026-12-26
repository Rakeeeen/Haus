import { readInBody, type Known, type ScanFigures } from '@/domain/health/inbody';

/**
 * The photo is read twice, drawn two ways (width, contrast): small print that one drawing loses the other keeps. Found by
 * trying them on a real report in the Mac app's engine, where neither alone gave every figure.
 */
const DRAWINGS = [[2160, 1.8], [2880, 1.4]] as const;
/** Where a report's header stands, and how large it is drawn for reading a date written in Arabic digits. */
const HEADER = { share: 0.45, width: 2880, contrast: 1.4 };

/** The photo (its top `share`) large, grey and sharpened, which is what character recognition reads best. */
function prepared(image: ImageBitmap, width: number, contrast: number, share = 1): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round(image.height * share * (width / image.width));
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, image.width, image.height * share, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  const grey = new Float32Array(canvas.width * canvas.height);
  for (let i = 0; i < grey.length; i++) grey[i] = 0.299 * data[4 * i] + 0.587 * data[4 * i + 1] + 0.114 * data[4 * i + 2];
  for (let i = 0; i < grey.length; i++) {
    // Each point is pushed away from its four neighbours' mean: letter edges come out crisp.
    const inside = i >= width && i < grey.length - width;
    const sharp = inside ? 2 * grey[i] - (grey[i - 1] + grey[i + 1] + grey[i - width] + grey[i + width]) / 4 : grey[i];
    data[4 * i] = data[4 * i + 1] = data[4 * i + 2] = (sharp - 128) * contrast + 128;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/** The header read for Arabic digits, when no date was found among the Latin ones (its model is fetched only then). */
async function arabicHeader(image: ImageBitmap): Promise<string> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('fas');
  try {
    return (await worker.recognize(prepared(image, HEADER.width, HEADER.contrast, HEADER.share))).data.text;
  } finally {
    await worker.terminate();
  }
}

/**
 * Reads a photo of a body-composition result on this device (Tesseract, loaded only when asked): the picture is not sent
 * anywhere. Figures are picked out wherever they stand on the page, since a report is a table of them. `progress` is told
 * how far the reading has got, 0 to 1.
 */
export async function readSheet(photo: File, progress: (share: number) => void, known: Known): Promise<ScanFigures> {
  const { createWorker, PSM } = await import('tesseract.js');
  let done = 0;
  const worker = await createWorker('eng', 1, { logger: (m) => { if (m.status === 'recognizing text') progress((done + m.progress) / DRAWINGS.length); } });
  const image = await createImageBitmap(photo);
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    const texts: string[] = [];
    for (const [width, contrast] of DRAWINGS) {
      texts.push((await worker.recognize(prepared(image, width, contrast))).data.text);
      done += 1;
    }
    const figures = readInBody(texts.join('\n'), known);
    return figures.date ? figures : { ...figures, date: readInBody(await arabicHeader(image), known).date };
  } finally {
    image.close();
    await worker.terminate();
  }
}
