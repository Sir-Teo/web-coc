/** Written by scripts/terrain-assets.mjs. */
const TERRAIN = '/assets/environment/terrain-field-v4';
/** A 1×1 AVIF. */
const PROBE =
  'data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAABwAAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAkbWRhdBIACgc4AAaQENBpMg8f8mKE4AAWAACQNY48ftw=';

/** The village backdrop this browser can draw: WebP until `chooseTerrain` finds AVIF support. */
export let terrainUrl = `${TERRAIN}.webp`;

/** Prefers the AVIF, half the download, which index.html preloads. Settle this before the scene. */
export async function chooseTerrain() {
  const probe = new Image();
  probe.src = PROBE;
  await probe.decode().then(
    () => {
      terrainUrl = `${TERRAIN}.avif`;
    },
    () => {},
  );
}
