
const CLOUDINARY_HOST = "res.cloudinary.com";

/**
 * Optimize an existing Cloudinary delivery URL.
 * Returns other URLs unchanged.
 */
export function optimizeCloudinaryImage(
  url,
  { width = 800, quality = "auto", format = "auto" } = {}
) {
  if (!url || typeof url !== "string") return url;

  try {
    const imageUrl = new URL(url);

    if (
      imageUrl.hostname !== CLOUDINARY_HOST ||
      !imageUrl.pathname.includes("/image/upload/")
    ) {
      return url;
    }

    const parts = imageUrl.pathname.split("/");
    const uploadIndex = parts.indexOf("upload");

    if (uploadIndex === -1) return url;

    const transformations = [
      `f_${format}`,
      `q_${quality}`,
      `w_${width}`,
      "c_limit",
    ].join(",");

    // Avoid adding transformations twice.
    const nextPart = parts[uploadIndex + 1];

    if (
      nextPart &&
      /(^|,)(f_auto|q_auto|w_\d+|c_limit)(,|$)/.test(nextPart)
    ) {
      return url;
    }

    parts.splice(uploadIndex + 1, 0, transformations);
    imageUrl.pathname = parts.join("/");

    return imageUrl.toString();
  } catch {
    return url;
  }
}
