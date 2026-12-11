// The BeltLine's Northeast Trail along Piedmont Park (z < -900): outside the east side in detail, so it stays when that
// takes the place of beltline.js, whose code builds it.
import { build as trail, NE_NAME } from './beltline.js';

export const meta = { key: 'beltline_ne', name: 'BeltLine Northeast Trail', osmIds: [], anchor: [2481, -1128], minor: true, facts: ['Rail-trail along the east edge of Piedmont Park'], names: [NE_NAME] };
export const build = (ctx) => trail(ctx, true);
