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
  s: '#692b38', f: '#aa4b34', F: '#ec8954', '@': '#2179b0', '+': '#e8ffff',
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
  ..G..............G
  .gG....L..j......Gg
  .Gg.LLlLjjLLl.j..gG
  .GgGjLLjlLlLLjj.GgG
  ..GggllvgggvllgggG
  ..bgbbgGLLLGggbbgb
  ...dRrrggjjggRRrd
  ..drrhhhRbgbRhhrRd
  ..dRrrdkkRbrkkkkRd
  .drrdskkkkkskvvvkk
  .dRrFs+w@kkFkvGvkk
  .dhrfsw@@ksFkvlvkd
  .dgRrsskksfFFskkrd
  .dGdRrhhhrsfFFhrrRd
  .dbrhhrrrhrrrrrhhrrd
  .drhrRrrrrhhhrRRrhRd
  .drrdRrRkwwwkkRrdRrd
  .grRdrhrRkkkRRhrdRrg
  .bGgdrRrrrhrrrRrdgGb
  ..bd.dRrrhrrhrRd.db
  ..rR..drRrrRrrd..Rr
  ..d....dggGGgd....d
  ........drrrd
  .........drd`),
  pixels(ash, `
  .....hr......r
  ....rhhr...rhr..h
  ..rrhGhrrrhrhr.hr
  .rrrhhhrRrhhrhhrRd
  .rRRrrrRprrrrRrrrd
  .dPpPPpkkkRrhhrrRrd
  .kpPGgbgggGRrhhrRrd
  kppGbbggGgGgkRrhrd
  kpkgGpfsffffFkkRrd
  kpkgdskkkkffkksRdk
  kpfskkww+@kFkww@kk
  kpfksfww@@sFsw@ks
  .kgkdsfksfsFFFsfFs
  .gGgkdrffFFfFFFffs
  .GkGkdsrffFfffkkks
  .gkgkdffkkkwwwkkd
  ..gkkdsffkkkkRkd
  ...kRrdssfFffsd
  ..drrhrRdssssdRrd
  .drrrhhrRrrrRrrhrd
  ..dRRRrrrhhrrrRRd
  .....dddRRRddd`),
  pixels(storm, `
  .........h.....h....h
  ...h...hhr.h..hr..hh
  ..hh.hrhhhhrrhhrhhhr
  h.hrhhhhhrhhhrhhhhrR
  rhrhhrrhhrrhhrrhhrR
  .rrrhrrRrhrRRrhhrRd
  ..RrrRddRrdlLLrdRd
  ..dRdlLLjdlljjLgGb
  .GgggbgggGggGGgbb
  .bGRdvsffsssffffsk
  .dRgksfkkkkksfkkkk
  .Rgfkskvww+@kfkw@k
  .dgFksLvw@@ksFksks
  .dggksLjLvvffFFFfs
  .dgkksfLjLfFfFFfs
  .GgGksfLvffFFfffs
  .gkgksLsffskkkks
  ..G.dkssfffFFfss
  ..b..vkssffffss
  ......vkkssssk
  ........kkkk`),
  pixels(rime, `
  ..h.............h
  ..rh......h....hr
  h..rh...hjh...hr..h
  rh..Rh.hrjhR.hR..hr
  .RrhhrhhhhhhhRrhhR
  ..RrhhrjlhrrhhhrR
  ..rhrhlljlhhrrhrRd
  .rhhhrhlhhrhrrRrhd
  .rhhrrhhrrRrljLrhd
  rhhrhrrrRrdlljLrhd
  rrhrrrRrRdssffdsRd
  RrhrrRrRdkvkkFkkkd
  RrRrrrRdFk+w@kF+@k
  RdRrrRdsFsv@ksFskR
  RdjrRdsFsFjffFFFsr
  .RlrRdssFfjFFFffRr
  .djrRdFsFFffppFsdr
  .dLrRrdsFFFFFFsRrd
  .j.dRrrdssFsssdRrd
  .h.drRrrdksskdrhRd
  ...drrRrd.kk.dRrRd
  ...drRRd.....dRrd
  ...dRrd.......drd
  ...dd..........d`),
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
  .G....L..j.....G
  .Gg.LlLjLjLLl.gG
  .GgGLjLlLllLjGgG
  ..GgglvgggvlggG
  ..bgbgGLjLGgbgb
  ..dRrrggGggRrRd
  .drrhhhRbgRhhrrd
  .dRrdkkRbbkkkkRd
  .drfskkkkskvvvkk
  .dgfsw+@kFkvGvkd
  .dGrss@@sFFkvsrd
  .bRrhhhrsfFFhrRd
  .drhrrRrhhhrrrhRd
  .drrdRrkwwkkRdrd
  .gRrdrrRkkRrrdrg
  .bGgRrrhrRrhrgGb
  ..RrdrRrrhrrdRr
  ..d..dggGGgd.d
  ......drrrd
  .......drd`),
  pixels(ash, `
  ....hr...r...h
  ..rrhhr.rhrrhr
  .rhGhhrRrhhhrRd
  .rRrrRppRrrhrrd
  .dppPggGGgRrhRd
  kppGbbggGggRrrd
  kpgPsfssfffkkRd
  kpkskkkkffkkfRd
  kfkkww+@kFkw@kk
  .gksfw@@sFFsks
  gGgkrfffFFFfffs
  GkGdsrffkkwwkk
  .gkdssfFfkkkd
  ..RrrdssffsdR
  .drrhhRsssrhrd
  ..dRRrrrhrrRd
  .....dddRRd`),
  pixels(storm, `
  ........h...h...h
  ..h..h.hrh.hrh.hrh
  h.hrhhhhhhhrhhhhr
  rhhhrhhrrhhrrhhR
  .RrrrhrRrRrhhRrd
  ..RrRddRrdlLLLg
  .dRdlLLjdlljjLgb
  .GgggbggGGggggb
  .bRgkffkkkksfkkk
  .Rgfkskvw+@kfkw@k
  .dgFksLvw@@sFFsk
  .dgkksLjLvvfFFFf
  .GgGksfLjLfFFffs
  ..G.ksfLffskkks
  ..b..kssfffFfs
  ......vkssssk
  ........kkkk`),
  pixels(rime, `
  .h...........h
  .rh....hj...hr.h
  h.Rh..hjhR.hr.hr
  RrhhhhrhhhrhhrR
  .RrhhrhljlhhrR
  .rhhrhhrhrrhrRd
  .rhhrhrrRrLjLrd
  rhhrhrrRdlljLrd
  rrhrRrRdsffsfsd
  RrRrrRdkvkkFkkk
  RdRrRdFk+w@kF+@k
  RdjrdsFsv@ksFskR
  .RlRdsFfjFFffFs
  .djrRdsFjFfpprR
  .jdrRrdssFFFsdR
  .hdrRrrdksskdrd
  ..drrRd.kk.dRrd
  ..dRrd......drd`),
];

export const LEAD_HEADS = [
  pixels(bark, `
  .G....L..j
  .Gg.LlLjLjLLl
  .GgGLjLlLllLjl.G
  ..GgglvllvggggGg
  ..bgbbgggGLjLGgb
  ..dRrrhrRggGggbd
  .drrhrRrhhRbgRr
  .dRrrdrdkkkRbRr
  .drrdFfskkkkkfs
  ..dgRfsdkw+@kFf
  .dhGRrrssw@@sFFf
  .dbrrRrhhhrsfFFf
  ..drhrRrrRrhhhhr
  ..drrdrRrrkwwkk
  ..gRrdrrhRkkkRr
  ..bGgdRrrrrhrrd
  ...Rr.dRrhrRrd
  ...d...dggGgd
  ........drrd`),
  pixels(ash, `
  ...hr...r...h
  .rrhhr.rhrrhr
  rhGhhrRrhhhrRd
  rRrrRppRrrhrrd
  dppPggGGggRrhRd
  ppGbbggGgggRrrd
  kpgPppffsfffkRd
  kpkppdffskkkkRd
  kppFksfskww+@k
  .kfgkssrfww@@sf
  ..gGgksfrffFFFs
  ..GkGrsfffkwwk
  ..dgRrdsfffkks
  .drrhhRrdsssd
  ..dRrrrhrrRd
  ....ddRRRdd`),
  pixels(storm, `
  ......h...h...h
  .h..hhrh.hrh.hh
  hhrhhhhhrhhhhr
  rhhrrhhrrhhhR
  .RrrhrRrRhhRd
  ..RrRddRrdlLLg
  .dRdlLLjdljjLgb
  .GgggGgggbbsFg
  ..ggbdvvsfkkkk
  .Rdgkffsskw+@k
  .dgfkfsLsvw@@kF
  .dgFksLjLvvFFf
  .GgGksfLjLfFfs
  ..G.ksfLffskks
  ..b..kssfffFs
  ......vksssk
  ........kkk`),
  pixels(rime, `
  .h...........h
  .rh.....hj..hr
  h.Rh..hrjhRhr.h
  Rrhhhhrhhhrhhr
  .RrhhrhljlhhR
  .rhhrhhrhrrhrR
  .rhhrhrrrRrLjd
  rhhrhrrRrRlljd
  rrhrRrrRdsffsd
  RrRrrRrdFskvkk
  RdRrRrRdFfk+w@
  RdjrdrdsFfsv@kF
  .RlRdrdsFfjFFs
  .djrRrdsFfjpps
  .jdrRrRdssFFsd
  .hdrRrRrdsssd
  ..drrRrdkkk
  ..dRrd`),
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
  .G....L..j.....G
  .Gg.LlLjLjLLl.gG
  .GgGLjLlLllLjGgG
  ..GgglvgggvlggG
  ..bgbgGLjLGgbgb
  ..dRrrggGggRrRd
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
  ....hr...r...h
  ..rrhhr.rhrrhr
  .rhGhhrRrhhhrRd
  .rRrrRppRrrhrrd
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
  ........h...h...h
  ..h..h.hrh.hrh.hrh
  h.hrhhhhhhhrhhhhr
  rhhhrhhrrhhrrhhR
  .RrrrhrRrRrhhRrd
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
  .h...........h
  .rh....hj...hr.h
  h.Rh..hjhR.hr.hr
  RrhhhhrhhhrhhrR
  .RrhhrhljlhhrR
  .rhhrhhrhrrhrRd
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
  .G....L..j.....G
  .Gg.LlLjLjLLl.gG
  .GgGLjLlLllLjGgG
  ..GgglvgggvlggG
  ..bgbgGLjLGgbgb
  ..dRrrggGggRrRd
  .drrhhhRbgRhhrrd
  .dRrkkkRbbkkkrRd
  .drskkkkskvvvksd
  .dgkw+@kFkvGvkgd
  .dGrs@@sFFkvssGd
  .bRrhhhrsfFhhrRb
  .drhrrRrhhhrrrhRd
  .drrdRkwwwkkRdrd
  .gRrdrrRkkRrrdrg
  .bGgRrrhrRrhrgGb
  ..RrdrRrrhrrdRr
  ..d..dggGGgd.d
  ......drrrd
  .......drd`),
  pixels(ash, `
  ....hr...r...h
  ..rrhhr.rhrrhr
  .rhGhhrRrhhhrRd
  .rRrrRppRrrhrrd
  .dppPggGGgRrhRd
  kpGbbggGgggRrrk
  kpgffsffffsRrgk
  kpskkksffskkkpk
  kfkw+@kFk@+wkfk
  .gsw@@sFs@@wsg
  gGgrfffFFFffgGg
  GkGsrffkwwksGkG
  .gkdssfFkkssdgd
  ..RrrdssffsdR
  .drrhhRsssrhrd
  ..dRRrrrhrrRd
  .....dddRRd`),
  pixels(storm, `
  ........h...h...h
  ..h..h.hrh.hrh.hrh
  h.hrhhhhhhhrhhhhr
  rhhhrhhrrhhrrhhR
  .RrrrhrRrRrhhRrd
  ..RrRddRrdlLLLg
  .dRdlLLjdlljjLgb
  .GgggbggGGggggb
  .bRgkfkkksfkkkfg
  .Rgfkvw+@kFk@+wkg
  .dgFksv@@sFs@@skg
  .dgkksLjLfFFfskg
  .GgGksLjLfFFfsgG
  ..G.ksLffkkkfsG
  ..b..kssfffFskb
  ......vkssssk
  ........kkkk`),
  pixels(rime, `
  .h...........h
  .rh....hj...hr.h
  h.Rh..hjhR.hr.hr
  RrhhhhrhhhrhhrR
  .RrhhrhljlhhrR
  .rhhrhhrhrrhrRd
  .rhhrhrrRrLjLrd
  rhhrhrrRdlljLrd
  rrhrRrRdsffsfsd
  RrRrrRdvkkFkkvd
  RdRrRdF+w@kF+@k
  RdjrdsFv@ksFskR
  .RlRdsFjFFffFsd
  .djrRdsjFfpprR
  .jdrRrdssFFsdR
  .hdrRrrdksskdrd
  ..drrRd.kk.dRrd
  ..dRrd......drd`),
];
