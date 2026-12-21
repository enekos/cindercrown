import { INK, pixels } from '@cindercrown/sprites/pixels';

const metal = {
  k: INK, s: '#5d5573', h: '#a49ba8', w: '#fff2ca', b: '#9e5334', g: '#f99b2b', G: '#ffde6e',
};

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
