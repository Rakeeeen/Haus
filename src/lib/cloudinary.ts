const CLOUD_NAME = 'dnwi7kl3f';
/** An unsigned upload preset: it can only add images to this account's folder, so it is safe to ship in the page. */
const UPLOAD_PRESET = 'rakeeen_home';

/** Uploads an image to Cloudinary and returns its https address. Rejects with Cloudinary's own message if it refuses. */
export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', UPLOAD_PRESET);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: form });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error?.message || 'Upload failed');
  return body.secure_url as string;
}

const UPLOAD_PATH = '/image/upload/';

/**
 * The address of a smaller copy of a Cloudinary image: `size` pixels square, cropped to fill, as a PNG. Cloudinary makes
 * it on first ask and keeps it. For a picture shown small: the original may be huge (the profile picture was a 4 MB SVG
 * holding a photo, which Safari and the Mac app redrew in full on every hover nearby). Any other address is kept as it is.
 */
export function fittedImage(url: string, size: number): string {
  let parsed: URL;
  try { parsed = new URL(url); } catch { return url; }
  const at = parsed.pathname.indexOf(UPLOAD_PATH);
  if (parsed.hostname !== 'res.cloudinary.com' || at < 0) return url;
  const rest = parsed.pathname.slice(at + UPLOAD_PATH.length);
  // Already transformed (its first part isn't the version "v123…" nor the file): keep it.
  const first = rest.split('/')[0];
  if (rest.includes('/') && !/^v\d+$/.test(first)) return url;
  parsed.pathname = `${parsed.pathname.slice(0, at)}${UPLOAD_PATH}c_fill,w_${size},h_${size},f_png/${rest}`;
  return parsed.toString();
}
