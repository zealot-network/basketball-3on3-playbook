import { seedData, validStore, uid } from './playbook-data';

// Ported from the verified single-file playbook. Imperative on purpose:
// the animation and drawing engine is DOM/SVG code that React only hosts.
const MARKUP = "<div id=\"app\">\n  <header>\n    <div class=\"brand\"><b>Check-In</b><small>3\u00d73 half-court playbook</small></div>\n    <div class=\"seg\" id=\"setSeg\" role=\"group\" aria-label=\"Formation set\">\n      <button data-set=\"spread\" aria-pressed=\"true\">Spread</button>\n      <button data-set=\"top\" aria-pressed=\"false\">Top</button>\n    </div>\n    <button id=\"mirrorBtn\" aria-pressed=\"false\" title=\"Mirror the play to the other side\">\n      <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n        <path d=\"M8 7 4 12l4 5M16 7l4 5-4 5M12 4v16\"/>\n      </svg>\n      Mirror\n    </button>\n  </header>\n\n  <nav id=\"playRow\" aria-label=\"Plays\"></nav>\n\n  <main id=\"stage\">\n    <svg id=\"court\" viewBox=\"0 0 500 470\" preserveAspectRatio=\"xMidYMid meet\" aria-label=\"Half court\">\n      <defs>\n        <pattern id=\"wood\" width=\"46\" height=\"470\" patternUnits=\"userSpaceOnUse\">\n          <rect width=\"46\" height=\"470\" fill=\"var(--court)\"/>\n          <line x1=\"45.5\" y1=\"0\" x2=\"45.5\" y2=\"470\" stroke=\"var(--paint)\" stroke-opacity=\".07\"/>\n        </pattern>\n        <marker id=\"mArrow\" viewBox=\"0 0 10 10\" refX=\"8\" refY=\"5\" markerWidth=\"6.5\" markerHeight=\"6.5\" orient=\"auto-start-reverse\">\n          <path d=\"M0 0 L10 5 L0 10 z\" fill=\"var(--note)\"/>\n        </marker>\n        <marker id=\"mArrowBall\" viewBox=\"0 0 10 10\" refX=\"8\" refY=\"5\" markerWidth=\"6.5\" markerHeight=\"6.5\" orient=\"auto-start-reverse\">\n          <path d=\"M0 0 L10 5 L0 10 z\" fill=\"var(--ball)\"/>\n        </marker>\n        <marker id=\"mBar\" viewBox=\"0 0 10 14\" refX=\"5\" refY=\"7\" markerWidth=\"8\" markerHeight=\"11\" orient=\"auto\">\n          <path d=\"M5 1 v12\" stroke=\"var(--note)\" stroke-width=\"2.6\" fill=\"none\" stroke-linecap=\"round\"/>\n        </marker>\n      </defs>\n\n      <g id=\"courtArt\" stroke=\"var(--paint)\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\" opacity=\".92\">\n        <rect x=\"2\" y=\"0\" width=\"496\" height=\"466\" fill=\"url(#wood)\" stroke=\"none\"/>\n        <rect x=\"4\" y=\"4\" width=\"492\" height=\"460\"/>\n        <rect x=\"190\" y=\"4\" width=\"120\" height=\"186\"/>\n        <path d=\"M192 190 A58 58 0 0 0 308 190\"/>\n        <path d=\"M192 190 A58 58 0 0 1 308 190\" stroke-dasharray=\"6 8\" stroke-width=\"2\"/>\n        <path d=\"M58.5 4 A197.5 197.5 0 1 0 441.5 4\"/>\n        <line x1=\"217\" y1=\"40\" x2=\"283\" y2=\"40\" stroke-width=\"3.4\"/>\n        <line x1=\"250\" y1=\"40\" x2=\"250\" y2=\"45\"/>\n        <circle cx=\"250\" cy=\"53.5\" r=\"9\" stroke-width=\"2\"/>\n        <path d=\"M208 53.5 A42 42 0 0 0 292 53.5\" stroke-width=\"1.6\" opacity=\".7\"/>\n      </g>\n\n      <g id=\"checkG\" opacity=\".55\" pointer-events=\"none\">\n        <line id=\"checkTick\" stroke=\"var(--paint)\" stroke-width=\"2\" stroke-dasharray=\"4 5\" stroke-linecap=\"round\"/>\n        <text id=\"checkLab\" text-anchor=\"middle\" font-size=\"9.5\" letter-spacing=\"2.5\" fill=\"var(--paint)\" font-weight=\"700\">CHECK-IN</text>\n      </g>\n\n      <g id=\"doneLines\" opacity=\".32\"></g>\n      <g id=\"liveLines\"></g>\n      <g id=\"playersG\"></g>\n      <g id=\"ballG\">\n        <circle r=\"7.5\" fill=\"var(--ball)\" stroke=\"rgba(0,0,0,.35)\" stroke-width=\"1.4\"/>\n        <path d=\"M-7.5 0 H7.5 M0 -7.5 C 3.6 -4, 3.6 4, 0 7.5\" stroke=\"rgba(0,0,0,.3)\" stroke-width=\"1.1\" fill=\"none\"/>\n      </g>\n    </svg>\n    <div id=\"hint\"></div>\n  </main>\n\n  <section id=\"editPanel\" aria-label=\"Play editor\"></section>\n\n  <footer id=\"controls\">\n    <button class=\"btn icon\" id=\"resetBtn\" title=\"Reset\" aria-label=\"Reset\">&#8634;</button>\n    <span id=\"stepRead\">\u2013</span>\n    <button class=\"btn\" id=\"stepBtn\" title=\"Run one step\">Step</button>\n    <button class=\"btn run\" id=\"runBtn\">&#9654;&#xFE0E;&nbsp; Run</button>\n    <button class=\"btn speed\" id=\"speedBtn\" title=\"Playback speed\">1\u00d7</button>\n    <button class=\"btn icon\" id=\"editBtn\" title=\"Edit plays\" aria-label=\"Edit plays\">&#9998;&#xFE0E;</button>\n  </footer>\n</div>\n\n<div id=\"modal\" role=\"dialog\" aria-modal=\"true\"><div class=\"sheet\" id=\"sheet\"></div></div>";

export function mountPlaybook(root, opts = {}){
  root.innerHTML = MARKUP;
  const $ = id => root.querySelector('#' + id);

'use strict';
/* ================= data ================= */
const W = 500, HOOP = {x:250, y:53.5};
const LS_KEY = 'bb3.playbook.v1', LS_UI = 'bb3.ui.v1';



let store = validStore(opts.initialStore) ? JSON.parse(JSON.stringify(opts.initialStore)) : seedData();
const readOnly = !!opts.readOnly;

let ui = { setId:'spread', playId:null, mirror:false, speed:1 };
try{ Object.assign(ui, JSON.parse(localStorage.getItem(LS_UI)) || {}); }catch(e){}

// The server is the source of truth; localStorage is only an offline mirror.
function save(){
  try{ localStorage.setItem(LS_KEY, JSON.stringify(store)); }catch(e){}
  if(readOnly) return;
  if(opts.onSave) opts.onSave(JSON.parse(JSON.stringify(store)));
}
function saveUi(){ try{ localStorage.setItem(LS_UI, JSON.stringify(ui)); }catch(e){} }

const curSet  = () => store.sets.find(s => s.id === ui.setId) || store.sets[0];
function curPlay(){
  const s = curSet();
  let p = s.plays.find(p => p.id === ui.playId);
  if(!p){ p = s.plays[0] || null; ui.playId = p ? p.id : null; }
  return p;
}

/* ================= geometry ================= */
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
const mx = p => ui.mirror ? {x: W - p.x, y: p.y} : {x: p.x, y: p.y};
const easeIO = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2;

function chaikin(pts, iter){
  for(let k=0; k<iter; k++){
    if(pts.length < 3) break;
    const out = [pts[0]];
    for(let i=0; i<pts.length-1; i++){
      const a = pts[i], b = pts[i+1];
      out.push({x:a.x*.75+b.x*.25, y:a.y*.75+b.y*.25});
      out.push({x:a.x*.25+b.x*.75, y:a.y*.25+b.y*.75});
    }
    out.push(pts[pts.length-1]);
    pts = out;
  }
  return pts;
}
function resample(pts, gap){
  if(pts.length < 2) return pts.slice();
  const out = [pts[0]];
  let prev = pts[0], acc = 0;
  for(let i=1; i<pts.length; i++){
    let cur = pts[i], d = dist(prev, cur);
    while(acc + d >= gap && d > 0){
      const t = (gap - acc) / d;
      prev = {x: prev.x + (cur.x-prev.x)*t, y: prev.y + (cur.y-prev.y)*t};
      out.push(prev);
      d = dist(prev, cur); acc = 0;
    }
    acc += d; prev = cur;
  }
  if(dist(out[out.length-1], pts[pts.length-1]) > .5) out.push(pts[pts.length-1]);
  return out;
}
function buildTrack(action){
  const base = resample(chaikin(action.path.slice(), 2), 4);
  const cum = [0];
  for(let i=1; i<base.length; i++) cum.push(cum[i-1] + dist(base[i-1], base[i]));
  const len = cum[cum.length-1];
  let disp = base;
  if(action.type === 'dribble'){
    disp = base.map((p,i) => {
      const taper = Math.min(1, cum[i]/16, (len-cum[i])/16);
      const amp = 3.4 * Math.max(0, taper);
      const n = i < base.length-1
        ? {x: base[i+1].y - p.y, y: -(base[i+1].x - p.x)}
        : {x: p.y - base[i-1].y, y: -(p.x - base[i-1].x)};
      const nl = Math.hypot(n.x, n.y) || 1;
      const o = Math.sin(cum[i]/6.5) * amp;
      return {x: p.x + n.x/nl*o, y: p.y + n.y/nl*o};
    });
  }
  return {base, disp, cum, len};
}
function pointAt(track, s){
  const {base, cum} = track;
  if(s <= 0) return base[0];
  if(s >= track.len) return base[base.length-1];
  let i = 1;
  while(cum[i] < s) i++;
  const t = (s - cum[i-1]) / (cum[i] - cum[i-1]);
  return {x: base[i-1].x + (base[i].x-base[i-1].x)*t, y: base[i-1].y + (base[i].y-base[i-1].y)*t};
}
function partialD(track, s, forPos){
  const pts = forPos ? track.base : track.disp;
  const {cum} = track;
  if(s <= 0 || pts.length < 2) return '';
  let i = 1;
  while(i < cum.length && cum[i] < s) i++;
  let d = 'M' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
  for(let k=1; k<i; k++) d += 'L' + pts[k].x.toFixed(1) + ' ' + pts[k].y.toFixed(1);
  const tip = pointAt(track, s);
  d += 'L' + tip.x.toFixed(1) + ' ' + tip.y.toFixed(1);
  return d;
}
function mirrorD(track, s){
  // build partial d with mirrored coords
  const saveM = ui.mirror;
  if(!saveM) return partialD(track, s);
  const pts = track.disp, cum = track.cum;
  if(s <= 0 || pts.length < 2) return '';
  let i = 1;
  while(i < cum.length && cum[i] < s) i++;
  let d = 'M' + (W-pts[0].x).toFixed(1) + ' ' + pts[0].y.toFixed(1);
  for(let k=1; k<i; k++) d += 'L' + (W-pts[k].x).toFixed(1) + ' ' + pts[k].y.toFixed(1);
  const tip = pointAt(track, s);
  d += 'L' + (W-tip.x).toFixed(1) + ' ' + tip.y.toFixed(1);
  return d;
}

/* state of players before step k */
function stateAt(play, k){
  const pos = play.formation.map(p => ({x:p.x, y:p.y}));
  let ball = play.ballStart || 0;
  for(let s=0; s<k && s<play.steps.length; s++){
    for(const a of play.steps[s].actions){
      if(a.type === 'pass') ball = a.to;
      else pos[a.player] = {...a.path[a.path.length-1]};
    }
  }
  return {pos, ball};
}

/* ================= svg refs & builders ================= */
// $ provided by mountPlaybook (root-scoped)
const svg = $('court'), NS = 'http://www.w3.org/2000/svg';
const gDone = $('doneLines'), gLive = $('liveLines'), gPlayers = $('playersG'), gBall = $('ballG');
const hintEl = $('hint');

function el(tag, attrs, parent){
  const e = document.createElementNS(NS, tag);
  for(const k in attrs) e.setAttribute(k, attrs[k]);
  if(parent) parent.appendChild(e);
  return e;
}

const playerEls = [];
for(let i=0; i<3; i++){
  const g = el('g', {'data-idx': i, style:'cursor:pointer'}, gPlayers);
  el('circle', {r:26, fill:'transparent'}, g);
  const ring = el('circle', {r:20.5, fill:'none', stroke:'var(--ball)', 'stroke-width':2.6, opacity:0}, g);
  el('circle', {r:15, fill:'var(--jersey)', stroke:'rgba(0,0,0,.28)', 'stroke-width':1.5}, g);
  const t = el('text', {'text-anchor':'middle', 'dominant-baseline':'central', fill:'var(--jersey-ink)',
                        'font-size':15, 'font-weight':800, dy:.5}, g);
  t.textContent = String(i+1);
  playerEls.push({g, ring});
}
function setPlayer(i, p){ const m = mx(p); playerEls[i].g.setAttribute('transform', `translate(${m.x} ${m.y})`); }
function setBallAt(p){ const m = mx(p); gBall.setAttribute('transform', `translate(${m.x} ${m.y})`); }
function ballHeldPos(ownerPos){
  const d = {x: HOOP.x - ownerPos.x, y: HOOP.y - ownerPos.y};
  const l = Math.hypot(d.x, d.y) || 1;
  return {x: ownerPos.x + d.x/l*22, y: ownerPos.y + d.y/l*22};
}
function ringOn(idx){ playerEls.forEach((pe,i) => pe.ring.setAttribute('opacity', i === idx ? 1 : 0)); }

const checkG = $('checkG'), checkTick = $('checkTick'), checkLab = $('checkLab');
function placeCheck(){
  const play = curPlay();
  if(!play){ checkG.style.display = 'none'; return; }
  checkG.style.display = '';
  const p0 = play.formation[play.ballStart || 0];
  const d = {x: p0.x - HOOP.x, y: p0.y - HOOP.y};
  const l = Math.hypot(d.x, d.y) || 1;
  const m = mx({x: p0.x + d.x/l*42, y: p0.y + d.y/l*42});
  const tx = Math.max(54, Math.min(W - 54, m.x));
  const ty = Math.max(26, Math.min(444, m.y));
  checkTick.setAttribute('x1', tx - 14); checkTick.setAttribute('x2', tx + 14);
  checkTick.setAttribute('y1', ty);      checkTick.setAttribute('y2', ty);
  checkLab.setAttribute('x', tx); checkLab.setAttribute('y', ty + 14);
}

function lineEl(kind, parent){
  const p = el('path', {fill:'none', 'stroke-linecap':'round', 'stroke-linejoin':'round'}, parent || gLive);
  if(kind === 'pass'){
    p.setAttribute('stroke', 'var(--ball)');
    p.setAttribute('stroke-width', 2.4);
    p.setAttribute('stroke-dasharray', '7 6');
    p.setAttribute('marker-end', 'url(#mArrowBall)');
  }else{
    p.setAttribute('stroke', 'var(--note)');
    p.setAttribute('stroke-width', 2.6);
    p.setAttribute('marker-end', kind === 'screen' ? 'url(#mBar)' : 'url(#mArrow)');
  }
  return p;
}
function clearLines(){ gDone.innerHTML = ''; gLive.innerHTML = ''; }

function esc(str){
  return String(str).replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
function setHint(html, quiet){
  hintEl.innerHTML = html;
  hintEl.classList.toggle('off', !html);
  if(quiet) hintEl.style.color = 'var(--muted)';
}

/* ================= playback ================= */
const pb = { stepIdx:0, running:false, raf:0, startT:0, elapsed:0, dur:0,
             moves:[], pass:null, auto:false, finished:false, paused:false };

function stopAnim(){ cancelAnimationFrame(pb.raf); pb.running = false; pb.paused = false; }

function resetPlayback(toFormation){
  stopAnim();
  pb.stepIdx = 0; pb.finished = false; pb.elapsed = 0;
  clearLines();
  const play = curPlay();
  placeCheck();
  if(!play){ gPlayers.style.display = 'none'; gBall.style.display = 'none'; updateControls(); return; }
  gPlayers.style.display = ''; gBall.style.display = '';
  const st = stateAt(play, 0);
  st.pos.forEach((p,i) => setPlayer(i, p));
  setBallAt(ballHeldPos(st.pos[st.ball]));
  ringOn(-1);
  updateControls();
}

function beginStep(auto){
  const play = curPlay();
  if(!play || pb.stepIdx >= play.steps.length) return;
  gLive.innerHTML = '';   // drop partial lines from an abandoned paused step
  const st = stateAt(play, pb.stepIdx);
  const step = play.steps[pb.stepIdx];
  pb.moves = [];
  pb.pass = null;
  let maxLen = 0;
  for(const a of step.actions){
    if(a.type === 'pass'){
      pb.pass = {to: a.to, from: st.ball, launched:false, line:null, launchPos:null};
    }else{
      const track = buildTrack(a);
      maxLen = Math.max(maxLen, track.len);
      pb.moves.push({a, track, elLine: lineEl(a.type)});
    }
  }
  pb.curPos = st.pos.map(p => ({...p}));
  pb.ballOwner = st.ball;
  pb.dur = pb.moves.length
    ? Math.min(2.6, Math.max(.95, maxLen/150)) / ui.speed
    : .8 / ui.speed;
  pb.passWin = pb.moves.length ? [.35,.95] : [.06,.9];
  pb.auto = !!auto;
  pb.running = true; pb.paused = false; pb.finished = false;
  pb.elapsed = 0; pb.startT = performance.now();
  updateControls();
  pb.raf = requestAnimationFrame(tick);
}

function tick(now){
  const play = curPlay();
  const t = pb.elapsed + (now - pb.startT)/1000;
  const p = Math.min(1, t / pb.dur);

  for(const m of pb.moves){
    const s = easeIO(p) * m.track.len;
    const pos = pointAt(m.track, s);
    pb.curPos[m.a.player] = pos;
    setPlayer(m.a.player, pos);
    m.elLine.setAttribute('d', mirrorD(m.track, s));
  }
  // ball
  if(pb.pass){
    const [w0, w1] = pb.passWin;
    if(p < w0){
      setBallAt(ballHeldPos(pb.curPos[pb.ballOwner]));
    }else{
      if(!pb.pass.launched){
        pb.pass.launched = true;
        pb.pass.launchPos = ballHeldPos(pb.curPos[pb.ballOwner]);
        pb.pass.line = lineEl('pass');
      }
      const f = easeIO(Math.min(1, (p - w0) / (w1 - w0)));
      const target = ballHeldPos(pb.curPos[pb.pass.to]);
      const bp = {
        x: pb.pass.launchPos.x + (target.x - pb.pass.launchPos.x)*f,
        y: pb.pass.launchPos.y + (target.y - pb.pass.launchPos.y)*f - Math.sin(f*Math.PI)*14
      };
      setBallAt(bp);
      const a = mx(pb.pass.launchPos), b = mx(bp);
      pb.pass.line.setAttribute('d', `M${a.x.toFixed(1)} ${a.y.toFixed(1)} L${b.x.toFixed(1)} ${b.y.toFixed(1)}`);
    }
  }else{
    setBallAt(ballHeldPos(pb.curPos[pb.ballOwner]));
  }

  if(p >= 1){ finishStep(); return; }
  pb.raf = requestAnimationFrame(tick);
}

function finishStep(){
  const play = curPlay();
  // commit lines to done layer
  for(const m of pb.moves) gDone.appendChild(m.elLine);
  if(pb.pass && pb.pass.line) gDone.appendChild(pb.pass.line);
  if(pb.pass) pb.ballOwner = pb.pass.to;
  setBallAt(ballHeldPos(pb.curPos[pb.ballOwner]));
  pb.stepIdx++;
  pb.running = false; pb.elapsed = 0;
  if(pb.stepIdx >= play.steps.length){
    pb.finished = true;
    setHint('Play complete &nbsp;·&nbsp; <b>&#8634; to reset</b>');
    updateControls();
    return;
  }
  updateControls();
  if(pb.auto){
    setTimeout(() => { if(!pb.running && !pb.finished && pb.auto) beginStep(true); }, 140);
  }
}

function pauseResume(){
  if(pb.running){
    pb.elapsed += (performance.now() - pb.startT)/1000;
    cancelAnimationFrame(pb.raf);
    pb.running = false; pb.paused = true; pb.auto = false;
    updateControls();
  }else if(pb.paused){
    pb.paused = false; pb.running = true; pb.auto = true;
    pb.startT = performance.now();
    pb.raf = requestAnimationFrame(tick);
    updateControls();
  }
}

/* ================= controls ================= */
const runBtn = $('runBtn'), stepBtn = $('stepBtn'), resetBtn = $('resetBtn'),
      speedBtn = $('speedBtn'), editBtn = $('editBtn'), stepRead = $('stepRead');

function updateControls(){
  const play = curPlay();
  const n = play ? play.steps.length : 0;
  stepRead.textContent = n ? `${Math.min(pb.stepIdx + (pb.running||pb.paused?1:0), n)}/${n}` : '–';
  runBtn.innerHTML = (edit && edit.previewing) ? '&#9632;&nbsp; Back to editor'
                   : pb.running ? '&#10074;&#10074;&nbsp; Pause'
                   : pb.paused ? '&#9654;&#xFE0E;&nbsp; Resume'
                   : pb.finished ? '&#8634;&nbsp; Again'
                   : '&#9654;&#xFE0E;&nbsp; Run';
  speedBtn.textContent = (ui.speed === 0.5 ? '½' : ui.speed) + '×';
  if(!edit && play && !pb.running && !pb.paused && !pb.finished){
    setHint(n ? 'Tap <b>Run</b> to animate &nbsp;·&nbsp; <b>Step</b> for one action at a time' : 'This play has no steps yet — tap &#9998;&#xFE0E; to build it');
  }else if(pb.running || pb.paused){
    setHint(`<b>${esc(play.name)}</b> &nbsp;·&nbsp; step ${Math.min(pb.stepIdx+1,n)} of ${n}`);
  }
}

runBtn.addEventListener('click', () => {
  if(edit){
    if(edit.previewing) renderEdit();
    else previewFromEditor();
    return;
  }
  if(pb.running || pb.paused){ pauseResume(); return; }
  if(pb.finished) resetPlayback();
  const play = curPlay();
  if(play && play.steps.length) beginStep(true);
});
stepBtn.addEventListener('click', () => {
  if(edit) return;
  if(pb.running) return;
  if(pb.finished) resetPlayback();
  pb.paused = false;
  const play = curPlay();
  if(play && pb.stepIdx < play.steps.length) beginStep(false);
});
resetBtn.addEventListener('click', () => { if(edit){ renderEdit(); } else resetPlayback(); });
speedBtn.addEventListener('click', () => {
  ui.speed = ui.speed === 0.5 ? 1 : ui.speed === 1 ? 2 : 0.5;
  saveUi(); updateControls();
});

/* ================= chrome: sets / plays / mirror ================= */
const setSeg = $('setSeg'), playRow = $('playRow'), mirrorBtn = $('mirrorBtn');

setSeg.addEventListener('click', e => {
  const b = e.target.closest('button[data-set]');
  if(!b) return;
  ui.setId = b.dataset.set; ui.playId = null;
  saveUi();
  exitEdit();
  renderSetSeg(); renderPlayRow(); resetPlayback();
});
function renderSetSeg(){
  setSeg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === ui.setId ? 'true' : 'false'));
}
mirrorBtn.addEventListener('click', () => {
  ui.mirror = !ui.mirror; saveUi();
  mirrorBtn.setAttribute('aria-pressed', ui.mirror ? 'true' : 'false');
  if(edit) renderEdit(); else resetPlayback();
});

function renderPlayRow(){
  playRow.innerHTML = '';
  const s = curSet();
  const play = curPlay();
  s.plays.forEach((p, i) => {
    const b = document.createElement('button');
    b.className = 'chip' + (play && p.id === play.id ? ' sel' : '');
    b.innerHTML = `<span class="n">${i+1}</span><span></span>`;
    b.lastElementChild.textContent = p.name;
    b.addEventListener('click', () => {
      ui.playId = p.id; saveUi();
      renderPlayRow();
      if(edit){ edit.stepIdx = -1; edit.sel = null; edit.mode = null; renderEdit(); }
      else resetPlayback();
    });
    playRow.appendChild(b);
  });
  if(!s.plays.length){
    const d = document.createElement('button');
    d.className = 'chip ghost';
    d.textContent = 'No plays yet — tap ✎ to add one';
    d.addEventListener('click', enterEdit);
    playRow.appendChild(d);
  }
}

/* ================= editor ================= */
let edit = null;   // {stepIdx:-1|n, sel:null|idx, mode:null|'cut'|'dribble'|'screen'|'pass', previewing:false}
const editPanel = $('editPanel');

function enterEdit(){
  stopAnim();
  edit = {stepIdx:-1, sel:null, mode:null, previewing:false};
  editPanel.classList.add('on');
  editBtn.style.background = 'var(--jersey)';
  editBtn.style.color = 'var(--jersey-ink)';
  stepBtn.style.display = 'none'; resetBtn.style.display = 'none'; speedBtn.style.display = 'none'; stepRead.style.display = 'none';
  renderEdit();
}
function exitEdit(){
  if(!edit) return;
  edit = null;
  editPanel.classList.remove('on');
  editBtn.style.background = ''; editBtn.style.color = '';
  stepBtn.style.display = ''; resetBtn.style.display = ''; speedBtn.style.display = ''; stepRead.style.display = '';
  renderPlayRow();
  resetPlayback();
}
editBtn.addEventListener('click', () => edit ? exitEdit() : enterEdit());

function previewFromEditor(){
  if(!curPlay() || !curPlay().steps.length){ setHint('Add a step first'); return; }
  edit.previewing = true; edit.sel = null; edit.mode = null;
  resetPlaybackForPreview();
  beginStep(true);
  runBtn.innerHTML = '&#9632;&nbsp; Back to editor';
}
function resetPlaybackForPreview(){
  stopAnim(); pb.stepIdx = 0; pb.finished = false; pb.elapsed = 0;
  clearLines();
  placeCheck();
  const st = stateAt(curPlay(), 0);
  st.pos.forEach((p,i) => setPlayer(i, p));
  setBallAt(ballHeldPos(st.pos[st.ball]));
  ringOn(-1);
}
function renderEdit(){
  if(!edit) return;
  stopAnim();
  edit.previewing = false;
  clearLines();
  const play = curPlay();
  updateControls();
  runBtn.innerHTML = '&#9654;&#xFE0E;&nbsp; Preview';

  const s = curSet();
  if(!play){
    editPanel.innerHTML = '';
    manageRow(editPanel);
    gPlayers.style.display = 'none'; gBall.style.display = 'none';
    setHint('Tap <b>New play</b> to start');
    return;
  }
  gPlayers.style.display = ''; gBall.style.display = '';
  placeCheck();

  // the selected play can change under us (delete / restore) — clamp the step
  if(edit.stepIdx >= play.steps.length){
    edit.stepIdx = play.steps.length - 1;
    edit.sel = null; edit.mode = null;
  }

  // court: positions at start of selected step
  const k = edit.stepIdx;
  const st = stateAt(play, k === -1 ? 0 : k);
  st.pos.forEach((p,i) => setPlayer(i, p));
  setBallAt(ballHeldPos(st.pos[st.ball]));
  ringOn(edit.sel === null ? -1 : edit.sel);

  // static lines for this step
  if(k >= 0 && play.steps[k]){
    for(const a of play.steps[k].actions){
      if(a.type === 'pass'){
        const from = ballHeldPos(st.pos[st.ball]), to = ballHeldPos(st.pos[a.to]);
        const A = mx(from), B = mx(to);
        lineEl('pass').setAttribute('d', `M${A.x} ${A.y} L${B.x} ${B.y}`);
      }else{
        const track = buildTrack(a);
        lineEl(a.type).setAttribute('d', mirrorD(track, track.len));
      }
    }
  }

  // panel
  editPanel.innerHTML = '';
  const stepsWrap = document.createElement('div');
  stepsWrap.innerHTML = '<div class="rowlab">Steps</div>';
  const stepsRow = document.createElement('div'); stepsRow.className = 'steps';
  const mkStep = (label, idx) => {
    const b = document.createElement('button');
    b.className = 'stepchip' + (edit.stepIdx === idx ? ' sel' : '');
    b.textContent = label;
    b.addEventListener('click', () => { edit.stepIdx = idx; edit.sel = null; edit.mode = null; renderEdit(); });
    stepsRow.appendChild(b);
    return b;
  };
  mkStep('⚑ Start', -1);
  play.steps.forEach((_, i) => mkStep(String(i+1), i));
  const addB = document.createElement('button');
  addB.className = 'stepchip add'; addB.textContent = '+ step';
  addB.addEventListener('click', () => {
    play.steps.push({actions:[]});
    edit.stepIdx = play.steps.length - 1; edit.sel = null; edit.mode = null;
    save(); renderEdit();
  });
  stepsRow.appendChild(addB);
  if(edit.stepIdx >= 0){
    const del = document.createElement('button');
    del.className = 'stepchip add'; del.style.color = 'var(--danger)'; del.textContent = '– delete step';
    del.addEventListener('click', () => {
      play.steps.splice(edit.stepIdx, 1);
      edit.stepIdx = Math.min(edit.stepIdx, play.steps.length - 1);
      edit.sel = null; edit.mode = null;
      save(); renderEdit();
    });
    stepsRow.appendChild(del);
  }
  stepsWrap.appendChild(stepsRow);
  editPanel.appendChild(stepsWrap);

  // palette / actions for a step
  if(edit.stepIdx >= 0){
    const step = play.steps[edit.stepIdx];

    if(edit.sel !== null){
      const palWrap = document.createElement('div');
      palWrap.innerHTML = `<div class="rowlab">Player ${edit.sel+1} — choose action</div>`;
      const pal = document.createElement('div'); pal.className = 'palette';
      const mk = (label, mode) => {
        const b = document.createElement('button');
        b.className = 'pal' + (edit.mode === mode ? ' on' : '');
        b.textContent = label;
        b.addEventListener('click', () => { edit.mode = edit.mode === mode ? null : mode; renderEdit(); });
        pal.appendChild(b);
      };
      mk('Cut', 'cut'); mk('Dribble', 'dribble'); mk('Screen', 'screen'); mk('Pass', 'pass');
      const clr = document.createElement('button');
      clr.className = 'pal warn'; clr.textContent = 'Clear';
      clr.addEventListener('click', () => {
        step.actions = step.actions.filter(a => !( (a.type !== 'pass' && a.player === edit.sel) || (a.type === 'pass' && a.to === edit.sel) ));
        edit.mode = null; save(); renderEdit();
      });
      pal.appendChild(clr);
      palWrap.appendChild(pal);
      editPanel.appendChild(palWrap);
    }

    const actWrap = document.createElement('div');
    actWrap.innerHTML = '<div class="rowlab">This step</div>';
    const list = document.createElement('div'); list.className = 'actlist';
    if(!step.actions.length){
      const s2 = document.createElement('span'); s2.className = 'none';
      s2.textContent = 'No actions yet — tap a player on the court.';
      list.appendChild(s2);
    }
    step.actions.forEach((a, ai) => {
      const c = document.createElement('span'); c.className = 'act';
      const label = a.type === 'pass' ? `Pass → ${a.to+1}`
        : `${a.player+1} · ${a.type === 'cut' ? 'Cut' : a.type === 'dribble' ? 'Dribble' : 'Screen'}`;
      c.innerHTML = `<span></span><button aria-label="Remove action">×</button>`;
      c.firstElementChild.textContent = label;
      c.lastElementChild.addEventListener('click', () => {
        step.actions.splice(ai, 1); save(); renderEdit();
      });
      list.appendChild(c);
    });
    actWrap.appendChild(list);
    editPanel.appendChild(actWrap);
  }

  manageRow(editPanel);

  // hint
  if(edit.stepIdx === -1){
    setHint('<b>Formation:</b> drag players into place · tap one to give them the ball');
  }else if(edit.mode === 'cut' || edit.mode === 'dribble' || edit.mode === 'screen'){
    setHint(`<b>Draw ${edit.sel+1}’s ${edit.mode}</b> on the court with your finger`);
  }else if(edit.mode === 'pass'){
    setHint('<b>Tap the player</b> who receives the pass');
  }else if(edit.sel !== null){
    setHint(`Pick an action for player <b>${edit.sel+1}</b>`);
  }else{
    setHint('Tap a player to add their movement for this step');
  }
}

function manageRow(parent){
  const wrap = document.createElement('div');
  wrap.innerHTML = '<div class="rowlab">Playbook</div>';
  const row = document.createElement('div'); row.className = 'manage';
  const mk = (label, fn, warn) => {
    const b = document.createElement('button');
    b.className = 'mng' + (warn ? ' warn' : '');
    b.textContent = label;
    b.addEventListener('click', fn);
    row.appendChild(b);
  };
  mk('+ New play', newPlay);
  if(curPlay()){
    mk('Rename', renamePlay);
    mk('Duplicate', dupPlay);
    mk('Delete', delPlay, true);
  }
  mk('Backup / restore', backupModal);
  wrap.appendChild(row);
  parent.appendChild(wrap);
}

function defaultFormation(){
  return ui.setId === 'top'
    ? [{x:250,y:305},{x:145,y:245},{x:355,y:245}]
    : [{x:430,y:200},{x:85,y:200},{x:255,y:208}];
}
function newPlay(){
  askText('New play', 'Name the play (what you’ll yell from the bench).', '', name => {
    if(!name.trim()) return;
    const p = {id:uid(), name:name.trim(), formation:defaultFormation(), ballStart:0, steps:[]};
    curSet().plays.push(p);
    ui.playId = p.id; saveUi(); save();
    if(edit){ edit.stepIdx = -1; edit.sel = null; edit.mode = null; }
    renderPlayRow(); renderEdit();
  });
}
function renamePlay(){
  const p = curPlay(); if(!p) return;
  askText('Rename play', '', p.name, name => {
    if(!name.trim()) return;
    p.name = name.trim(); save();
    renderPlayRow(); renderEdit();
  });
}
function dupPlay(){
  const p = curPlay(); if(!p) return;
  const copy = JSON.parse(JSON.stringify(p));
  copy.id = uid(); copy.name = p.name + ' 2';
  curSet().plays.push(copy);
  ui.playId = copy.id; saveUi(); save();
  renderPlayRow(); renderEdit();
}
function delPlay(){
  const p = curPlay(); if(!p) return;
  confirmModal(`Delete “${p.name}”?`, 'This can’t be undone.', () => {
    const s = curSet();
    s.plays = s.plays.filter(x => x.id !== p.id);
    ui.playId = null; saveUi(); save();
    renderPlayRow(); renderEdit();
  });
}

/* ================= pointer interaction ================= */
let drag = null;      // {idx, moved, startPt}
let draw = null;      // {pts:[], el}

function svgPoint(e){
  const pt = svg.createSVGPoint();
  pt.x = e.clientX; pt.y = e.clientY;
  const p = pt.matrixTransform(svg.getScreenCTM().inverse());
  return ui.mirror ? {x: W - p.x, y: p.y} : {x: p.x, y: p.y};   // logical coords
}
function hitPlayer(p, positions){
  for(let i=0; i<3; i++) if(dist(p, positions[i]) < 27) return i;
  return -1;
}

svg.addEventListener('pointerdown', e => {
  if(!edit || edit.previewing) return;
  e.preventDefault();
  const play = curPlay(); if(!play) return;
  const p = svgPoint(e);
  const k = edit.stepIdx;
  const st = stateAt(play, k === -1 ? 0 : k);

  // drawing a path
  if(edit.sel !== null && (edit.mode === 'cut' || edit.mode === 'dribble' || edit.mode === 'screen')){
    const start = st.pos[edit.sel];
    draw = {pts:[{...start}], el: lineEl(edit.mode)};
    if(dist(p, start) > 14) draw.pts.push(p);
    svg.setPointerCapture(e.pointerId);
    return;
  }
  // picking pass receiver
  if(edit.sel !== null && edit.mode === 'pass'){
    const hit = hitPlayer(p, st.pos);
    if(hit >= 0 && hit !== st.ball){
      const step = play.steps[k];
      step.actions = step.actions.filter(a => a.type !== 'pass');
      step.actions.push({type:'pass', to:hit});
      edit.mode = null; edit.sel = null;
      save(); renderEdit();
    }else{
      edit.mode = null; renderEdit();
    }
    return;
  }

  const hit = hitPlayer(p, st.pos);
  if(hit >= 0){
    if(k === -1){
      drag = {idx: hit, moved:false, startPt:p};
      svg.setPointerCapture(e.pointerId);
    }else{
      edit.sel = edit.sel === hit ? null : hit;
      edit.mode = null;
      renderEdit();
    }
  }else{
    if(edit.sel !== null){ edit.sel = null; edit.mode = null; renderEdit(); }
  }
});

svg.addEventListener('pointermove', e => {
  if(!edit) return;
  if(drag){
    const p = svgPoint(e);
    if(dist(p, drag.startPt) > 6) drag.moved = true;
    if(drag.moved){
      const play = curPlay();
      play.formation[drag.idx] = {x: Math.max(14, Math.min(W-14, p.x)), y: Math.max(14, Math.min(452, p.y))};
      setPlayer(drag.idx, play.formation[drag.idx]);
      const st = stateAt(play, 0);
      setBallAt(ballHeldPos(st.pos[st.ball]));
      if(drag.idx === (play.ballStart || 0)) placeCheck();
    }
  }else if(draw){
    const p = svgPoint(e);
    const last = draw.pts[draw.pts.length-1];
    if(dist(p, last) >= 6){
      draw.pts.push(p);
      const track = buildTrack({type: edit.mode, path: draw.pts});
      draw.el.setAttribute('d', mirrorD(track, track.len));
    }
  }
});

svg.addEventListener('pointerup', e => {
  if(!edit) return;
  const play = curPlay();
  if(drag){
    if(!drag.moved){
      play.ballStart = drag.idx;
      setHint(`Ball given to <b>player ${drag.idx+1}</b>`);
      const st = stateAt(play, 0);
      setBallAt(ballHeldPos(st.pos[st.ball]));
      placeCheck();
      setTimeout(() => { if(edit && edit.stepIdx === -1) renderEdit(); }, 900);
    }
    save();
    drag = null;
    return;
  }
  if(draw){
    const pts = draw.pts;
    draw.el.remove();
    let total = 0;
    for(let i=1; i<pts.length; i++) total += dist(pts[i-1], pts[i]);
    if(pts.length < 2 || total < 20){
      setHint('Too short — draw the path again');
      draw = null;
      return;
    }
    const smooth = resample(chaikin(pts, 1), 12);
    const step = play.steps[edit.stepIdx];
    const type = edit.mode;
    const idx = edit.sel;
    // one movement per player per step
    const existing = step.actions.findIndex(a => a.type !== 'pass' && a.player === idx);
    if(existing >= 0) step.actions.splice(existing, 1);
    step.actions.push({type, player: idx, path: smooth});
    edit.mode = null; edit.sel = null;
    draw = null;
    save(); renderEdit();
  }
});
svg.addEventListener('pointercancel', () => { drag = null; if(draw){ draw.el.remove(); draw = null; } });

// clicking during preview returns to editor
svg.addEventListener('click', () => {
  if(edit && edit.previewing){ renderEdit(); }
});

/* ================= modal ================= */
const modal = $('modal'), sheet = $('sheet');
let modalOpener = null;
function openModal(html){
  if(!modal.classList.contains('on')) modalOpener = document.activeElement;
  sheet.innerHTML = html;
  modal.classList.add('on');
  const f = sheet.querySelector('input:not([type="file"]), textarea, button');
  if(f) f.focus();
}
function closeModal(){
  modal.classList.remove('on');
  sheet.innerHTML = '';
  if(modalOpener && modalOpener.focus) modalOpener.focus();
  modalOpener = null;
}
modal.addEventListener('click', e => { if(e.target === modal) closeModal(); });
function onDocKey(e){
  if(e.key === 'Escape' && modal.classList.contains('on')) closeModal();
}
document.addEventListener('keydown', onDocKey);

function askText(title, sub, val, cb){
  openModal(`<h2></h2>${sub?'<p></p>':''}<input id="mIn" maxlength="28">
    <div class="btns"><button id="mCancel">Cancel</button><button class="primary" id="mOk">Save</button></div>`);
  sheet.querySelector('h2').textContent = title;
  if(sub) sheet.querySelector('p').textContent = sub;
  const inp = $('mIn'); inp.value = val;
  inp.focus(); inp.select();
  $('mCancel').addEventListener('click', closeModal);
  const ok = () => { const v = inp.value; closeModal(); cb(v); };
  $('mOk').addEventListener('click', ok);
  inp.addEventListener('keydown', e => { if(e.key === 'Enter') ok(); });
}
function confirmModal(title, sub, cb, okLabel){
  openModal(`<h2></h2><p></p>
    <div class="btns"><button id="mCancel">Cancel</button><button class="primary" id="mOk" style="background:var(--danger)"></button></div>`);
  sheet.querySelector('h2').textContent = title;
  sheet.querySelector('p').textContent = sub;
  $('mOk').textContent = okLabel || 'Delete';
  $('mCancel').addEventListener('click', closeModal);
  $('mOk').addEventListener('click', () => { closeModal(); cb(); });
}
function applyBackupText(txt, btn, label){
  let d;
  try{
    d = JSON.parse(txt);
    if(!validStore(d)) throw 0;
  }catch(e){
    btn.textContent = 'Not a valid backup';
    setTimeout(() => { btn.textContent = label; }, 1800);
    return;
  }
  confirmModal('Replace your current plays with this backup?',
    'Everything on this device is swapped for the backup’s plays.', () => {
    try{ localStorage.setItem(LS_KEY + '.bak', JSON.stringify(store)); }catch(e){}
    store = d; ui.playId = null;
    if(edit){ edit.stepIdx = -1; edit.sel = null; edit.mode = null; }
    save();
    renderPlayRow(); if(edit) renderEdit(); else resetPlayback();
  }, 'Replace');
}
function backupModal(){
  const canDl = true;
  openModal(`<h2>Backup / restore</h2>
    <p>Every edit saves on this device the moment you make it. This is for keeping a copy or moving your plays to another device:
    ${canDl ? 'download a backup file here, then restore it on the other device.' : 'copy this text, then paste it on the other device and tap Load.'}</p>
    <div class="btns" style="justify-content:flex-start">
      ${canDl ? '<button id="mDl" class="primary">Download backup file</button>' : ''}
      <button id="mRestore">Restore from file…</button>
      <input type="file" id="mFile" accept=".json,application/json" style="display:none">
    </div>
    <textarea id="mTa" aria-label="Playbook backup text"></textarea>
    <div class="btns">
      <button id="mSamples" class="warn">Reset to sample plays</button>
      <button id="mCopy">Copy text</button>
      <button id="mLoad">Load pasted text</button>
      <button id="mClose">Close</button>
    </div>`);
  const ta = $('mTa');
  ta.value = JSON.stringify(store);
  $('mClose').addEventListener('click', closeModal);
  if(canDl){
    $('mDl').addEventListener('click', () => {
      const b = $('mDl');
      try{
        const blob = new Blob([JSON.stringify(store, null, 2)], {type:'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'checkin-playbook.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        b.textContent = 'Saved \u2713';
        setTimeout(() => { b.textContent = 'Download backup file'; }, 2200);
      }catch(e){
        b.textContent = 'Download failed \u2014 use Copy';
        setTimeout(() => { b.textContent = 'Download backup file'; }, 2200);
      }
    });
  }
  $('mRestore').addEventListener('click', () => $('mFile').click());
  $('mFile').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';   // let the same file be picked again after a failed restore
    if(!f) return;
    const r = new FileReader();
    r.onload = () => applyBackupText(String(r.result), $('mRestore'), 'Restore from file…');
    r.readAsText(f);
  });
  $('mCopy').addEventListener('click', () => {
    const b = $('mCopy');
    ta.select();
    const done = ok => {
      b.textContent = ok ? 'Copied ✓' : 'Copy failed — press and hold the text to copy';
      setTimeout(() => { b.textContent = 'Copy text'; }, 2000);
    };
    (navigator.clipboard && navigator.clipboard.writeText
      ? navigator.clipboard.writeText(ta.value)
      : Promise.reject())
      .then(() => done(true))
      .catch(() => {
        ta.select();
        let ok = false;
        try{ ok = document.execCommand('copy'); }catch(e){}
        done(ok);
      });
  });
  $('mLoad').addEventListener('click', () => applyBackupText(ta.value, $('mLoad'), 'Load pasted text'));
  $('mSamples').addEventListener('click', () => {
    confirmModal('Replace everything with the sample plays?', 'Your current plays will be lost.', () => {
      store = seedData(); ui.playId = null;
      save();
      renderPlayRow(); if(edit) renderEdit(); else resetPlayback();
    });
  });
}

function applyServerStore(next){
  if(!validStore(next)) return false;
  store = JSON.parse(JSON.stringify(next));
  ui.playId = null;
  if(edit){ edit.stepIdx = -1; edit.sel = null; edit.mode = null; }
  renderPlayRow();
  if(edit) renderEdit(); else resetPlayback();
  return true;
}

if(readOnly){
  editBtn.style.display = 'none';
}

/* ================= boot ================= */
mirrorBtn.setAttribute('aria-pressed', ui.mirror ? 'true' : 'false');
if(!store.sets.find(s => s.id === ui.setId)) ui.setId = 'spread';
try{
  renderSetSeg();
  renderPlayRow();
  resetPlayback();
}catch(e){
  // never let bad data leave a dead page with no way back
  store = seedData(); ui.playId = null;
  renderSetSeg(); renderPlayRow(); resetPlayback();
  setHint('Saved plays couldn’t be opened — samples loaded. Your old copy is kept.');
}

return {
  applyServerStore,
  getStore: () => JSON.parse(JSON.stringify(store)),
  destroy(){
    stopAnim();
    document.removeEventListener('keydown', onDocKey);
    root.innerHTML = '';
  }
};
}
