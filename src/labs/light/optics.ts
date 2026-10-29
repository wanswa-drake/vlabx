export const RAIL_CM = 100;     // length of the optical bench
export const OBJECT_H_CM = 3;   // height of the illuminated arrow
export const LENS_D_CM = 6;     // lens diameter (aperture)

export interface LensImage {
  kind: 'real' | 'virtual' | 'none';
  v: number; // image distance from the lens in cm (negative = virtual)
  m: number; // magnification (negative = inverted)
}

// Thin lens: 1/u + 1/v = 1/f  (u = object distance, f = focal length, both in cm)
export function thinLens(u: number, f: number): LensImage {
  if (u <= 0 || f <= 0 || Math.abs(u - f) < 1e-9) return { kind: 'none', v: 0, m: 0 };
  const v = (u * f) / (u - f);
  return { kind: u > f ? 'real' : 'virtual', v, m: -v / u };
}