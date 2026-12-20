import { INK, pixels } from './pixels.ts';

const metal = {
  k: INK, s: '#5d5573', h: '#a49ba8', w: '#fff2ca', b: '#9e5334', g: '#f99b2b', G: '#ffde6e',
};
const wood = { ...metal, d: '#462136', r: '#773937', a: '#b95b33', A: '#ea944f', y: '#ffcf74' };

export const RAM = pixels({ ...metal, a: '#b8764c', d: '#513046', c: '#e5b570' }, `
  ...wwwwwww....cc
  ..wwGGGGGGw..ccc
  .wGGcccccGGwccc
  wGccabbbbGcGcaaac
  wGcabwwGbGccabbbaa
  wGcabGcbbGcbakkkca
  wGcabccbcGcbdkGwaa
  .wccabbbGGbbadkkacaa
  .awcccccccbdaadbaaaab
  .aabbbbbbdddaadadbbkd
  ..abdaaaabdddddaabbb
  ..abbbaabbadddddddd
  ...aabbbbadd
  ....bdbbbbd
  ......bdd`);

export const HOUND = pixels({ ...metal, a: '#c73a24', d: '#4a1227', r: '#751628', f: '#ff6027' }, `
  ..a..........r
  ..af........ar
  f.aff.....afr
  .afdfarrrrfdr
  ..arrrarrrrraa
  arrddraaggaaa
  .adrdddraGgggg
  .afrddkkkGrrgGa
  ..arrrkGwwGkrrraakk
  ardrrrdkrgkrrraaaak
  .drddrrrraaaaaaak
  .drddddrkwkkkwwk
  ..ddrrdddkddddd
  ...drddrrrraa
  ....rddddd`);

export const TOAD = pixels({ ...metal, v: '#225047', a: '#469853', A: '#85ca53', l: '#d8e579' }, `
  ...AAaaa....aa
  ..AGGGGga..aGGg
  .AGwkkGGgAaGkkg
  .AGkkkkGgAAakkg
  .aGGkkGgAAAAaaaA
  aavggggvAAAAAvvAa
  AvavvvAAAvvAaaaaaa
  aaaAAaaaaaaavvvv
  vvvvvvvvvvvvllll
  .allllllllllll
  ..allllllllla
  ...vaaaavvv`);

export const HOARD = pixels({ ...wood, v: '#52255f', p: '#9c4e94', P: '#e287e2' }, `
  ...G..GGG..G
  ...gpggGggpg
  ..ppPPppPPppp
  ..gpvpPPppvpg
  ..ggggGGggggg
  ..gpvgGwgpvpg
  ..gpvggggvvpg
  .agvvvvvvvvvga
  .aGGgggggggGGa
  .awwkAAGGAwkka
  gwkkwAAGGAwkkwg
  gawwaaaaaaawwag
  .agaaarrraaaAg
  .rraarAAArraar
  ...rrrrrrrrr`);

export const WISPS = ['#ffb85a', '#9dff7a', '#bfeaff'].map(c => pixels({ ...metal, c }, `
  ....c......
  ..c.cc..c..
  ..cccc.cc..
  .ccwwcccc.c
  .cwwwwwwccc
  ccwkkkkkkwc
  cwwkcckcckw
  ccwkkkkkkwc
  .ccwwwwwcc.
  ..ccwwccc..
  ...cccc....
  ..cc..c....
  ..c........`));
