import { INK, pixels } from './pixels.ts';

const metal = {
  k: INK, s: '#5d5573', h: '#a49ba8', w: '#fff2ca', b: '#9e5334', g: '#f99b2b', G: '#ffde6e',
};
const wood = { ...metal, d: '#462136', r: '#773937', a: '#b95b33', A: '#ea944f', y: '#ffcf74' };

export const PROPS = [
  pixels(wood, `
  ...AAAAAAAAAAAA
  ..yrddddddddrrAa
  ..AaaaaaaaaaaaAr
  ..arbAabrbAabrAr
  .rarrAardrAarrArd
  .hsshhhhhhhwhhssk
  .sksssskhssssskks
  .kkdkkkkkkkkkkkd
  drarrAardrAaarAard
  draarAardrAaarAard
  draarAardrAaarAard
  drarrAardrAabrAard
  .rarrAardrAarrArd
  .hsshhhhhhhwhhssk
  .sksssskhssssskks
  .kkdkkkkkkkkkkkd
  ..arbaabrbaabrAr
  ..rrbaabrbaabrad
  ...rrrrrrrrrrrd`),
  pixels(wood, `
  .AyyyyyyyyyyyyyA
  AskAaaaaaaaaaAskA
  akraaaaaaaaaaakra
  arAyrdddrdddyArda
  arayyrbbrbbyAarda
  ardayyrbrbyAabrda
  arbrayyrbyAabarda
  arbrdayyyAabrbrda
  arbrbayyyaadrbrda
  arbrbyAayyardbrda
  arbryAadayyardrda
  arbyAarbrdAyarada
  aryAabrbrbdayArda
  arddddddddddddrda
  AskAaaaaaaaaaAskA
  akrrrrrrrrrrrrkra
  .ddddddddddddddd`),
  pixels({ ...metal, d: '#4f213a', r: '#b94f45', a: '#fb9161', t: '#4cdec1' }, `
  ....GGGGGGGG
  ....dbggggbd
  .....drraa
  .....drraa
  ....dbrraar
  ..drraaaaaaar
  .drrraaaaaawar
  .drraaaaaawwra
  dbrrraaaaaaaaar
  GgggggggGgggggG
  dkkkkkktkkkkkkd
  dkkttktwtkttkkd
  dkkkkkktkkkkkkd
  bgggggggggggggb
  .drrraaaaaaaar
  .dbrrraaaaarrb
  ..dbbrrrrrrbb
  ...dgggggggd
  ...ddddddddd`),
  pixels(wood, `
  ..ggGGGGggggggggGGGGgg
  .gGgbAAayyyyyyAAbgGgGb
  gGGgaAaaaAAAAaaaagGGggb
  ggAgraaaaaaaraaaagAGAgb
  gbbgrrrrrrrrrrrrrgbgbgb
  GGGGyyyyyyyyyyyyyGGGGGb
  ggGggggggGGGGGGggggGggb
  dbgbddddgGwwwwGgddbgbbd
  dbgbraargGGkkGGgarrgbbd
  dbgbraaggGkkkkGgarrgbbd
  dbgbraargGGkkGGgarrgbbd
  dbgbraarrgGggGgaarrgbbd
  dbgbrrrrrrbbbbrrrrrgbbd
  dbgbrrrrrrrrrrrrrrrgbbd
  ggGggggggggggggggggGggb
  .bbbbbbbbbbbbbbbbbbbbb`),
];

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

// Small inventory glyphs use the same metal highlights as chests and weapons.
const jewel = { ...metal, r: '#ef3b41', R: '#9e2041', c: '#81fdf1', C: '#2889c8', v: '#94df49', V: '#3e9067', p: '#eb84ed' };
export const BOON_ICONS = [
  '.rrr.rrr./rwwrrrrrr/rwrrrGrrr/rrrrGGGrR/.rrrrGrR./..rrrrR../...rrR.../....R....',
  '.......ww/......whh/.....whs./.g..whs../.Ggwhs.../..gGs..../..sgGg.../.s...g.../Gg.......',
  '..wwwwwww/...ccccC./wwwCCC.../.wccccc../..cCCC.../..ccc..../.ccC...../cc.......',
  '...GGG.../...w.h.../...w.h.../..w...h../.w..vvvh./wvvvccvVh/wvcvvvVVh/.hvVVVVh./..hhhhh..',
  '....r..../....r..../...rgr.../...rgr.../..rgrRr../.rgrrrRr./.rrrrrRR./..rRRRR../...RRR...',
  '....g..../....Gg.../..g.gg.../..ggGgg.g/.gGwwgggg/rggwGGggr/rggGwGgrr/.rggGgrr./..rrrrr..',
  '....w..../...wcw.../....w..../w...G...w/ww.GGG.ww/.wwGGGww./..wcGcw../...wcw.../....w....',
  '....v..../.v..V..v./.VvVVVvV./..VcccV../vVccVccVv/..VcccV../.VvVVVvV./.v..V..v./....v....',
  '......www/.....whcw/......chh/.....G.w./.c..g..../...g...../..g.....c/.g...c.../G........',
  '...r..g.r/..gr.gr.r/.gGrgGrgG/.GgrGgrGg/gGrgGrgGr/GgrGgrGgr/gr.gr.gr./r..r..r..',
].map(art => pixels(jewel, art.replaceAll('/', '\n')));
