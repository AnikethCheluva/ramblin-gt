// Long work on the loading screen stops now and then so that the page stays alive: `await breathe()` between two steps
// gives way once 50 ms have passed since the last time.
export const wait = () => new Promise((r) => {
  if (!document.hidden) return setTimeout(r, 0);
  // the timers of a hidden tab run once a second, messages do not
  const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0);
});
let last = 0;
export async function breathe() {
  if (performance.now() - last < 50) return;
  await wait();
  last = performance.now();
}

// A long job written as a generator (a bare `yield` between two pieces of it) runs to its end at once with done(job), or
// as a region builds while you play: `await steps(job, ctx.due, ctx.rest)` rests whenever due() says. Both return its result.
export function done(job) { for (;;) { const r = job.next(); if (r.done) return r.value; } }
export async function steps(job, due, rest) { for (;;) { const r = job.next(); if (r.done) return r.value; if (due()) await rest(); } }
