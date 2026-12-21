import { INK, pixels } from '../src/pixels.ts';

// Full lower-body drawings. The first coordinate places the left edge relative
// to the floor mark. Hip and collar are registration marks for the costume.
// k ink, d/v shadow, m midtone, a/c/h enamel, b/g/w rim and buckles.
export const drawings = {
  // Brakka sets his weight on both heels behind the shield.
  brace: [-15, -1, -20, 1, -35, `
  ...........kvmmmmmmvvk
  ..........kvmmmaammmvvkk
  .........kvmmaammmvmmaamk
  ........kvmmammvvdvmmmaamk
  .......kvmmammvddkkvmmmaamk
  ......kvmmaamvddk..kvmmmaamk
  .....kvmmammvddk....kbgggggbk
  ....kbggggggbdk....kbgaacccagk
  ...kbgcaacaagbk....kgaacchccgk
  ...kgacchccaagk....kgvaacaacgk
  ...kgvaacaacgbk....kbgvaaaagb
  ...kbgvaaaagbkk.....kbgggggbk
  ...kvbgggggbk.......kvbbmbmmk
  ...kbvmmmbbk........kggaaaagk
  ..kggbaaaagk........kvaaaaack
  ..kvaaaaaack........kvaaaacck
  ..kvaacaack.........kbggwgggbk
  ..kbgwgggbk.........kvbmmmmmmbk
  .kvbmmmmbbk.........kvmmmbbbmmmk
  .kvmmmbbmmmk........kvmmmbgmgmmk
  kmmmgmmgmmbbk.......kddddddddddk
  kdddddddddddk.......kkk..kkkkkkk`],
  guard: [-15, -1, -20, 1, -35, `
  ...........kvmmmmmmvvk
  ..........kvmmaammmvvkk
  .........kvmaaaamvmmaamk
  ........kvmaacmmvdkvmaack
  ........kvmaammvdk.kvmaahk
  .......kvmammvddk...kvmachk
  ......kvmammvddk.....kmvmak
  .....kvmamvdddk......kvaachk
  ....kvgcamvddk.......kbghwhk
  ...kvmgghgmdk........kvaack
  ...kaavbbvdk.........kvmack
  ..kvcaavvdk..........kvmack
  ..kvaamvdk...........kvaahk
  ..kvmamdk............kvmack
  ..kvamvdk............kvmaack
  .kvvamdk.............kdvmack
  .kvbgavk.............kdbggck
  .kvmvvk..............kvmmack
  kdammmk..............kvmaamck
  kdvvmamk.............kdmvaachhk
  kmmdddmack...........kmmdddvmack
  kkk..kkkkk...........kkk..kkkkkk`],
  // Weight over the rear heel. The toe stays off the ground.
  coil: [-15, -5, -19, -9, -34, `
  ......kvmmmmmmvvk
  .....kvmaaaamvammmk
  ....kvmacammvvmmaaaak
  ....kvmaammvdkvvmaacahhk
  ....kvmmmvddk..kddvmaacck
  ...kvmamvddk......kdbghwhk
  ...kvmavddk.........kbaahk
  ..kvmaavdk..........kvaack
  ..kvbgghbk...........kvaack
  ..kvaabvk............kvmack
  ..kvcaavk............kdmaahk
  ..kvmamdk.............kvaack
  ..kvmavk..............kvmack
  ..kvmavk..............kvbgghk
  ..kvmvvk...............kvmamck
  .kvbgamk...............kvmmaahhk
  .kvmmavk...............kdddvvvack
  .kdmvvamk...............kkk..kkkk
  kdmvmmmacck
  kdmddddvvamk
  kkk..kkkkkkk`],
  plant: [-16, 2, -18, 5, -33, `
  .............kvmmmmamaak
  ............kvmaacammvaakk
  ...........kvmaccammvmmacck
  ..........kvmacammvdkvmaack
  .........kvmaammvdk..kvmaahk
  ........kvmaammvdk....kvaachk
  ......kkvmammvddk......kbgwhhk
  .....kvgcammvdk........kbghhk
  ....kvmgghgvdk.........kvack
  ....kvcaabdk...........kvack
  ...kvvaavdk............kvmack
  ..kvmamvdk.............kvmack
  ..kvaavdk..............kvmack
  .kvamvdk...............kvmack
  .kvgavdk...............kdgggk
  .kvbbvk................kvmamck
  kdvaamk................kvmmaack
  kdvmmamk...............kdmvaachhk
  kmmddvvack.............kmmdddvmack
  kkk..kkkkk.............kkk..kkkkkk`],
  lunge: [-19, 5, -15, 13, -28, `
  ...................kvaaaammvvk
  .................kkvmaccammmmaakk
  ...............kkvmacccammvaacccchk
  .............kkvmaaaammvvvmaacacchhk
  ............kvmammmmvddkkddvmamvgwhk
  .........kkvammvvvddkk...kkkddvbgghk
  .......kkvmmvbgvddkk..........kvack
  ......kvammmgbddkk............kvaak
  .....kvmaamvddkk..............kvmak
  ...kkvmaaavdkk................kvack
  ..kvbgaavdkk..................kvmack
  .kvabgmdkk....................kvmack
  .kvmavdk......................kdbggck
  kdvaavk.......................kvmamack
  kdvmavmk......................kvvmaachhk
  kmvddvvack....................kdmdddvaack
  kk..kkkkkk....................kkk..kkkkkk`],
  sweep: [-22, 6, -11, 16, -22, `
  .....................kvmmacaaammvvaacccchk
  ..................kkkvmaacccammvmaacchwwhk
  ...............kkkvmaacaaammmddvmaacgbghk
  ............kkkvmaaaammmvvddkkkddvvvbaack
  .........kkkvmmmvmgbmvdddkkk...kkkkkvack
  .....kkkvmmaaammbggvddkkk..........kvack
  ...kkvaaaammvvvdddddkk.............kvack
  ..kvmaggbvvvvddkkkkk...............kvmack
  .kvmaagddkkkkkk....................kvbggk
  kvmaamdk...........................kvamack
  kvmavdk............................kvmmaack
  kdvmmack...........................kdvmaachhk
  kkkkkkkk...........................kkk..kkkkkk`],
  rise: [-13, 3, -23, 6, -38, `
  ..........kvmmmmaammk
  .........kvmaacammamk
  .........kvmaamvvmack
  ........kvmammvkvmaahk
  ........kvamvdk.kvachk
  ........kvavdk..kvmack
  .......kvmavk....kvmack
  .......kvmavk....kvmack
  ......kvbgack....kvaack
  ......kvbggk......kbaahk
  ......kvamvk......kgwhhk
  .....kvcaavk......kbgghk
  ....kvmcaavk......kvaack
  ...kvmcavdk........kmack
  ..kvaamvdk.........kvaak
  .kvbgmvdk..........kmack
  .kvabgdk...........kmack
  kvamvdk............kvaak
  kvaavk.............kvmack
  kvamk..............kvbggk
  kdmmk..............kvaack
  .kdvk..............kvmamck
  .kdvk..............kvmaacchk
  ..kk...............kdmvvvmaack
  ...................kkk..kkkkkk`],
  float: [-14, 0, -21, 1, -37, `
  .........kvmmmmmmmmk
  ........kvvaaaamvaak
  .......kvmacammvmack
  ......kvmacmmddvmmack
  .....kvmammvdk.kvmack
  ....kvmaamvdk..kvmack
  ....kvbgghgk....kvmack
  ...kvmaabdk.....kbgghk
  ..kvmaavdk......kvachk
  .kvamvddk.......kvmaack
  kvbgavdk.........kvmack
  kvbggdk..........kvmack
  kvaavk...........kvaack
  kvmack...........kvmack
  .kvmack..........kvmack
  ..kvmmk...........kvbgck
  ...kdvk...........kbgghk
  ....kk............kvmaack
  ..................kdvaamk
  ...................kdvaack
  ....................kdmamck
  .....................kddvmk
  .......................kkk`],
} as const;

export type Stance = keyof typeof drawings;
export type Ramp = readonly [shadow: string, fabric: string, enamel: string, mid: string, light: string, rim: string];

export function boots([d, v, m, a, c, h]: Ramp, pose: Stance) {
  const [left, hipX, hipY, x, y, rows] = drawings[pose];
  const art = pixels({ k: INK, d, v, m, a, c, h, b: '#8b452f', g: '#ffb547', w: '#ffefa8' }, rows);
  return { left, hipX, hipY, x, y, art };
}
