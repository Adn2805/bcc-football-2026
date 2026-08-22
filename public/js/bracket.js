/**
 * bracket.js
 * UCL-Style Knockout Bracket Renderer for AFC Football League
 * Supports: Mobile (vertical stacked) + Desktop (horizontal with connectors)
 */

/**
 * Get knockout matches grouped by round
 */
export function getKnockoutMatches(allMatches) {
  return {
    qf: allMatches.filter(m => m.stage === "QF").sort((a,b) => (a.matchLabel||"").localeCompare(b.matchLabel||"")),
    sf: allMatches.filter(m => m.stage === "SF").sort((a,b) => (a.matchLabel||"").localeCompare(b.matchLabel||"")),
    final: allMatches.filter(m => m.stage === "Final")
  };
}

/**
 * Determine winner of a match
 */
function getWinner(match) {
  if (!match || match.status !== "completed") return null;
  if (match.teamA_goals > match.teamB_goals) return match.teamA_name;
  if (match.teamB_goals > match.teamA_goals) return match.teamB_name;
  return null; // draw (shouldn't happen in knockout)
}

/**
 * Render a single bracket match card (used in both mobile + desktop)
 */
function renderBracketMatchCard(match, opts = {}) {
  if (!match) {
    return `
      <div class="bracket-match-card">
        <div class="bracket-team-row">
          <span class="bt-name tbd">TBD</span>
          <span class="bt-score" style="color:var(--text-muted);">—</span>
        </div>
        <div class="bracket-team-row">
          <span class="bt-name tbd">TBD</span>
          <span class="bt-score" style="color:var(--text-muted);">—</span>
        </div>
      </div>
    `;
  }

  const winner = getWinner(match);
  const showScore = match.status !== "upcoming";
  const isLive = match.status === "live";

  const teamAWon = winner === match.teamA_name;
  const teamBWon = winner === match.teamB_name;

  const liveBar = isLive ? `style="border-color:#ef4444; box-shadow:0 0 20px rgba(239,68,68,0.3);"` : "";
  const matchLink = `match.html?id=${match.id}`;

  return `
    <a href="${matchLink}" class="bracket-match-card ${isLive ? 'live' : ''}" ${liveBar} style="text-decoration:none; display:block;">
      ${isLive ? '<div style="height:3px;background:linear-gradient(90deg,#ef4444,#f97316,#ef4444);background-size:200%;animation:live-bar 2s infinite;"></div>' : ''}
      <div style="padding:6px 12px 4px; display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid rgba(30,58,95,0.5);">
        <span style="font-size:0.65rem; color:var(--text-muted); font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">${match.matchLabel || ""}</span>
        <span class="badge ${isLive ? 'badge-live' : match.status === 'completed' ? 'badge-completed' : 'badge-upcoming'}" style="font-size:0.6rem; padding:2px 8px;">${isLive ? 'LIVE' : match.status === 'completed' ? 'FT' : 'TBD'}</span>
      </div>
      <div class="bracket-team-row ${teamAWon ? 'winner' : ''}">
        <span class="bt-name ${!match.teamA_name || match.teamA_name.includes('Winner of') || match.teamA_name.includes('TBD') ? 'tbd' : ''}">${match.teamA_name || "TBD"}</span>
        <span class="bt-score ${teamAWon ? 'winner-score' : ''}">${showScore ? (match.teamA_goals ?? 0) : "—"}</span>
      </div>
      <div class="bracket-team-row ${teamBWon ? 'winner' : ''}">
        <span class="bt-name ${!match.teamB_name || match.teamB_name.includes('Winner of') || match.teamB_name.includes('TBD') ? 'tbd' : ''}">${match.teamB_name || "TBD"}</span>
        <span class="bt-score ${teamBWon ? 'winner-score' : ''}">${showScore ? (match.teamB_goals ?? 0) : "—"}</span>
      </div>
    </a>
  `;
}

/**
 * Render champion box
 */
function renderChampionBox(finalMatch) {
  const champion = getWinner(finalMatch);

  if (champion) {
    return `
      <div class="champion-box" style="animation:fadeIn 0.5s ease;">
        <div class="champion-trophy-icon">🏆</div>
        <div class="champion-box-label">Champion 2026</div>
        <div class="champion-box-name">${champion}</div>
      </div>
    `;
  }
  return `
    <div class="champion-box unknown">
      <div class="champion-trophy-icon" style="font-size:2rem; opacity:0.4;">🏆</div>
      <div class="champion-box-label">Grand Final</div>
      <div class="champion-box-name">Winner</div>
    </div>
  `;
}

/**
 * SVG connector line for desktop bracket
 * Connects right side of two cards to left side of one card in next round
 */
function svgConnector(matchCount) {
  // matchCount = how many matches are on the left side feeding into one match
  if (matchCount === 1) {
    return `
      <div class="bracket-connector">
        <svg height="80" viewBox="0 0 50 80">
          <line x1="0" y1="40" x2="50" y2="40" stroke="rgba(0, 94, 255,0.4)" stroke-width="2"/>
        </svg>
      </div>
    `;
  }
  // 2 matches → 1
  return `
    <div class="bracket-connector">
      <svg height="160" viewBox="0 0 50 160">
        <!-- Top line from QF1 -->
        <line x1="0" y1="40" x2="25" y2="40" stroke="rgba(0, 94, 255,0.4)" stroke-width="2"/>
        <!-- Vertical right connector -->
        <line x1="25" y1="40" x2="25" y2="120" stroke="rgba(0, 94, 255,0.4)" stroke-width="2"/>
        <!-- Bottom line from QF2 -->
        <line x1="0" y1="120" x2="25" y2="120" stroke="rgba(0, 94, 255,0.4)" stroke-width="2"/>
        <!-- Mid point to next round -->
        <line x1="25" y1="80" x2="50" y2="80" stroke="rgba(0, 94, 255,0.4)" stroke-width="2"/>
        <!-- Mid dot -->
        <circle cx="25" cy="80" r="3" fill="rgba(0, 94, 255,0.6)"/>
      </svg>
    </div>
  `;
}

/**
 * MAIN RENDER — Desktop horizontal bracket
 */
function renderDesktopBracket(knockout, containerId) {
  const { qf, sf, final } = knockout;

  const qf1 = qf[0] || null;
  const qf2 = qf[1] || null;
  const qf3 = qf[2] || null;
  const qf4 = qf[3] || null;
  const sf1 = sf[0] || null;
  const sf2 = sf[1] || null;
  const fin = final[0] || null;

  const el = document.getElementById(containerId);
  if (!el) return;

  el.innerHTML = `
    <div class="bracket-desktop" style="height:420px; align-items: stretch; padding: 10px 0;">

      <!-- QUARTER FINALS -->
      <div class="bracket-round" style="height:420px; justify-content: space-between;">
        <div class="bracket-round-header">⚡ Quarter Finals</div>
        <div class="bracket-round-matches" style="height:380px; display:flex; flex-direction:column; justify-content:space-between; gap:0;">
          <div style="height:180px; display:flex; flex-direction:column; justify-content:space-between;">
            ${renderBracketMatchCard(qf1)}
            ${renderBracketMatchCard(qf4)}
          </div>
          <div style="height:180px; display:flex; flex-direction:column; justify-content:space-between;">
            ${renderBracketMatchCard(qf2)}
            ${renderBracketMatchCard(qf3)}
          </div>
        </div>
      </div>

      <!-- QF → SF Connector -->
      <div style="display:flex; flex-direction:column; justify-content:center; align-items:center; flex-shrink:0; width:50px; gap:0; position:relative; height:420px; margin-top:34px;">
        <svg width="50" height="420" viewBox="0 0 50 420" style="overflow:visible;">
          <!-- Upper QF1 & QF4 → SF1 -->
          <line x1="0" y1="42.5" x2="25" y2="42.5" stroke="rgba(0, 94, 255,0.5)" stroke-width="2"/>
          <line x1="0" y1="137.5" x2="25" y2="137.5" stroke="rgba(0, 94, 255,0.5)" stroke-width="2"/>
          <line x1="25" y1="42.5" x2="25" y2="137.5" stroke="rgba(0, 94, 255,0.5)" stroke-width="2"/>
          <line x1="25" y1="90" x2="50" y2="90" stroke="rgba(0, 94, 255,0.5)" stroke-width="2"/>
          <circle cx="25" cy="90" r="4" fill="rgba(0, 94, 255,0.7)"/>

          <!-- Lower QF2 & QF3 → SF2 -->
          <line x1="0" y1="282.5" x2="25" y2="282.5" stroke="rgba(0, 94, 255,0.5)" stroke-width="2"/>
          <line x1="0" y1="377.5" x2="25" y2="377.5" stroke="rgba(0, 94, 255,0.5)" stroke-width="2"/>
          <line x1="25" y1="282.5" x2="25" y2="377.5" stroke="rgba(0, 94, 255,0.5)" stroke-width="2"/>
          <line x1="25" y1="330" x2="50" y2="330" stroke="rgba(0, 94, 255,0.5)" stroke-width="2"/>
          <circle cx="25" cy="330" r="4" fill="rgba(0, 94, 255,0.7)"/>
        </svg>
      </div>

      <!-- SEMI FINALS -->
      <div class="bracket-round" style="height:420px; justify-content: space-between;">
        <div class="bracket-round-header">🏟️ Semi Finals</div>
        <div class="bracket-round-matches" style="height:380px; display:flex; flex-direction:column; justify-content:space-between; padding: 47.5px 0; box-sizing: border-box; gap:0;">
          ${renderBracketMatchCard(sf1)}
          ${renderBracketMatchCard(sf2)}
        </div>
      </div>

      <!-- SF → Final Connector -->
      <div style="display:flex; flex-direction:column; justify-content:center; align-items:center; flex-shrink:0; width:50px; position:relative; height:420px; margin-top:34px;">
        <svg width="50" height="420" viewBox="0 0 50 420" style="overflow:visible;">
          <line x1="0" y1="90" x2="25" y2="90" stroke="rgba(245,158,11,0.5)" stroke-width="2"/>
          <line x1="25" y1="90" x2="25" y2="330" stroke="rgba(245,158,11,0.5)" stroke-width="2"/>
          <line x1="0" y1="330" x2="25" y2="330" stroke="rgba(245,158,11,0.5)" stroke-width="2"/>
          <line x1="25" y1="210" x2="50" y2="210" stroke="rgba(245,158,11,0.5)" stroke-width="2"/>
          <circle cx="25" cy="210" r="4" fill="rgba(245,158,11,0.8)"/>
        </svg>
      </div>

      <!-- FINAL -->
      <div class="bracket-round" style="height:420px; min-width:200px; justify-content: space-between;">
        <div class="bracket-round-header final-header">🏆 Grand Final</div>
        <div class="bracket-round-matches" style="height:380px; display:flex; flex-direction:column; justify-content:center; padding: 167.5px 0; box-sizing: border-box; gap:0;">
          ${renderBracketMatchCard(fin)}
        </div>
      </div>

      <!-- Final → Champion Connector -->
      <div style="display:flex; flex-direction:column; justify-content:center; align-items:center; flex-shrink:0; width:40px; height:420px; margin-top:34px;">
        <svg width="40" height="420" viewBox="0 0 40 420">
          <line x1="0" y1="210" x2="40" y2="210" stroke="rgba(245,158,11,0.6)" stroke-width="2" stroke-dasharray="4 3"/>
        </svg>
      </div>

      <!-- CHAMPION -->
      <div class="bracket-round" style="height:420px; min-width:170px; justify-content: space-between;">
        <div class="bracket-round-header final-header">🥇 Winner</div>
        <div style="display:flex; justify-content:center; align-items:center; height:380px;">
          ${renderChampionBox(fin)}
        </div>
      </div>

    </div>
  `;
}

/**
 * MAIN RENDER — Mobile vertical bracket
 */
function renderMobileBracket(knockout, containerId) {
  const { qf, sf, final } = knockout;
  const qf1 = qf[0] || null;
  const qf2 = qf[1] || null;
  const qf3 = qf[2] || null;
  const qf4 = qf[3] || null;
  const sf1 = sf[0] || null;
  const sf2 = sf[1] || null;
  const fin = final[0] || null;

  const el = document.getElementById(containerId);
  if (!el) return;

  const arrowDown = `<div style="text-align:center; color:rgba(0, 94, 255,0.5); font-size:1.5rem; margin:4px 0;">↓</div>`;
  const goldArrow = `<div style="text-align:center; color:rgba(245,158,11,0.6); font-size:1.5rem; margin:4px 0;">↓</div>`;

  el.innerHTML = `
    <div class="bracket-mobile" style="max-width:380px; margin:0 auto; display:flex; flex-direction:column; gap:4px;">

      <!-- QF -->
      <div class="bracket-round-label">⚡ Quarter Finals</div>
      ${renderBracketMatchCard(qf1)}
      <div style="margin:4px 0;"></div>
      ${renderBracketMatchCard(qf2)}
      <div style="margin:4px 0;"></div>
      ${renderBracketMatchCard(qf3)}
      <div style="margin:4px 0;"></div>
      ${renderBracketMatchCard(qf4)}
      ${arrowDown}

      <!-- SF -->
      <div class="bracket-round-label" style="margin-top:8px;">🏟️ Semi Finals</div>
      ${renderBracketMatchCard(sf1)}
      <div style="margin:4px 0;"></div>
      ${renderBracketMatchCard(sf2)}
      ${goldArrow}

      <!-- Final -->
      <div class="bracket-round-label" style="margin-top:8px; color:var(--accent-gold);">🏆 Grand Final</div>
      ${renderBracketMatchCard(fin)}
      ${goldArrow}

      <!-- Champion -->
      <div style="display:flex; justify-content:center; margin-top:4px;">
        ${renderChampionBox(fin)}
      </div>

    </div>
  `;
}

/**
 * Main export — renders both mobile + desktop versions
 */
export function renderBracket(knockout, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = `
    <div id="${containerId}-mobile"></div>
    <div id="${containerId}-desktop"></div>
  `;

  renderMobileBracket(knockout, `${containerId}-mobile`);
  renderDesktopBracket(knockout, `${containerId}-desktop`);
}
