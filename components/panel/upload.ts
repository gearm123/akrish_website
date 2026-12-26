/** Sends one picture or video from the admin, small enough for one request to the server. */

const MB = 1_000_000;
/** What may be chosen. A large photo is made smaller before it is sent. */
const MAX_PHOTO = 20 * 1024 * 1024;
/**
 * Netlify takes 6MB a request, and counts a file as a third larger than it is. A photo above this is
 * shrunk first; a video cannot be, so this is also the largest video.
 */
const MAX_SENT = 4 * MB;
/** The server keeps 2000px; more than twice that is not worth sending. */
const MAX_SIDE = 4000;

const unsupported = "לא ניתן לקרוא את הקובץ. אפשר להעלות תמונה בפורמט JPG, PNG או WebP. באייפון בחרו את התמונה מתוך ״תמונות״.";
const inMb = (bytes: number) => (bytes / 1024 / 1024).toFixed(1);

export type Progress = (text: string, percent?: number) => void;

async function fit(file: File): Promise<Blob> {
  if (file.size > MAX_PHOTO) throw new Error(`הקובץ גדול מדי (${inMb(file.size)}MB). אפשר להעלות תמונות עד 20MB.`);
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(unsupported);
  });
  try {
    const side = Math.max(bitmap.width, bitmap.height);
    if (file.size <= MAX_SENT && side <= MAX_SIDE) return file;
    const scale = Math.min(1, 2000 / side);
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [Math.round(bitmap.width * scale), Math.round(bitmap.height * scale)];
    const draw = canvas.getContext("2d")!;
    draw.fillStyle = "#fff";
    draw.fillRect(0, 0, canvas.width, canvas.height);
    draw.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise((done, failed) => canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error(unsupported))), "image/jpeg", 0.9));
  } finally {
    bitmap.close();
  }
}

/** XMLHttpRequest, because fetch does not tell how much was sent. */
function post(body: FormData, progress: Progress): Promise<string> {
  return new Promise((done, failed) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/admin/pictures");
    request.responseType = "json";
    request.timeout = 120_000;
    request.upload.onprogress = (event) => event.lengthComputable && progress("שולח", Math.round((event.loaded / event.total) * 100));
    request.upload.onload = () => progress("שומר באתר…");
    request.onerror = request.ontimeout = () => failed(new Error("ההעלאה נקטעה. בדקו את החיבור לאינטרנט ונסו שוב."));
    request.onload = () => {
      const data = request.response as { src?: string; error?: string } | null;
      if (request.status === 200 && data?.src) return done(data.src);
      // Netlify itself answers without our words.
      failed(new Error(data?.error ?? (request.status === 413 ? "הקובץ גדול מדי. נסו תמונה אחרת." : "ההעלאה לא הצליחה. נסו שוב.")));
    };
    request.send(body);
  });
}

export async function send(file: File, progress: Progress = () => {}): Promise<string> {
  const video = file.type.startsWith("video/");
  if (video && file.size > MAX_SENT) throw new Error(`הסרטון גדול מדי (${inMb(file.size)}MB). אפשר להעלות סרטון עד 3.8MB: קצרו אותו או הקטינו את האיכות.`);
  progress(video ? "מכין את הסרטון…" : "מקטין את התמונה…");
  const ready = video ? file : await fit(file);
  const body = new FormData();
  body.set("file", new File([ready], video ? "video" : "picture", { type: ready.type || file.type }));
  progress("שולח", 0);
  return post(body, progress);
}
