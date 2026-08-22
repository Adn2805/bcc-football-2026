/**
 * standings.js
 * Points Table Calculation Logic for AFC Football League
 *
 * Calculates W/D/L/GF/GA/GD/Points for each team based on completed matches.
 * Sorting priority: Points → Goal Difference → Goals For
 */

/**
 * Calculate standings for all three groups from match data
 * @param {Array} teams - All teams from Firestore
 * @param {Array} matches - All matches from Firestore
 * @returns {Object} { A: [...], B: [...], C: [...] } — sorted standings per group
 */
export function calculateStandings(teams, matches) {
  // Convert teams object/map to array if needed
  const teamsList = Array.isArray(teams) ? teams : Object.values(teams || {});

  // Build a lookup: teamId -> team object
  const teamMap = {};
  teamsList.forEach(team => {
    if (!team) return;
    teamMap[team.id] = {
      teamId: team.id,
      team: team,
      id: team.id,
      name: team.name,
      group: team.group,
      P: 0,  // Played
      W: 0,  // Won
      D: 0,  // Drawn
      L: 0,  // Lost
      GF: 0, // Goals For
      GA: 0, // Goals Against
      GD: 0, // Goal Difference
      Pts: 0 // Points
    };
  });

  const matchesList = Array.isArray(matches) ? matches : [];

  // Only process completed group stage matches
  const groupMatches = matchesList.filter(
    m => m.stage === "group" && m.status === "completed" &&
    m.teamA_goals !== null && m.teamB_goals !== null
  );

  // Tally results for each match
  groupMatches.forEach(match => {
    const teamA = teamMap[match.teamA_id];
    const teamB = teamMap[match.teamB_id];

    if (!teamA || !teamB) return; // Safety: skip if team not found

    const goalsA = Number(match.teamA_goals);
    const goalsB = Number(match.teamB_goals);

    // Update Played, GF, GA for both teams
    teamA.P++;
    teamA.GF += goalsA;
    teamA.GA += goalsB;

    teamB.P++;
    teamB.GF += goalsB;
    teamB.GA += goalsA;

    if (goalsA > goalsB) {
      // Team A wins
      teamA.W++;
      teamA.Pts += 3;
      teamB.L++;
    } else if (goalsA < goalsB) {
      // Team B wins
      teamB.W++;
      teamB.Pts += 3;
      teamA.L++;
    } else {
      // Draw
      teamA.D++;
      teamA.Pts += 1;
      teamB.D++;
      teamB.Pts += 1;
    }
  });

  // Calculate GD for all teams
  Object.values(teamMap).forEach(team => {
    team.GD = team.GF - team.GA;
  });

  // Group by group letter
  const standings = { A: [], B: [], C: [], D: [] };
  Object.values(teamMap).forEach(team => {
    if (standings[team.group]) {
      standings[team.group].push(team);
    }
  });

  // Sort each group: Points desc → GD desc → GF desc → team name asc
  const sortGroup = (arr) =>
    arr.sort((a, b) => {
      if (b.Pts !== a.Pts) return b.Pts - a.Pts;
      if (b.GD !== a.GD) return b.GD - a.GD;
      if (b.GF !== a.GF) return b.GF - a.GF;
      return (a.name || "").localeCompare(b.name || ""); // Alphabetical tiebreaker
    });

  standings.A = sortGroup(standings.A);
  standings.B = sortGroup(standings.B);
  standings.C = sortGroup(standings.C);
  standings.D = sortGroup(standings.D);

  return standings;
}

/**
 * Get the top 2 teams from each group (for knockout qualification)
 * @param {Object} standings - Result from calculateStandings()
 * @returns {Array} Array of 6 qualified teams with rank (1-6)
 */
export function getQualifiedTeams(standings, matches) {
  const qualified = [];
  const matchesList = Array.isArray(matches) ? matches : [];

  // Top 2 from each group
  ["A", "B", "C", "D"].forEach(group => {
    const groupMatches = matchesList.filter(m =>
      m.stage === "group" && m.group && m.group.toUpperCase() === group
    );
    const completedMatches = groupMatches.filter(m => m.status === "completed");
    const isComplete = groupMatches.length > 0 && completedMatches.length === groupMatches.length;

    if (isComplete) {
      const groupStandings = standings[group] || [];
      if (groupStandings.length >= 1) qualified.push({ ...groupStandings[0], groupRank: 1 });
      if (groupStandings.length >= 2) qualified.push({ ...groupStandings[1], groupRank: 2 });
    }
  });

  // Rank qualified teams overall: Group winners first (1-4), then Runners-up (5-8)
  qualified.sort((a, b) => {
    if (a.groupRank !== b.groupRank) {
      return a.groupRank - b.groupRank; // 1 before 2
    }
    if (b.Pts !== a.Pts) return b.Pts - a.Pts;
    if (b.GD !== a.GD) return b.GD - a.GD;
    if (b.GF !== a.GF) return b.GF - a.GF;
    return (a.name || "").localeCompare(b.name || "");
  });

  // Assign overall rank 1-8 and seed
  qualified.forEach((team, index) => {
    team.overallRank = index + 1;
    team.seed = index + 1;
  });

  return qualified;
}

/**
 * Render the standings tables into the DOM
 * @param {Object} standings - { A: [...], B: [...], C: [...] }
 * @param {string} containerId - ID of the container element
 */
export function renderStandings(standings, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const groups = ["A", "B", "C", "D"];
  container.innerHTML = "";

  groups.forEach(group => {
    const teams = standings[group];
    if (!teams || teams.length === 0) return;

    const groupSection = document.createElement("div");
    groupSection.className = "mb-24 fade-in";
    groupSection.innerHTML = `
      <div class="section-header">
        <h2 class="section-title">
          <span class="group-badge group-${group.toLowerCase()}">${group}</span>
          Group ${group}
        </h2>
        <p class="section-subtitle">Top 2 teams qualify for knockout stage</p>
      </div>
      <div class="card" style="padding: 0; overflow: hidden;">
        <div class="standings-table-wrap">
          <table class="standings-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Team</th>
                <th title="Played">P</th>
                <th title="Won">W</th>
                <th title="Drawn">D</th>
                <th title="Lost">L</th>
                <th title="Goals For">GF</th>
                <th title="Goals Against">GA</th>
                <th title="Goal Difference">GD</th>
                <th title="Points">Pts</th>
              </tr>
            </thead>
            <tbody>
              ${teams.map((team, index) => `
                <tr class="${index < 2 ? 'qualified' : ''}">
                  <td class="rank-num">${index + 1}</td>
                  <td class="team-name-cell">
                    ${team.name}
                    ${index < 2 ? '<span class="qualified-tag">Q</span>' : ''}
                  </td>
                  <td>${team.P}</td>
                  <td>${team.W}</td>
                  <td>${team.D}</td>
                  <td>${team.L}</td>
                  <td>${team.GF}</td>
                  <td>${team.GA}</td>
                  <td style="color: ${team.GD > 0 ? '#10b981' : team.GD < 0 ? '#ef4444' : '#00f0ff'}">
                    ${team.GD > 0 ? '+' : ''}${team.GD}
                  </td>
                  <td class="pts-cell">${team.Pts}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    container.appendChild(groupSection);
  });
}
