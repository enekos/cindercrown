// Old cels use one sample per world unit. Trace diagonal edges in their
// palette, preserving one-pixel lines, then ink the inside of raised edges.
// Each source is one isolated frame. No neighbouring pose can bleed into it.
export const DETAIL = 3;

export function refine(source: Uint32Array, width: number, height: number, dest: Uint32Array, lightEdges = true): void {
  const pitch = width * DETAIL;
  for (let y=0, i=0; y<height; y++) {
    for (let x=0; x<width; x++, i++) {
      const e = source[i];
      // Extend the edge texel at a crop. This preserves a full-width rail
      // or shaft that ends exactly on the cell boundary.
      const up = y ? i-width : i;
      const down = y+1<height ? i+width : i;
      const prev = x ? -1 : 0;
      const next = x+1<width ? 1 : 0;
      const b = source[up], h = source[down];
      const d = source[i+prev], f = source[i+next];
      if (!(e || b || d || f || h)) continue;
      const j = y*DETAIL*pitch + x*DETAIL;
      const k = j+pitch, l = k+pitch;
      dest[k+1] = e;
      if (b===h || d===f) {
        dest[j]=dest[j+1]=dest[j+2]=dest[k]=dest[k+2]=dest[l]=dest[l+1]=dest[l+2]=e;
        continue;
      }
      const a = source[up+prev], c = source[up+next];
      const g = source[down+prev], m = source[down+next];
      dest[j]   = d===b ? d : e;
      dest[j+1] = (d===b && e!==c || b===f && e!==a) ? b : e;
      dest[j+2] = b===f ? f : e;
      dest[k]   = (d===b && e!==g || d===h && e!==a) ? d : e;
      dest[k+2] = (b===f && e!==m || h===f && e!==c) ? f : e;
      dest[l]   = d===h ? d : e;
      dest[l+1] = (d===h && e!==m || h===f && e!==g) ? h : e;
      dest[l+2] = h===f ? f : e;
    }
  }

  if (!lightEdges) return;
  // Read before shading so the light doesn't propagate through flat cloth.
  // Leave alpha and deep outline ink untouched.
  const rgba = new Uint8ClampedArray(dest.buffer, dest.byteOffset, dest.byteLength);
  for (let j=dest.length-1; j>=0; j--) {
    const pixel = dest[j];
    if (!pixel) continue;
    const i = j*4;
    const top = j>=pitch && dest[j-pitch] !== pixel;
    const left = j%pitch && dest[j-1] !== pixel;
    if ((!top && !left) || rgba[i]+rgba[i+1]+rgba[i+2]<135) continue;
    const light = top ? (left ? 24 : 16) : 7;
    rgba[i] += light;
    rgba[i+1] += light;
    rgba[i+2] += light*.8;
  }
}
