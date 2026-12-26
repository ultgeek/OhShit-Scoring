"use strict";
/* ================= Oh Shit! (aka Fuck Ray!) Score Keeper =================
   Round generation (chosen at setup):
     - "ladder"   : 1 .. N .. 1   (N = max cards, normal ladder)
     - "countdown": N .. 1        (N = starting cards, decrements each round)
   Score per round = tricks taken, +10 bonus if tricks == bid.
   Tricks to claim = cards dealt to a single player − total tricks taken entered.
   State persisted in localStorage.
============================================================================= */
const KEY = "ohshitScoring.v2";

let state = load();

function defaultState(){
  return {
    phase:"setup", players:[], round:0,
    style:"ladder", maxCards:10, dealer:0,
    bids:{}, tricks:{}, recorded:[]
  };
}
function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw) return defaultState();
    const s = Object.assign(defaultState(), JSON.parse(raw));
    return s;
  }catch(e){ return defaultState(); }
}
function save(){ localStorage.setItem(KEY, JSON.stringify(state)); }
function resetGame(keepNames){
  const names = keepNames ? state.players.slice() : [];
  const fresh = defaultState();
  fresh.players = names;
  state = fresh; save(); render();
}

/* ---------- round generation ---------- */
function totalRounds(){
  if(state.style === "countdown") return state.maxCards;
  return 2 * state.maxCards - 1; // ladder: 1..N..1
}
function cardsFor(r){
  if(state.style === "countdown") return state.maxCards - r;
  return r + 1 <= state.maxCards ? r + 1 : 2 * state.maxCards - 1 - r;
}
function maxCardsAllowed(){
  return Math.floor(52 / state.players.length);
}

/* ---------- scoring ---------- */
function roundScore(bid, tricks){
  if(bid == null || tricks == null) return null;
  return tricks + (tricks === bid ? 10 : 0);
}
function playerTotals(){
  return state.players.map((_, p) => {
    let t = 0;
    for(const r of state.recorded){
      const s = roundScore(state.bids[r] ? state.bids[r][p] : null,
                            state.tricks[r] ? state.tricks[r][p] : null);
      if(s != null) t += s;
    }
    return t;
  });
}
function initials(name){
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if(!parts.length) return "?";
  if(parts.length === 1) return parts[0].slice(0,2).toUpperCase();
  return (parts[0][0] + parts[parts.length-1][0]).toUpperCase();
}
function esc(s){ return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ---------- render ---------- */
const app = document.getElementById("app");
function render(){
  if(state.phase === "setup") renderSetup();
  else if(state.phase === "final") renderFinal();
  else renderGame();
}

/* ----- setup ----- */
function renderSetup(){
  const n = state.players.length;
  const maxAllowed = maxCardsAllowed();
  const style = state.style;
  let html = `
    <h1>Oh Shit<span class="bang">!</span> <span class="aka">(aka <span class="fuck">FUCK</span> Ray!)</span></h1>
    <p class="sub">Score keeper &middot; 10-point exact-bid bonus</p>
    <div class="card">
      <label class="lbl">How many players? (3&ndash;10)</label>
      <div class="chips">
        ${[3,4,5,6,7,8,9,10].map(c => `<button class="chip ${n===c?'on':''}" data-count="${c}">${c}</button>`).join("")}
      </div>
    </div>
    <div class="card" style="margin-top:10px">
      <label class="lbl">Round style</label>
      <label class="radio-row">
        <input type="radio" name="style" value="ladder" ${style==="ladder"?"checked":""}>
        <div>
          <div class="rlabel">Ladder</div>
          <div class="rdesc">1 up to the max, then back down to 1</div>
        </div>
      </label>
      <label class="radio-row">
        <input type="radio" name="style" value="countdown" ${style==="countdown"?"checked":""}>
        <div>
          <div class="rlabel">Countdown</div>
          <div class="rdesc">Start at the max, decrement to 1</div>
        </div>
      </label>
    </div>
    <div class="card" style="margin-top:10px">
      <label class="lbl">${style==="countdown" ? "Starting cards per player" : "Max cards per round"}</label>
      <div class="stepper">
        <button type="button" id="minusBtn" aria-label="Decrement">&minus;</button>
        <input type="number" id="maxCardsInput" min="1" max="${maxAllowed}" step="1"
               value="${state.maxCards}" inputmode="numeric">
        <button type="button" id="plusBtn" aria-label="Increment">+</button>
      </div>
      <div class="err" id="maxCardsErr" style="display:none"></div>
    </div>
    <div class="names">`;
  state.players.forEach((name, i) => {
    html += `
      <div class="card">
        <div class="avatar">${initials(name) || i+1}</div>
        <input type="text" inputmode="text" data-name="${i}" value="${esc(name)}"
               placeholder="Player ${i+1}" autocomplete="off">
        <label class="dealer-pick" title="Starting dealer">
          <input type="radio" name="dealer" value="${i}" ${state.dealer===i?"checked":""}
                 aria-label="Starting dealer">
          <span>Dealer</span>
        </label>
      </div>`;
  });
  html += `
    </div>
    <div style="margin-top:16px">
      <button class="btn" id="startBtn" ${n < 3 ? "disabled" : ""}>Start game</button>
    </div>`;
  app.innerHTML = html;

  app.querySelectorAll(".chip").forEach(ch => ch.addEventListener("click", () => {
    const c = +ch.dataset.count;
    setPlayerCount(c);
    renderSetup();
  }));
  app.querySelectorAll("input[name=style]").forEach(rd => rd.addEventListener("change", () => {
    state.style = rd.value;
    save();
    renderSetup();
  }));
  app.querySelectorAll("input[data-name]").forEach(inp => inp.addEventListener("input", () => {
    state.players[+inp.dataset.name] = inp.value;
    save();
  }));
  app.querySelectorAll("input[name=dealer]").forEach(rd => rd.addEventListener("change", () => {
    state.dealer = +rd.value;
    save();
  }));

  const maxInput = document.getElementById("maxCardsInput");
  const maxErr = document.getElementById("maxCardsErr");
  const validateMax = () => {
    const v = +maxInput.value;
    const allowed = maxCardsAllowed();
    let msg = "";
    if(maxInput.value === "" || !Number.isInteger(v) || v < 1) msg = "Enter a number (1 or higher)";
    else if(v > allowed) msg = `Max is ${allowed} — that's 52 &divide; ${state.players.length} players, rounded down`;
    maxInput.classList.toggle("invalid", !!msg);
    maxErr.style.display = msg ? "block" : "none";
    maxErr.textContent = msg;
    return !msg;
  };
  maxInput.addEventListener("input", () => {
    state.maxCards = maxInput.value === "" ? null : +maxInput.value;
    save();
    validateMax();
  });
  document.getElementById("minusBtn").addEventListener("click", () => {
    const v = Math.max(1, (+maxInput.value || state.maxCards || 1) - 1);
    maxInput.value = v; state.maxCards = v; save(); validateMax();
  });
  document.getElementById("plusBtn").addEventListener("click", () => {
    const allowed = maxCardsAllowed();
    const v = Math.min(allowed, (+maxInput.value || state.maxCards || 1) + 1);
    maxInput.value = v; state.maxCards = v; save(); validateMax();
  });
  validateMax();

  document.getElementById("startBtn").addEventListener("click", () => {
    state.players = state.players.map((nm, i) => nm.trim() || `Player ${i+1}`);
    state.phase = "game"; state.round = 0;
    state.bids = {}; state.tricks = {}; state.recorded = [];
    save(); render();
  });
}
function setPlayerCount(c){
  const arr = state.players.slice(0, c);
  while(arr.length < c) arr.push(`Player ${arr.length + 1}`);
  state.players = arr; save();
  if(state.dealer >= c) state.dealer = 0; // clamp if dealer was removed
}

/* ----- game ----- */
function renderGame(){
  const r = state.round;
  const cards = cardsFor(r);
  const totals = playerTotals();
  const totalR = totalRounds();
  // dealer rotates one seat down the list each round, wrapping to the first player
  const dealerIdx = (state.dealer + r) % state.players.length;
  let html = `
    <div class="topbar">
      <div class="roundbox">
        <h1>Round ${r+1} <span style="color:var(--muted);font-weight:400">/ ${totalR}</span></h1>
        <p class="sub">${cards} card${cards>1?"s":""} dealt per player</p>
      </div>
      <button class="reset-btn" id="resetBtn" title="New game">&#8634; New game</button>
    </div>`;

  // default bid entries to 0; tricks entries stay blank until entered
  if(!state.bids[r]) state.bids[r] = [];
  if(!state.tricks[r]) state.tricks[r] = [];
  state.players.forEach((_, p) => {
    if(state.bids[r][p] == null) state.bids[r][p] = 0;
  });

  let tricksSum = 0;
  state.players.forEach((_, p) => {
    const t = state.tricks[r][p];
    if(t != null) tricksSum += t;
  });
  const claim = cards - tricksSum;

  let bidSum = 0;
  state.players.forEach((_, p) => {
    const b = state.bids[r][p];
    if(b != null) bidSum += b;
  });

  html += `
    <div class="claimbox">
      <span>Tricks to claim</span>
      <b id="claimVal">${claim}</b>
      <span>Total bid</span>
      <b id="bidSumVal">${bidSum}</b>
    </div>`;

  state.players.forEach((name, p) => {
    const bid = state.bids[r][p];
    const tricks = state.tricks[r] && state.tricks[r][p] != null ? state.tricks[r][p] : null; // null → blank field
    const rs = roundScore(bid, tricks);
    html += `
      <div class="prow">
        <div class="card">
          <div class="head">
            <div class="avatar">${initials(name)}</div>
            <div class="pname">${esc(name)}${p === dealerIdx ? `<span class="dealer-tag">Dealer</span>` : ""}</div>
            <div class="ptotal">Total <b>${totals[p]}</b></div>
          </div>
          <div style="height:10px"></div>
          <div class="io">
            <div class="field">
              <span>Bid</span>
              <div class="fieldrow">
                <button type="button" class="stepbtn" data-step="bid" data-p="${p}" data-delta="-1" aria-label="Decrease bid">&minus;</button>
                <input type="number" min="0" max="${cards}" step="1"
                       data-bid="${p}" value="${bid}">
                <button type="button" class="stepbtn" data-step="bid" data-p="${p}" data-delta="1" aria-label="Increase bid">+</button>
              </div>
            </div>
            <div class="field">
              <span>Tricks taken</span>
              <div class="fieldrow">
                <button type="button" class="stepbtn" data-step="trick" data-p="${p}" data-delta="-1" aria-label="Decrease tricks taken">&minus;</button>
                <input type="number" min="0" max="${cards}" step="1" inputmode="numeric"
                       data-trick="${p}" value="${tricks == null ? "" : tricks}">
                <button type="button" class="stepbtn" data-step="trick" data-p="${p}" data-delta="1" aria-label="Increase tricks taken">+</button>
              </div>
            </div>
            <div class="ptsbadge ${rs !== null && tricks === bid ? "hit" : ""}" data-preview="${p}">
              ${rs === null ? "&mdash;" : `+${rs}`}
            </div>
          </div>
          <div class="err" data-err="${p}" style="display:none"></div>
        </div>
      </div>`;
  });

  html += `
    <details>
      <summary>Score history (${state.recorded.length} round${state.recorded.length===1?"":"s"} recorded)</summary>
      <div class="tablewrap">${historyTable()}</div>
    </details>`;

  html += `
    <div class="sticky">
      <div class="inner">
        ${state.round > 0 ? `<button class="btn secondary" id="backBtn">&#9664; Back</button>` : ""}
        <button class="btn" id="recordBtn">Record round ${r+1}</button>
      </div>
    </div>`;

  app.innerHTML = html;

  // wire bid/trick inputs (live update, no re-render)
  state.players.forEach((_, p) => {
    const bidIn = app.querySelector(`input[data-bid="${p}"]`);
    const trickIn = app.querySelector(`input[data-trick="${p}"]`);
    const update = () => {
      // no upper clamping here: values above `cards` are stored as typed so
      // validateRound() can flag them and block "Record round"
      const b = bidIn.value === "" ? null : Math.max(0, +bidIn.value);
      const t = trickIn.value === "" ? null : Math.max(0, +trickIn.value);
      if(!state.bids[r]) state.bids[r] = [];
      if(!state.tricks[r]) state.tricks[r] = [];
      state.bids[r][p] = b;
      state.tricks[r][p] = t;
      save();
      const rs = roundScore(b, t);
      const badge = app.querySelector(`[data-preview="${p}"]`);
      badge.textContent = rs === null ? "—" : `+${rs}`;
      badge.classList.toggle("hit", t !== null && t === b);
      // refresh tricks-to-claim counter
      let sum = 0;
      state.players.forEach((_, q) => {
        const tt = state.tricks[r] ? state.tricks[r][q] : null;
        if(tt != null) sum += tt;
      });
      // once entered tricks total hits the round's max, fill empty fields with 0
      if(sum >= cards){
        let filled = false;
        state.players.forEach((_, q) => {
          if(state.tricks[r][q] == null){
            state.tricks[r][q] = 0;
            const ti = app.querySelector(`input[data-trick="${q}"]`);
            if(ti) ti.value = "0";
            // refresh this player's round-score badge for the new 0
            const rs = roundScore(state.bids[r][q], 0);
            const badge = app.querySelector(`[data-preview="${q}"]`);
            if(badge){
              badge.textContent = rs === null ? "—" : `+${rs}`;
              badge.classList.toggle("hit", state.bids[r][q] === 0);
            }
            filled = true;
          }
        });
        if(filled) save();
      }
      document.getElementById("claimVal").textContent = cards - sum;
      // refresh total bid counter
      let bsum = 0;
      state.players.forEach((_, q) => {
        const bb = state.bids[r] ? state.bids[r][q] : null;
        if(bb != null) bsum += bb;
      });
      const bsv = document.getElementById("bidSumVal");
      if(bsv) bsv.textContent = bsum;
    };
    bidIn.addEventListener("input", () => { update(); validateRound(); });
    trickIn.addEventListener("input", () => { update(); validateRound(); });
    // ± stepper buttons (touch-friendly): decrement / increment the field value
    app.querySelectorAll(`.stepbtn[data-p="${p}"]`).forEach(btn => {
      btn.addEventListener("click", () => {
        const inp = btn.dataset.step === "bid" ? bidIn : trickIn;
        const cur = inp.value === "" ? 0 : +inp.value;
        inp.value = Math.max(0, Math.min(cards, cur + +btn.dataset.delta));
        update(); validateRound();
      });
    });
  });
  validateRound();

  const backBtn = document.getElementById("backBtn");
  if(backBtn) backBtn.addEventListener("click", () => {
    const last = state.recorded.pop();
    state.round = last;
    save(); render();
  });
  document.getElementById("resetBtn").addEventListener("click", () => {
    if(confirm("Start a new game? Player names are kept.")) resetGame(true);
  });
  document.getElementById("recordBtn").addEventListener("click", () => recordRound());
}

function validateRound(){
  const r = state.round;
  const cards = cardsFor(r);
  let ok = true;
  let tricksSum = 0;
  state.players.forEach((_, p) => {
    const bid = state.bids[r] ? state.bids[r][p] : null;
    const tricks = state.tricks[r] ? state.tricks[r][p] : null;
    if(tricks != null) tricksSum += tricks;
    const bidIn = app.querySelector(`input[data-bid="${p}"]`);
    const trickIn = app.querySelector(`input[data-trick="${p}"]`);
    const err = app.querySelector(`[data-err="${p}"]`);
    let msg = "";
    let badBid = false, badTrick = false;
    if(bid == null || bid < 0 || bid > cards){
      badBid = true;
      msg = (bid == null || bid < 0)
        ? "Enter a bid (0–" + cards + ")"
        : `Bid ${bid} exceeds ${cards} card${cards>1?"s":""} dealt`;
    } else if(tricks == null || tricks < 0 || tricks > cards){
      badTrick = true;
      msg = (tricks == null || tricks < 0)
        ? "Enter tricks taken (0–" + cards + ")"
        : `Tricks taken ${tricks} exceeds ${cards} card${cards>1?"s":""} dealt`;
    }
    bidIn.classList.toggle("invalid", badBid);
    trickIn.classList.toggle("invalid", badTrick);
    err.style.display = msg ? "block" : "none";
    err.textContent = msg;
    ok = ok && !msg;
  });
  // total tricks checks: sum of all tricks taken must not exceed
  //   1) cards dealt to a single player, and
  //   2) total cards dealt (cards × players)
  const totalDealt = cards * state.players.length;
  let overMsg = "";
  if(tricksSum > totalDealt){
    overMsg = `Total tricks taken (${tricksSum}) exceeds the tricks available (${totalDealt})`;
  } else if(tricksSum > cards){
    overMsg = `Total tricks taken (${tricksSum}) exceeds the tricks available (${cards})`;
  }
  if(overMsg){
    const claimEl = document.getElementById("claimVal");
    if(claimEl) claimEl.textContent = "0";
    ok = false;
    // add a banner error near the claim box
    let banner = document.getElementById("tricksBanner");
    if(!banner){
      banner = document.createElement("div");
      banner.id = "tricksBanner";
      banner.className = "err";
      banner.style.margin = "0 2px 10px";
      document.querySelector(".claimbox").insertAdjacentElement("afterend", banner);
    }
    banner.textContent = overMsg;
    banner.style.display = "block";
  } else {
    const banner = document.getElementById("tricksBanner");
    if(banner) banner.style.display = "none";
  }
  const btn = document.getElementById("recordBtn");
  if(btn) btn.disabled = !ok;
  return ok;
}

function recordRound(){
  const r = state.round;
  const cards = cardsFor(r);
  // final sanity check
  for(let p = 0; p < state.players.length; p++){
    const b = state.bids[r][p], t = state.tricks[r][p];
    if(b == null || t == null || b < 0 || b > cards || t < 0 || t > cards){
      validateRound(); return;
    }
  }
  if(!state.recorded.includes(r)) state.recorded.push(r);
  state.recorded.sort((a,b)=>a-b);
  save();
  const rows = state.players.map((name, p) => {
    const s = roundScore(state.bids[r][p], state.tricks[r][p]);
    const exact = state.bids[r][p] === state.tricks[r][p];
    return { name, bid: state.bids[r][p], tricks: state.tricks[r][p], s, exact };
  });
  let html = `
    <div class="overlay" id="overlay">
      <div class="sheet">
        <h2>Round ${r+1} recorded &middot; ${cards} card${cards>1?"s":""}</h2>
        <p class="sub">Here's what each player scored:</p>
        ${rows.map(x => `
          <div class="srow">
            <span>${esc(x.name)}${x.exact ? `<span class="exacttag">EXACT BID +10</span>` : ""}</span>
            <b>+${x.s}</b>
          </div>`).join("")}
        <div style="height:12px"></div>
        <button class="btn" id="nextBtn">${r+1 === totalRounds() ? "See final scores" : "Next round"}</button>
      </div>
    </div>`;
  app.insertAdjacentHTML("beforeend", html);
  document.getElementById("nextBtn").addEventListener("click", () => {
    if(r + 1 === totalRounds()){ state.phase = "final"; }
    else {
      state.round = r + 1;
    }
    save(); render();
  });
}

function historyTable(){
  const rec = state.recorded;
  const totals = playerTotals();
  // players across the top, one row per recorded round, total row at the bottom
  let html = `<table><tr><th>Round</th>`;
  state.players.forEach((name, p) => {
    html += `<th>${esc(name)}</th>`;
  });
  html += `</tr>`;
  rec.forEach(r => {
    html += `<tr><td>R${r+1} <span style="font-weight:400">(${cardsFor(r)})</span></td>`;
    state.players.forEach((_, p) => {
      const b = state.bids[r][p], t = state.tricks[r][p];
      const s = roundScore(b, t);
      const exact = b === t;
      html += `<td class="${exact ? "exactcell" : ""}">${s == null ? "&mdash;" : s}${exact ? "*" : ""}</td>`;
    });
    html += `</tr>`;
  });
  html += `<tr><td class="total" style="text-align:left"><b>Total</b></td>`;
  totals.forEach(t => { html += `<td class="total"><b>${t}</b></td>`; });
  html += `</tr></table>`;
  return html;
}

/* ----- final ----- */
function renderFinal(){
  const totals = playerTotals();
  const ranked = totals.map((t, p) => ({ t, name: state.players[p] }))
                       .sort((a,b) => b.t - a.t);
  const top = ranked[0].t;
  const winners = ranked.filter(x => x.t === top);
  let html = `
    <h1>Final scores</h1>
    <p class="sub">${totalRounds()} rounds played${winners.length > 1 ? " &middot; tie for the win!" : ""}</p>`;
  ranked.forEach((x, i) => {
    const isWinner = x.t === top;
    html += `
      <div class="finalrow ${isWinner ? "winner" : ""}">
        <div class="rank">${isWinner ? "&#127942;" : i+1 + "."}</div>
        <div class="card">
          <span>${esc(x.name)}${isWinner ? ` ${winners.length>1 ? "&#127881;" : ""}` : ""}</span>
          <span class="ftotal">${x.t}</span>
        </div>
      </div>`;
  });
  html += `
    <div style="margin-top:16px;display:flex;gap:10px">
      <button class="btn" id="newGameBtn">New game</button>
    </div>
    <details>
      <summary>Full score history</summary>
      <div class="tablewrap">${historyTable()}</div>
    </details>`;
  app.innerHTML = html;
  document.getElementById("newGameBtn").addEventListener("click", () => resetGame(true));
}

render();

/* PWA service worker */
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}