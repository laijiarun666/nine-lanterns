// Modal puzzles and panels: dial safe, abacus, steelyard, barrels,
// plus notebook, map, tiered hints, medals and the final choice.
import { PUZZLES, CLUE_TEXT, MEDALS, ROOMS } from './data.js';
import { S, say, give, solvePuzzle, saveGame, earnedMedals, solvedCount, finalScore, elapsedMs } from './state.js';
import { clickSound, unlockSound, failSound, pickupSound } from './audio.js';

export function openModal(kind, extra = {}) {
  S.modal = { kind, ...extra };
}
export function closeModal() { S.modal = null; }

function panel(c, helpers, title, subtitle) {
  const { rr, text } = helpers;
  c.fillStyle = 'rgba(4,5,10,.72)'; c.fillRect(0, 0, 1280, 720);
  const g = c.createLinearGradient(290, 90, 990, 630);
  g.addColorStop(0, '#2e2114'); g.addColorStop(1, '#1a120a');
  c.fillStyle = g; rr(c, 290, 90, 700, 540, 20); c.fill();
  c.strokeStyle = '#c9a24d'; c.lineWidth = 3; rr(c, 290, 90, 700, 540, 20); c.stroke();
  text(c, title, 640, 140, 34, '#ffe9b8', 'center', '700');
  if (subtitle) text(c, subtitle, 640, 182, 18, '#cbbd9c', 'center');
  c.fillStyle = '#4a3512'; rr(c, 918, 108, 48, 48, 12); c.fill();
  text(c, '✕', 942, 133, 24, '#ffe9b8', 'center', '700');
}

function button(c, hit, helpers, x, y, w, h, id, label, active = false, size = 20) {
  const { rr, text } = helpers;
  c.fillStyle = active ? '#7a5a1c' : '#3d2c14'; rr(c, x, y, w, h, 12); c.fill();
  c.strokeStyle = active ? '#ffd977' : 'rgba(201,162,77,.75)'; c.lineWidth = active ? 3 : 2;
  rr(c, x, y, w, h, 12); c.stroke();
  text(c, label, x + w / 2, y + h / 2 + 1, size, '#ffe9b8', 'center', '700');
  hit(x, y, w, h, id, label, 'modal');
}

function digitColumns(c, hit, helpers, values, prefix, labels) {
  const { rr, text } = helpers;
  values.forEach((v, i) => {
    const x = 450 + i * 150;
    text(c, labels[i], x + 55, 245, 17, '#cbbd9c', 'center');
    button(c, hit, helpers, x, 268, 110, 52, `${prefix}:up:${i}`, '▲', false, 24);
    c.fillStyle = '#120c06'; rr(c, x, 332, 110, 110, 14); c.fill();
    c.strokeStyle = '#c9a24d'; c.lineWidth = 2.5; rr(c, x, 332, 110, 110, 14); c.stroke();
    text(c, String(v), x + 55, 389, 64, '#ffd977', 'center', '700');
    button(c, hit, helpers, x, 454, 110, 52, `${prefix}:down:${i}`, '▼', false, 24);
  });
}

export function drawModal(c, hit, helpers) {
  const m = S.modal;
  if (!m) return;
  const { rr, text } = helpers;
  hit(918, 108, 48, 48, 'modal:close', 'Close', 'modal');

  if (m.kind === 'dial') {
    panel(c, helpers, '🔐 The Brass Dial Safe', 'Three numbers the house has been whispering. Turn each wheel, then try the handle.');
    // brass dial face behind the wheels
    c.fillStyle = '#241c12'; c.beginPath(); c.arc(640, 387, 168, 0, 7); c.fill();
    c.strokeStyle = '#d9b45b'; c.lineWidth = 5; c.beginPath(); c.arc(640, 387, 168, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(217,180,91,.55)'; c.lineWidth = 2;
    c.beginPath(); c.arc(640, 387, 150, 0, 7); c.stroke();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 - Math.PI / 2;
      const inner = i % 2 ? 140 : 132;
      c.beginPath();
      c.moveTo(640 + Math.cos(a) * inner, 387 + Math.sin(a) * inner);
      c.lineTo(640 + Math.cos(a) * 148, 387 + Math.sin(a) * 148);
      c.stroke();
      if (i % 2 === 0) text(c, String(i / 2), 640 + Math.cos(a) * 118, 387 + Math.sin(a) * 118,
        17, 'rgba(232,197,132,.85)', 'center', '700');
    }
    for (const [rx, ry] of [[352, 152], [352, 592], [928, 592]]) {
      const rg = c.createRadialGradient(rx - 3, ry - 3, 1, rx, ry, 11);
      rg.addColorStop(0, '#ffe9b0'); rg.addColorStop(1, '#6e5226');
      c.fillStyle = rg; c.beginPath(); c.arc(rx, ry, 10, 0, 7); c.fill();
    }
    digitColumns(c, hit, helpers, m.values, 'dial', ['first', 'second', 'third']);
    button(c, hit, helpers, 520, 540, 240, 58, 'dial:try', '⚙ Try the handle', true, 22);
  } else if (m.kind === 'abacus') {
    panel(c, helpers, '🧮 The Abacus Sum', 'Ledger: 2+1, 9−5, 3×2. Set each column, then pull the brass ring.');
    digitColumns(c, hit, helpers, m.values, 'abacus', ['hundreds', 'tens', 'ones']);
    button(c, hit, helpers, 500, 540, 280, 58, 'abacus:try', '🔔 Pull the brass ring', true, 22);
  } else if (m.kind === 'scale') {
    panel(c, helpers, '⚖ The Steelyard Balance', 'Weights 1 · 2 · 4 · 8 qian. Build each dose exactly, then ring the bell.');
    const doses = [['Bark 樹皮', 5], ['Root 草根', 3], ['Peel 陳皮', 7]];
    doses.forEach(([label, target], row) => {
      const y = 238 + row * 108;
      text(c, `${label} — ${target} qian`, 380, y + 28, 21, '#f2e4c4', 'left', '700');
      [1, 2, 4, 8].forEach((wgt, i) => {
        const on = m.picks[row].includes(wgt);
        button(c, hit, helpers, 600 + i * 86, y, 74, 56, `scale:${row}:${wgt}`, `${wgt}`, on, 24);
      });
      const sum = m.picks[row].reduce((a, b) => a + b, 0);
      text(c, `= ${sum}${sum === target ? ' ✓' : ''}`, 952, y + 29, 22,
        sum === target ? '#a8e08a' : '#cbbd9c', 'left', '700');
    });
    button(c, hit, helpers, 510, 556, 260, 56, 'scale:try', '🔔 Ring the counter bell', true, 21);
  } else if (m.kind === 'barrels') {
    panel(c, helpers, '🛢 The Counterweight', 'The iron gate weighs 90 jin. Hang barrels on the pan until it balances.');
    [10, 20, 30, 50].forEach((wgt, i) => {
      const x = 360 + i * 150;
      const on = m.picks.includes(wgt);
      c.fillStyle = on ? '#7a5a2c' : '#4a3620'; rr(c, x, 270, 124, 150, 18); c.fill();
      c.strokeStyle = on ? '#ffd977' : '#8a6a3a'; c.lineWidth = on ? 4 : 2.5;
      rr(c, x, 270, 124, 150, 18); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.45)';
      for (const yy of [305, 345, 385]) { c.beginPath(); c.moveTo(x + 4, yy); c.lineTo(x + 120, yy); c.stroke(); }
      text(c, `${wgt}`, x + 62, 330, 40, '#ffe9b8', 'center', '700');
      text(c, 'jin 斤', x + 62, 372, 18, '#e8dcc2', 'center');
      hit(x, 270, 124, 150, `barrel:${wgt}`, `${wgt} jin barrel`, 'modal');
    });
    const sum = m.picks.reduce((a, b) => a + b, 0);
    text(c, `on the pan: ${sum} / 90 jin`, 640, 472, 26, sum === 90 ? '#a8e08a' : '#f2e4c4', 'center', '700');
    button(c, hit, helpers, 510, 512, 260, 58, 'barrels:try', '⛓ Pull the chain', true, 22);
  } else if (m.kind === 'clues') {
    panel(c, helpers, '📓 Clue Notebook', 'Everything you have read, kept in grandfather\'s margins.');
    if (S.clues.length === 0) text(c, 'Blank pages. Read plaques, slips and scrolls in the rooms.', 640, 330, 20, '#cbbd9c', 'center');
    S.clues.slice(-9).forEach((id, i) => {
      text(c, `• ${CLUE_TEXT[id]}`, 345, 238 + i * 42, 16.5, '#f2e4c4', 'left');
    });
  } else if (m.kind === 'map') {
    panel(c, helpers, '🗺 The House at Night', 'Rooms you have reached. Click one to walk there.');
    ROOMS.forEach((room, i) => {
      const x = 345 + (i % 3) * 205, y = 225 + Math.floor(i / 3) * 128;
      const known = S.visited.includes(room.id);
      const here = S.room === room.id;
      c.fillStyle = here ? '#6b4d1c' : known ? '#3d2c14' : '#211a12'; rr(c, x, y, 188, 108, 14); c.fill();
      c.strokeStyle = here ? '#ffd977' : 'rgba(201,162,77,.6)'; c.lineWidth = here ? 3.5 : 2;
      rr(c, x, y, 188, 108, 14); c.stroke();
      text(c, known ? room.cn : '？', x + 94, y + 36, 34, known ? '#ffe2a8' : '#5a4f3c', 'center', '700');
      text(c, known ? room.name : 'unfound', x + 94, y + 76, 16.5, known ? '#f2e4c4' : '#5a4f3c', 'center');
      if (S.litLanterns.includes(room.id)) text(c, '🏮 lit', x + 94, y + 96, 13, '#ffd977', 'center');
      if (known) hit(x, y, 188, 108, `map:${room.id}`, room.name, 'modal');
    });
  } else if (m.kind === 'ledger') {
    panel(c, helpers, '📒 The House Ledger', 'Every room, every lock, one long night — grandfather kept books like this.');
    ROOMS.forEach((room, i) => {
      const x = 345 + (i % 3) * 205, y = 218 + Math.floor(i / 3) * 104;
      const roomPuzzles = PUZZLES.filter((p) => p.room === room.id);
      const done = roomPuzzles.filter((p) => S.solved[p.id]).length;
      const known = S.visited.includes(room.id);
      c.fillStyle = known ? '#3d2c14' : '#211a12'; rr(c, x, y, 188, 92, 12); c.fill();
      c.strokeStyle = 'rgba(201,162,77,.6)'; c.lineWidth = 2; rr(c, x, y, 188, 92, 12); c.stroke();
      text(c, known ? `${room.cn} ${room.name}` : '？ unfound', x + 94, y + 24, 15.5,
        known ? '#ffe2a8' : '#5a4f3c', 'center', '700');
      text(c, roomPuzzles.length ? `puzzles ${done}/${roomPuzzles.length}` : 'no locks here',
        x + 94, y + 50, 15, done === roomPuzzles.length && roomPuzzles.length ? '#a8e08a' : '#cbbd9c', 'center');
      text(c, S.litLanterns.includes(room.id) ? '🏮 lantern lit' : 'lantern dark',
        x + 94, y + 74, 13.5, S.litLanterns.includes(room.id) ? '#ffd977' : '#8a7c62', 'center');
    });
    const mins = Math.floor(elapsedMs() / 60000), secs = Math.floor(elapsedMs() / 1000) % 60;
    text(c, `puzzles ${solvedCount()}/20 · keepsakes ${S.keepsakes.length}/12 · clues ${S.clues.length} · hints ${S.hintsTaken} · time ${mins}:${String(secs).padStart(2, '0')} · score ${finalScore()}`,
      640, 572, 17.5, '#f2e4c4', 'center', '700');
  } else if (m.kind === 'hint') {
    const puzzle = PUZZLES.find((p) => p.id === m.puzzleId);
    panel(c, helpers, '💡 A Hint, at a Price', puzzle ? puzzle.title : 'No puzzle here');
    if (!puzzle) {
      text(c, 'This room holds no unsolved puzzle. The house is quiet here.', 640, 330, 20, '#cbbd9c', 'center');
    } else {
      const tier = S.hintTier[puzzle.id] || 0;
      text(c, 'Each tier costs 35 points. The third tier simply tells you.', 640, 222, 17, '#cbbd9c', 'center');
      for (let i = 0; i < 3; i++) {
        const y = 262 + i * 92;
        c.fillStyle = i < tier ? '#3d2c14' : '#211a12'; rr(c, 345, y, 590, 78, 12); c.fill();
        c.strokeStyle = 'rgba(201,162,77,.6)'; c.lineWidth = 2; rr(c, 345, y, 590, 78, 12); c.stroke();
        text(c, `${['Nudge', 'Method', 'Answer'][i]}${i < tier ? '' : ' — sealed'}`,
          370, y + 24, 16, '#ffd977', 'left', '700');
        if (i < tier) wrapText(c, puzzle.hints[i], 370, y + 52, 545, 17, '#f2e4c4');
      }
      if (tier < 3) button(c, hit, helpers, 490, 552, 300, 54, 'hint:reveal',
        `Reveal tier ${tier + 1} (−35 pts)`, true, 20);
    }
  } else if (m.kind === 'medals') {
    panel(c, helpers, '🏅 Medals of the House', 'Twelve small honours for one long night.');
    const earned = earnedMedals();
    MEDALS.forEach((medal, i) => {
      const x = 345 + (i % 2) * 305, y = 206 + Math.floor(i / 2) * 66;
      const got = earned[medal.id];
      c.fillStyle = got ? '#4a3a14' : '#211a12'; rr(c, x, y, 290, 58, 12); c.fill();
      c.strokeStyle = got ? '#ffd977' : 'rgba(201,162,77,.45)'; c.lineWidth = 2; rr(c, x, y, 290, 58, 12); c.stroke();
      text(c, got ? '🏅' : '○', x + 34, y + 30, 26, '#ffd977', 'center');
      text(c, medal.name, x + 66, y + 20, 17.5, got ? '#ffe9b8' : '#8a7c62', 'left', '700');
      text(c, medal.how, x + 66, y + 42, 13.5, '#cbbd9c', 'left');
    });
  } else if (m.kind === 'choice') {
    panel(c, helpers, '🚪 The Gate Stands Open', 'Rain on one side, nine rooms of lamplight on the other. Choose.');
    const opts = [['gate', '🌧 Slip out into the rain now']];
    if (S.inv.includes('heirloom')) opts.push(['crane', '鶴 Leave with the clockwork crane']);
    if (S.litLanterns.length >= 9) opts.push(['nine', '🏮 Walk out under nine burning lanterns']);
    else opts.push(['stay', `🏮 Stay — light the lanterns first (${S.litLanterns.length}/9)`]);
    opts.forEach(([id, label], i) => {
      button(c, hit, helpers, 400, 270 + i * 96, 480, 72, `choice:${id}`, label, i === opts.length - 1, 21);
    });
  }
}

function wrapText(c, str, x, y, maxWidth, size, color) {
  c.font = `600 ${size}px Georgia,serif`;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (c.measureText(`${line} ${word}`).width > maxWidth && line) {
      c.fillStyle = color; c.textAlign = 'left'; c.fillText(line, x, yy);
      line = word; yy += size + 5;
    } else line = line ? `${line} ${word}` : word;
  }
  c.fillStyle = color; c.textAlign = 'left'; c.fillText(line, x, yy);
}

// Returns true when the click was consumed by the modal.
export function handleModal(id, goToRoom, finishGame) {
  const m = S.modal;
  if (!m) return false;
  if (id === 'modal:close') { closeModal(); clickSound(); return true; }
  const parts = id.split(':');

  if (parts[0] === 'dial' || parts[0] === 'abacus') {
    if (parts[1] === 'up' || parts[1] === 'down') {
      const i = Number(parts[2]);
      m.values[i] = (m.values[i] + (parts[1] === 'up' ? 1 : 9)) % 10;
      clickSound(); return true;
    }
    if (parts[1] === 'try' && parts[0] === 'dial') {
      if (m.values.join('') === '934') {
        solvePuzzle('safe'); give('seal'); give('herbkey'); closeModal(); unlockSound();
        say('The safe sighs open: a jade seal and the herb cabinet key. 印');
      } else { failSound(); say('The dial spins free. Wrong numbers — the house keeps its secret.'); }
      saveGame(); return true;
    }
    if (parts[1] === 'try' && parts[0] === 'abacus') {
      if (m.values.join('') === '346') {
        solvePuzzle('abacus'); give('wick'); closeModal(); unlockSound();
        say('Beads settle at 3-4-6. A desk drawer clicks open: a twisted cotton wick.');
      } else { failSound(); say('The beads rattle and reset. Check the ledger sums.'); }
      saveGame(); return true;
    }
  }
  if (parts[0] === 'scale') {
    if (parts[1] === 'try') {
      const targets = [5, 3, 7];
      const ok = m.picks.every((p, i) => p.reduce((a, b) => a + b, 0) === targets[i]);
      if (ok) {
        solvePuzzle('scale'); give('needle'); closeModal(); unlockSound();
        say('Bark, root, peel — balanced to the qian. The drawer under the counter holds a silver needle.');
      } else { failSound(); say('The beam tips and sulks. One dose is off weight.'); }
      saveGame(); return true;
    }
    const row = Number(parts[1]), wgt = Number(parts[2]);
    m.picks[row] = m.picks[row].includes(wgt)
      ? m.picks[row].filter((w) => w !== wgt) : [...m.picks[row], wgt];
    clickSound(); return true;
  }
  if (parts[0] === 'barrel') {
    const wgt = Number(parts[1]);
    m.picks = m.picks.includes(wgt) ? m.picks.filter((w) => w !== wgt) : [...m.picks, wgt];
    S.flags.barrelLoad = [...m.picks];
    clickSound(); return true;
  }
  if (parts[0] === 'barrels' && parts[1] === 'try') {
    const sum = m.picks.reduce((a, b) => a + b, 0);
    if (sum === 90) {
      solvePuzzle('pulley'); closeModal(); unlockSound();
      say('Chains groan, pans level — the iron gate rises. Something glints behind it.');
    } else { failSound(); say(sum < 90 ? 'The gate barely stirs. More weight.' : 'The pan crashes down. Too heavy.'); }
    saveGame(); return true;
  }
  if (parts[0] === 'map') { closeModal(); goToRoom(parts[1]); return true; }
  if (id === 'hint:reveal') {
    const puzzle = PUZZLES.find((p) => p.id === m.puzzleId);
    if (puzzle) {
      S.hintTier[puzzle.id] = Math.min(3, (S.hintTier[puzzle.id] || 0) + 1);
      S.hintsTaken += 1; pickupSound(); saveGame();
    }
    return true;
  }
  if (parts[0] === 'choice') {
    if (parts[1] === 'stay') { closeModal(); say('Not yet. The lanterns first.'); return true; }
    closeModal(); finishGame(parts[1]); return true;
  }
  return true; // clicks inside a modal never fall through to the room
}

export function currentRoomPuzzle() {
  return PUZZLES.find((p) => p.room === S.room && !S.solved[p.id]) || null;
}
