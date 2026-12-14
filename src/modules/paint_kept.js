// Last Jacket Standing: the bots this browser keeps (the member nearest them; in solo all near you), and every bot's body.
// A kept bot thinks 4 times a second (paint_bots.js decide), walks with the real colliders, aims with the error model and
// fires real balls; this browser decides what its balls do to bots and is told nothing back. Below the street (paint_marta.js) it
// keeps to its platform's edge or its car, rides its trip and fights whoever is in the same station or car. Bodies: a pool of characters
// (one draw call for all of them) for the bots nearest the camera, kept or not.
import * as R from './paint_rules.js';
import * as B from './paint_bots.js';
import * as M from './paint_marta.js';

const BODY_R = 150;   // m: bots drawn within this of the camera

export function createKept(ctx, env) {
  const { collide: col } = ctx, lean = ctx.lean || 0;
  const K = new Map();   // jacket -> a kept bot
  const pool = new Map(), spare = [];   // jacket -> character; free characters
  const CAP = lean ? 6 : 12;
  let rnd = Math.random, reportT = 0;
  const O = () => env.O;

  function take(i) {
    const W = O().W, J = W.jackets[i];
    const tier = J.gear ? Math.max(0, J.gear - 1) : 1;
    const code = J.held ? J.held * 8 + B.clampTo(tier, R.MARKERS[J.held].tiers[0], R.MARKERS[J.held].tiers[1]) : 0;
    const y = env.ground(J.x, J.z);
    const k = { i, x: J.x, y, z: J.z, yaw: J.yaw || 0, code, hop: code ? R.hopperOf(code) : 0, cd: 0, react: 0, warm: 0, burst: 0, target: -1, mode: 'roam',
      tx: J.tx ?? J.x, tz: J.tz ?? J.z, thinkT: Math.random() * 0.25, stuck: 0, px: J.x, pz: J.z, detour: 0, dside: 1, heals: J.gear > 1 ? 2 : 1, use: 0, rinse: 0, item: -1, seen: new Map(), lastP: new Map(), sent: { x: 0, z: 0 }, lootAt: Math.max(O().t + B.LOOT_GAP, J.busy || 0) };
    if (M.sync(J, O().now)) { k.u = J.u; M.place(k.u, O().now, k); K.set(i, k); return; }
    k.pc = 0;
    const p = { x: k.x, y: k.y + 1, z: k.z };
    col.resolve(p, 0.35, 1.8, 0.45);
    k.x = p.x; k.z = p.z; k.y = env.ground(k.x, k.z, p.y + 0.5);
    K.set(i, k);
  }

  // which bots are mine now: their keeper is my roster index (the host sets it; in solo I am roster 0)
  function sync() {
    const o = O(), W = o.W, me = W.roster.findIndex((r) => r.code === o.code);
    for (const [i, J] of W.jackets.entries()) {
      const mine = me >= 0 && J.keeper === me && J.life < 2 && J.landed && !env.isHuman(i);
      if (mine && !K.has(i)) take(i);
      else if (!mine && K.has(i)) K.delete(i);
    }
  }

  function hurt(i, dmg, by, item) {
    const k = K.get(i), J = O().W.jackets[i];
    if (!k || !J || J.life === 2) return;
    if (J.life === 1) { J.grit -= dmg / 10; if (J.grit <= 0) env.ko(i, by, item); return; }
    R.hurt(J, dmg);
    k.hitT = O().t; k.lastBy = by;
    if (k.target < 0 && by >= 0) k.target = by;
    if (J.clean <= 0) env.ko(i, by, item);
  }
  function knocked(i) {
    const k = K.get(i), J = O().W.jackets[i];
    if (!k || !J) return;
    if (J.life === 2) { if (k.code) env.drop(k.x, k.z, [k.code]); K.delete(i); }
  }

  // items: the better ones near a bot
  function better(k, J, it) {
    if (it.cell != null || it.drop != null) return true;
    const c = it.code, kd = R.kindOf(c);
    if (R.isMarker(kd)) return !k.code || R.tierOf(c) > R.tierOf(k.code) || (R.kindOf(k.code) === R.K.POP && kd !== R.K.POP);
    if (kd === R.K.PONCHO || kd === R.K.LABCOAT) return J.coat < R.POUCH[kd].upTo;
    if (kd === R.K.WIPES || kd === R.K.RINSE) return k.heals < 2;
    return false;
  }
  function give(i, code) {
    const k = K.get(i), J = O().W.jackets[i];
    if (!k || !J) return;
    const kd = R.kindOf(code);
    if (R.isMarker(kd)) { if (k.code) env.drop(k.x, k.z, [k.code]); k.code = code; k.hop = R.hopperOf(code); J.held = kd; J.gear = Math.max(J.gear || 0, R.tierOf(code) + 1); }
    else if (kd === R.K.PONCHO || kd === R.K.LABCOAT) R.usePouchOn(J, kd);
    else if (kd === R.K.WIPES || kd === R.K.RINSE) k.heals += 1;
  }

  // ---------------------------------------------------------------- a kept bot's frame
  function think(k, J, Z) {
    const o = O(), W = o.W, enemies = [], mates = [];
    for (const i of env.targetsNear(k, 120)) {
      if (i === k.i) continue;
      const p = env.posOf(i);
      if (!p) continue;
      const d = Math.hypot(p.x - k.x, p.z - k.z), Ji = W.jackets[i];
      if (Ji.team === J.team) { mates.push({ i, x: p.x, z: p.z, d, life: Ji.life, human: env.isHuman(i) }); continue; }
      if (Ji.life !== 0 || (env.isHuman(i) ? env.airAct(i) : !Ji.landed)) continue;   // nobody paints a jacket still in the air (a person: by their mode)
      // sight, checked now and then for each enemy (chest to chest)
      let s = k.seen.get(i);
      if (!s || o.t - s.t > 0.6) { s = { t: o.t, v: d < 90 && col.segmentHit(k.x, k.y + 1.4, k.z, p.x, p.y + 1.3, p.z) >= 1 }; k.seen.set(i, s); }
      enemies.push({ i, x: p.x, z: p.z, d, seen: s.v });
    }
    for (const [i, Ji] of W.jackets.entries()) if (i !== k.i && Ji.team === J.team && Ji.life < 2 && !mates.some((m) => m.i === i) && env.meets(k, i)) { const p = env.posOf(i); if (p) mates.push({ i, x: p.x, z: p.z, d: Math.hypot(p.x - k.x, p.z - k.z), life: Ji.life, human: env.isHuman(i) }); }
    const items = k.u ? [] : env.itemsNear(k.x, k.z, 80).filter((it) => better(k, J, it)).map((it) => ({ id: it.id, x: it.x, z: it.z, d: Math.sqrt(it.d2), better: true }));
    const soon = Z.shrinking ? 0 : Z.left;
    const D = B.decide({ x: k.x, z: k.z, clean: J.clean, coat: J.coat, tx: k.tx, tz: k.tz }, { Z, enemies, mates, items, soon, heals: k.heals > 0, armed: !!k.code });
    if (D.mode === 'roam' && Math.hypot(k.tx - k.x, k.tz - k.z) < 4) {   // somewhere new inside what will be dry
      const nx = Z.shown ? Z.nx : Z.x, nz = Z.shown ? Z.nz : Z.z, nr = (Z.shown ? Z.nr : Z.r) * 0.7, a = rnd() * 6.283, r = Math.sqrt(rnd()) * Math.min(nr, 250);
      const cx = Math.hypot(k.x - nx, k.z - nz) < nr ? k.x : nx, cz = Math.hypot(k.x - nx, k.z - nz) < nr ? k.z : nz;
      k.tx = cx + Math.cos(a) * Math.min(r, 120); k.tz = cz + Math.sin(a) * Math.min(r, 120);
    } else if (D.mode !== 'roam') { k.tx = D.tx; k.tz = D.tz; }
    if (D.mode === 'fight' && k.target !== D.target) { k.target = D.target; k.react = B.REACT[J.skill ?? 1]; k.warm = 0; }
    if (D.mode !== 'fight') k.target = -1;
    k.mode = D.mode; k.item = D.mode === 'loot' ? D.target : -1; k.mate = D.mode === 'rinse' ? D.target : -1;
    // on its way somewhere and a station door near: now and then down to MARTA (gives up after 30 s if it cannot get there)
    if (!k.u && (D.mode === 'roam' || D.mode === 'dry' || D.mode === 'follow')) {
      if (!k.door) { const d = M.doorFor(o.seed, k.i, k.x, k.z, k.tx, k.tz, o.now, J.mtT); if (d && !M.wet(Z, d.key)) k.door = { ...d, gx: k.tx, gz: k.tz, t: o.t }; }
      if (k.door && o.t - k.door.t > 30) { J.mtT = o.now; k.door = null; }
      if (k.door) { k.mode = 'metro'; k.tx = k.door.x; k.tz = k.door.z; }
    } else k.door = null;
  }
  // in at the door: on a platform, bound for where it was going
  function down(k, J) {
    const o = O();
    k.u = J.u = M.enter(k.door.key, k.door.gx, k.door.gz, o.now, rnd);
    M.place(k.u, o.now, k);
    J.pc = k.pc; J.x = k.x; J.z = k.z;
    k.mode = 'roam'; k.door = null; k.target = -1; k.seen.clear(); k.vx = k.vz = 0;
  }
  // out of a street door e
  function up(k, J, e) {
    const u = k.u;
    B.surface(J, e, O().now);
    k.u = null; k.pc = 0; k.mode = 'roam'; k.target = -1; k.seen.clear(); k.tx = u.gx; k.tz = u.gz; k.vx = k.vz = 0;
    const p = { x: e.x, y: (e.y ?? ctx.heightAt(e.x, e.z)) + 1, z: e.z };
    col.resolve(p, 0.35, 1.8, 0.45);
    k.x = J.x = p.x; k.z = J.z = p.z; k.y = env.ground(p.x, p.z, p.y);
  }
  // below: a fight moves it along its platform's edge or about its car; else its trip goes on
  function under(k, J, dt, dx, dz, speed, wet) {
    const o = O(), u = k.u, l = Math.hypot(dx, dz), x0 = k.x, z0 = k.z;
    if (wet || u.path || !(k.mode === 'fight' || k.mode === 'rinse' || k.mode === 'recover')) { const e = M.tripStep(u, o.now, dt, rnd, wet); if (e) { up(k, J, e); return; } }
    else if (speed > 0 && l > 0.3) M.nudge(u, (dx / l) * speed * dt, (dz / l) * speed * dt, o.now);
    M.place(u, o.now, k);
    k.vx = (k.x - x0) / dt; k.vz = (k.z - z0) / dt;
    if (Math.abs(k.vx) + Math.abs(k.vz) > 12) k.vx = k.vz = 0;   // moved over to the next platform's frame (paint_marta.js)
    else if (k.mode !== 'fight' && Math.abs(k.vx) + Math.abs(k.vz) > 0.2) k.yaw = Math.atan2(k.vx, -k.vz);
    J.x = k.x; J.z = k.z; J.yaw = k.yaw; J.pc = k.pc; J.act = k.mode === 'fight' ? R.ACT.FIRE : k.mode === 'recover' ? R.ACT.HEAL : R.ACT.IDLE;
  }
  function step(k, dt, Z) {
    const o = O(), W = o.W, J = W.jackets[k.i];
    if (J.life === 1) {   // splatted: crawl a little, grit runs out unless rinsed
      J.grit = R.gritStep(J.grit, dt, o.t - (k.hitT || -9) < 1);
      if (J.grit <= 0) env.ko(k.i, J.by ?? -1, J.item ?? 0);
      return;
    }
    if ((k.thinkT -= dt) <= 0) { k.thinkT = 0.25; think(k, J, Z); }
    // the Overspray, and heals when left alone
    const T = M.trueXZ(k.pc, k.x, k.z, o.now, TX), h = R.sprayAt(Z, T.x, T.z) * dt;
    if (h > 0) { R.hurt(J, h, true); if (J.clean <= 0) { env.ko(k.i, -1, 0); return; } }
    let speed = B.WALK, dx = k.tx - k.x, dz = k.tz - k.z;
    if (k.mode === 'recover') {
      speed = 0;
      if ((k.use += dt) > 3) { k.use = 0; k.heals -= 1; if (J.coat < 50) J.coat = Math.min(100, J.coat + 25); else J.clean = Math.min(100, J.clean + 35); }
    } else k.use = 0;
    if (k.mode === 'rinse' && k.mate >= 0) {
      const p = env.posOf(k.mate);
      if (p && Math.hypot(p.x - k.x, p.z - k.z) < R.RINSE_R) {
        speed = 0;
        if ((k.rinse += dt) >= R.RINSE_S) {
          k.rinse = 0;
          const M = W.jackets[k.mate];
          if (M.life === 1) { M.life = 0; M.clean = R.RINSE_UP; env.send('up', [k.mate], 'all', 2); if (k.mate === o.me) { o.life = 0; o.clean = R.RINSE_UP; ctx.ui.banner('RINSED', 'A squadmate got you up', 1400); } }
        }
      } else k.rinse = 0;
    }
    if (k.mode === 'fight' && k.target >= 0) {
      const p = env.posOf(k.target);
      if (p) {
        const d = Math.hypot(p.x - k.x, p.z - k.z), want = !k.code ? 1.5 : R.kindOf(k.code) === R.K.BUCKET ? 9 : R.kindOf(k.code) === R.K.THEO ? 45 : 22;
        // close in, back off, and strafe across the line
        const ux = (p.x - k.x) / (d || 1), uz = (p.z - k.z) / (d || 1), side = Math.sin(o.t * 0.9 + k.i) > 0 ? 1 : -1, closer = d > want + 4 ? 1 : d < want - 4 ? -0.7 : 0;
        dx = ux * closer - uz * side * 0.8; dz = uz * closer + ux * side * 0.8; speed = 3.4;
        k.yaw = Math.atan2(ux, -uz);
        shoot(k, J, p, d, dt);
      }
    }
    if (k.item >= 0 && o.t >= k.lootAt) {   // (a bot takes no faster than a person: a moment after landing, a moment between takes)
      const it = env.itemsNear(k.x, k.z, 2.2).find((q) => q.id === k.item);
      if (it) { env.grab(it.id, k.i + 1); k.item = -1; k.thinkT = 0.3; k.lootAt = o.t + B.LOOT_GAP; }
    }
    if (k.u) { under(k, J, dt, dx, dz, speed, h > 0); return; }
    if (k.mode === 'metro' && Math.hypot(k.tx - k.x, k.tz - k.z) < 2.5) { down(k, J); return; }
    // a step with the real colliders; out of a corner sideways
    const l = Math.hypot(dx, dz);
    if (speed > 0 && l > 0.3) {
      let ux = dx / l, uz = dz / l;
      if (k.detour > 0) { k.detour -= dt; const c = Math.cos(1.3 * k.dside), s = Math.sin(1.3 * k.dside); [ux, uz] = [ux * c - uz * s, ux * s + uz * c]; }
      const p = { x: k.x + ux * speed * dt, y: k.y, z: k.z + uz * speed * dt };
      col.resolve(p, 0.35, 1.8, 0.45);
      p.y = env.ground(p.x, p.z, k.y + 0.6);
      k.vx = (p.x - k.x) / dt; k.vz = (p.z - k.z) / dt;
      k.x = p.x; k.z = p.z; k.y = p.y;
      if (k.mode !== 'fight') k.yaw = Math.atan2(ux, -uz);
      if ((k.stuck += dt) > 2) { if (Math.hypot(k.x - k.px, k.z - k.pz) < 1) { k.detour = 1.5; k.dside = -k.dside; } k.stuck = 0; k.px = k.x; k.pz = k.z; }
    } else { k.vx = 0; k.vz = 0; }
    J.x = k.x; J.z = k.z; J.yaw = k.yaw; J.act = k.mode === 'fight' ? R.ACT.FIRE : k.mode === 'recover' ? R.ACT.HEAL : R.ACT.IDLE;
  }
  function shoot(k, J, p, d, dt) {
    const o = O();
    k.cd -= dt;
    if ((k.react -= dt) > 0 || k.cd > 0) return;
    const s = k.seen.get(k.target);
    if (!s?.v) return;
    if (!k.code) { if (d < R.ROLLER.reach && k.cd <= 0) { k.cd = R.ROLLER.swing; env.dealHit(k.target, R.ROLLER.dmg, 0, false, p, k.i); } return; }
    const M = R.MARKERS[R.kindOf(k.code)];
    if (d > (M.far || 140)) return;
    if (k.hop <= 0) { k.hop = R.hopperOf(k.code); k.cd = M.reload * (M.perShell ? k.hop : 1) * R.TIER_RELOAD[R.tierOf(k.code)]; k.warm = 0; return; }   // as long as a person's
    // lead the target by part of what is needed, then the aim error
    const last = k.lastP.get(k.target), vx = last ? (p.x - last.x) / Math.max(0.05, o.t - last.t) : 0, vz = last ? (p.z - last.z) / Math.max(0.05, o.t - last.t) : 0;
    k.lastP.set(k.target, { x: p.x, z: p.z, t: o.t });
    const skill = J.skill ?? 1, fly = d / M.speed, lead = B.LEAD[skill];
    const ax = p.x + vx * fly * lead, az = p.z + vz * fly * lead, ay = p.y + 1.15;
    const mx = k.x + Math.cos(k.yaw) * 0.3, my = k.y + 1.45, mz = k.z + Math.sin(k.yaw) * 0.3;
    const hd = Math.hypot(ax - mx, az - mz) || 1, lift = 0.5 * 9.8 * fly * fly;
    const [ey, ep] = B.aimError(skill, Math.hypot(vx, vz), d, M === R.MARKERS[R.K.THEO] ? 2 : k.warm, rnd);   // no warning shots through a scope
    const yaw = Math.atan2(ax - mx, -(az - mz)) + ey, pitch = Math.atan2(ay - my + lift, hd) + ep;
    const m = [k.i, k.code, mx * 10, my * 10, mz * 10, yaw * 1000, pitch * 1000, 1, 0, 0, 0, (rnd() * 1e6) | 0];
    env.spawnShot(m, true, M.spread[1] / M.spread[0]);   // aimed, as a person aims (the Theodolite through its scope)
    if (k.target === o.me) o.stats.botShots[skill] += M.pellets || 1;
    env.sendNear('shot', m, k.x, k.z, 0);
    env.sound(R.kindOf(k.code));
    k.hop -= 1; k.warm += 1;
    k.cd = 1 / M.rate;
    if (M.auto && ++k.burst >= 3 + Math.floor(rnd() * 4)) { k.burst = 0; k.cd = 0.3 + rnd() * 0.5; if (skill < 2) k.warm = 0; }   // a Senior stays on target between bursts
    if (!M.auto) k.cd *= B.TAP[skill];
  }

  // ---------------------------------------------------------------- bodies
  const look = (i) => { let s = O().seed ^ (i * 2654435761); const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return { ...ctx.characters.randomLook(r), topColor: R.squadHex(O().W.jackets[i].team), top: 'jersey', hat: 'none' }; };
  function body(i) {
    let c = pool.get(i);
    if (c) return c;
    c = spare.pop() || ctx.characters.make();
    c.setLook(look(i));
    pool.set(i, c);
    ctx.scene.add(c.object);
    return c;
  }
  function draw(Z, cam) {
    const o = O(), W = o.W, list = [];
    for (const [i, J] of W.jackets.entries()) {
      if (env.isHuman(i) || J.life === 2) continue;
      const p = env.posOf(i);
      if (!p || p.act === 5) continue;
      const d2 = (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 + (p.y - cam.y) ** 2 * 0.2;
      if (d2 < BODY_R * BODY_R) list.push({ i, p, d2, J });
    }
    list.sort((a, b) => a.d2 - b.d2);
    const keep = new Set(list.slice(0, CAP).map((q) => q.i));
    for (const [i, c] of pool) if (!keep.has(i)) { c.object.removeFromParent(); pool.delete(i); spare.push(c); }
    const dt = ctx.dt;
    for (const { i, p, J } of list.slice(0, CAP)) {
      const c = body(i), k = K.get(i), air = p.act === 3 || p.act === 4;
      c.object.position.set(p.x, p.y, p.z);
      c.object.rotation.set(J.life === 1 ? -1.35 : 0, -(p.yaw ?? J.yaw ?? 0), 0, 'YXZ');
      if (J.life === 1) c.object.position.y += 0.25;
      const sp = k ? Math.hypot(k.vx || 0, k.vz || 0) : air ? 1 : (c.lx != null ? Math.hypot(p.x - c.lx, p.z - c.lz) / Math.max(dt, 1e-3) : 0);
      c.lx = p.x; c.lz = p.z;
      c.update(dt, Math.min(6, sp), air && p.act !== 4, air ? -8 : 0);
      if (p.act === 4) { env.S.wing(`k${i}`, p.x, p.y, p.z, p.yaw ?? 0, R.squadHex(J.team)); c.landT = 0; c.landK = 1.45; c.object.position.y += 0.2 - c.pelvisY; }   // in the harness
      const held = k ? k.code : J.held ? J.held * 8 + 1 : 0;
      if (held && !air && J.life === 0) env.S.hold(c, R.kindOf(held), R.TIER_HEX[R.tierOf(held)], (k ? k.mode === 'fight' : J.act === R.ACT.FIRE) ? 1 : 0);
    }
  }

  const TX = {};
  return {
    has: (i) => K.has(i),
    // (below: where this page shows its station or car, paint_marta.js view)
    pos: (i) => { const k = K.get(i); if (!k) return null; if (!k.pc) return { x: k.x, y: k.y, z: k.z, yaw: k.yaw }; const p = M.view(k.pc, k.x, k.z, O().now, ctx.marta?.train, ctx.marta?.off); p.yaw = k.yaw; return p; },
    pc: (i) => K.get(i)?.pc || 0,
    forget: (i) => K.delete(i),   // (tests: taken again from its jacket)
    mode: (i) => K.get(i)?.mode,   // (tests)
    ids: () => [...K.keys()],
    give, hurt, knocked,
    rinsed(i) { const k = K.get(i); if (k) k.mode = 'roam'; },
    update(dt, Z) {
      const o = O();
      if (o.t <= 0) return;
      sync();
      for (const k of K.values()) step(k, dt, Z);
      // tell the host where they are (it folds them into its state)
      if (o.party && !ctx.party?.isHost && (reportT += dt) > 0.25) {
        reportT = 0;
        const moved = [...K.values()].filter((k) => Math.abs(k.x - k.sent.x) + Math.abs(k.z - k.sent.z) > 0.5).slice(0, 3);
        if (moved.length) {
          const n = [];
          for (const k of moved) { const J = o.W.jackets[k.i]; k.sent = { x: k.x, z: k.z }; n.push(k.i, Math.round(k.x * 4), Math.round(k.z * 4), ((Math.round(k.yaw / (2 * Math.PI) * 256) % 256) + 256) % 256 + 256 * B.clampTo(Math.round(J.clean / 100 * 15), 0, 15) + 4096 * (k.code ? R.kindOf(k.code) : 0) + R.PC * k.pc); }
          env.send('bots', n, 'host', 0);
        }
      }
    },
    draw,
    clear() { K.clear(); for (const c of pool.values()) { c.object.removeFromParent(); spare.push(c); } pool.clear(); },
  };
}
