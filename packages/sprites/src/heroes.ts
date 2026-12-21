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
const metal = { k: INK, w: '#fffae5', g: '#f5ad48', G: '#ffe890', b: '#a65b2b', B: '#673133' };
const bark = {
  ...metal, h: '#ffb049', r: '#e66322', R: '#9e391e', d: '#4c2025',
  s: '#bd5d3b', f: '#f39958', F: '#ffce88', '@': '#337357', '+': '#ffffcd',
  v: '#103d3b', l: '#1e7650', L: '#5dbc52', j: '#d1f87b', o:'#e8cf99', O:'#977461',
};
const ash = {
  ...metal, h: '#ff9440', r: '#f03b25', R: '#a31230', d: '#53142c',
  s: '#a34436', f: '#e67940', F: '#ffb060', '@': '#8d1635', '+': '#fff1aa',
  p: '#21182e', P: '#593344', v: '#68102f', l: '#c51e35', L: '#f75927', j:'#ffba54',
};
const storm = {
  ...metal, h: '#ffffff', r: '#cdeeff', R: '#8ca7e7', d: '#464776',
  s: '#692b38', f: '#aa4b34', F: '#ec8954', '@': '#2179b0', '+': '#e8ffff',
  v: '#1e2558', l: '#244eb8', L: '#309bff', j: '#85e9ff',
};
const rime = {
  ...metal, h: '#ffffff', r: '#bafaf8', R: '#65cfe4', d: '#426293',
  s: '#b97089', f: '#f1a699', F: '#ffdbc5', '@': '#2179b0', '+': '#ffffff',
  v: '#12273c', l: '#165869', L: '#229e9e', j: '#77fbe4', p: '#993861',
};

// Local coordinates are relative to the collar. Leave room below it for hair and beards.
export const HERO_HEADS = [
  pixels(bark, `
  ...G.............G
  g.Gg....L.......Gg.G
  GgGg.j..lL..j...bgGg
  .gbGgLjLljLjlLbgGgb
  ggggggljLvLLLggggbgg
  .LlvgbggGggGggbvlL
  jLvgrrggGwjGgbrrgljL
  llrrhhhRbgGgbhhhrRv
  .vrhRddRRbgdkdRRhrd
  .drrffkkkkkskkkkkkk
  .dfRssw+kkfFkvdvdkk
  .dfsffw@@sfFkdvvvkd
  .dgsrfffffFFFkkkrrd
  .dGdrhhhrRfFFFfrrRd
  .bbrhrrrhhhrrhhhhrrd
  .drrrRdRrrrrrrdRrhrd
  .dhrRdhRkwwwkkkhrdRd
  .gggdrrrRkkkkRhrRggg
  .bgbdRrhrRhhrhrRdGb
  ..d..dRrrhhrrrRd.Rr
  ..r...dRrrhrrRd..d
  .......gGggGgb
  ........Rrrrd
  .........drd`),
  pixels(ash, `
  ....h....rr...rr
  .hrrhr..rhhr.rhrr
  ..rhhRrrrhhhrhhRrhd
  G..rrRrRrrrhGhrRhhr
  gG.RrddRRrrhhhRrRhrd
  .gGgdPPdRRrrRRrRrrRd
  GgGRgpgggGggggRRrrRd
  .bggpggGGgGGgggRrrRd
  .gGppsfffsfffFffRrRd
  .kpfskkkkksffkkkkRrd
  .kffskww+kkFfw+kkRrd
  .kfsffww@@sFFw@@sRd
  .kgdsffsssFFFsfffrd
  .gGgdfffFfFFFffffs
  .GkGdsffFfffffsffs
  .gkgdssfFskwwwwks
  ..gRddssfFFdkkds
  ..dRRrdssffFffs
  .RrhhrrRdssssdRrd
  .drrRrrrhrrrRrrhd
  ..dRRrrhrrRrrrRd
  ....ddRRRrrRdd`),
  pixels(storm, `
  ............h...h..h
  ..h..h....hhhr.hrhhr
  ..rhhrhh.hrhhhhhhhr
  .hhrhhhrhhhhhhhrhR
  ..RrrhhrhrrhhrRrR
  .h.RRrrrRrdRrRrdLlb
  .rh..RdddlLjjLlljLgG
  .rrhGlLjjjLlllLjLgb
  ..rhgGgggGGgggGGgb
  .r.rgGgkvfffffffssk
  .rrgGjgbkkkkkfsfkksk
  ..rgGgbvww+kkfFw+kk
  ..gggbLlww@@sfFw@@k
  ..bgbsLjlvsfffFFFfFs
  ..g.ksfLjLffFFsfffs
  .GgGkssfLffFfffsffs
  .gkgdssLsffskkkkfs
  ..G.dvssfffFfFFfs
  ..b..vkssfffffss
  ......vksssssss
  ........kkkkkk`),
  pixels(rime, `
  ..h..............h
  ..rh.....hhh....hr
  h..rh..hhrRrh..hr..h
  rh..RhhrhhrhhhrR..hr
  .RrhhrhhrhhhrhrhhrR
  ..RrRrhrrRrhrrhrRrR
  .rhhhrddrhrrRdrhhhr
  .rhhrdrhhRhrddRhhrrd
  rhhrRdhhRdjdrRrrhrrd
  rhhrRrdddhhhdRddRrrd
  rhrRrrdssfffffffssrd
  RrRrrRdskkkkkfsfkkkd
  RrRrrRdsFkw+kkFw+kkd
  RrRrrRdsFfw@@sFw@@sR
  RrRrRrdsFffffFFFffsd
  RrRrRrdsFFfffFffFfsd
  .RljRrdssFFFppppFsd
  .dLjrrrdssFFffFFsdRd
  .dlLRrRrdssFfffssdRd
  .vLlvRrrrdkssskdRrRd
  .vLlvRRd...kkk.drrd
  .vlllv........dRrd
  ..vlv.........dRv
  ..vv..........dv`),
];

// The high collars sit behind the jaw. Keep each belt level with its
// matching side view so a turn doesn't send the buckle up the rib cage.
export const HERO_TORSOS = [
  pixels(bark, `
  ...oOowooO...Oowoo
  ..wooowooOokOoowooO
  .goGoOowooOkoowooOg
  gGLgOOooOoOkoooOglgb
  GLLLgOOOOOkOOOglLLlg
  glLLlgvvllvlggllLllg
  gggGGglvllgbBBgllvgb
  bvvllbvlgbBsbBgvlvvb
  ..vllvgbBsbBgllLLlv
  ..vvgbBsbBgllLllvvg
  ..gbBsbBgllvlvvlvvg
  .gBsbbBgGGGGGgbbbbg
  .BBBBBbGkBBkgBbbbBB
  .bssbbbGbbGkgBbbbBb
  .vvlllbgggggblllvv
  .vLllvgLllLlgvlllvv
  vlLlvgLlggglLgvlLlv
  vllvgllgLlLlglgvlLlg
  gggbvlgLllLlLglvgggb
  ....vlLlgLglLlv
  ....glllLgLlllg
  .....gglLllLgg
  .......ggggg`),
  pixels(ash, `
  ..dllLrrLrlld
  .drlrhhhhrlrrd
  .rlRRrhrlrRRrR
  dRrgRRrrRRvgRrd
  rrlgPgggggPgLLr
  rlgPpFfsfFPpglr
  RrgpPpPgPpPpgrR
  vlgpPpbgpppPglv
  .vgpPggbggPpgv
  .gbppPpbgpPpbg
  ..dggPgbbgPggd
  ..RrhrlrlrrrRd
  .dRgggggGGgggd
  dlrRpPpbgPppRld
  rlhldpPpppPdrlr
  rhgrdppk.kpdrgr
  lgldppk...kpRlg
  glrdpk.....kdllg
  rRdpk.......kRrg
  gd...........dg`),
  pixels(storm, `
  ...vvlllLlllLv
  ..vllLLjjjjLLlv
  .glllLLLLLLllgGg
  gGglvlllllLLlGgLg
  gLlgllvlllLLgLLLg
  gLlgGLlLLllgjLllg
  gggbgGjLLgjLllvg
  .vllbgGgjLlllLlv
  .vvvlbgGjLllLllv
  ..vvvvlbgLllvgv
  ..ggvlvLggbggg
  ..vgggggggGggg
  ..bbbggGwjGgbb
  .vgvvlbgGGgbvlv
  .vlglLllggvvlLlg
  vllgLLLlgllvgLLg
  vllgLLllgvvlvgLLg
  vlgLLllgvvvvllgllg
  gglllgLlvvvvlLlgvg
  glggglLlv.vvlllg.g
  g..vLLgg...vlllvg
  ...vgg......vgg`),
  pixels(rime, `
  ....Rd....dvRd
  ...vhlR..dRjld
  .dRlvRhLdRjvllRd
  .vllvlRrhjlvlllv
  dlllLlvhjvllLllv
  vlLLllhjvllLLLlv
  vlLlllRlvlllLllv
  .vllllLjlLllllv
  ..vlljLvLjlvlv
  ..vLlvlllvlLlv
  ..RjLllvllLjRd
  ..vllRhrhRlllv
  ..RhrrdLjdrhrR
  ..vllvRjRlvllv
  .vllvLjjjLvvllv
  vllvLlLjLlLvlllv
  vlvlljLlljLlvlLl
  vlvLjlLjLlLjlvlv
  lvvvljllljllvvvv
  jlv.LlLjLlLl.vlj
  lv..lLjlLjLl..vl
  ....RLljlLjR
  .....rLjLjR
  ......RrR`),
];

// The larger faces above stay in the HUD. At fight scale the jaw, shoulder
// and leading eye change silhouette as the fighter turns into the strike.
export const GUARD_HEADS = [
  pixels(bark, `
  .....jL...Lj
  ..j.LLjlljLjl.j
  ..LllLjllLjlLLl
  .bgGlvLllLllvGgg
  ..ggGggLjLGggbb
  ..drrhrggGgrhrd
  .drrhhrRbbRhhrrd
  .drRdddRfFdkddrd
  .Rrrkkkkkskkkkkk
  .dsfkw+@sfkvdvkk
  .dfssw@@ffFkvdkr
  .dgRrhrssfFFfsrd
  .bRrhrrrhhhrhhrrd
  .drrRhrkwwkkRrRrd
  .dhrRhrRddRrhRhrd
  .gGgrRhrRRrhRrgGg
  .bgbRrhrhhrhRrbgb
  ..RrdrRrrrrRdrRr
  ..dr.dggGGgd.drd
  ......drrrd
  .......drd`),
  pixels(ash, `
  ....rhh...rr..r
  ..rrrhhrrrhhrhr
  .rrhGhhrhrhhrrRd
  .drhhrRrrRRdRhrd
  .drrRbgGgbRrrRhrd
  .dRbgGggGgbRrrRrd
  .dRdsffffFfsdRrrd
  .dRkkkksffskkkrd
  .sfkww+@kfFw+@kd
  .fgksw@@sFFw@@sd
  .gGgkfffFFFffffs
  .GkGdsffkwwwwks
  .gbgdsfffskkfs
  ..RrrdssffFss
  .drrhhrRsssdRrd
  .dRrrrhrrrRrrd
  ...ddRRrrRdd`),
  pixels(storm, `
  .....h..hh..hh..h
  ..h.hhrhhrhhhr.hrh
  .hrrhhhrhhhrhhrhr
  ..RrrrhhhhhhrrhR
  ...drRrRrrRRhrRd
  ..dRdlLlljLLLvg
  ..bgGlLLjLlLllGg
  ..gGgggGGgggggbb
  ..bbbsskkkksfkkk
  ...gfskvw+@kf+@k
  ...gfssLw@@fF@@s
  ...bgksLjvfFFffF
  ..GgGksfLjLFFffs
  ..gbgksfLffskkks
  ...G.kssffFFffs
  ...b..vksfffss
  .......kssssk
  ........kkkk`),
  pixels(rime, `
  ..h...h...h....h
  ..rh.LrhhhrL..hr
  ...rhLhrhrLhhhr
  .rhhrRrhRrRhhhrh
  .rhrhhRrLrRhhhrd
  .rdrhhhrhhhrhhrd
  .Rdrhhhrdddhhhrd
  .RdrhrRljLRrhrRd
  .RdrhRdfFFffRhrd
  .RdrhRskkkkFkkkd
  .RdrhRfk+w@fF+@k
  .RdrhRsfw@@sF@@d
  .RdrhRsffFfFffsd
  .RdrhRdsfffppfsd
  ..LrhRdsffFFfsRd
  ..lrhRddkssskRrd
  ..vlrRdvkkkkdRrd
  ...vlv.......drd
  ...vv.........d`),
];

export const LEAD_HEADS = [
  pixels(bark, `
  ...L..j.j
  ..lLjLljLl..L
  .jLlvLLvllLLlggG
  .glggbbgbgbbgGgb
  .bggbrhhhgGgjLgb
  .drhrRrRrrggGggd
  .rrhrrdRrhhRbrRr
  .drrrdrrdkRRbRrh
  .drdfFsfsdkkkffk
  ..dgFfsdkkw+@kFf
  .dhGRrrsffw@@sFFf
  .dbrrRrhhhrrfFFFf
  ..drhrRrrrhhhhhr
  ..dRrdrRrrkwkkRd
  ..dhrdrrhRkkkrrg
  ..gGgdRrrrrhrrbg
  ...Rr.dRrhrRrdRr
  ...d..dggGGgb..d
  .......dRhrd
  ........dRd`),
  pixels(ash, `
  ...hr.rr.rh
  .rrhhrhrhrhhr
  rhGhhhrRrhhhrRd
  rRrrRddRrrhGhrd
  ddRRpgGGgRrhhrRd
  ppdgGGgggggRrrRd
  kppgdpfsffffkRrd
  kpppdfffskkkkRrd
  kpFfksfskww+@krd
  .kfgkssrfww@@sf
  ..gGgksfrffFFFs
  ..GkGrsfffkwwk
  ..dgRrdsfffkks
  .drrhhRrdsssd
  ..dRrrrhrrRd
  ....ddRRRdd`),
  pixels(storm, `
  ........h.....hh
  .h..hhrhrhh..hhr
  hhrhhhhhrhhhhrR
  rhrhrhhhrrhhhR
  .RrrhrRrRrRhrd
  ..RrRddRrdlLLg
  .dRdlLLjdlljLgb
  .GgggGgggGGggg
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
  .h............h
  .rh.....hhh..hr
  h.rh..hrhrhhhr
  Rrhhhhrhhhrhrh
  .RrhhrhrrRhhR
  .rhhhrhhdhrhrR
  .rhhrhRrhddhrd
  rhhrhrrRdRhdjd
  rrhrRrrRdsffsd
  RrrRrrrdFskvkk
  RrRrRrRdFfk+w@
  RrRrrrdsFfsv@kF
  .RljRrdsFfjFFs
  .dLjrrdsFffpps
  .vLlRrRdssFFsd
  .vLlvRrrdsssd
  .vllvRrdkkk
  ..vlrd`),
];

export const LEAD_COATS = [
  pixels(bark, `
  ..oOwowooOowooo
  .obgggboooOOoggb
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
  .rRggRRRgggrr
  .RrgpggggpgrL
  .RrgPpbPgPpgr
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
  ..vlljjLLllv
  .vlLLLllLlllg
  gjlllLLLlllvgg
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
  ........bgGGgb
  .....bgGwwGGwwGgb
  ..bgGwwgggbbgggwwGgb
  .GGgbvbbvbggbvbbvbgGG
  GgbggggbvbggbvbggggbgG
  Ggvgbvvgbvggvbgvvbgvgg
  Ggvggbgggbggbgggbggvgg
  GgbvvgGgggGggggggvvbgg
  Ggbggdkbbbggbbbkdggbgg
  ggbvbgkjwwkkwwjkgbvbgg
  ggbgggbkkbGgbkkbgggbgg
  ggbgvbggGwggwgggbvgbgg
  ggvgvgGggvkkvggggvgvgg
  bgbggggGGgbbgggggggbgb
  bgbvggbwkbbbbkwbggvbgb
  .GbgvgGwkkkkkkwggvgbg
  .gbgbbkgkkkkkkgkbbgbg
  .bgvgvkkkRRRRkkkvgvgb
  ..bgbgvkGdggdgkvgbgb
  ...bgbgvbbggbbvgbgb
  ....bggvgbggbgvggb
  .....bggvbggbvggb
  ......bbggggggbb
  ........bbggbb
  ..........bb`);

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
  .................rrrrr
  ...............rhGhrrhr
  ........r....rhGhrRrrrrd
  .......r....rhhrrRrddRrr
  .......Rr..rhrrRRrd..dR
  ...rrrrrhhhrRRRrd
  ..rhhrrrrrrRrrRd
  .rrrRRRRrrrRrrd
  rRrrRrrrrrRRRd
  RrRRRrrrrRRdd
  RrRrdRRRdd
  rRdrrrR....r
  RrdRrR...rRR
  .RdRrrRrrRd
  ..d.RRRRRd
  ......ddd`);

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
  hh
  rhhr
  .Rhhhhrr
  hhrrrrhrggGgg
  .RrhhhrgGjLLLg
  ..RrrhhgLjLLllg
  .hhhrrhggglllLg
  ..RRrhRgbggGGggb
  ....RRbgvlLjjlgk
  ......kgvllLllbk
  .......kbbggggk
  ........kkkkkk`);

export const MANTLE = pixels(rime, `
  .....hhhr......rhhr
  ....RhhrrhR..RhrrhhR
  ..hRhhhhhrhRRhrhhhhhrh
  ..RhhhrhhhhhhhhhhhrhhR
  .hhhhrrhhhrrhrhhhrrhhhh
  .RhhrhrRrhrhrhrRhrhrhhR
  hrhrRllLdrhrrhrdLllRrhrR
  .RrvlLjLlvddddvlLjLlvrR
  .RdvlLjjLlvvvvlLjjLlvdr
  ...dvllLjjLllLjjLllvd
  ....dvvllLjjjjLllvvd
  ......ddvvllllvvdd
  ........dddddddd`);

export const OWL = pixels(rime, `
  .h.........h
  .rh..hhhh.hr
  .RrhhrrrrhrR
  .rhhrhhhhhrR
  rhkkkhhhkkkhr
  rhkGkhrhkGkhr
  RrhhrgGgrhhRd
  dRrrhhghrrRRd
  .dRhrhrhrhRd
  .dRrRhRhRrRd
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
  .drrrdvljlvdrRd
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
