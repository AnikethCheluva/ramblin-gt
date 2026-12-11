// The east side: the BeltLine from 10th Street to Memorial Drive, Ponce de Leon Avenue, the Historic Fourth Ward Park, Krog
// Street and the tunnel. The engine is regions.js; the landmarks' contract is at LANDMARKS in downtown.js.
import { FILE, RECT } from './eastside.data.js';

const LANDMARKS = [
  { key: 'es_krog', load: () => import('../eastside/krog.js') },
  { key: 'es_tunnel', load: () => import('../eastside/tunnel.js') },
  { key: 'es_ponce', load: () => import('../eastside/ponce.js') },
  { key: 'es_beltline', load: () => import('../eastside/beltline.js') },
  { key: 'es_fourth_ward', load: () => import('../eastside/fourth_ward.js') },
  { key: 'es_signals', load: () => import('./east_signals.js') },   // last: its poles look for a spot beside what stands there
];

export default {
  key: 'eastside', file: FILE, rect: RECT, landmarks: LANDMARKS,
  streets: 900, low: true, near: 420, far: 520, walkIn: 900,   // never by time: it loads for those who come near
};
