/** Uploaded product images are stored as `<name>.1200.webp` + `<name>.480.webp`. */
const FULL_SUFFIX = '.1200.webp';
const THUMB_SUFFIX = '.480.webp';

/** Small card-sized variant when available; external/legacy URLs are returned unchanged. */
export function toThumb(url: string): string {
  return url.endsWith(FULL_SUFFIX) ? url.slice(0, -FULL_SUFFIX.length) + THUMB_SUFFIX : url;
}

/** `srcSet` for uploaded images (480w + 1200w); undefined for other URLs. */
export function productSrcSet(url: string): string | undefined {
  if (url.endsWith(FULL_SUFFIX)) return `${toThumb(url)} 480w, ${url} 1200w`;
  if (url.endsWith(THUMB_SUFFIX)) {
    const full = url.slice(0, -THUMB_SUFFIX.length) + FULL_SUFFIX;
    return `${url} 480w, ${full} 1200w`;
  }
  return undefined;
}
