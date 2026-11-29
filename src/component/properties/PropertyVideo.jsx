"use client";

export default function PropertyVideo({ src, title = "Property video" }) {
  if (!src) return null;

  return (
    <video
      src={src}
      controls
      playsInline
      preload="metadata"
      className="h-full w-full rounded-xl object-cover"
      aria-label={title}
    >
      Your browser does not support HTML video.
    </video>
  );
}