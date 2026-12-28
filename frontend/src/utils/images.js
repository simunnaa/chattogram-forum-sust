/** A failed remote image falls back once; never recurse on a missing fallback. */
export function onImageError(event, fallback = "/images/sust-campus.jpg") {
  const image = event.currentTarget;
  if (image.dataset.fallback) return;
  image.dataset.fallback = "true";
  image.src = fallback;
}
