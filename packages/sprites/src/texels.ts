// One pass over a costume atlas on load. The source paintings have softer
// transitions than the pixel weapons. Restore the light/dark breaks before
// sampling the moving joints, without a screen filter or per-frame readback.
export function costumeAtlas(image: HTMLImageElement): HTMLCanvasElement {
  const w = image.naturalWidth, h = image.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d')!;
  g.drawImage(image,0,0);
  const pixels = g.getImageData(0,0,w,h);
  const rgba = pixels.data;
  // Keep the original luminance for all four neighbours. Ignore transparent
  // padding so a cut never acquires a white halo or borrows another's colour.
  const light = new Int16Array(w*h);
  for (let i=0, p=0; i<light.length; i++, p+=4) {
    light[i] = rgba[p+3]<192 ? -1 : (rgba[p]*3 + rgba[p+1]*6 + rgba[p+2]) / 10;
  }
  // Two source texels are about one display pixel on the combat grid.
  for (let y=2; y<h-2; y++) {
    for (let x=2; x<w-2; x++) {
      const i=y*w+x;
      if (light[i]<0) continue;
      const l=light[i-2], r=light[i+2], t=light[i-2*w], b=light[i+2*w];
      if (l<0 || r<0 || t<0 || b<0) continue;
      const lift = Math.max(-32, Math.min(32, (light[i]-(l+r+t+b)*.25)*.68));
      const p=i*4;
      rgba[p]+=lift;
      rgba[p+1]+=lift;
      rgba[p+2]+=lift;
    }
  }
  g.putImageData(pixels,0,0);
  return canvas;
}
