// Turns a chosen photo into { name, type, data } for the IRMP report route (data is base64).
// Phone photos are often 3-8 MB, so the photo is shrunk to at most 1600 px on its longest side
// and saved as JPEG. If the browser cannot read the image (for example HEIC outside Safari),
// the original file is sent as it is and the server decides whether to accept it.

const MAX_SIDE = 1600;
const QUALITY = 0.85;

function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY));
    if (!blob) throw new Error('Could not convert the photo.');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function photoPayload(file) {
  let blob = file;
  let type = file.type || 'application/octet-stream';
  let name = file.name || 'photo';
  try {
    blob = await shrink(file);
    type = 'image/jpeg';
    name = name.replace(/\.[^.]+$/, '') + '.jpg';
  } catch {
    // keep the original file
  }
  const dataUrl = await readAsDataUrl(blob);
  return { name, type, data: String(dataUrl).split(',')[1] || '' };
}
