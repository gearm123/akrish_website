"use client";
/** The picture or video behind the top of the home page. */
import { useState } from "react";
import { FileButton, NOW, Thumb } from "./Pictures";
import { send, type Progress } from "./upload";
import { Uploading, type Status } from "./Uploading";

/** The video's first moment and size: the picture a visitor sees before it plays. */
function frame(file: File): Promise<{ poster: File; width: number; height: number }> {
  return new Promise((done, failed) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const fail = () => failed(new Error("לא הצלחנו לקרוא את הסרטון. נסו קובץ MP4."));
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onerror = fail;
    video.onloadeddata = () => (video.currentTime = Math.min(0.1, video.duration || 0.1));
    video.onseeked = () => {
      const { videoWidth: width, videoHeight: height } = video;
      const canvas = document.createElement("canvas");
      [canvas.width, canvas.height] = [width, height];
      canvas.getContext("2d")!.drawImage(video, 0, 0);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => (blob && width ? done({ poster: new File([blob], "poster.jpg", { type: "image/jpeg" }), width, height }) : fail()), "image/jpeg", 0.85);
    };
    video.src = url;
  });
}

export function MediaInput({ label, value, current, hint, onChange }: { label: string; value: string; current?: string; hint?: string; onChange: (value: string) => void }) {
  const [busy, setBusy] = useState<Status>();
  const [error, setError] = useState("");
  const chosen = value ? (JSON.parse(value) as { type: string; src?: string; poster?: string }) : undefined;
  const shown = chosen ? (chosen.src ?? chosen.poster) : current;

  async function upload(file: File, video: boolean) {
    setError("");
    const progress: Progress = (text, percent) => setBusy({ text, percent });
    try {
      if (!video) onChange(JSON.stringify({ type: "photo", src: await send(file, progress) }));
      else {
        const { poster, width, height } = await frame(file);
        onChange(JSON.stringify({ type: "video", video: await send(file, progress), poster: await send(poster, progress), width, height }));
      }
    } catch (failed) {
      setError((failed as Error).message);
    }
    setBusy(undefined);
  }

  return (
    <div className="grid content-start gap-2 sm:col-span-2">
      <span className="text-sm font-bold">{label}</span>
      {shown && <div className="w-56"><Thumb src={shown} /></div>}
      <p className="text-sm text-muted">{chosen ? "תופיע באתר אחרי שמירה" : shown ? NOW : "אין תמונה"}</p>
      <div className="flex flex-wrap gap-2">
        <FileButton label="העלאת תמונה" disabled={Boolean(busy)} onFiles={([file]) => upload(file, false)} />
        <FileButton label="העלאת סרטון" accept="video/mp4,video/webm" disabled={Boolean(busy)} onFiles={([file]) => upload(file, true)} />
      </div>
      {hint && <span className="text-sm text-muted">{hint}</span>}
      <Uploading status={busy} />
      {error && <p role="alert" className="text-sm font-bold text-red-800">{error}</p>}
    </div>
  );
}
