// /*!
//  * funny-overlay.js  (v2 - cartoon scenes)
//  *
//  * Plays short cartoon scenes on top of your page, one after another
//  * (sometimes two at the same time): a dog chasing a man, a bus stopping at a
//  * bus stop and leaving, a rocket launch, a UFO taking a cow, and many more.
//  *
//  * Safe for any page:
//  *  - one fixed, click-through layer (pointer-events:none) - never blocks clicks or scrolling
//  *  - Shadow DOM - your CSS cannot break it and it cannot break your CSS
//  *  - never edits or moves your existing elements
//  *  - small round button (bottom-right) to turn it on/off; choice is remembered
//  *
//  * Usage:  <script src="funny-overlay.js" defer></script>
//  * Console: __funnyFun.on() / .off() / .toggle() / .stop()
//  */
// (function () {
//   'use strict';
//   if (window.__funnyFun) return;

//   // ===================== SETTINGS =====================
//   var CFG = {
//     firstDelay: 800,      // ms before the first scene
//     pauseMin: 700,        // pause between scenes (ms)
//     pauseMax: 2000,
//     pairChance: 0.3       // chance (0-1) that a second scene plays together with the first
//   };

//   // Which way each emoji looks by default ('L' = left, 'R' = right). Everything not listed is 'L'.
//   // Emoji drawings differ per device: if a character runs backwards on your screen,
//   // just add it here (or change L/R).
//   var FACE = { '🏃': 'R', '🚶': 'R', '🕵️': 'R', '🧟': 'R', '✈️': 'R', '🚀': 'R', '🦸': 'R', '🧙': 'R' };

//   function start() {
//     var rand = function (a, b) { return a + Math.random() * (b - a); };
//     var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
//     var W = function () { return window.innerWidth; };
//     var H = function () { return window.innerHeight; };
//     var noop = function () {};
//     var ABORT = { aborted: true };
//     var gen = 0, enabled = false;
//     var live = new Set();

//     // ---------- overlay layer (isolated + click-through) ----------
//     var host = document.createElement('div');
//     host.setAttribute('aria-hidden', 'true');
//     host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483646;overflow:hidden;';
//     var root = host.attachShadow({ mode: 'open' });
//     root.innerHTML =
//       '<style>' +
//       '.o,.w,.b{position:absolute;left:0;top:0;transform:translate(-500px,-500px);user-select:none;white-space:nowrap}' +
//       '.o{line-height:1;will-change:transform;font-family:"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif}' +
//       '.w{font:900 26px/1 "Comic Sans MS","Comic Neue",cursive,sans-serif;color:#ff4081;' +
//       '-webkit-text-stroke:1px #fff;text-shadow:2px 2px 0 #fff}' +
//       '.b{font:800 20px/1 "Comic Sans MS","Comic Neue",cursive,sans-serif;color:#d81b60;background:#fff;' +
//       'border:2px solid #d81b60;border-radius:6px;padding:4px 10px}' +
//       '</style>';
//     document.body.appendChild(host);

//     // ---------- helpers ----------
//     function T(x, y, r, sx, sy) {
//       return 'translate(' + x + 'px,' + y + 'px) rotate(' + (r || 0) + 'deg) scale(' + (sx == null ? 1 : sx) + ',' + (sy == null ? 1 : sy) + ')';
//     }
//     function gy(size) { return H() - size - 4; }                          // y of the "ground" for an object
//     function cx(x, w) { return Math.max(8, Math.min(W() - (w || 120), x)); } // keep text on screen
//     function sgn(ch, right) { return ((FACE[ch] || 'L') === 'L') === right ? -1 : 1; } // flip so it faces where it goes

//     // One Scene object per running scene: creates things, animates them, cleans up after itself.
//     function Scene() {
//       var g = gen, els = [], mine = [], ended = false;
//       var S = {
//         mk: function (ch, size, x, y) {
//           var el = document.createElement('div');
//           el.className = 'o';
//           el.textContent = ch;
//           el.style.fontSize = size + 'px';
//           if (x != null) el.style.transform = T(x, y);
//           root.appendChild(el); els.push(el);
//           return el;
//         },
//         txt: function (text, x, y, cls) {
//           var el = document.createElement('div');
//           el.className = cls || 'w';
//           el.textContent = text;
//           el.style.transform = T(x, y);
//           root.appendChild(el); els.push(el);
//           return el;
//         },
//         sleep: function (ms) {
//           return new Promise(function (res, rej) { setTimeout(function () { g === gen ? res() : rej(ABORT); }, ms); });
//         },
//         go: function (el, frames, ms, opts) {
//           var o = { duration: ms, fill: 'forwards', easing: 'linear' };
//           if (opts) for (var k in opts) o[k] = opts[k];
//           var a = el.animate(frames, o);
//           live.add(a); mine.push(a);
//           var p = new Promise(function (res, rej) {
//             a.onfinish = function () { live.delete(a); g === gen ? res() : rej(ABORT); };
//             a.oncancel = function () { live.delete(a); rej(ABORT); };
//           });
//           p.catch(noop);
//           return p;
//         },
//         say: function (text, x, y) {
//           var el = S.txt(text, x, y);
//           S.go(el, [{ transform: T(x, y, -6, .5, .5), opacity: 1 }, { transform: T(x, y - 80, 6, 1.25, 1.25), opacity: 0 }], 1100, { easing: 'ease-out' });
//         },
//         after: function (ms, fn) { S.sleep(ms).then(function () { if (!ended) fn(); }).catch(noop); },
//         end: function () {
//           ended = true;
//           mine.forEach(function (a) { try { a.cancel(); } catch (e) {} });
//           els.forEach(function (e) { e.remove(); });
//         }
//       };
//       return S;
//     }

//     // Move something from x0 to x1 (with walking bob / wobble / tilt / spin)
//     function travel(S, el, ch, x0, x1, y, ms, o) {
//       o = o || {};
//       var right = x1 > x0, s = sgn(ch, right), bob = o.bob || 0, wob = o.wob || 0;
//       var tilt = (o.tilt || 0) * (right ? 1 : -1);
//       var steps = (bob || wob) ? Math.max(1, Math.round(ms / (o.stepMs || 260))) : 0;
//       var N = steps ? steps * 4 : 1, f = [];
//       for (var i = 0; i <= N; i++) {
//         var t = i / N, ph = Math.sin(t * Math.PI * steps + (o.ph || 0));
//         f.push({ transform: T(x0 + (x1 - x0) * t, y - Math.abs(ph) * bob, tilt + ph * wob + (o.spin || 0) * t, s, 1) });
//       }
//       return S.go(el, f, ms, { easing: o.easing || 'linear' });
//     }

//     // Hop along the ground (frog, rabbit, ball ...) with squash when landing
//     function hop(S, el, ch, x0, x1, y, hops, h, ms, spin) {
//       var s = sgn(ch, x1 > x0), per = 12, N = hops * per, f = [];
//       for (var i = 0; i <= N; i++) {
//         var t = i / N, u = i === N ? 0 : (i % per) / per, arc = 4 * u * (1 - u);
//         var land = (u < .12 || u > .88) ? 1 : 0;
//         f.push({ transform: T(x0 + (x1 - x0) * t, y - h * arc, (spin || 0) * t, s * (land ? 1.25 : 1), land ? .75 : 1) });
//       }
//       return S.go(el, f, ms);
//     }

//     // ===================== SCENES =====================
//     var scenes = [];
//     function add(lane, run) { scenes.push({ lane: lane, run: run }); }   // lane: g = ground, s = sky, x = whole screen

//     // ---- 1) Chases: A chases B across the screen ----
//     function chaseRun(a, b, wa, wb, o) {
//       o = o || {};
//       return async function (S) {
//         var sa = o.sa || 58, sb = o.sb || 52, d = Math.random() < .5 ? 1 : -1;
//         var ms = rand(o.min || 5000, o.max || 7000), base = d > 0 ? -80 : W() + 80, D = W() + 270;
//         var ya = gy(sa), yb = gy(sb);
//         var bobA = o.bobA == null ? (o.bob == null ? 18 : o.bob) : o.bobA;
//         var bobB = o.bobB == null ? (o.bob == null ? 14 : o.bob) : o.bobB;
//         var rb = S.mk(b, sb), ra = S.mk(a, sa);
//         if (wa) S.after(ms * .3, function () { S.say(wa, cx(base - d * 110 + d * (D + 60) * .3), ya - 40); });
//         if (wb) S.after(ms * .5, function () { S.say(wb, cx(base + d * D * .5), yb - 40); });
//         await Promise.all([
//           travel(S, rb, b, base, base + d * D, yb, ms, { bob: bobB, stepMs: o.step || 240, spin: o.roll ? d * 900 : 0 }),
//           travel(S, ra, a, base - d * 110, base - d * 110 + d * (D + 60), ya, ms, { bob: bobA, stepMs: o.step || 260 })
//         ]);
//       };
//     }
//     [
//       ['🐕', '🏃', 'WOOF!', 'AAAH!'],
//       ['🐈', '🐁', 'MEOW!', 'EEK!'],
//       ['🐂', '🕺', 'SNORT!', 'WHOA!'],
//       ['🐊', '🐸', 'SNAP!', 'RIBBIT!'],
//       ['🐝', '🏃', 'BZZZ!', 'OUCH!'],
//       ['👮', '🦹', 'STOP!', 'NEVER!'],
//       ['🦖', '🏃', 'ROAR!', 'HELP!'],
//       ['🐕', '⚽', 'WOOF!', '', { roll: true, bobB: 0, sb: 38 }],
//       ['🐒', '🍌', 'OOH OOH!', '', { roll: true, bobB: 0, sb: 38 }],
//       ['🚓', '🚗', 'WEE-OO!', 'ZOOM!', { bob: 3, step: 110, min: 3500, max: 4500, sa: 72, sb: 66 }],
//       ['🦈', '🐟', 'CHOMP!', 'GLUB!', { sa: 72, sb: 40, bob: 8 }]
//     ].forEach(function (c) { add('g', chaseRun(c[0], c[1], c[2], c[3], c[4])); });

//     // ---- 2) Vehicles driving past ----
//     function driveRun(ch, size, word, min, max, step) {
//       return async function (S) {
//         var d = Math.random() < .5 ? 1 : -1, ms = rand(min, max), el = S.mk(ch, size);
//         var a = d > 0 ? -size - 60 : W() + 60, b = d > 0 ? W() + 60 : -size - 60;
//         S.after(ms * .4, function () { S.say(word, cx(a + (b - a) * .4), gy(size) - 30); });
//         await travel(S, el, ch, a, b, gy(size), ms, { bob: 3, stepMs: step });
//       };
//     }
//     [
//       ['🚕', 72, 'BEEP BEEP!', 3500, 4500, 110],
//       ['🚜', 72, 'PUTT PUTT!', 7000, 9000, 180],
//       ['🚒', 76, 'NEE-NAW!', 3200, 4000, 110],
//       ['🚑', 72, 'WEE-OO!', 3200, 4000, 110],
//       ['🛵', 60, 'VROOM!', 3000, 4000, 100],
//       ['🚲', 56, 'RING RING!', 5000, 6500, 260],
//       ['🚂', 92, 'CHOO CHOO!', 5000, 6000, 130],
//       ['🏎️', 68, 'ZOOOM!', 2200, 3000, 90]
//     ].forEach(function (c) { add('g', driveRun(c[0], c[1], c[2], c[3], c[4], c[5])); });

//     // ---- 3) Hoppers ----
//     function hopRun(ch, size, word, hops, height, spinPerHop) {
//       return async function (S) {
//         var d = Math.random() < .5 ? 1 : -1, el = S.mk(ch, size), ms = hops * rand(650, 800);
//         var a = d > 0 ? -size - 40 : W() + 40, b = d > 0 ? W() + 40 : -size - 40;
//         S.after(ms * .5, function () { S.say(word, cx(a + (b - a) * .5), gy(size) - height - 30); });
//         await hop(S, el, ch, a, b, gy(size), hops, height, ms, d * spinPerHop * hops);
//       };
//     }
//     [
//       ['🐸', 48, 'RIBBIT!', 6, 60, 0],
//       ['🐇', 52, 'BOING!', 7, 70, 0],
//       ['🦘', 66, 'BOING!', 5, 120, 0],
//       ['🏀', 44, 'BOING!', 6, 160, 200],
//       ['🛹', 54, 'COWABUNGA!', 4, 90, 0]
//     ].forEach(function (c) { add('g', hopRun(c[0], c[1], c[2], c[3], c[4], c[5])); });

//     // ---- 4) Things floating up / falling down ----
//     function driftRun(chars, n, dir, ms) {
//       return async function (S) {
//         var jobs = [];
//         for (var i = 0; i < n; i++) (function (i) {
//           var size = rand(30, 52), x = rand(10, W() - 60), amp = rand(15, 40), ph = rand(0, 6);
//           var y0 = dir < 0 ? H() + 20 : -60, y1 = dir < 0 ? -80 : H() + 20, el = S.mk(pick(chars), size), f = [], N = 24;
//           for (var k = 0; k <= N; k++) {
//             var t = k / N, sw = Math.sin(t * 8 + ph);
//             f.push({ transform: T(x + sw * amp, y0 + (y1 - y0) * t, sw * 15) });
//           }
//           jobs.push(S.go(el, f, ms * rand(.8, 1.2), { delay: i * rand(100, 260) }));
//         })(i);
//         await Promise.all(jobs);
//       };
//     }
//     add('s', driftRun(['🎈'], 7, -1, 6500));
//     add('s', driftRun(['❤️', '💖', '💕'], 9, -1, 6000));
//     add('s', driftRun(['🍂', '🍁'], 10, 1, 7000));
//     add('s', driftRun(['❄️'], 14, 1, 6000));
//     add('s', driftRun(['🎊', '🎉', '✨'], 12, 1, 5000));

//     // ---- 5) Flying groups across the sky ----
//     function flockRun(items, word, min, max, o) {
//       o = o || {};
//       return async function (S) {
//         var d = Math.random() < .5 ? 1 : -1, y = rand(40, Math.max(80, H() * .35)), dur = rand(min, max);
//         var maxDx = Math.max.apply(null, items.map(function (it) { return it[2]; }));
//         var base = d > 0 ? -150 : W() + 150, span = W() + 300 + maxDx, jobs;
//         jobs = items.map(function (it, i) {
//           var el = S.mk(it[0], it[1]), x0 = base - d * it[2];
//           return travel(S, el, it[0], x0, x0 + d * span, y + it[3], dur, { bob: o.bob == null ? 8 : o.bob, stepMs: o.step || 420, tilt: o.tilt, ph: i * .9 });
//         });
//         S.after(dur * .4, function () { S.say(word, cx(base + d * span * .4), y + 70); });
//         await Promise.all(jobs);
//       };
//     }
//     add('s', flockRun([['🐦', 34, 0, 0], ['🐦', 34, 50, -26], ['🐦', 34, 50, 26], ['🐦', 34, 100, -52], ['🐦', 34, 100, 52]], 'TWEET!', 7000, 9000));
//     add('s', flockRun([['🦋', 36, 0, 0], ['🦋', 32, 80, 40], ['🦋', 34, 150, -30]], 'FLUTTER!', 8000, 10000, { bob: 22, step: 600 }));
//     add('s', flockRun([['🐝', 30, 0, 0], ['🐝', 30, 40, 20], ['🐝', 30, 90, -15], ['🐝', 30, 130, 25]], 'BZZZ!', 5000, 6500, { bob: 12, step: 220 }));
//     add('s', flockRun([['🚁', 72, 0, 0]], 'WHOP WHOP!', 5000, 6500, { bob: 6, step: 200 }));
//     add('s', flockRun([['🦇', 36, 0, 0], ['🦇', 36, 60, -30], ['🦇', 36, 60, 30], ['🦇', 36, 120, 0]], 'FLAP FLAP!', 6000, 7500, { bob: 16, step: 300 }));
//     add('s', flockRun([['🦆', 40, 0, 0], ['🦆', 32, 60, 0], ['🦆', 32, 110, 0], ['🦆', 32, 160, 0]], 'QUACK!', 8000, 10000, { bob: 6, step: 500 }));
//     add('s', flockRun([['🦸', 64, 0, 0]], 'UP, UP AND AWAY!', 3500, 4500, { bob: 10, step: 500, tilt: 80 }));
//     add('s', flockRun([['🧙', 60, 0, 0]], 'HEE HEE HEE!', 6000, 7000, { bob: 14, step: 500 }));
//     add('s', flockRun([['🦌', 46, 0, 0], ['🦌', 46, 60, 0], ['🛷', 56, 125, 6], ['🎅', 50, 130, -20]], 'HO HO HO!', 7000, 8000, { bob: 6, step: 500 }));

//     // ---- 6) Peek-a-boo from the edge of the screen ----
//     function peekRun(ch, word) {
//       return async function (S) {
//         var size = rand(64, 84), edge = pick(['b', 'l', 'r']), el = S.mk(ch, size), r = 0, hide, show, tx, ty, x, y;
//         if (edge === 'b') {
//           x = rand(W() * .1, W() * .8); hide = [x, H() + 6]; show = [x, H() - size * .72]; tx = x; ty = show[1] - 40;
//         } else {
//           y = rand(H() * .2, H() * .7);
//           if (edge === 'l') { r = 90; hide = [-size - 6, y]; show = [-size * .3, y]; tx = size * .8; }
//           else { r = -90; hide = [W() + 6, y]; show = [W() - size * .7, y]; tx = W() - size * .8 - 130; }
//           ty = y + size * .2;
//         }
//         var P = function (p, rot) { return T(p[0], p[1], rot == null ? r : rot); };
//         await S.go(el, [{ transform: P(hide) }, { transform: P(show) }], 500, { easing: 'ease-out' });
//         S.say(word, tx, ty);
//         await S.go(el, [r, r - 14, r + 14, r - 14, r + 14, r - 8, r + 8, r].map(function (a) { return { transform: P(show, a) }; }), 1500);
//         await S.go(el, [{ transform: P(show) }, { transform: P(hide) }], 450, { easing: 'ease-in' });
//       };
//     }
//     [['🐵', 'OOK OOK!'], ['👻', 'BOO!'], ['👽', 'HELLO!'], ['🐱', 'MEOW!'], ['🐙', 'HI THERE!']].forEach(function (c) { add('s', peekRun(c[0], c[1])); });

//     // ---- 7) Sneaky stop-and-go walkers ----
//     function sneakRun(ch, size, word, ms, bob) {
//       return async function (S) {
//         var d = Math.random() < .5 ? 1 : -1, el = S.mk(ch, size), y = gy(size), n = 4;
//         var a = d > 0 ? -90 : W() + 90, b = d > 0 ? W() + 90 : -150;
//         for (var i = 0; i < n; i++) {
//           var x0 = a + (b - a) * i / n, x1 = a + (b - a) * (i + 1) / n;
//           await travel(S, el, ch, x0, x1, y, ms / n, { bob: bob, stepMs: 300 });
//           if (i < n - 1) { if (i === 1) S.say(word, cx(x1), y - 40); await S.sleep(rand(350, 800)); }
//         }
//       };
//     }
//     add('g', sneakRun('🕵️', 56, 'HMMM...', 6000, 6));
//     add('g', sneakRun('🧟', 56, 'BRAINS...', 8000, 8));
//     add('g', sneakRun('🐌', 44, 'sloooow...', 8000, 0));
//     add('g', sneakRun('🦀', 46, 'SNIP SNIP!', 5000, 6));

//     // ---- 8) Vehicle stops, passenger gets on (or gets a delivery), vehicle leaves ----
//     function pickupRun(c) {
//       return async function (S) {
//         var d = Math.random() < .5 ? 1 : -1, vs = c.vs, ps = c.ps || 46, ss = c.ss || 54;
//         var X = function (x, w) { return d > 0 ? x : W() - x - w; };
//         var stop = rand(W() * .3, W() * .55), yv = gy(vs), yp = gy(ps), ys = gy(ss);
//         var px = X(stop + vs + 10, ps), sx = X(stop + vs + ps + 22, ss), bx = X(stop, vs);
//         var from = d > 0 ? -vs - 40 : W() + 40, off = d > 0 ? W() + 40 : -vs - 40;
//         var pop = function (el, x, y) {
//           return S.go(el, [{ transform: T(x, y, 0, .1, .1), opacity: 0 }, { transform: T(x, y, 0, 1.25, 1.25), opacity: 1 }, { transform: T(x, y, 0, 1, 1), opacity: 1 }], 450);
//         };
//         var sign = c.sign ? S.mk(c.sign, ss) : null;
//         if (sign) await pop(sign, sx, ys);
//         var person = S.mk(c.person, ps);
//         await pop(person, px, yp);
//         if (c.hail) S.say(c.hail, cx(px), yp - 50);
//         var veh = S.mk(c.veh, vs);
//         await travel(S, veh, c.veh, from, bx, yv, 2400, { bob: 3, stepMs: 110, easing: 'ease-out' });
//         await S.sleep(450);
//         if (c.item) {                                   // delivery: item flies to the person
//           var item = S.mk(c.item, 34), ix = X(stop + vs * .45, 34), ey = yp + ps * .25, f = [];
//           for (var k = 0; k <= 14; k++) {
//             var t = k / 14;
//             f.push({ transform: T(ix + (px + 6 - ix) * t, yv + (ey - yv) * t - 90 * 4 * t * (1 - t), t * 540) });
//           }
//           await S.go(item, f, 700);
//           item.style.opacity = 0;
//           person.textContent = c.happy;
//           S.say(c.honk, cx(px), yp - 50);
//           await S.go(person, [{ transform: T(px, yp) }, { transform: T(px, yp - 50, 8) }, { transform: T(px, yp) }], 400, { iterations: 3 });
//         } else {                                        // boarding: person walks into the vehicle
//           var door = X(stop + vs * .3, ps);
//           await S.go(person, [{ transform: T(px, yp), opacity: 1 }, { transform: T(door, yp, 0, .7, .7), opacity: 0 }], 800);
//           S.say(c.honk, cx(bx), yv - 30);
//           await S.sleep(500);
//         }
//         if (sign) S.go(sign, [{ transform: T(sx, ys), opacity: 1 }, { transform: T(sx, ys), opacity: 0 }], 600);
//         await travel(S, veh, c.veh, bx, off, yv, 2400, { bob: 3, stepMs: 110, easing: 'ease-in' });
//       };
//     }
//     [
//       { veh: '🚌', vs: 84, sign: '🚏', person: '👨', hail: 'BUS!', honk: 'BEEP BEEP!' },
//       { veh: '🚕', vs: 72, person: '🙋', hail: 'TAXI!', honk: 'BEEP BEEP!' },
//       { veh: '🚂', vs: 92, sign: '🚉', ss: 60, person: '👩', hail: 'TRAIN!', honk: 'CHOO CHOO!' },
//       { veh: '🛵', vs: 62, person: '🤤', hail: 'HUNGRY!', item: '🍕', happy: '😋', honk: 'YUM!' },
//       { veh: '🚑', vs: 76, person: '🤕', hail: 'OUCH!', honk: 'WEE-OO!' }
//     ].forEach(function (c) { add('g', pickupRun(c)); });

//     // ---- 9) Special scenes ----

//     // Rocket launch
//     add('x', async function (S) {
//       var size = 84, x = rand(W() * .15, W() * .8), y0 = H() - size - 4, r = S.mk('🚀', size, x, y0);
//       r.style.transform = T(x, y0, -45);
//       for (var n = 3; n >= 1; n--) { S.say(n + '...', x + 20, y0 - 50); await S.sleep(650); }
//       await S.go(r, [-3, 3, -3, 3, -3, 3, 0].map(function (j) { return { transform: T(x + j, y0, -45) }; }), 500);
//       for (var k = 0; k < 6; k++) (function (k) {
//         var p = S.mk('💨', 44);
//         S.go(p, [{ transform: T(x + 10, y0 + 30, 0, .6, .6), opacity: .9 }, { transform: T(x + 10 + rand(-50, 50), y0 + 60, 0, 1.8, 1.8), opacity: 0 }], 900, { delay: k * 150 });
//       })(k);
//       S.say('WHOOSH!', cx(x + 30), y0 - 80);
//       await S.go(r, [{ transform: T(x, y0, -45) }, { transform: T(x, -180, -45) }], 1700, { easing: 'ease-in' });
//     });

//     // UFO takes a cow
//     add('x', async function (S) {
//       var x = rand(W() * .2, W() * .7), cy = gy(58), uy = 70;
//       var cow = S.mk('🐄', 58, x, cy), ufo = S.mk('🛸', 84);
//       await S.go(ufo, [{ transform: T(-140, uy - 30, -12) }, { transform: T(x - 12, uy) }], 1800, { easing: 'ease-out' });
//       await S.go(ufo, [0, -4, 4, -4, 0].map(function (r, i) { return { transform: T(x - 12, uy + (i % 2 ? 6 : 0), r) }; }), 700);
//       S.say('MOOO?!', cx(x), cy - 60);
//       await S.go(cow, [
//         { transform: T(x, cy), opacity: 1 }, { transform: T(x + 6, cy - 80, 20), opacity: 1 },
//         { transform: T(x - 6, cy - 200, -20), opacity: 1 }, { transform: T(x, uy + 50, 360, .25, .25), opacity: 0 }
//       ], 2000, { easing: 'ease-in' });
//       S.say('BURP!', cx(x), uy + 90);
//       await S.sleep(500);
//       await S.go(ufo, [{ transform: T(x - 12, uy) }, { transform: T(W() + 160, -80, 25) }], 900, { easing: 'ease-in' });
//     });

//     // The hare and the tortoise
//     add('g', async function (S) {
//       var hs = 54, ts = 48, yh = gy(hs), yt = gy(ts), x0 = -90, x1 = W() + 90, mid = W() * .5;
//       var tort = S.mk('🐢', ts), hare = S.mk('🐇', hs);
//       var tw = travel(S, tort, '🐢', x0, x1, yt, 8000, { bob: 4, stepMs: 600 });
//       await travel(S, hare, '🐇', x0, mid, yh, 1500, { bob: 30, stepMs: 300 });
//       S.say('EASY!', cx(mid - 20), yh - 60);
//       var zz = S.mk('💤', 36, mid + 30, yh - 50);
//       S.go(zz, [{ transform: T(mid + 30, yh - 50, 0, .8, .8) }, { transform: T(mid + 40, yh - 80, 8, 1.3, 1.3), opacity: .3 }], 900, { iterations: 6 });
//       S.after(5500, function () { S.say('SLOW & STEADY WINS!', cx(W() * .55, 300), yt - 80); });
//       await S.sleep(5500);
//       zz.style.display = 'none';
//       S.say('!!', cx(mid), yh - 60);
//       await Promise.all([travel(S, hare, '🐇', mid, x1, yh, 1400, { bob: 30, stepMs: 200 }), tw]);
//     });

//     // Ghost scares a walker
//     add('g', async function (S) {
//       var d = Math.random() < .5 ? 1 : -1, ps = 52, gs = 62, yp = gy(ps), startX = d > 0 ? -80 : W() + 80;
//       var midX = W() * rand(.35, .6), gx = midX + d * 130;
//       var p = S.mk('🚶', ps), g = S.mk('👻', gs);
//       await travel(S, p, '🚶', startX, midX, yp, 2600, { bob: 6, stepMs: 420 });
//       await S.go(g, [{ transform: T(gx, yp - 10), opacity: 0 }, { transform: T(gx, yp - 10, 0, 1.3, 1.3), opacity: 1 }], 350);
//       S.say('BOO!', cx(gx), yp - 60);
//       p.textContent = '😱';
//       await S.go(p, [{ transform: T(midX, yp) }, { transform: T(midX, yp - 60, 0, 1.2, 1.2) }, { transform: T(midX, yp) }], 400);
//       p.textContent = '🏃';
//       S.say('AAAH!', cx(midX), yp - 60);
//       await Promise.all([
//         travel(S, p, '🏃', midX, startX, yp, 1300, { bob: 14, stepMs: 200 }),
//         S.go(g, [{ transform: T(gx, yp - 10, 0, 1.3, 1.3), opacity: 1 }, { transform: T(gx + d * 60, -100, 0, .6, .6), opacity: 0 }], 2000, { easing: 'ease-in' })
//       ]);
//     });

//     // Plane pulling a banner
//     add('s', async function (S) {
//       var d = Math.random() < .5 ? 1 : -1, ps = 60, y = rand(50, Math.max(90, H() * .3));
//       var text = pick(['HAVE A FUN DAY!', 'YOU ARE AWESOME!', 'KEEP SMILING!', 'GREAT JOB!', 'TIME FOR A BREAK?']);
//       var plane = S.mk('✈️', ps), banner = S.txt(text, -999, -999, 'b');
//       var bw = banner.offsetWidth || text.length * 15 + 30, ms = rand(8000, 10000);
//       var x0 = d > 0 ? -(ps + 40) : W() + 40, x1 = d > 0 ? W() + bw + 60 : -(bw + ps + 60);
//       var bx0 = d > 0 ? x0 - bw + 8 : x0 + ps - 8, bx1 = d > 0 ? x1 - bw + 8 : x1 + ps - 8;
//       await Promise.all([
//         travel(S, plane, '✈️', x0, x1, y, ms, { wob: 3, stepMs: 900, tilt: 45 }),
//         S.go(banner, [{ transform: T(bx0, y + 14) }, { transform: T(bx1, y + 14) }], ms)
//       ]);
//     });

//     // Penalty kick: GOAL!
//     add('g', async function (S) {
//       var ps = 54, bs = 34, gs = 80, bx = W() * rand(.28, .42), gx = W() * rand(.68, .82), yb = gy(bs), yp = gy(ps);
//       var goal = S.mk('🥅', gs, gx, gy(gs)), ball = S.mk('⚽', bs, bx, yb), p = S.mk('🏃', ps), px = bx - ps * .9;
//       await travel(S, p, '🏃', -80, px, yp, 1700, { bob: 14, stepMs: 240 });
//       var f = [];
//       for (var k = 0; k <= 16; k++) { var t = k / 16; f.push({ transform: T(bx + (gx + 10 - bx) * t, yb - 190 * 4 * t * (1 - t), t * 720) }); }
//       await S.go(ball, f, 1100);
//       S.say('GOOOAL!', cx(gx - 50), gy(gs) - 70);
//       await S.go(p, [{ transform: T(px, yp) }, { transform: T(px, yp - 60) }, { transform: T(px, yp) }], 450, { iterations: 3 });
//       await travel(S, p, '🏃', px, W() + 80, yp, 2200, { bob: 14, stepMs: 240 });
//     });

//     // Fireworks
//     add('s', async function (S) {
//       var jobs = [];
//       for (var i = 0; i < 6; i++) (function (i) {
//         var size = rand(60, 100), x = rand(30, W() - size - 30), y = rand(30, H() * .55), dl = i * rand(350, 600), el = S.mk(pick(['🎆', '🎇', '💥']), size);
//         jobs.push(S.go(el, [
//           { transform: T(x, y, 0, .1, .1), opacity: 1 },
//           { transform: T(x, y, rand(-20, 20), 1.4, 1.4), opacity: 1, offset: .5 },
//           { transform: T(x, y, rand(-30, 30), 1.7, 1.7), opacity: 0 }
//         ], 1300, { delay: dl, easing: 'ease-out' }));
//         S.after(dl + 150, function () { S.say(pick(['POW!', 'BOOM!', 'WOW!']), cx(x), y - 20); });
//       })(i);
//       await Promise.all(jobs);
//     });

//     // Rainbow
//     add('s', async function (S) {
//       var s = 130, x = rand(W() * .2, W() * .65), y = rand(H() * .1, H() * .3);
//       var r = S.mk('🌈', s), c1 = S.mk('☁️', 70), c2 = S.mk('☁️', 60);
//       await Promise.all([
//         S.go(r, [{ transform: T(x, y, 0, .2, .2), opacity: 0 }, { transform: T(x, y, 0, 1.3, 1.3), opacity: 1 }], 1300, { easing: 'ease-out' }),
//         S.go(c1, [{ transform: T(x - 190, y + 40), opacity: 0 }, { transform: T(x - 90, y + 40), opacity: 1 }], 1300),
//         S.go(c2, [{ transform: T(x + 270, y + 60), opacity: 0 }, { transform: T(x + 170, y + 60), opacity: 1 }], 1300)
//       ]);
//       S.say('WOW!', cx(x + 40), y + 40);
//       await S.sleep(1800);
//       await Promise.all([
//         S.go(r, [{ transform: T(x, y, 0, 1.3, 1.3), opacity: 1 }, { transform: T(x, y, 0, 1.3, 1.3), opacity: 0 }], 900),
//         S.go(c1, [{ transform: T(x - 90, y + 40), opacity: 1 }, { transform: T(x - 190, y + 40), opacity: 0 }], 900),
//         S.go(c2, [{ transform: T(x + 170, y + 60), opacity: 1 }, { transform: T(x + 270, y + 60), opacity: 0 }], 900)
//       ]);
//     });

//     // Shooting stars + twinkles
//     add('s', async function (S) {
//       var jobs = [];
//       for (var i = 0; i < 4; i++) (function (i) {
//         var x0 = rand(W() * .4, W() * 1.05), y0 = rand(-30, H() * .25), el = S.mk('🌠', 56);
//         jobs.push(S.go(el, [
//           { transform: T(x0, y0), opacity: 0 },
//           { transform: T(x0 - W() * .12, y0 + H() * .1), opacity: 1, offset: .2 },
//           { transform: T(x0 - W() * .55, y0 + H() * .5), opacity: 0 }
//         ], 1500, { delay: i * 800 }));
//       })(i);
//       for (var j = 0; j < 8; j++) (function () {
//         var tw = S.mk('✨', rand(20, 34)), x = rand(20, W() - 50), y = rand(20, H() * .6);
//         jobs.push(S.go(tw, [
//           { transform: T(x, y, 0, .2, .2), opacity: 0 },
//           { transform: T(x, y, 45, 1.2, 1.2), opacity: 1, offset: .5 },
//           { transform: T(x, y, 90, .2, .2), opacity: 0 }
//         ], 1400, { delay: rand(0, 3500) }));
//       })();
//       S.after(2200, function () { S.say('MAKE A WISH!', W() / 2 - 100, H() * .3); });
//       await Promise.all(jobs);
//     });

//     // Dance party
//     add('x', async function (S) {
//       var x = rand(W() * .25, W() * .6), y = gy(64), a = S.mk('🕺', 64, x - 40, y), b = S.mk('💃', 64, x + 40, y);
//       var moves = function (px) { return [0, -14, 0, 14, 0].map(function (r, i) { return { transform: T(px, i % 2 ? y - 32 : y, r) }; }); };
//       var jobs = [S.go(a, moves(x - 40), 700, { iterations: 7 }), S.go(b, moves(x + 40), 700, { iterations: 7, delay: 180 })];
//       for (var i = 0; i < 8; i++) (function (i) {
//         var nx = x + rand(-120, 120), n = S.mk(pick(['🎵', '🎶']), 34);
//         jobs.push(S.go(n, [{ transform: T(nx, y - 40), opacity: 1 }, { transform: T(nx + rand(-30, 30), y - 230, rand(-20, 20)), opacity: 0 }], 1700, { delay: i * 560 }));
//       })(i);
//       S.say('PARTY!', cx(x - 30), y - 90);
//       await Promise.all(jobs);
//     });

//     // Robot walks in, dances, leaves
//     add('g', async function (S) {
//       var d = Math.random() < .5 ? 1 : -1, el = S.mk('🤖', 62), y = gy(62), mid = W() * rand(.35, .6);
//       var st = d > 0 ? -90 : W() + 90, en = d > 0 ? W() + 90 : -150, s = sgn('🤖', d > 0);
//       await travel(S, el, '🤖', st, mid, y, 2400, { bob: 8, stepMs: 300 });
//       S.say('BEEP BOOP!', cx(mid), y - 50);
//       await S.go(el, [0, -12, 0, 12, 0].map(function (r, i) { return { transform: T(mid, i % 2 ? y - 26 : y, r, s, 1) }; }), 560, { iterations: 6 });
//       await travel(S, el, '🤖', mid, en, y, 2400, { bob: 8, stepMs: 300 });
//     });

//     // Penguin belly-slide
//     add('g', async function (S) {
//       var d = Math.random() < .5 ? 1 : -1, el = S.mk('🐧', 56), x0 = d > 0 ? -90 : W() + 90, x1 = d > 0 ? W() + 90 : -150;
//       S.after(900, function () { S.say('WHEEEE!', cx(W() * .4), gy(56) - 50); });
//       await travel(S, el, '🐧', x0, x1, gy(56) + 6, 2600, { tilt: 78, easing: 'ease-in-out' });
//     });

//     // Magic hat: bunny pops out and hops away
//     add('g', async function (S) {
//       var d = Math.random() < .5 ? 1 : -1, x = rand(W() * .2, W() * .55), y = gy(64);
//       var bun = S.mk('🐇', 54, x + 6, y + 6), hat = S.mk('🎩', 64, x, y);
//       bun.style.opacity = 0;
//       await S.go(hat, [0, -10, 10, -10, 10, 0].map(function (r) { return { transform: T(x, y, r) }; }), 700);
//       S.say('TA-DA!', cx(x), y - 90);
//       await S.go(bun, [
//         { transform: T(x + 6, y + 6), opacity: 0 },
//         { transform: T(x + 6, y - 90), opacity: 1, offset: .5 },
//         { transform: T(x + 6, y), opacity: 1 }
//       ], 800, { easing: 'ease-out' });
//       await hop(S, bun, '🐇', x + 6, d > 0 ? W() + 80 : -140, y, 5, 70, 3600, 0);
//     });

//     // Sun and moon cross the sky
//     add('s', async function (S) {
//       var arc = function (ms, delay, size, ch, spin) {
//         var el = S.mk(ch, size), f = [], N = 30;
//         for (var i = 0; i <= N; i++) {
//           var t = i / N;
//           f.push({ transform: T(-size + (W() + 2 * size) * t, H() * .55 - Math.sin(Math.PI * t) * H() * .45, spin * t) });
//         }
//         return S.go(el, f, ms, { delay: delay });
//       };
//       S.after(1500, function () { S.say('GOOD MORNING!', cx(W() * .25, 220), H() * .22); });
//       S.after(5800, function () { S.say('GOOD NIGHT!', cx(W() * .6, 200), H() * .22); });
//       await Promise.all([arc(5000, 0, 80, '☀️', 360), arc(4500, 3200, 66, '🌙', 0)]);
//     });

//     // Rain cloud sprinkles on its way
//     add('s', async function (S) {
//       var d = Math.random() < .5 ? 1 : -1, y = rand(30, H() * .2), ms = 7000;
//       var x0 = d > 0 ? -110 : W() + 110, x1 = d > 0 ? W() + 110 : -110, cloud = S.mk('☁️', 90), jobs = [S.go(cloud, [{ transform: T(x0, y) }, { transform: T(x1, y) }], ms)];
//       for (var i = 0; i < 16; i++) (function (i) {
//         var t = (i + 1) / 18, dx = x0 + (x1 - x0) * t + 30, e = S.mk('💧', 24);
//         jobs.push(S.go(e, [{ transform: T(dx, y + 78), opacity: 1 }, { transform: T(dx, y + 78 + rand(160, 300)), opacity: 0 }], 800, { delay: t * ms }));
//       })(i);
//       S.after(ms * .4, function () { S.say('SPLISH SPLASH!', cx(x0 + (x1 - x0) * .4), y + 110); });
//       await Promise.all(jobs);
//     });

//     // ===================== SCENE PLAYER =====================
//     function wait(ms, g) { return new Promise(function (res, rej) { setTimeout(function () { g === gen ? res() : rej(ABORT); }, ms); }); }
//     var bag = [], lastScene = null;
//     function nextScene() {
//       if (!bag.length) {
//         bag = scenes.slice();
//         for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
//         if (bag.length > 1 && bag[bag.length - 1] === lastScene) bag.unshift(bag.pop());
//       }
//       lastScene = bag.pop();
//       return lastScene;
//     }
//     async function play(sc) {
//       var S = Scene();
//       try { await sc.run(S); }
//       catch (e) { if (e !== ABORT) console.error('[funny-overlay]', e); }
//       finally { S.end(); }
//     }
//     async function loop(myGen) {
//       try {
//         await wait(CFG.firstDelay, myGen);
//         while (myGen === gen) {
//           var sc = nextScene(), jobs = [play(sc)];
//           if (sc.lane !== 'x' && Math.random() < CFG.pairChance) {
//             var others = scenes.filter(function (s) { return s !== sc && s.lane !== 'x' && s.lane !== sc.lane; });
//             var second = pick(others);
//             jobs.push(wait(rand(500, 1500), myGen).then(function () { return play(second); }));
//           }
//           await Promise.all(jobs);
//           await wait(rand(CFG.pauseMin, CFG.pauseMax), myGen);
//         }
//       } catch (e) { /* switched off */ }
//     }

//     // ===================== ON / OFF BUTTON =====================
//     var KEY = 'funnyFun';
//     function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
//     function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

//     var btnHost = document.createElement('div');
//     btnHost.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;';
//     var btnRoot = btnHost.attachShadow({ mode: 'open' });
//     btnRoot.innerHTML =
//       '<style>' +
//       'button{width:44px;height:44px;border-radius:50%;border:2px solid #e0e0e0;background:#fff;' +
//       'font-size:22px;line-height:1;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25);' +
//       'opacity:.8;transition:transform .15s,opacity .15s;padding:0}' +
//       'button:hover{opacity:1;transform:scale(1.1)}' +
//       'button:focus-visible{outline:3px solid #01a982;outline-offset:2px}' +
//       '</style><button type="button"></button>';
//     var btn = btnRoot.querySelector('button');
//     document.body.appendChild(btnHost);

//     function setEnabled(on, persist) {
//       enabled = on;
//       gen++;                                           // aborts every running scene and the loop
//       live.forEach(function (a) { try { a.cancel(); } catch (e) {} });
//       live.clear();
//       Array.prototype.forEach.call(root.querySelectorAll('.o,.w,.b'), function (e) { e.remove(); });
//       host.style.display = on ? '' : 'none';
//       if (on) loop(gen);
//       btn.textContent = on ? '🎉' : '😴';
//       btn.title = on ? 'Turn fun animations OFF' : 'Turn fun animations ON';
//       btn.setAttribute('aria-label', btn.title);
//       btn.setAttribute('aria-pressed', String(on));
//       if (persist) save(on ? 'on' : 'off');
//     }
//     btn.addEventListener('click', function () { setEnabled(!enabled, true); });

//     var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
//     var s0 = saved();
//     setEnabled(s0 ? s0 === 'on' : !reduce, false);

//     window.__funnyFun = {
//       count: scenes.length,
//       on: function () { setEnabled(true, true); },
//       off: function () { setEnabled(false, true); },
//       toggle: function () { setEnabled(!enabled, true); },
//       stop: function () { gen++; live.forEach(function (a) { try { a.cancel(); } catch (e) {} }); host.remove(); btnHost.remove(); delete window.__funnyFun; }
//     };
//   }

//   if (document.body) start();
//   else document.addEventListener('DOMContentLoaded', start);
// })();