import * as C from '../../../shared/constants.ts';
import { INK, makeCanvas, pixels } from './pixels.ts';

const common = {
  k: INK, g: '#f6ac40', G: '#ffe883', b: '#9e5334', w: '#fff3ce',
  d: '#39334c', m: '#70667e', s: '#c4b8ac', r: '#ee3c29', R: '#8a1633',
  h: '#ff8238', l: '#ffcf52',
};

export const FOE_HEADS: Record<number, HTMLCanvasElement> = {
  [C.K_HUSK]: pixels(common, `
  ....r.....r
  ..m.hrsmmhsm
  .dmrhmmsrmsms
  .dmsmdsmrdmmms
  ddmdmdmdhdmdmd
  dmddkkkddkkkkm
  ddkkrhlkkrhlkk
  .dkkkwlkkkhlkk
  .dmddkdmmdkkm
  .dddmmskksmsm
  ..ddmkmkmkmk
  ..ddkkkkkkkk
  ...dmmdmdmm`),
  [C.K_RAIDER]: pixels(common, `
  ....rrrhh
  ..Rrrhhrrrhr
  .RrrrRrrRrrr
  .rRRRdRmmRmm
  ..Rddmdmssmsm
  .kddmdmmmsmsm
  .kdmggggggggg
  .kddkbkkkkkkkd
  .kdskkGlkkrGlk
  .kmmkrRrRrRrR
  .kdmkRrrRrrrR
  ..ddkRRRrrRR
  ...kRrkRRRk
  ..Rrk..kk`),
  [C.K_BRUTE]: pixels({ ...common, v: '#555242', a: '#94a357', A: '#d3ce6e' }, `
  .......dmmdd
  ..ww..dmgmmsm..ww
  ..swmdgmmgmssdgws
  ...mgmmmgsmsmsmm
  ...dggggggGggggb
  ..vadvaaaaAAaaav
  .Aaavvvkkkaaakkk
  .vaavkkklGkAkklGk
  ..vavvaaavAaaaav
  ...vaaaavvkvkvav
  ...vwavkkkkkkkvw
  ...vwsksksksksws
  ...vasvvvvvvvvav
  ....vaaaaaaAAav
  .....vvvvvvvvg`),
  [C.K_ARCHER]: pixels({ ...common, v: '#234337', a: '#447948', A: '#aeca63' }, `
  ...a........g
  ..aav...vvgg
  ..Aaavaaaag
  .AaaavAAaaa
  .aaavAaaAAAa
  vaavaavvaaaaA
  vaavaakkkkvaaA
  vvvaakkkgkkkaa
  vvvavklGgkkgGk
  .vvavkkkkdkdk
  .vvvaddkkkkk
  ..vvvaagmgg
  ...vvvvvvv`),
  [C.K_SHIELD]: pixels(common, `
  .rrrhrhr
  rRrrrRrhrr
  RR..RrrRrr
  R....gggb
  ...dmsmmmm
  ..dmsmsmsmsm
  .dmmsmsmsmssm
  .dmmmmgmmsmsm
  .dggggGggggggg
  .dkkkksmkkkkkk
  .dkrllsmkrrllk
  .mmsmdsmdddmsm
  .dmmdksmkdkdm
  .ddmmksmkdkdm
  ..ddmksmkdkd
  ...ddmmmddd`),
  [C.K_HEXER]: pixels({ ...common, v: '#35164c', a: '#7438a2', A: '#d360ff', f: '#ffa9ff' }, `
  ...A
  ..AafA
  .Av.vaaa
  .a...vaAa
  .....vaaaa
  ....vaavaaa
  ...vaavaggaa
  ..vaaagggGgaa
  ..vavggvagvaa
  .vavggkkAAkgg
  vaaggkkkffkkgg
  vaagkkAfkkkAfk
  .vagkkkAkkkkA
  .vvagkkkdkkk
  ..vvagkkkkk
  ...vvaagga`),
  [C.K_BOMBER]: pixels({ ...common, v: '#34524a', a: '#74b852', A: '#c8eb5c' }, `
  .......aaAAa
  .....vaAAaaaA
  ....vagggkkkkg
  AaaavkgkhhkgkhhaA
  .aavakgklhkgklha
  ..vavvkkkkakkkv
  ...ggvvaaaAaaAva
  ...bgvawkwwkwkw
  .....vvkkkkkkk
  ......vvaaaaav`),
};

export const BOSS_HEADS = [
  pixels(common, `
  ........h....r
  .....r.hl.r.hr
  ...h.rhlhrhrlh..h
  ...rhhlllhllhlhhr
  ..rhrhlwlwlllhhrr
  ..hrrhlllhhrhhrrh
  .rrRgRrrgrrRrRgRrr
  .rRRggRgGggRgGgRrr
  .RhrbggGwgGgggbRrh
  .rhrRbkggGggkbRrhr
  .rRrkkkRggbRkkkrRr
  hhRrkhwlkkkhwlkrRhr
  hrrRkkllkdkkllkrrrh
  rrhgkdddbgbdddggrrr
  rRRgkkRgggggRkggrRr
  RrhgRkkRrrrRkkgRhrr
  .rhRrrkRRRRkrrrRhr
  .rRrrrRkkkkRrrrRrr
  .rrRrRrgGGgrrRrRr
  ..RrR..rgggr..Rr`),
  pixels({ ...common, v: '#13413b', a: '#539242', A: '#cbff57' }, `
  .s.................s
  .m..s...........s..m
  .ms.m....A.A....m.sm
  ..mmm..A.AaA.A..mmm
  s..mm..a.AGA.a..mm..s
  sm..mm.aagwgaa.mm..ms
  .mmmmmsAAgGgAAmsmmmm
  .....mAsssssssAm
  ....amsmsswmssssm
  ...aamsmdmsmdmssma
  ...avmskkksmkkksva
  ..vaamkkAwskkwAkmaa
  ..avvsdkAkskkAkmsva
  .vavvmsmmkkkmmsmvvaa
  .avavmsdsmdmsdsmaava
  .avaa.m.smdms.m.vvva
  ..vaa.v.mkkkm.a.vva
  ..va..v..dmd..a..va
  ..v...v..dmd..a...a
  ......v...m...v`),
  pixels({ ...common, a: '#5680bd', A: '#80e7ff' }, `
  .A............A
  .wA.....A....Aw
  .AwA...AwA..AwA
  .aAwAdmawammwAa
  ..aAwdmawammAa
  .w.aadmaAamda.w
  .AwwadmaAammwwA
  ..AwadmaAamdwA
  ...adgGgggGgda
  ...dkkkAgAkkkk
  ...dkAwAmkAwAk
  ...mdkkAmAkkdm
  ...msmdAmAdmsm
  ...dsmkAmAkmsd
  ....dmkAmAkmd
  .....dkAmAkd
  ......damad
  .......dad`),
  pixels({ ...common, a: '#619ae5', A: '#9bffff' }, `
  ..w.............w
  .ws.............sw
  .wsm...mmgmm...msw
  .mswmdmsmGmsmdmwsm
  ..msmmsmgGgmsmmsm
  ...mdmmggAggmmmd
  ...gggggGAGggggg
  ..dmwwwwwgwwwwwmd
  ..amssswawaswssma
  ..awskkkksmkkkswa
  .aAwskAwksmkAwkwaA
  .AwssskkAAAmkkswwA
  .asswwwwmmswwwssa
  .awwwsswwwsswwwwa
  .AwwswwsskswwsswA
  .awaGwwwwwwwwwGaw
  ..wabAwswwswAabaw
  ..Aa.wwwwwwww.aA
  ..a..wAwwwwAw..a
  ......wwAAww
  .......wwww`),
  pixels(common, `
  .........G
  ...G.....w.....G
  g..w....GwG....w..g
  g..Gg...GlG...gG..g
  gg.gg..GlhlG..gg.gg
  gGggGggGlwlGggGggGg
  .ggGbggGlhlGggbGgg
  .gbggGggGlGggGggbg
  ..bbggGGGwGGGggbb
  ..kkbbggGlGggbbkk
  ..dkkkkbgggbkkkkd
  ..krrkkkkgkkkkrrk
  ..khlwlrkkkrlwlhk
  ..dkrhhlrkrllhrkd
  ..mdkkkrhkhrkkkdm
  ...dmkkkgkgkkkmd
  ...kdmkkgkgkkmdk
  ....kdmkgkgkmdk
  .....kdkgkgkdk
  ......kkbgbkk
  .......kkgkk`),
];

// Shoulders, free arm and torso share a sprite. The weapon arm is articulated.
export const FOE_COATS: Record<number, HTMLCanvasElement> = {
  [C.K_HUSK]: pixels(common, `
  ...mdmssmmdddmdd
  .dmsmmdhhdddmsmm
  .msmdmhldmssddmdd
  dmmddrlwrdmmmdkk
  dddkkhrhrkkdmssm
  .smbdmmhrmssdddk
  .mmmdkklhkkdmmd
  .dkdkmmhrmsmddd
  .mdmrddhrdddddk
  dmmrkdkkhkkkdmk
  dsmkgdddddmmdgg
  ddk.kbgggGGgbkd
  dm..dmmddkkddmd
  mm..dmmdmddd.mdd
  m.m.d..dm.d...md
  r.......r`),
  [C.K_RAIDER]: pixels(common, `
  ...RrrrhrRrrrRR
  .RrhrRrrrrrrrrRr
  rrRddggbgRrRrRgg
  rRggggmgsgbrggbs
  Rbgmsmmggbsbgbsd
  .bggmmbdbgsdbbd
  ..bbbgkddbgmbkd
  ..sbsbRkddbgmkd
  ..bbgbRrrRRbbkk
  .dgggbrrrhrhrrR
  .kbbbdggggGGggb
  .kdddkkbbgkkgbb
  ..kkdkRrddggddk
  ....RRrRddkdmdk
  ..RrrRdkdmkdkdk
  .RrR..d..k.k.d
  Rr`),
  [C.K_BRUTE]: pixels({ ...common, v: '#455431', a: '#889340', A: '#cdcf61' }, `
  ....mmggggmmvaaaaavvaav
  ..dmgGmmmdgGmaAAaaaaaaa
  .dggmdmsmdmggvvaaaAvvvv
  dgGdmsmdsmmdgGvvaaaAAav
  dbgdmdmmdmmdgbbgbvvvvvv
  dggggGggGggggabgbbaaaav
  .bbbbbbbbbbbvvaabgbbavv
  .vaAAaavmmdvaaaAavbgGbv
  .vaaaavvdddvaaaaavvbgGb
  .vvaaaavkddvvvvvvvvvbgb
  .dggggggdkkrrrrrRRRrrRr
  .dmmsmmdkbbbbbgggggggbb
  .dmmmmdkkdddgggGwwGggbb
  .dggggbbkbbbggGkkkgggbb
  .vAAAaavkdmmkgggGgggkdk
  vAaAaAvvRdmmdkrrrrRkdmmd
  vaavavv.RdkdkRrrhrrRkdmd
  .vvvvv..Rkkk.RrrrRrR.kkd
  ............RrRrRrrR
  ..............R..RR`),
  [C.K_ARCHER]: pixels({ ...common, v: '#1e463c', a: '#508149', A: '#aeca63' }, `
  ....vaAaAAAAaaaav
  ...vavAAAaaaavvvA
  ..vAavvAAaaavvaAv
  .vAAagggvaavggaav
  vaavabgbgAGgbgvv
  vaAavbgggGgbgkbb
  vavavdssdbggbdkg
  vvaavbssbdbgbgkd
  .vavkdggbdkdbgbd
  .avkdmgmdkkkdbbg
  .vavkddkbggggGgb
  vaAv.kkkdbbbggbd
  vaa.vvaavkdkkdvv
  v..vAAaaavv..vav
  ...vaaava....vaA
  ...v..v.......av`),
  [C.K_SHIELD]: pixels(common, `
  ..gggggddddmmmmm
  .gsswssgggmmmmssg
  gsmmmmmmsgsgggggg
  gmmdgggdmgmsdmmsm
  gmdgGssgdgkmmmsmm
  ggmmgggmmgmdmdmsm
  bggggggggbdmmdmdm
  .kdmmsmdkmmddmsdm
  .kdmmmdkkdmmmddms
  .kgggggkkddmmmsmd
  .kssmsmkbbbbggggb
  .kdmmdkkgGgkgGGgb
  .kddmdkbbbbbbgggb
  ..kkkddmsskdmmdmd
  ....dmmsmkdmmkdmmd
  ....ggggbkgggbkggb
  ....rrrR..rrR..rrR
  ....RR....RR...R`),
  [C.K_HEXER]: pixels({ ...common, a: '#7736a9', A: '#ca6af4', v: '#431960' }, `
  A...A.........A
  aA.aA........Aa.A
  vaAaaA......AaaAa
  .vaaaaggggggaaaa
  .aggggAaaaAagggg
  .avagbggAgggbgaa
  .vaavgAagGgaAga
  .vaaaavgAAAgva
  .vaAavvvaAavvv
  vaAAvvgvvgvvgv
  vaAaggvggwggvg
  vaaggavvgGgvva
  vgGgavvvgAgvvva
  gbbgvvvagAgavvva
  .ddvaaaggaggavvaa
  .dmdvagaaAaaagvva
  .md.vgaaaAaAaagvva
  ....gaaAagaaAaagvv
  ...gAaaAgvgaAaaAgv
  ..gAaAAgvvvgaAaaAg
  .gAggggv.v.vgggggAg
  .ggv.v...A....v..vg
  .g................g`),
  [C.K_BOMBER]: pixels({ ...common, a: '#74b852', v: '#34524a' }, `
  ...rrrrrggaavvv
  .gggggggbagggaa
  .hrhrrrbabggbaav
  .hrhrrrggaabggba
  .rrrRgggggggabgb
  .ggggbvaaaabbbbb
  .drRrbvaaabbbbbg
  .drrrbvvaavdgGgb
  .drrrbgggggdddgg
  .bgggbbbggbbbddd
  ..bbbdavavbabbdb
  ......avvvabbbbk
  ......vvv`),
};

const forge = { ...common, v: '#531b34', a: '#9b1d32', A: '#d92c25' };
const bog = { ...common, v: '#103737', a: '#377344', A: '#b2ec4c' };
const steel = { ...common, v: '#1c254c', a: '#446299', A: '#7deeff' };
const frost = { ...common, v: '#283660', a: '#4e87cf', A: '#a5faff' };

export const BOSS_COATS = [
  // The kiln in Vesh's chest, riveted apron and a big casting glove.
  pixels(forge, `
  ....ggggggggggavvvaaaaaGGg
  ...gGwwGGGGggggbggaaaaggggb
  ..gGgggggggggbgbbggaagggggb
  .gGgggbgggbggggbgGGggGggggg
  .gGgbbggGggbbggbbgggggggggg
  ggGggggggggggggbkbbbbbbbbbb
  bgggggggggggggbgdkhhhhhhkrb
  .bbbbbbbbbbbbbbgdkhklklhkrb
  ..RaaAAaaavvvabgdklkwkwlkhb
  ..vvaaaaavvvaabgdkGkwkwGklb
  ..bgggggggbvvaabggggggggggb
  .bGgGggggggbaaaabbbbbbbbbba
  .bggbbgbgggbaAAaaaAAaaaaaaav
  .bbbbgggbbbbbbbgggggggggbbbb
  .vaaaAAaavkddgggGgggggGgggdd
  .vaaaaAaaakbbgbbbbgggbbbbbbb
  .vvaavaavvkaaggbbbbbbgggaaav
  ..vvvvvvv.kaabbbbbbbbbbggaaav
  ..........kAgbbbbbbbbbbbggaav
  .........kaaggbbbgbgbbbbggAav
  .........bggggggggggggggggggb
  .........bbggggbbbbbbbbbgggbb`),
  // A mass of wet roots, feathers, and tarnished bone charms.
  pixels(bog, `
  ....A....a.............A
  ..a.aA..Aa..s.......s.Aa.a
  .AaAaA.Aaa.sm.......m.aaAaA
  .aAaaAvaaasm....s....msaaAa
  .vAaaAvaassms..sm..smmsvavv
  avvaaaaasssmmmsmmsmmmmssava
  vavvvaavvvmsssmmmsssmmvvvva
  .aavvavvavvvmmmsmmsmmvvvaa
  .avaavsvaavavvsmmsmsvavva
  ..aavmsmvvavvavsmmsvvavvv
  .aaavmsmvvvaAvvvkAvvvaaav
  .aavvvsvvaaavaakAwAkvvavv
  .avvaavvvvavvvakAwAkavvav
  vvvaavvavvvAvvaakAkaavaava
  avvaavvavvvaaaavvkvaaavaav
  avvaavammmmsmsmssmsmsmssma
  .svaavvvmkmmkmmwwmmkmkmkvaa
  .mmsvvaavavvvamkkmvaavvvaav
  .m.m.vvaavaavvamsmvvavaavava
  .m..vaaaaaavvAaamavvavaavvaa
  ...vvaaavavvvaaavvaaavAavvav
  ...vaaavavvaaaavvaaavvaavvva
  ..vvaAvaavaaavavvaavvavvaaaa
  .vvaavvaavvaavaaavvaavvvavva
  .vAavaavvvaaavaavvaavaaavaav
  .av.avv.avaava.vaavv.vaav.av
  av..av..av.vaa.av.a..v.a...v
  v...a...v..va..av....a`),
  pixels(steel, `
  ...w.......A...........A
  ...AwA...aAAa.........aA
  ...aAwA.aAwwAaaaaaaaaaAa
  ..saAwAAAwAAsAaaaaaAAAsa
  .smaaAwAAmssssAAAAAsssmm
  .smmaaAAmssmsmssssmmmmaaa
  .mmsmmaamsmasmsmmmmaaaava
  .mmsmsmAasmamsmvvaaaaaava
  .dmmsmaAAAAAamdvvaavAavav
  .dmmmsmaaaaammdvvavaAava
  .dmmmsmmmmmmmdvvavavAvaav
  .daaAaaAaaaAadvvvaaaAaaav
  .dvvaaaaavvvdmvvvvvaAavvv
  .dmmsmmsmmdkdmvvvvvvaavvv
  .dmmmmaammdkgggGGgggggggb
  .daAAAaaaadkbbbgGGggggbbb
  .dmmaaaammdkdmmkbggbgkmmd
  .dmmmdmmdkdmmmdkaaaavkmmd
  ..ddddddk.dmmmkvaAAavaaaad
  .........daaakvaaAwAvaaaad
  .........dAAakvaaAAAvkAAad
  .........dmmk.vaaAAav.kmmd
  ...............vaAav
  .................Av`),
  pixels(frost, `
  ......www............wwww
  ...wwwwAAww....wwwwwwwwAww
  .wAwwwwwwwwwwwwwwAwwAwwwww
  .wwwswwwwwwAAwwwwwwwwAAwww
  wAwswwwAwwwAwwwwwwwwwwwwww
  wwwwwwAswwswwwwAAwwwswwwsw
  AwAwwwwwwwwwswwwwAwwwwwwsa
  aAwwswwwAwsswwwsswwwwwwwsa
  .awwAswwswwswwwwswwswwsaa
  ..aawawsaawawswwawwwwabaa
  ...aaaaavvaaaawagwwagaaav
  ...aavvaaavvaaggggggaaaav
  ...msmmmmdvvagbgGAGgbgaav
  ..mssgGgsmdvagbggGggbgaav
  ..dmsgAgsmdvvagbbbbbgvaav
  ..dmmsmsmmdkkbbgggggbbbbk
  ..dmmmmmmddkdbggGGGggbbbd
  ...vaaaavvvkmsbbbbgbbbsmmd
  ...vvaavavkmswwsaaaaswssmd
  ...vvvvvv.kmssswAAaAwwssmd
  .........kmsssswaAAwwsssmd
  .........mmsswawwwwwwawmsmd
  .........mwwwwwwawaAwwwwwmd
  .........wwaw.wwawww.w.waaw
  ..........wa..w..AA....ww`),
  pixels(forge, `
  .G.........h..............h
  .lg........r.............hl
  .hlg......ghg...........hlr
  .rhlgb...gllhg.........glrR
  ..rhlgggglwrhgb......gghrRa
  .ggrhlgglhRrggbggggggggrRga
  .gkgrhlhrRrgggbgglwwlggRgg
  ggdkgRrrRgggkkkgglhhlggggg
  bgddggggggkkkkkkglrhlgkkkg
  .bgkkgbgbgkkkgkkgrlhlgkkgk
  ..bgggbbbdkdklgkghwhlgkggk
  ..kdbbbbbdkkkhlgghwhhgglkk
  ..kkdddddkkkkrhlglwlglhkkk
  ..bgkkgkbkkkkrhlllwllhrkk
  ..kbgggbkkkdkkrhllwlhRkkk
  ..gkdgdkgdkdkkkrglwlgrkkk
  ..ggkkkggkkbbbbgGgggGggbbb
  ..bbgggbbkkggggGglllgGgggg
  ..dmmmdmdkdbbggggGwGggggbb
  ..dkdkdkdkdkkkdbgGlGgbdkkk
  ..kkkkkkk.kdkkkgghlhggkkdk
  .........kkdkkgkrhlhrkgkkdk
  ........kkdkkgkkkrRrkkkgkkk
  ........ggkkgkkkkrRrkkkkgkg
  ........kgggkkkkkkRkkkkkggg
  .........kbkk..kkkrkk...bb
  ................kkRk`),
];

// Preserve each crown, horn and hood, fitting a new nape below the band.
function nape(head: HTMLCanvasElement, seam: number, rows: string) {
  const panel = pixels({ ...common, v: '#255042', a: '#508243', A: '#b0dd5a',
    p: '#401557', P: '#8a36ad', H: '#ec99ff', i: '#355995', I: '#79e9ff' }, rows);
  const [canvas, g] = makeCanvas(head.width, seam + panel.height);
  g.drawImage(head, 0, 0, head.width, seam, 0, 0, head.width, seam);
  g.drawImage(panel, Math.floor((canvas.width-panel.width)/2), seam);
  return canvas;
}

export const FOE_BACKS: Record<number, HTMLCanvasElement> = {
  [C.K_HUSK]: nape(FOE_HEADS[C.K_HUSK], 5, `
  ddmdmdhddmdmmm
  dmmddrhhddsdmd
  .dmdmrrdmmsmd
  .dddrdddmmdmd
  ..ddddmddmdd
  ...kkdmdmdk
  .....dkdk`),
  [C.K_RAIDER]: nape(FOE_HEADS[C.K_RAIDER], 7, `
  ddkdmmsmmsmmd
  ddkdmmmdmmdmd
  .dddmddmdmdd
  ..kkRRRrrRkk
  ..RrrhhRrrrR
  .RrRRRrrRRR`),
  [C.K_BRUTE]: nape(FOE_HEADS[C.K_BRUTE], 5, `
  .vvaaaaaaAAaaav
  AaavvvaaaaavvaaaA
  .vvaavvvavvaaaav
  ..vvaaaaavaaaav
  ...vavavvvvaav
  ....vvvaaaaav
  ....vavvvvvav
  .....vvvaavv`),
  [C.K_ARCHER]: nape(FOE_HEADS[C.K_ARCHER], 6, `
  vaavaaAAAaaaav
  vvvaavaaaaaAaA
  vvvvaavvaaavaA
  .vvaaaavvaaav
  .vvvaaavvaaav
  ..vvvvaavvav
  ...vvvaavv
  .....vvv`),
  [C.K_SHIELD]: nape(FOE_HEADS[C.K_SHIELD], 9, `
  .ddmmmgmmsmmmd
  .dmmmsGmmmsmmd
  .dmdmmgmmmdmmd
  .ddmmdgdmmsmd
  ..ddmdgdmddd
  ...dddddddd
  ....dkkkd`),
  [C.K_HEXER]: nape(FOE_HEADS[C.K_HEXER], 7, `
  ...ppPPPpgPp
  ..ppPPPHPpgPp
  .pPpPPPPHppgPp
  pPPppPPPPpppgp
  pPppppPPppPPpp
  .ppPpppppPPpp
  ..ppPppppppp
  ....ppPPpp`),
  [C.K_BOMBER]: nape(FOE_HEADS[C.K_BOMBER], 2, `
  ....vagggggggg
  AaaavkbkkkkkkbaaA
  .aavakgggggggkaa
  ..vavvaaaAaavvv
  ...ggvvaaaAaaAv
  ...bgvvaavvvaav
  .....vvvaaaaav
  .......vvvvv`),
};
export const BOSS_BACKS = [
  nape(BOSS_HEADS[0], 9, `
  .rhrRbkggGggkbRrhr
  .rRrbbRrrgrrRbbRrr
  hhRrRrhrRghrhRrrRhr
  hrRrRrrhrgrhrrrRrrh
  rrhrRRRrrgrrRRRgrrr
  rRRgRrRrrgrrRRRgRRr
  RrhgRrRrrGrrRrrghrR
  .RrRrRRrrrrRRRrRrR
  ..RrR..rgggr..Rr`),
  nape(BOSS_HEADS[1], 10, `
  ..vaammsmsmsmsmmava
  ..avvsdmsmdsmmdmsva
  .vavvmsmmdsmmsdmvvaa
  .avavmsdsmdmsdsmaava
  .avaa.m.smdms.m.vvva
  ..vaa.v.mmmmd.a.vva
  ..va..v..dmd..a..va
  ..v...v..dmd..a...a
  ......v...m...v`),
  nape(BOSS_HEADS[2], 9, `
  ...dmmiIgIiimmd
  ...dimsIgIsmsmd
  ...mdmiIgImmdmm
  ...msmdIgIdmsmd
  ...dsmkIgIkmsd
  ....dmkIgIkmd
  .....dkIgIkd
  ......digid
  .......did`),
  nape(BOSS_HEADS[3], 8, `
  ..imssswIwIswssmi
  ..iwsmswwIsmsswsi
  .iIwsmdwIswmmdswIi
  .IwsssmmIIImsmswwI
  .isswwwwmmswwwssi
  .iwwwsswwwsswwwwi
  .IwwswwssIswwsswI
  .iwiGwwwwwwwwwGiw
  ..wibIwswwswIibiw
  ..Ii.wwwwwwww.iI
  ..i..wIwwwwIw..i`),
  nape(BOSS_HEADS[4], 10, `
  ..dmmmdkgggkdmmmd
  ..kdmmdmkgkmdmmdk
  ..ddkmmmkGkmmmddd
  ..dkkdmdkgkdmdkkd
  ..mdkkdmkGkmdkkdm
  ...dmkkkgkgkkkmd
  ...kdmkkgkgkkmdk
  ....kdmkgkgkmdk
  .....kdmkgkmdk
  ......kddgddk`),
];
