import { pixels, INK } from './pixels.ts';

export const CLASS_COLORS = ['#a6ec80', '#ff805b', '#92adff', '#79f4ed'];
export const ELEMENT_COLORS = ['#b2ec76', '#ff673b', '#89aaff', '#88fcff'];

export const HEROES = [
  { name: 'Brakka', line: 'Stay behind me. Mind the backswing.' },
  { name: 'Sirel', line: 'First one to the throne buys the drinks.' },
  { name: 'Oona', line: 'Count the seconds between the flash and my spear.' },
  { name: 'Ysolde', line: 'I can still hear my sister under the ice.' },
];

// Faces are also the portraits in the party bar. @ is the iris, + the catchlight.
const metal = { k: INK, w: '#fff9df', g: '#ffcb58', G: '#fff195', b: '#b7642b', B: '#693135' };
const bark = {
  ...metal, h: '#ffac48', r: '#e56b2c', R: '#a43823', d: '#53212a',
  s: '#bd5d3b', f: '#f39958', F: '#ffce88', '@': '#337357', '+': '#ffffcd',
  v: '#184346', l: '#3e8450', L: '#8dd34f', j: '#dfff85',
};
const ash = {
  ...metal, h: '#ffad42', r: '#f73536', R: '#a3193f', d: '#5e1536',
  s: '#a34436', f: '#e67940', F: '#ffb060', '@': '#d13b21', '+': '#fff1aa',
  p: '#31203c', P: '#563049', v: '#932445', l: '#ef3b31', L: '#ff902c',
};
const storm = {
  ...metal, h: '#ffffff', r: '#cdeeff', R: '#8ca7e7', d: '#464776',
  s: '#692b38', f: '#aa4b34', F: '#ec8954', '@': '#31bbfc', '+': '#e8ffff',
  v: '#26295e', l: '#3c52cc', L: '#589bff', j: '#91efff',
};
const rime = {
  ...metal, h: '#ffffff', r: '#d5fffc', R: '#8bdfea', d: '#5381b2',
  s: '#b97089', f: '#f1a699', F: '#ffdbc5', '@': '#2179b0', '+': '#ffffff',
  v: '#283762', l: '#137b93', L: '#14cdb9', j: '#65ffea', p: '#784482',
};

// Local coordinates are relative to the collar. Leave room below it for hair and beards.
export const HERO_HEADS = [
  pixels(bark, `
  .G.................G
  .Gb......Ggg......Gg
  .gb....GglLLgb....gb
  .Ggb..glLLjLLlb..Ggb
  ..GgbglLLLlLlvlbGgb
  ..bGgblLlllgllvbgb
  ...bggggGGgGgggGb
  ...dRvbbbgLjLgbbR
  ..dRrrrdkvglgvddrR
  ..drhhrrrdBbdrhhrd
  ..dRsddkkkffkkkdd
  ..dRfskw+@kFsk+@k
  ..dRfsdk@@kFFk@@k
  ..drRrrsssfFFFssd
  ..dRrhhrhhsffhhrrd
  ..drhrRrrrhhhhRrhrd
  .dRhrRddRrRRRddRrhd
  .drRrRrrddddrrrRrrd
  ..dGgrhrrhhrrhrRgd
  ..dgbRrrhrrhrRRbgd
  ..drdRrRrrhrRrdRrd
  ...d.dRrrRrRrd..d
  ......dRrrRrd
  .......bgggb
  ........drd`),
  pixels(ash, `
  .....hhr....r
  ....hrhrhr.rhhr
  ...hrrrhhrrhhrhhr
  ..hrrRRrrhrhrrrRr
  ..rrRppRRrrrrRppRr
  .grRppPPpRRRppPPpR
  .GgpPPppPkppkppppp
  .bppppkkkkkkkkkpPk
  ..pPpkggGGggggGGgb
  .kPPpkbbggghGggbbk
  .kppkpsffsrrGrrff
  .kpkpkfkkkfssfkkk
  .kpfskfsw+@kfsk+@k
  .kpFskffk@@kFFk@@k
  .kpgksrffssfFffrs
  ..kGksrrffFffffrk
  ..kgkdsfffkwGGwks
  ..kbkddssffkkkfs
  ...kRrdRRsssssRRr
  ..dRrrhhrrrrrrhrR
  ...drRRrrrrrrRRd
  .....dRRRRRddd`),
  pixels(storm, `
  ...........hh....h
  ......hh..hhr..hhr
  ...h..rhhhhhhhhhr..h
  ...rhhrrhhhhhhhrhhhr
  .h.rrhhhhhrhhrrhhrr
  .rhhrrrhhrrhrrhhrr
  ..rrhhrrrhhrrhhrrR
  h.rrrrrRRrrhhRrRdd
  .rrRRRddRrrrRddllv
  ..RRdlllRRRdlLLjgL
  .wRdlLLLjRdlgggGgb
  .GgggGgggggbsFgbsf
  ..GgwgbdvssffFffFs
  ...Gggksfkkkffskkk
  ..Rdbkksfsw+@kFsk+k
  ..dRfskffsk@@kFFk@k
  .RdFgksffLjsfFFFss
  .ddGgkssfLffFFFFs
  ..dgbsksffffkkkfs
  ...k.dkkssfffffs
  ......vkssssssk
  .......kkkkkk`),
  pixels(rime, `
  .h.................h
  .rh......hr.......hr
  ..rh....hrjR.....hr
  ..rRh..hrhhhr...hrR
  ..drRhhrhhhhhhrrRd
  ...dRrhhhhhhrhrRR
  ...rhhhhrhrrhrhhhR
  ..rhhhrhhrrhrhhhrR
  ..hhrRrrRrhhrRrhrd
  .rhhrdlrrRhlldrrRdr
  .RhrdlLldrLjLldRrdr
  .rhrRdlLjLjLjLlrrdR
  .rhrdrsdlLhLldfsRrd
  rhhrdFsfskLjskksrRd
  rhrRdfFkkkffFkkksrd
  rhrdsffs+@kFFk+@kdR
  RhrdgfFk@@kFFk@@kRd
  .RrdjsfFFsfFFFfsdrR
  .rRdhdsFFffppFsdrr
  .rrdRrdssFFFFsdRrR
  .RrdkrRdssssddrRdd
  .drdkrhrdkkkdrRdd
  ..Rdkdrrd..drrd
  ...d..dRd..dRd`),
];

export const HERO_TORSOS = [
  pixels(bark, `
  ....vlllllvvvvllv
  ..bgggblLLLLLLlggb
  .bGLLLgbvlllllgLGgb
  bGLLjLLgbvlllglLLGgb
  gLLllLllgvvllgllLllg
  glvlllvlgvvvgvvlvllg
  gggGGgggbvlggllggggb
  bvlllllvvvgGglllvgv
  .vvlvlvbvgGgblllvv
  .kvvvvbbgGgbvllvvk
  kddvvbbgbbbvvvvvd
  kbbbbbbbbgGGgbbbb
  kdddddddgGvLgdddd
  kbdbbbbbbgGGgbbbb
  .kvlllllvvbbvlllv
  .vllvvlvvvgvvvllv
  vlllvlvvvvgvvlllvv
  gblllvvvlvgvvllvgb
  .bggggbbgbgbggggb`),
  pixels(ash, `
  ..pRRrrrRrRrRp
  .dRrhhrrrhhrrR
  .RrRrrhhhrrRrRd
  .dfggRRRRRgGffd
  .sffsggggggfffs
  .sfsPpbPgPpsff
  ..spPpppGPPps
  ...pppPpggpp
  ...pPPppbggp
  ...sfPPpPpgb
  ..dRrRRRRrrRd
  ..ghrrrhrrhhg
  ..bgggggGGggb
  .dpPPppbgbdpp
  .pPpPpRrdRrppp
  ppPPPdrRddRrPpp
  .pPPpdrR..RrpPp
  ..ppdRrR..drrpp
  ....dRg....Rgd
  .....b`),
  pixels(storm, `
  ...ddrhhrrRdd
  .dRrhhrrhhrrRd
  .gjrRrRrRrRrdgg
  gjLgggggggGgjLLg
  gLjlglLLjLgLjlLg
  glLlvgLLLglLlllg
  gggbvvgLglllvggb
  kvvvllvGlllLllv
  kvvllvbgGlvlllv
  kkvlvbgGbggvvv
  ..vvbgGbvvbgvv
  ..bbbbbbbgggbb
  ..kvgvvvgGjgkv
  ..kbbbbbgggbbb
  .vllLLllvgvllv
  .vLllvgvvgvlllv
  .vllvgvvvgvvlLv
  vllvgvvvvgvvlLlv
  vlvg.vvvvgv.vllv
  gbv..vvvggv..vbg
  b....vgggv.....b
  ......gbv`),
  pixels(rime, `
  hrrr........rrhh
  rhhhrr....rrhhrR
  .rhrhhr..rhhrhrr
  .RrhrrrRrrhrRrrR
  .dRrRlRrhrRlRRd
  .dlLLljLrLjLllv
  .vlLllLjhjLlllv
  .vllvllLjLllvlv
  ..vvllvlLlvlvv
  ...vlLlvlvlLv
  ...vlvLlvlLlv
  ..dRRrrrhrrrRd
  ..vvvlLjhjlLvv
  ..dRrRlljllrRd
  .vlLllvLRLvlLlv
  .vLllvlLRLlvlLv
  vlLlvlLrRrLlvllv
  vLlv.ljRrRjl.vLv
  rll..lRrhRrl..lr
  rl...lRrhrRl...r
  R....vRrhrRv...R
  ......vRrRv
  .......vRv`),
];

// The larger faces above stay in the HUD. At fight scale the jaw, shoulder
// and leading eye change silhouette as the fighter turns into the strike.
export const GUARD_HEADS = [
  pixels(bark, `
  G...............G
  Gg.....Ggg.....gG
  .Gg..gLLjLlg..gG
  .bGggLLjLLllggGb
  ..bggllgLglvggb
  ..dRbgGGGgggbR
  .drrrdvbLjbvrd
  .drhrddbgGbdhrd
  .dRrrskkffskkk
  .dRfskw+@kFkw@k
  ..rRrsssfFFFss
  .drrhhhrsffhhrr
  .dRrRRrrhhhrRrd
  .drhrrRkkkRrhrd
  ..gRrRrrhrRrrg
  ..bgrRrRrRrrgb
  ...drdrrrrRrd
  .....dRhrRrd
  ......dgggd
  .......drd`),
  pixels(ash, `
  ....hrr...rr
  ...hrhhrrhhrr
  ..hrrRrhhrRrrr
  .grRpPRrrRppRr
  .GppPPpkkkpppk
  .bPpkgGGgggGGg
  .pPpbbggghggbb
  kpPksfkkffsRkk
  kpfsksw+@kFk+@k
  kpFgksfsffFFFf
  .kgkdsffFfFffs
  .kGkdsffkwGwk
  ..bkRdsffkkfs
  .dRrrhRsssss
  .RrhhrrrhrRrd
  ..dRRRrrrrRd
  .....dddRRd`),
  pixels(storm, `
  .......h..hh..h
  ...hh.hrhhhrhhr.h
  .h.rhhhrhhhhhrhhr
  .rhhrrhhrhhrrhhR
  .RrrrhrRrrhrRrd
  ..RrRddRrdlLLLg
  .dRdlLLjdlggGgb
  .GgggGgggbsFgbs
  ..ggbdvsfkkffkk
  .Rdgksfsw+@kFkw@k
  .drfkffsk@@sFFks
  .dFgksfLjssFFfs
  .dgksfLffFFfss
  ..kdkssffkkkfs
  .....ksfffffs
  .....vkssssk
  .......kkkk`),
  pixels(rime, `
  h..............h
  rh.....hr.....hr
  .rh...hjhR...hr
  .dRhhrhhhhrrhRd
  ..RrhhhrhhrrRr
  .rhhrhhrhrhhrR
  .rhrRrlrRllrrd
  rhrdlLldjLlRrRd
  rhRdrsdlhldfsRd
  rrdFsfkkffskksd
  Rrdgff+@kFFk+@k
  Rrdjsk@@kFfk@kR
  .RdhsFFsfFFFsr
  .rRrdFFffppFsR
  .rdrRdsFFFFsd
  .RdkrrdssssdR
  .ddkrRdkkkdrR
  ..d.dRd...dRd`),
];

export const LEAD_HEADS = [
  pixels(bark, `
  G
  Gg.....Gggg
  .Gg..gLLjjLlg..G
  .bGggLLjLLLllggb
  ..bgglllllgLlgb
  ..dRbggGGGggggb
  .drrhrdvvlbLjbv
  .dRhrrrdddbgGgb
  .drrRfFskkkffkk
  ..dRrrfsdkww+@k
  .drhrrRrrsssfFFF
  .dRrRrrrhhrsffFr
  ..drhrRrRrrhhhr
  ...gRrRrhhRkkkr
  ...bgrrrRrrhhhr
  ....drRrRrrrRrd
  ......dRrhrrrd
  ........dgggd
  .........drd`),
  pixels(ash, `
  ...hhr..rr
  ..hrhhrrhrr
  .hrrRrhhrRrr
  grRpPPrrRppkr
  GppPPppkkpppk
  bPppkgGGgggGGg
  pPPpkbbggghgbb
  kpPpkfssffskkk
  kppFksffskw+@k
  .kfgkssfffFFFFf
  .kGkdsffFfffFs
  ..gkRdsffkwGwk
  .dRrrhRssfffs
  dRrhhrrrRsss
  .dRRrrrhrrRd
  ....ddRRRdd`),
  pixels(storm, `
  ...h....hh..h
  .h.hrhhhhrhhr.h
  .rhhrrhhhhhrhhr
  hrrrhrhhrrhhhr
  .RrrrhrRrrhrR
  ..RrRddRrdlLLg
  .dRdlLLjdlggGgb
  .GgggGgggbbsFg
  ..ggbdvvsffkkk
  .Rdgkffsfsw+@k
  .drfkfffLsk@@kF
  .dFgksfLjsFFff
  .dgkssLfffFfs
  ..kdksssffkwk
  .....ksffffs
  .....vksssk
  .......kkk`),
  pixels(rime, `
  h
  rh.....hr....h
  .rh...hjhR..hr
  .dRhrhhhhhrrR
  .Rrhhrhhhrhhr
  .rhhrhhrhrhrR
  .rhrRrllrRlLr
  rhrdrlLldjLlRd
  rhRdrRrdlhldfs
  rrdFsRdsffskkk
  RrdgfRrfsfw+@k
  RrdjsrRffsk@kFf
  .RdhsRrdsFFfFs
  .rRrdRrFffppFs
  .rdrRddssFFFsd
  .Rdkrrdssssd
  .ddkrRdkkk
  ..d.dRd`),
];

export const LEAD_COATS = [
  pixels(bark, `
  ....vlllllvvllv
  ..bgggblLLLLLggb
  .bGLLLgbvlllgLLgb
  bGLLjLLgbvlgLLLlg
  gLLllLllgvvgllvlg
  glvlllvlgvvvgvllg
  gggGGgggbvlggllgb
  bvlllllvvvgGgllv
  .vvlvlvbvgGgblv
  .kvvvvbbgGgbvvk
  .kddvbbgbbbvvd
  .kbbbbbbbbgGGg
  .kdddddddgGvLg
  .kbdbbbbbbgGGg
  ..kvlllvvvvbbv
  .vllvvlvvvgvvv
  vlllvlvvvvgvvll
  gblllvvvlvgvvgb
  .bggggbbgbgbgb`),
  pixels(ash, `
  .dRRrrrrRRrd
  dRrrhhhrrrRrd
  .RrRrrhhrRrgG
  .dfggRRRgggff
  .sffsggggfffF
  .sfsPpbPgPpsf
  ..spPpppGPPp
  ..ppppPpggp
  ...pPPppbgg
  ...sfPPpPpg
  .dRrRRRRrrR
  .ghrrrhrrhhg
  .bgggggGGggb
  dpPPpbgbdppp
  pPpPpRrdRrpp
  .pPPdrRddRrp
  .pPpdrR..Rrp
  .ppdRrR..dr
  ..dRg....Rg`),
  pixels(storm, `
  ..ddrhhrrRdd
  dRrhhrrhhrrRd
  gjrRrRrRrRrdgg
  jLgggggggGgjLg
  LjlglLLjLgLjlL
  lLlvgLLLglLlll
  ggbvvgLglllvgg
  vvvllvGlllLllv
  vvllvbgGlvlllv
  kvlvbgGbggvvv
  .vvbgGbvvbgvv
  .bbbbbbbgggbb
  .kvgvvvgGjgkv
  .kbbbbbgggbbb
  vllLLllvgvllv
  vLllvgvvgvlllv
  vllvgvvvgvvlLv
  llvgvvvvgvvlLv
  lvg.vvvvgv.vll
  bv..vvvggv..vg
  ....vgggv....b
  .....gbv`),
  pixels(rime, `
  hrrr......rrhh
  rhhhrr..rrhhrR
  .rhrhhrhrhhrr
  .RrhrrrrhrRrR
  .dRrRlRrhrRlR
  .dlLLljLrLjLl
  .vlLllLjhjLll
  .vllvllLjLllv
  ..vvllvlLlvl
  ...vlLlvlLvv
  ...vlvLlvlL
  ..dRRrrrhrrR
  ..vvvlLjhjlL
  ..dRrRlljllrR
  .vlLllvLRLvlL
  .vLllvlLRLlvl
  vlLlvlLrRrLlv
  vLlv.ljRrRjl.
  rll..lRrhRrl.
  rl...lRrhrRl.
  R....vRrhrRv
  ......vRrRv`),
];

// Costume layers are separate from the portrait so they can react to movement.
export const OAK = pixels(bark, `
  ........ggGGgg
  .....ggGwwggGGgg
  ....gGgblvvvlvbgGg
  ...gGbllvlvvlvllbgG
  ..gGbLlvlvjLvlvllbgG
  .gGblLvlvjjLLvlvllbg
  .ggllvvljjLLllvlvllgb
  gGbllljjjjjLLLllLllbg
  ggvlLjLLjLLjLLLlllvlgb
  gbllljjggGGggLLLllvlgb
  GbvvllggGwwGgblllvvlgb
  GblvlvlgGwggblvlvlvlGb
  gblLLlvbgGggvlvlLlvlg
  ggvlLllvlggvlvllLlvlg
  bgbllLlvvggvvllLllvgb
  .gblvlLlvggvllLlvvbg
  .bgglvlLLggvLLlvvggb
  ..bgglvvlgglvvvvggb
  ...bggbvgGGgvvbggb
  ....bgggbbbgbgggb
  ......bbgggggbb
  ........bbbbb`);

export const SPROUT = pixels(bark, `
  ....j....jLLL
  .j..L...jLLl
  .LL.Ll.lllv
  .lLLll.lvv..j
  ..vlLLbl..jLl
  j..vlLb..LLlv
  LLl..bb.llvv
  .lLLb.bblv
  ..vllbbb
  ....vbb`);

export const ROBIN = pixels(bark, `
  .......RRrr
  ......rhhhrR
  .....Rhhhrkrg
  ...RdrRrhrFfgg
  d.RhrRrrFFF
  drRrRRrFFF
  .dRRrrrFf
  ddd.dRrr
  ....b.b`);

export const MANE = pixels(ash, `
  ...............Gggggr
  ............GhGhhhrhrRg
  .........hGhhrrrhrRhrRRg
  .......hGhhrrrRrrrRrrRRd
  .....rhGhhhrRRRrrRrRRdd
  ....rrhhrrRrrddRRdRdd
  ...rrhrRRrrRddRddRd
  ..rhrrRrRrrd.dRRd
  .rhRrrRdRrR...dRr
  .rrrRRddRR.....dR
  rrhrRrd.d
  RrhrRr
  RRrRrd...r
  .RrRdr..Rr
  .Rrd.RrrR
  .Rd...Rr
  rRd...d
  .dr`);

export const FEATHER = pixels(storm, `
  h
  rrh
  Rhrrh
  .Rhhhhr
  h.RrrhhhR
  .rrhrrrhhRd
  ..RrrhhrrgGg
  .hhRRrrrgGggb
  ..RrhhhgGgjgb
  ....RrgGgjhjg
  ..rhhRgGgjjgb
  ....rrbgGgggb
  .......bbgbb
  .........g
  ........Gg
  .........b`);

export const PAULDRON = pixels(storm, `
  hh..h
  rhhrhh....gg
  .Rhrhhh.gGggg
  h.RrhhhgggjLlg
  .hhRrhggLjLLLl
  .RrhhrgLjLllllg
  ...Rrgggggggggb
  ....bgGgblvlvb
  ......bgbbggb
  .......g.bbb`);

export const MANTLE = pixels(rime, `
  ......hr....h
  ..h..rhr...hr.....hr
  .rhrrhrh..rhr..h.hr
  .RrhhrrhrrhrhhhrhrR
  hRrhhhrrhhhhhhhrhR
  rhrhrRrhhhrhrhrRrd
  .RrhRrRhRrhRrrRrdR
  ..rRRrrrRRrRrdRd
  .hrdRRdrrRrdpdRdR
  .rRdppdRrdpppdRd
  .RdppvpddppvvpRd
  .dpvvlvvpvllvvd
  ..vvlLlvlLLvlvv`);

export const OWL = pixels(rime, `
  .h.........h
  .rhhrrrrrhrR
  .RhhrhhhrhhR
  .rhhhrRrhhhR
  rhrkkrhrkkhrR
  rhrkjrhrjkhrR
  RrhhrgGgrhhRd
  dRrrhhghrrRRd
  .dRrhhrhrrRd
  .dRhrrhrrRRd
  ..dRrrRrrRd
  ...dggdggd`);

export const WRAITH = pixels({ k: '#100a21', d: '#300e48', p: '#632476', l: '#bd4aa6', h: '#ff7ced', w: '#fff3ff' }, `
  l............l
  pl..........lp
  phl........lhp
  .plldkkkkdllp
  ..pkllpkpllkp
  ..kkkhlplhkkk
  ..khwwkkkwwhk
  ..kphhkdphhpk
  ..dkpkklkkpkd
  ...dkkkkkkkd
  ...dklpkplkd
  ....dkkpkkd
  .....dkkkd
  .......d`);

// Reverse views used while the spin carries the weapon behind the fighter.
export const BACK_HEADS = [
  pixels(bark, `
  G...............G
  Gg.....Ggg.....gG
  .Gg..gLLjLlg..gG
  .bGggLLjLLLlgGgb
  ..bggllgLglvggb
  ..dRbgGGGgggbR
  .drrrdvlllvdrRd
  .drhrrdvvdrrhrd
  .dRrrrdgGgdrrrd
  .drrRRrhrRRrhrd
  ..drhrRrrrRrhd
  ..dRrrRhrRrrRd
  ...dRrRRrrRrd
  ....drrRhrRd
  .....ddrrdd`),
  pixels(ash, `
  ...hhr..rr
  ..hrhhrrhrr
  .hrrRrhhrRrr
  grRpPPrrRppkr
  bppPPppkkpppk
  pPPpkppkppPPpk
  pPPppkkkpppPPk
  kpPpkppppkpPpk
  kppppGGggppppk
  .kppgRRrrgppk
  .kgRrhhrRrdk
  .dRrrhrhrrrd
  dRrhhrrrRrrd
  .dRRrrrhrrRd
  ....ddRRRdd`),
  pixels(storm, `
  .......h..hh..h
  ...hh.hrhhhrhhr.h
  .h.rhhhrhhhhhrhhr
  .rhhrrhhrhhrrhhR
  .RrrrhrRrrhrRrd
  ..RrRddRrdlLLLg
  .dRdlLLjdlggGgb
  .GgggGgggGGgggg
  .bgdrRrrdRRrrbg
  .RrdRrhrRrhrRd
  .drhrrRrrrhrrd
  ..drrdRrdrRrd
  ..drddRrddrd
  ...d..dd..d`),
  pixels(rime, `
  h..............h
  rh.....hr.....hr
  .rh...hjhR...hr
  .dRhhrhhhhrrhRd
  ..RrhhhrhhrrRr
  .rhhrhhrhrhhrR
  .rhrRrhrRhrrrd
  rhrdrRrhhrhRrRd
  rhRdrhrRrrrdrRd
  rrdRrhrRhrRdrRd
  RrdrrRrhhrRrrdR
  RrdrdRrRrrRhrdR
  .RdrRRrRrrRrrr
  .rRrdRrrrRdrRd
  .rdrRdrRrdRrd
  .RdkrrdRrdRd
  .ddkrRdkkdrR
  ..d.dRd...d`),
];

// Front elevation. Keep the two eyes level at the same brow height as
// the three-quarter guards so there is no nod when the player turns.
export const FRONT_HEADS = [
  pixels(bark, `
  G...............G
  Gg.....Ggg.....gG
  .Gg..glLjLlg..gG
  .bGgglLjjLLlggGb
  ..bggllgLglvggb
  ..dRbgGGGgggbRd
  .drrrdvbLjbvrdRd
  .drhrddbgGbddhrd
  .dRrkkksfsfkkkRd
  .dRfkw+@kFk@+wkd
  .dRrsssfFFFssrrd
  .drrhhhhsfhhhrRd
  .dRrRrrrhrRrrrRd
  ..grrRrkkkRrrrg
  ..bgrrrrhrRrrgb
  ...drRRrrrRrrd
  ....drRhrhrRd
  .....dRhrRrd
  ......dgggd
  .......drd`),
  pixels(ash, `
  ....rrrhhrr
  ..hrhhrrhhrhr
  .hrrRrhhrRrrrh
  .grRpPRrrRppRg
  .GppPPpkkkpppG
  .bPpkgGGGggkpB
  kppbbggghggbbpk
  kpksRkkfffkkRsk
  kpfkw+@kFk@+wkf
  kFgsfsffFFFfsgF
  .kgkdsffFffskg
  .kGkdsfkwGkskG
  ..dRRsffkkfsRd
  .dRrrhRsssrhrd
  .RhrrRrrrRrhrd
  ..dRrRhRrrRrd
  ....dddRRdd`),
  pixels(storm, `
  ..h...hh.hh...h
  h.hrhhhrhhrhhhr.h
  hrhhhrhhhhhrhhrhh
  .rhhrrhhrhhrrhhR
  .RrrrhrRrrhrRrd
  ..RrRddRrdlLLLg
  .dRdlLLjdlggGgb
  .GgggGgggGGgggg
  .bgdsfkkffkkfsbg
  .Rkgkw+@kFk@+wkR
  .dfgks@@sFs@@skd
  .dFgksLjFFFLjsgd
  .dgksfLffFFfLskg
  ..dksssfkkkfssk
  ....ksfffffffk
  .....vkssssk
  .......kkk`),
  pixels(rime, `
  h..............h
  rh.....hr.....hr
  .rh...hjhR...hr
  .dRhhrhhhhrrhRd
  ..RrhhhrhhrrRr
  .rhhrhhrhrhhrR
  .rhrRrlrRllrrd
  rhrdlLldjLlRrRd
  rhRdrsdlhldfsRd
  rrdFskkfffkksRd
  Rrdgf+@kFk@+fgR
  Rrdjs@@kFk@@sjR
  .RdhFFsfFFFsRd
  .rRrsFffppffrR
  .rdrRsFFFFsrRd
  .RdkrdssssdkrR
  .ddkrRdkkdrR
  ..d.dRd...d`),
];
