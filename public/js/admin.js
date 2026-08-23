/**
 * admin.js
 * Full Admin Panel Logic for Champions Cup 2026
 *
 * Sections: Dashboard, Teams, Fixtures, Scores, Scorers, Announcements, Bracket, Settings
 * Auth protected: redirects to login if not authenticated
 */

import { requireAuth, logout, getAdminEmail } from "./auth.js";
import {
  onTeamsSnapshot, getTeams, addTeam, updateTeamName, deleteTeam,
  onMatchesSnapshot, addMatch, updateMatch, deleteMatch, generateGroupFixtures,
  generateKnockoutFixtures, resetKnockouts,
  onScorersSnapshot, addScorer, updateScorer, deleteScorer,
  onAnnouncementsSnapshot, addAnnouncement, updateAnnouncement, deleteAnnouncement,
  onSettingsSnapshot, updateSettings, initSettings, factoryReset, seedAFCTournament,
  onGallerySnapshot, addGalleryPhoto, deleteGalleryPhoto
} from "./db.js";
import { calculateStandings, getQualifiedTeams } from "./standings.js";

// ============================================================
// GLOBAL STATE
// ============================================================
let allTeams = [];
let allMatches = [];
let allScorers = [];
let allAnnouncements = [];
let allPhotos = [];
let currentSettings = {};
let selectedMatchForScore = null;
let activityLog = [];

// Unsubscribe functions for real-time listeners
let unsubTeams, unsubMatches, unsubScorers, unsubAnnouncements, unsubSettings, unsubGallery;

// ============================================================
// INIT ON PAGE LOAD
// ============================================================

/**
 * Main entry point — checks auth then initializes panel
 */
requireAuth(async (user) => {
  // Show admin email in topbar
  const emailEl = document.getElementById("admin-email");
  if (emailEl) emailEl.textContent = user.email;

  // Initialize Firestore settings doc if it doesn't exist
  await initSettings();

  // Start all real-time listeners
  startListeners();

  // Initialize UI
  initSidebar();
  initForms();
  initMobileSidebar();

  // Navigate to the dashboard section by default
  navigateTo("dashboard");
});

// ============================================================
// REAL-TIME LISTENERS
// ============================================================

function startListeners() {
  // Teams
  unsubTeams = onTeamsSnapshot((teams) => {
    allTeams = teams;
    renderTeamsList();
    populateTeamDropdowns();
    updateDashboardStats();
  });

  // Matches
  unsubMatches = onMatchesSnapshot((matches) => {
    allMatches = matches;
    renderFixturesList();
    renderScoreMatchList();
    renderBracketAdmin();
    updateDashboardStats();
  });

  // Scorers
  unsubScorers = onScorersSnapshot((scorers) => {
    allScorers = scorers;
    renderScorersList();
  });

  // Announcements
  unsubAnnouncements = onAnnouncementsSnapshot((announcements) => {
    allAnnouncements = announcements;
    renderAnnouncementsList();
  });

  // Settings
  unsubSettings = onSettingsSnapshot((settings) => {
    currentSettings = settings;
    applySettingsToForm(settings);
  });

  // Gallery
  unsubGallery = onGallerySnapshot((photos) => {
    allPhotos = photos;
    renderGalleryList();
  });
}

// ============================================================
// SIDEBAR NAVIGATION
// ============================================================

function initSidebar() {
  document.querySelectorAll(".admin-nav-item[data-section]").forEach(item => {
    item.addEventListener("click", () => {
      const section = item.getAttribute("data-section");
      navigateTo(section);
    });
  });
}

function navigateTo(sectionId) {
  // Hide all sections
  document.querySelectorAll(".admin-section").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".admin-nav-item").forEach(i => i.classList.remove("active"));

  // Show target section
  const section = document.getElementById(`section-${sectionId}`);
  if (section) section.classList.add("active");

  // Highlight nav item
  const navItem = document.querySelector(`.admin-nav-item[data-section="${sectionId}"]`);
  if (navItem) navItem.classList.add("active");

  // Update topbar title
  const titleMap = {
    dashboard: "Dashboard",
    teams: "Teams Manager",
    fixtures: "Fixtures Manager",
    scores: "Enter Scores",
    scorers: "Top Scorers",
    announcements: "Announcements",
    bracket: "Bracket Manager",
    settings: "Settings",
    gallery: "Gallery Manager"
  };
  const titleEl = document.getElementById("admin-page-title");
  if (titleEl) titleEl.textContent = titleMap[sectionId] || "Admin";

  // Close mobile sidebar
  const sidebar = document.getElementById("admin-sidebar");
  const overlay = document.getElementById("admin-overlay");
  if (sidebar) sidebar.classList.remove("open");
  if (overlay) overlay.classList.remove("show");
}

function initMobileSidebar() {
  const toggleBtn = document.getElementById("admin-menu-toggle");
  const sidebar = document.getElementById("admin-sidebar");
  const overlay = document.getElementById("admin-overlay");

  if (!toggleBtn || !sidebar) return;

  toggleBtn.addEventListener("click", () => {
    const isOpen = sidebar.classList.toggle("open");
    if (overlay) overlay.classList.toggle("show", isOpen);
  });

  if (overlay) {
    overlay.addEventListener("click", () => {
      sidebar.classList.remove("open");
      overlay.classList.remove("show");
    });
  }
}

// ============================================================
// DASHBOARD
// ============================================================

function updateDashboardStats() {
  const total = allTeams.length;
  const scheduled = allMatches.length;
  const completed = allMatches.filter(m => m.status === "completed").length;
  const remaining = scheduled - completed;

  setEl("stat-teams", total);
  setEl("stat-scheduled", scheduled);
  setEl("stat-completed", completed);
  setEl("stat-remaining", remaining);

  renderActivityLog();
}

function renderActivityLog() {
  const container = document.getElementById("activity-log");
  if (!container) return;

  if (activityLog.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📋</div><div class="empty-state-text">No recent activity yet.</div></div>`;
    return;
  }

  container.innerHTML = activityLog.slice(0, 5).map(item => `
    <div class="activity-item">
      <div class="activity-dot"></div>
      <div class="activity-text">${item.text}</div>
      <div class="activity-time">${item.time}</div>
    </div>
  `).join("");
}

function logActivity(text) {
  const now = new Date();
  const time = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  activityLog.unshift({ text, time });
  if (activityLog.length > 10) activityLog.pop();
  renderActivityLog();
}

// ============================================================
// TEAMS MANAGER
// ============================================================

function renderTeamsList() {
  const container = document.getElementById("teams-list");
  if (!container) return;

  if (allTeams.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚽</div><div class="empty-state-text">No teams added yet.</div></div>`;
    return;
  }

  // Group count warning
  const groupCounts = { A: 0, B: 0, C: 0 };
  allTeams.forEach(t => { if (groupCounts[t.group] !== undefined) groupCounts[t.group]++; });
  const warnings = Object.entries(groupCounts).filter(([g, c]) => c > 4).map(([g, c]) =>
    `<div class="alert alert-warning">⚠️ Group ${g} has ${c} teams (max 4 allowed)</div>`
  ).join("");

  const groupSummary = `
    <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
      ${["A","B","C"].map(g => `
        <div style="background:rgba(0, 94, 255,0.1); border:1px solid #2d1f6e; border-radius:8px; padding:8px 14px; font-size:0.85rem;">
          <span class="group-badge group-${g.toLowerCase()}" style="margin-right:6px;">${g}</span>
          <strong style="color:white;">${groupCounts[g]}</strong>
          <span style="color:#6b7280;">/4</span>
        </div>
      `).join("")}
    </div>
    ${warnings}
  `;

  const rows = allTeams.map(team => `
    <tr>
      <td><span class="group-badge group-${(team.group || '').toLowerCase()}">${team.group}</span></td>
      <td class="team-name-cell" id="team-name-${team.id}">${team.name}</td>
      <td>
        <div class="admin-table .actions">
          <button class="admin-btn admin-btn-secondary admin-btn-sm" onclick="startEditTeam('${team.id}', '${escapeStr(team.name)}')">✏️</button>
          <button class="admin-btn admin-btn-danger admin-btn-sm" onclick="confirmDeleteTeam('${team.id}', '${escapeStr(team.name)}')">🗑️</button>
        </div>
      </td>
    </tr>
  `).join("");

  container.innerHTML = `
    ${groupSummary}
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>Group</th><th>Team Name</th><th>Actions</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

window.startEditTeam = function(teamId, currentName) {
  const cell = document.getElementById(`team-name-${teamId}`);
  if (!cell) return;
  cell.innerHTML = `
    <input class="inline-edit-input" value="${currentName}" id="edit-team-input-${teamId}" />
    <button class="admin-btn admin-btn-success admin-btn-sm" style="margin-top:4px;" onclick="saveEditTeam('${teamId}')">Save</button>
    <button class="admin-btn admin-btn-secondary admin-btn-sm" style="margin-top:4px;" onclick="cancelEditTeam('${teamId}', '${escapeStr(currentName)}')">Cancel</button>
  `;
};

window.saveEditTeam = async function(teamId) {
  const input = document.getElementById(`edit-team-input-${teamId}`);
  if (!input || !input.value.trim()) return;
  await updateTeamName(teamId, input.value.trim());
  logActivity(`Updated team name to "${input.value.trim()}"`);
  showAdminToast("Team name updated!", "success");
};

window.cancelEditTeam = function(teamId, name) {
  const cell = document.getElementById(`team-name-${teamId}`);
  if (cell) cell.innerHTML = name;
};

window.confirmDeleteTeam = function(teamId, teamName) {
  showConfirmModal(
    "Delete Team",
    `Are you sure you want to delete "${teamName}"? This cannot be undone.`,
    async () => {
      await deleteTeam(teamId);
      logActivity(`Deleted team "${teamName}"`);
      showAdminToast("Team deleted.", "success");
    }
  );
};

// Add team form
function initForms() {
  // Add Team form
  const addTeamForm = document.getElementById("add-team-form");
  if (addTeamForm) {
    addTeamForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("team-name-input").value.trim();
      const group = document.getElementById("team-group-input").value;
      if (!name || !group) return;

      const btn = addTeamForm.querySelector("button[type=submit]");
      btn.disabled = true;
      btn.textContent = "Adding...";

      await addTeam(name, group);
      logActivity(`Added team "${name}" to Group ${group}`);
      showAdminToast(`✅ Team "${name}" added to Group ${group}!`, "success");
      addTeamForm.reset();
      btn.disabled = false;
      btn.textContent = "Add Team";
    });
  }

  // Add Fixture form
  const addFixtureForm = document.getElementById("add-fixture-form");
  if (addFixtureForm) {
    addFixtureForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const stage = document.getElementById("fix-stage").value;
      const group = document.getElementById("fix-group").value || null;
      const label = document.getElementById("fix-label").value.trim();
      const teamAId = document.getElementById("fix-team-a").value;
      const teamBId = document.getElementById("fix-team-b").value;
      const teamAName = allTeams.find(t => t.id === teamAId)?.name || "";
      const teamBName = allTeams.find(t => t.id === teamBId)?.name || "";
      const date = document.getElementById("fix-date").value;
      const time = document.getElementById("fix-time").value;
      const venue = document.getElementById("fix-venue").value || "BCC (bismi) turf, Ambur";
      const status = document.getElementById("fix-status").value;

      if (!teamAId || !teamBId || teamAId === teamBId) {
        showAdminToast("Please select two different teams.", "error");
        return;
      }

      const btn = addFixtureForm.querySelector("button[type=submit]");
      btn.disabled = true;
      btn.textContent = "Adding...";

      await addMatch({
        stage, group: stage === "group" ? group : null,
        matchLabel: label,
        teamA_id: teamAId, teamA_name: teamAName,
        teamB_id: teamBId, teamB_name: teamBName,
        teamA_goals: null, teamB_goals: null,
        date, time, venue, status,
        mom_player: null, mom_team: null
      });

      logActivity(`Added fixture: ${teamAName} vs ${teamBName}`);
      showAdminToast("Fixture added!", "success");
      addFixtureForm.reset();
      document.getElementById("fix-venue").value = "BCC (bismi) turf, Ambur";
      btn.disabled = false;
      btn.textContent = "Add Fixture";
    });

    // Show/hide group dropdown based on stage
    const stageSelect = document.getElementById("fix-stage");
    const groupRow = document.getElementById("fix-group-row");
    if (stageSelect && groupRow) {
      stageSelect.addEventListener("change", () => {
        groupRow.style.display = stageSelect.value === "group" ? "block" : "none";
      });
    }
  }

  // Generate group fixtures button
  const genBtn = document.getElementById("generate-fixtures-btn");
  if (genBtn) {
    genBtn.addEventListener("click", async () => {
      if (allTeams.length < 16) {
        showAdminToast("Need all 16 teams before generating fixtures.", "error");
        return;
      }
      const groupCounts = { A: 0, B: 0, C: 0, D: 0 };
      allTeams.forEach(t => { if (groupCounts[t.group] !== undefined) groupCounts[t.group]++; });
      if (groupCounts.A !== 4 || groupCounts.B !== 4 || groupCounts.C !== 4 || groupCounts.D !== 4) {
        showAdminToast("Each group must have exactly 4 teams first.", "error");
        return;
      }

      showConfirmModal("Generate Group Fixtures", "This will create all 24 group stage match fixtures. Continue?", async () => {
        genBtn.disabled = true;
        genBtn.textContent = "Generating...";
        const count = await generateGroupFixtures(allTeams);
        logActivity(`Auto-generated ${count} group stage fixtures`);
        showAdminToast(`✅ ${count} fixtures generated!`, "success");
        genBtn.disabled = false;
        genBtn.textContent = "Generate Group Stage Fixtures";
      });
    });
  }

  // Add Scorer form
  const addScorerForm = document.getElementById("add-scorer-form");
  if (addScorerForm) {
    addScorerForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const playerName = document.getElementById("scorer-name").value.trim();
      const teamName = document.getElementById("scorer-team").value.trim();
      const goals = parseInt(document.getElementById("scorer-goals").value, 10);
      const matches = parseInt(document.getElementById("scorer-matches").value, 10);

      if (!playerName || !teamName || isNaN(goals)) {
        showAdminToast("Please fill all fields.", "error");
        return;
      }

      const btn = addScorerForm.querySelector("button[type=submit]");
      btn.disabled = true;
      btn.textContent = "Adding...";

      await addScorer(playerName, teamName, goals, matches || 1);
      logActivity(`Added scorer ${playerName} (${goals} goals)`);
      showAdminToast("Scorer added!", "success");
      addScorerForm.reset();
      btn.disabled = false;
      btn.textContent = "Add Scorer";
    });
  }

  // Add Announcement form
  const addAnnForm = document.getElementById("add-announcement-form");
  if (addAnnForm) {
    addAnnForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = document.getElementById("ann-title").value.trim();
      const body = document.getElementById("ann-body").value.trim();
      const pinned = document.getElementById("ann-pinned").checked;

      if (!title || !body) {
        showAdminToast("Please fill title and body.", "error");
        return;
      }

      const btn = addAnnForm.querySelector("button[type=submit]");
      btn.disabled = true;
      btn.textContent = "Publishing...";

      await addAnnouncement(title, body, pinned);
      logActivity(`Posted announcement: "${title}"`);
      showAdminToast("Announcement published!", "success");
      addAnnForm.reset();
      btn.disabled = false;
      btn.textContent = "Publish Announcement";
    });
  }

  // Settings form
  const settingsForm = document.getElementById("settings-form");
  if (settingsForm) {
    settingsForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const status = document.getElementById("setting-status").value;
      const currentRound = document.getElementById("setting-round").value;
      const bannerMessage = document.getElementById("setting-banner").value;
      const showBracket = document.getElementById("setting-show-bracket").checked;
      const tournamentComplete = document.getElementById("setting-complete").checked;
      const championTeam = document.getElementById("setting-champion").value.trim();

      const btn = settingsForm.querySelector("button[type=submit]");
      btn.disabled = true;
      btn.textContent = "Saving...";

      await updateSettings({ status, currentRound, bannerMessage, showBracket, tournamentComplete, championTeam });
      logActivity("Updated tournament settings");
      showAdminToast("Settings saved!", "success");
      btn.disabled = false;
      btn.textContent = "Save Settings";
    });
  }

  // Logout button
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await logout();
    });
  }

  // Helper to resize and compress local images
  function resizeAndCompressImage(file, maxWidth = 1024, maxHeight = 768, quality = 0.7) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;

          // Scale maintaining aspect ratio
          if (width > height) {
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, width, height);

          // Compress to JPEG format
          const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve(compressedDataUrl);
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  }

  // Add Photo form
  const addPhotoForm = document.getElementById("add-photo-form");
  if (addPhotoForm) {
    addPhotoForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fileInput = document.getElementById("photo-file-input");
      const caption = document.getElementById("photo-caption-input").value.trim();
      
      if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
        showAdminToast("Please select a photo file to upload.", "error");
        return;
      }
      if (!caption) return;

      const file = fileInput.files[0];
      const btn = addPhotoForm.querySelector("button[type=submit]");
      btn.disabled = true;
      btn.textContent = "Processing...";

      try {
        // Resize and compress on client side to keep Base64 size well under 1MB Firestore document limit
        const base64Url = await resizeAndCompressImage(file, 1024, 768, 0.7);

        // Verify final size is safe
        const approxSizeKb = Math.round((base64Url.length * 3) / 4 / 1024);
        if (approxSizeKb > 800) {
          showAdminToast("Compressed image is too large (" + approxSizeKb + "KB). Please choose a smaller file.", "error");
          btn.disabled = false;
          btn.textContent = "📸 Add Photo";
          return;
        }

        btn.textContent = "Uploading...";
        await addGalleryPhoto(base64Url, caption);
        logActivity(`Uploaded a new photo: "${caption}"`);
        showAdminToast("Photo added to gallery successfully!", "success");
        addPhotoForm.reset();
      } catch (err) {
        console.error(err);
        showAdminToast("Failed to upload photo.", "error");
      } finally {
        btn.disabled = false;
        btn.textContent = "📸 Add Photo";
      }
    });
  }
}

// ============================================================
// FIXTURES MANAGER
// ============================================================

function renderFixturesList() {
  const container = document.getElementById("fixtures-list");
  if (!container) return;

  if (allMatches.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📋</div><div class="empty-state-text">No fixtures yet. Add fixtures above or generate group fixtures.</div></div>`;
    return;
  }

  const rows = allMatches.map(match => {
    const statusBadge = match.status === "live"
      ? `<span style="color:#ef4444; font-weight:700;">🔴 LIVE</span>`
      : match.status === "completed"
      ? `<span style="color:#10b981;">✅ Done</span>`
      : `<span style="color:#f59e0b;">⏳ Upcoming</span>`;

    const score = match.status !== "upcoming"
      ? `${match.teamA_goals ?? "?"} - ${match.teamB_goals ?? "?"}`
      : "vs";

    return `
      <tr>
        <td style="white-space:nowrap;">${match.matchLabel || "-"}</td>
        <td>${match.teamA_name} <strong>${score}</strong> ${match.teamB_name}</td>
        <td>${match.date || "-"}</td>
        <td>${statusBadge}</td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="admin-btn admin-btn-secondary admin-btn-sm" onclick="openEditFixture('${match.id}')">✏️</button>
            <button class="admin-btn admin-btn-danger admin-btn-sm" onclick="confirmDeleteFixture('${match.id}', '${escapeStr(match.matchLabel)}')">🗑️</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");

  container.innerHTML = `
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>Label</th><th>Teams</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

window.confirmDeleteFixture = function(matchId, label) {
  showConfirmModal("Delete Fixture", `Delete "${label}"?`, async () => {
    await deleteMatch(matchId);
    logActivity(`Deleted fixture: "${label}"`);
    showAdminToast("Fixture deleted.", "success");
  });
};

window.openEditFixture = function(matchId) {
  const match = allMatches.find(m => m.id === matchId);
  if (!match) return;

  const modal = document.getElementById("edit-fixture-modal");
  if (!modal) return;

  // Populate edit form
  document.getElementById("ef-id").value = match.id;
  document.getElementById("ef-label").value = match.matchLabel || "";
  document.getElementById("ef-date").value = match.date || "";
  document.getElementById("ef-time").value = match.time || "";
  document.getElementById("ef-venue").value = match.venue || "BCC (bismi) turf, Ambur";
  document.getElementById("ef-status").value = match.status || "upcoming";

  modal.style.display = "flex";
};

window.closeEditFixture = function() {
  const modal = document.getElementById("edit-fixture-modal");
  if (modal) modal.style.display = "none";
};

window.saveEditFixture = async function() {
  const matchId = document.getElementById("ef-id").value;
  const match = allMatches.find(m => m.id === matchId);
  const statusVal = document.getElementById("ef-status").value;
  const updates = {
    matchLabel: document.getElementById("ef-label").value,
    date: document.getElementById("ef-date").value,
    time: document.getElementById("ef-time").value,
    venue: document.getElementById("ef-venue").value,
    status: statusVal
  };
  if (statusVal === "completed" && match && match.status !== "completed") {
    updates.completedAt = Date.now();
  }
  await updateMatch(matchId, updates);
  logActivity(`Updated fixture details`);
  
  // Hook knockout progression
  if (match) {
    const goalsA = match.teamA_goals;
    const goalsB = match.teamB_goals;
    await checkAndAdvanceKnockoutLocal(matchId, statusVal, goalsA, goalsB);
  }

  showAdminToast("Fixture updated!", "success");
  window.closeEditFixture();
};

// ============================================================
// ENTER SCORES
// ============================================================

function renderScoreMatchList() {
  const container = document.getElementById("score-match-list");
  if (!container) return;

  // Sort: live first, then upcoming by date/time, then completed
  const live    = allMatches.filter(m => m.status === "live");
  const upcoming = allMatches.filter(m => m.status === "upcoming")
    .sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time));
  const completed = allMatches.filter(m => m.status === "completed")
    .slice(-5).reverse();

  let html = "";

  if (live.length === 0 && upcoming.length === 0) {
    html += `<div class="alert alert-info">No upcoming or live matches. All matches completed! ✅</div>`;
  }

  if (live.length > 0) {
    html += `<div style="font-size:0.7rem; color:#ef4444; font-weight:800; text-transform:uppercase; letter-spacing:1px; margin-bottom:8px;">🔴 Live Now</div>`;
    html += live.map(match => matchListItem(match)).join("");
  }

  if (upcoming.length > 0) {
    html += `<div style="font-size:0.7rem; color:#f59e0b; font-weight:800; text-transform:uppercase; letter-spacing:1px; margin:12px 0 8px;">⏳ Upcoming</div>`;
    html += upcoming.map(match => matchListItem(match)).join("");
  }

  if (completed.length > 0) {
    html += `<div style="font-size:0.7rem; color:#6b7280; font-weight:700; text-transform:uppercase; letter-spacing:1px; margin:12px 0 8px;">✅ Recent Completed</div>`;
    html += completed.map(match => matchListItem(match)).join("");
  }

  container.innerHTML = html;

  // Re-render selected match panel if one is selected
  if (selectedMatchForScore) {
    const updated = allMatches.find(m => m.id === selectedMatchForScore.id);
    if (updated) { selectedMatchForScore = updated; renderScoreEntry(updated); }
  }
}

function matchListItem(match) {
  const isSelected = selectedMatchForScore?.id === match.id;
  const statusIcon = match.status === "live" ? "🔴" : match.status === "completed" ? "✅" : "⏳";
  const scoreStr = match.status !== "upcoming" ? `${match.teamA_goals??0}–${match.teamB_goals??0}` : "vs";
  return `
    <div class="match-list-item ${isSelected ? 'selected' : ''}" onclick="selectMatchForScore('${match.id}')">
      <div style="flex:1; min-width:0;">
        <div class="match-list-teams" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${match.teamA_name} <strong>${scoreStr}</strong> ${match.teamB_name}
        </div>
        <div class="match-list-meta"><span>${match.matchLabel}</span> <span>${match.date||""}</span></div>
      </div>
      <span style="font-size:1rem; flex-shrink:0;">${statusIcon}</span>
    </div>
  `;
}

window.selectMatchForScore = function(matchId) {
  const match = allMatches.find(m => m.id === matchId);
  if (!match) return;
  selectedMatchForScore = match;

  // Highlight selected
  document.querySelectorAll(".match-list-item").forEach(el => el.classList.remove("selected"));
  event.currentTarget.classList.add("selected");

  renderScoreEntry(match);
};

function renderScoreEntry(match) {
  const container = document.getElementById("score-entry-panel");
  if (!container) return;

  const goalsA = match.teamA_goals ?? 0;
  const goalsB = match.teamB_goals ?? 0;
  const isUpcoming  = match.status === "upcoming";
  const isLive      = match.status === "live";
  const isCompleted = match.status === "completed";

  const teamOptions = allTeams.map(t =>
    `<option value="${escapeStr(t.name)}" ${match.mom_team === t.name ? 'selected' : ''}>${t.name}</option>`
  ).join("");

  // ── Match header ──────────────────────────────────────────
  const statusBadgeHtml = isLive
    ? `<span style="display:inline-flex;align-items:center;gap:6px;background:rgba(239,68,68,0.12);border:1px solid #ef4444;border-radius:20px;padding:4px 14px;font-size:0.75rem;font-weight:800;color:#ef4444;"><span style="width:8px;height:8px;background:#ef4444;border-radius:50%;animation:pulse-live 1.2s infinite;display:inline-block;"></span>LIVE</span>`
    : isCompleted
    ? `<span style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.4);border-radius:20px;padding:4px 14px;font-size:0.75rem;font-weight:800;color:#10b981;">FULL TIME</span>`
    : `<span style="background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.4);border-radius:20px;padding:4px 14px;font-size:0.75rem;font-weight:800;color:#f59e0b;">UPCOMING</span>`;

  // ── Main control buttons ──────────────────────────────────
  let controlButtons = "";
  if (isUpcoming) {
    controlButtons = `
      <div style="margin-bottom:20px;">
        <div style="font-size:0.72rem; color:var(--text-muted); text-align:center; margin-bottom:10px; text-transform:uppercase; letter-spacing:0.5px;">Ready to kick off? Click below to start the match.</div>
        <button class="admin-btn admin-btn-full admin-btn-lg" onclick="startMatch('${match.id}')"
          style="background:linear-gradient(135deg,#16a34a,#15803d); color:#fff; font-size:1rem; letter-spacing:1px; gap:10px;">
          ▶&nbsp; START MATCH
        </button>
      </div>
    `;
  } else if (isLive) {
    controlButtons = `
      <div style="display:flex; gap:10px; margin-bottom:20px; flex-wrap:wrap;">
        <button class="admin-btn admin-btn-full" onclick="updateScoreOnly('${match.id}')"
          style="background:rgba(0, 94, 255,0.2); border:1px solid rgba(0, 94, 255,0.5); color:#00f0ff; flex:2;">
          💾 Save Score Update
        </button>
        <button class="admin-btn" onclick="endMatch('${match.id}')"
          style="background:rgba(239,68,68,0.15); border:1px solid rgba(239,68,68,0.5); color:#ef4444; flex:1;">
          🏁 END MATCH
        </button>
      </div>
    `;
  } else if (isCompleted) {
    controlButtons = `
      <div style="margin-bottom:20px;">
        <button class="admin-btn admin-btn-full" onclick="updateScoreOnly('${match.id}')"
          style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.3); color:#10b981;">
          ✏️ Update Score / MoM
        </button>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="score-entry-card">

      <!-- Header -->
      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:16px; flex-wrap:wrap; gap:8px;">
        <div style="font-size:0.8rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.5px;">${match.matchLabel}</div>
        ${statusBadgeHtml}
      </div>

      <!-- Score display -->
      <div class="score-teams-row" style="margin-bottom:20px;">
        <!-- Team A -->
        <div class="score-team-block">
          <div class="score-team-name">${match.teamA_name}</div>
          <div class="score-controls">
            <button class="score-btn score-btn-minus" onclick="adjustScore('A', -1)" ${isUpcoming ? 'disabled' : ''}>−</button>
            <div class="score-display" id="score-a">${goalsA}</div>
            <button class="score-btn score-btn-plus" onclick="adjustScore('A', 1)" ${isUpcoming ? 'disabled' : ''}>+</button>
          </div>
        </div>
        <div class="score-divider-col"><div class="score-dash">—</div></div>
        <!-- Team B -->
        <div class="score-team-block">
          <div class="score-team-name">${match.teamB_name}</div>
          <div class="score-controls">
            <button class="score-btn score-btn-minus" onclick="adjustScore('B', -1)" ${isUpcoming ? 'disabled' : ''}>−</button>
            <div class="score-display" id="score-b">${goalsB}</div>
            <button class="score-btn score-btn-plus" onclick="adjustScore('B', 1)" ${isUpcoming ? 'disabled' : ''}>+</button>
          </div>
        </div>
      </div>

      ${isUpcoming ? '<div style="text-align:center; color:var(--text-muted); font-size:0.8rem; margin-bottom:16px;">⚽ Score controls unlock after you start the match</div>' : ''}

      <!-- Match control buttons -->
      ${controlButtons}

      <!-- Man of the Match (only visible during/after match) -->
      ${!isUpcoming ? `
      <div class="form-row cols-2" style="margin-bottom:12px;">
        <div class="form-group">
          <label class="form-label">⭐ Man of the Match — Player</label>
          <input class="form-control" type="text" id="score-mom-player" placeholder="Player name" value="${match.mom_player || ''}">
        </div>
        <div class="form-group">
          <label class="form-label">Team</label>
          <select class="form-control" id="score-mom-team">
            <option value="">Select team</option>
            ${teamOptions}
          </select>
        </div>
      </div>` : ''}

      <div class="form-hint" style="text-align:center;">All changes go live instantly for all viewers 🌐</div>
    </div>
  `;

  window._currentScoreA = goalsA;
  window._currentScoreB = goalsB;
  window._selectedMatchId = match.id;
}

window.adjustScore = function(team, delta) {
  if (team === "A") {
    window._currentScoreA = Math.max(0, (window._currentScoreA ?? 0) + delta);
    const el = document.getElementById("score-a");
    if (el) el.textContent = window._currentScoreA;
  } else {
    window._currentScoreB = Math.max(0, (window._currentScoreB ?? 0) + delta);
    const el = document.getElementById("score-b");
    if (el) el.textContent = window._currentScoreB;
  }
};

async function autoGenerateKnockoutFixturesIfNeeded() {
  const groupMatches = allMatches.filter(m => m.stage === "group");
  const isGroupStageComplete = groupMatches.length > 0 && groupMatches.every(m => m.status === "completed");

  if (!isGroupStageComplete) return;

  // Check if knockout matches are already generated
  const hasQFs = allMatches.some(m => m.stage === "QF");
  if (hasQFs) return; // Already generated, don't generate again!

  const standings = calculateStandings(allTeams, allMatches);
  const qualified = getQualifiedTeams(standings, allMatches);

  if (qualified.length !== 8) {
    console.warn("Could not find exactly 8 qualified teams during auto-generation.");
    return;
  }

  try {
    console.log("Auto-generating knockout fixtures...");
    await generateKnockoutFixtures(qualified);
    logActivity("Auto-generated knockout fixtures for the 8 qualified teams");
    showAdminToast("✅ Group stage complete! Knockout fixtures generated automatically.", "success");
    await updateSettings({ status: "knockout", currentRound: "Knockout Stage" });
  } catch (err) {
    console.error("Auto-generation of knockout fixtures failed:", err);
  }
}

async function checkAndAdvanceKnockoutLocal(matchId, status, scoreA, scoreB) {
  const match = allMatches.find(m => m.id === matchId);
  if (!match) return;

  if (match.stage === "group") {
    if (status === "completed") {
      await autoGenerateKnockoutFixturesIfNeeded();
    }
    return;
  }

  if (status !== "completed") {
    // Reset next-stage placeholders if the status was changed back from completed
    if (match.stage === "QF") {
      if (match.matchLabel && match.matchLabel.toLowerCase().includes("1")) {
        const nextMatch = allMatches.find(m => m.stage === "SF" && m.matchLabel && m.matchLabel.toLowerCase().includes("1"));
        if (nextMatch && nextMatch.teamA_id !== "TBD_QF1") {
          await updateMatch(nextMatch.id, { teamA_id: "TBD_QF1", teamA_name: "Winner of QF1" });
          logActivity(`Reset Semi Final 1 Team A placeholder`);
        }
      } else if (match.matchLabel && match.matchLabel.toLowerCase().includes("2")) {
        const nextMatch = allMatches.find(m => m.stage === "SF" && m.matchLabel && m.matchLabel.toLowerCase().includes("1"));
        if (nextMatch && nextMatch.teamB_id !== "TBD_QF2") {
          await updateMatch(nextMatch.id, { teamB_id: "TBD_QF2", teamB_name: "Winner of QF2" });
          logActivity(`Reset Semi Final 1 Team B placeholder`);
        }
      } else if (match.matchLabel && match.matchLabel.toLowerCase().includes("3")) {
        const nextMatch = allMatches.find(m => m.stage === "SF" && m.matchLabel && m.matchLabel.toLowerCase().includes("2"));
        if (nextMatch && nextMatch.teamA_id !== "TBD_QF3") {
          await updateMatch(nextMatch.id, { teamA_id: "TBD_QF3", teamA_name: "Winner of QF3" });
          logActivity(`Reset Semi Final 2 Team A placeholder`);
        }
      } else if (match.matchLabel && match.matchLabel.toLowerCase().includes("4")) {
        const nextMatch = allMatches.find(m => m.stage === "SF" && m.matchLabel && m.matchLabel.toLowerCase().includes("2"));
        if (nextMatch && nextMatch.teamB_id !== "TBD_QF4") {
          await updateMatch(nextMatch.id, { teamB_id: "TBD_QF4", teamB_name: "Winner of QF4" });
          logActivity(`Reset Semi Final 2 Team B placeholder`);
        }
      }
    } else if (match.stage === "SF") {
      const nextMatch = allMatches.find(m => m.stage === "Final");
      if (nextMatch) {
        if (match.matchLabel && match.matchLabel.toLowerCase().includes("1")) {
          if (nextMatch.teamA_id !== "TBD_SF1") {
            await updateMatch(nextMatch.id, { teamA_id: "TBD_SF1", teamA_name: "Winner of SF1" });
            logActivity(`Reset Grand Final Team A placeholder`);
          }
        } else if (match.matchLabel && match.matchLabel.toLowerCase().includes("2")) {
          if (nextMatch.teamB_id !== "TBD_SF2") {
            await updateMatch(nextMatch.id, { teamB_id: "TBD_SF2", teamB_name: "Winner of SF2" });
            logActivity(`Reset Grand Final Team B placeholder`);
          }
        }
      }
    } else if (match.stage === "Final") {
      if (currentSettings.tournamentComplete) {
        await updateSettings({ tournamentComplete: false, championTeam: "" });
        logActivity(`Reset Champion settings`);
      }
    }
    return;
  }

  // Knockout match completed: ensure a winner is determined
  if (scoreA === null || scoreB === null) return;
  if (scoreA === scoreB) {
    showAdminToast("⚠️ Draw score entered for knockout. A winner must be determined.", "warning");
    return;
  }

  const winnerId = scoreA > scoreB ? match.teamA_id : match.teamB_id;
  const winnerName = scoreA > scoreB ? match.teamA_name : match.teamB_name;

  if (match.stage === "QF") {
    if (match.matchLabel && match.matchLabel.toLowerCase().includes("1")) {
      const nextMatch = allMatches.find(m => m.stage === "SF" && m.matchLabel && m.matchLabel.toLowerCase().includes("1"));
      if (nextMatch && (nextMatch.teamA_id !== winnerId || nextMatch.teamA_name !== winnerName)) {
        await updateMatch(nextMatch.id, {
          teamA_id: winnerId,
          teamA_name: winnerName
        });
        logActivity(`Advanced ${winnerName} (QF1 Winner) to Semi Final 1`);
      }
    } else if (match.matchLabel && match.matchLabel.toLowerCase().includes("2")) {
      const nextMatch = allMatches.find(m => m.stage === "SF" && m.matchLabel && m.matchLabel.toLowerCase().includes("1"));
      if (nextMatch && (nextMatch.teamB_id !== winnerId || nextMatch.teamB_name !== winnerName)) {
        await updateMatch(nextMatch.id, {
          teamB_id: winnerId,
          teamB_name: winnerName
        });
        logActivity(`Advanced ${winnerName} (QF2 Winner) to Semi Final 1`);
      }
    } else if (match.matchLabel && match.matchLabel.toLowerCase().includes("3")) {
      const nextMatch = allMatches.find(m => m.stage === "SF" && m.matchLabel && m.matchLabel.toLowerCase().includes("2"));
      if (nextMatch && (nextMatch.teamA_id !== winnerId || nextMatch.teamA_name !== winnerName)) {
        await updateMatch(nextMatch.id, {
          teamA_id: winnerId,
          teamA_name: winnerName
        });
        logActivity(`Advanced ${winnerName} (QF3 Winner) to Semi Final 2`);
      }
    } else if (match.matchLabel && match.matchLabel.toLowerCase().includes("4")) {
      const nextMatch = allMatches.find(m => m.stage === "SF" && m.matchLabel && m.matchLabel.toLowerCase().includes("2"));
      if (nextMatch && (nextMatch.teamB_id !== winnerId || nextMatch.teamB_name !== winnerName)) {
        await updateMatch(nextMatch.id, {
          teamB_id: winnerId,
          teamB_name: winnerName
        });
        logActivity(`Advanced ${winnerName} (QF4 Winner) to Semi Final 2`);
      }
    }
  } else if (match.stage === "SF") {
    const nextMatch = allMatches.find(m => m.stage === "Final");
    if (nextMatch) {
      if (match.matchLabel && match.matchLabel.toLowerCase().includes("1")) {
        if (nextMatch.teamA_id !== winnerId || nextMatch.teamA_name !== winnerName) {
          await updateMatch(nextMatch.id, {
            teamA_id: winnerId,
            teamA_name: winnerName
          });
          logActivity(`Advanced ${winnerName} (SF1 Winner) to Grand Final`);
        }
      } else if (match.matchLabel && match.matchLabel.toLowerCase().includes("2")) {
        if (nextMatch.teamB_id !== winnerId || nextMatch.teamB_name !== winnerName) {
          await updateMatch(nextMatch.id, {
            teamB_id: winnerId,
            teamB_name: winnerName
          });
          logActivity(`Advanced ${winnerName} (SF2 Winner) to Grand Final`);
        }
      }
    }
  } else if (match.stage === "Final") {
    if (currentSettings.championTeam !== winnerName || !currentSettings.tournamentComplete) {
      await updateSettings({
        status: "completed",
        tournamentComplete: true,
        championTeam: winnerName
      });
      logActivity(`🏆 Tournament Complete! Champion: ${winnerName}`);
      showAdminToast(`🏆 Congratulations to ${winnerName}, the Champions!`, "success");
    }
  }
}

// ▶ START MATCH — sets status to "live", resets scores to 0, goes live immediately
window.startMatch = async function(matchId) {
  const btn = event.currentTarget;
  btn.disabled = true; btn.textContent = "Starting...";
  await updateMatch(matchId, { status: "live", teamA_goals: 0, teamB_goals: 0 });
  
  // Hook knockout progression (resets next stage placeholders since status changed from completed to live)
  await checkAndAdvanceKnockoutLocal(matchId, "live", 0, 0);

  const match = allMatches.find(m => m.id === matchId);
  logActivity(`🔴 Match STARTED: ${match?.teamA_name} vs ${match?.teamB_name}`);
  showAdminToast("🔴 Match is now LIVE on the website!", "success");
};

// 🏁 END MATCH — saves final score + MoM, sets status to completed
window.endMatch = async function(matchId) {
  const momPlayer = document.getElementById("score-mom-player")?.value.trim() || null;
  const momTeam   = document.getElementById("score-mom-team")?.value || null;
  
  const match = allMatches.find(m => m.id === matchId);
  if (match && match.stage !== "group" && window._currentScoreA === window._currentScoreB) {
    showAdminToast("⚠️ Knockout matches must have a winner. Ensure score is not a draw.", "error");
    return;
  }

  await updateMatch(matchId, {
    status: "completed",
    teamA_goals: window._currentScoreA ?? 0,
    teamB_goals: window._currentScoreB ?? 0,
    mom_player: momPlayer,
    mom_team: momTeam,
    completedAt: Date.now()
  });
  
  // Hook knockout progression
  await checkAndAdvanceKnockoutLocal(matchId, "completed", window._currentScoreA, window._currentScoreB);
  
  logActivity(`🏁 Match ENDED: ${match?.teamA_name} ${window._currentScoreA}–${window._currentScoreB} ${match?.teamB_name}`);
  showAdminToast("🏁 Match ended! Final score saved.", "success");
  if (typeof confetti !== "undefined") {
    confetti({ particleCount: 150, spread: 90, origin: { y: 0.6 }, colors: ["#005eff", "#f59e0b", "#10b981"] });
  }
};

// 💾 Save score / MoM without changing match status
window.updateScoreOnly = async function(matchId) {
  const btn = event.currentTarget;
  btn.disabled = true; btn.textContent = "Saving...";
  const momPlayer = document.getElementById("score-mom-player")?.value.trim() || null;
  const momTeam   = document.getElementById("score-mom-team")?.value || null;
  
  const match = allMatches.find(m => m.id === matchId);
  if (match && match.stage !== "group" && match.status === "completed" && window._currentScoreA === window._currentScoreB) {
    showAdminToast("⚠️ Knockout matches must have a winner. Ensure score is not a draw.", "error");
    btn.disabled = false;
    btn.textContent = btn.getAttribute("data-label") || "Save";
    return;
  }

  await updateMatch(matchId, {
    teamA_goals: window._currentScoreA ?? 0,
    teamB_goals: window._currentScoreB ?? 0,
    mom_player: momPlayer,
    mom_team: momTeam
  });
  
  // Hook knockout progression
  if (match) {
    await checkAndAdvanceKnockoutLocal(matchId, match.status, window._currentScoreA, window._currentScoreB);
  }

  showAdminToast("✅ Score updated live!", "success");
  logActivity(`Score update: ${window._currentScoreA}–${window._currentScoreB}`);
  btn.disabled = false;
  btn.textContent = btn.getAttribute("data-label") || "Save";
};

// Legacy saveScore kept for backward compat
window.saveScore = async function(matchId) { await window.updateScoreOnly(matchId); };

// ============================================================
// TOP SCORERS
// ============================================================

function renderScorersList() {
  const container = document.getElementById("scorers-list");
  if (!container) return;

  if (allScorers.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚽</div><div class="empty-state-text">No scorers added yet.</div></div>`;
    return;
  }

  const rows = allScorers.map((scorer, i) => `
    <tr>
      <td style="font-weight:700; color:${i===0?'#ffd700':i===1?'#c0c0c0':i===2?'#cd7f32':'#00f0ff'}">${i+1}</td>
      <td class="team-name-cell">${scorer.playerName}</td>
      <td>${scorer.teamName}</td>
      <td style="font-weight:800; color:#f59e0b;">${scorer.goals}</td>
      <td>${scorer.matchesPlayed || "-"}</td>
      <td>
        <div style="display:flex; gap:6px;">
          <button class="admin-btn admin-btn-secondary admin-btn-sm" onclick="editScorer('${scorer.id}', ${scorer.goals}, ${scorer.matchesPlayed})">✏️</button>
          <button class="admin-btn admin-btn-danger admin-btn-sm" onclick="confirmDeleteScorer('${scorer.id}', '${escapeStr(scorer.playerName)}')">🗑️</button>
        </div>
      </td>
    </tr>
  `).join("");

  container.innerHTML = `
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>#</th><th>Player</th><th>Team</th><th>Goals</th><th>Matches</th><th>Actions</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

window.editScorer = function(scorerId, currentGoals, currentMatches) {
  const newGoals = prompt("Enter new goal count:", currentGoals);
  if (newGoals === null) return;
  const newMatches = prompt("Enter matches played:", currentMatches);
  if (newMatches === null) return;

  updateScorer(scorerId, {
    goals: parseInt(newGoals, 10) || 0,
    matchesPlayed: parseInt(newMatches, 10) || 0
  }).then(() => {
    showAdminToast("Scorer updated!", "success");
    logActivity("Updated scorer stats");
  });
};

window.confirmDeleteScorer = function(scorerId, playerName) {
  showConfirmModal("Delete Scorer", `Remove "${playerName}" from scorers list?`, async () => {
    await deleteScorer(scorerId);
    showAdminToast("Scorer removed.", "success");
    logActivity(`Removed scorer "${playerName}"`);
  });
};

// ============================================================
// ANNOUNCEMENTS
// ============================================================

function renderAnnouncementsList() {
  const container = document.getElementById("announcements-list");
  if (!container) return;

  if (allAnnouncements.length === 0) {
    container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📢</div><div class="empty-state-text">No announcements yet.</div></div>`;
    return;
  }

  container.innerHTML = allAnnouncements.map(ann => `
    <div class="admin-card" style="margin-bottom:10px; padding:14px 16px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
        <div style="flex:1;">
          <div style="font-weight:700; color:#ffffff; margin-bottom:4px;">
            ${ann.pinned ? '📌 ' : ''}${ann.title}
          </div>
          <div style="font-size:0.85rem; color:#00f0ff;">${ann.body}</div>
        </div>
        <div style="display:flex; gap:6px; flex-shrink:0;">
          <button class="admin-btn admin-btn-secondary admin-btn-sm" onclick="togglePinAnnouncement('${ann.id}', ${ann.pinned})">
            ${ann.pinned ? '📌 Unpin' : '📌 Pin'}
          </button>
          <button class="admin-btn admin-btn-danger admin-btn-sm" onclick="confirmDeleteAnnouncement('${ann.id}', '${escapeStr(ann.title)}')">🗑️</button>
        </div>
      </div>
    </div>
  `).join("");
}

window.togglePinAnnouncement = async function(annId, currentPinned) {
  await updateAnnouncement(annId, { pinned: !currentPinned });
  showAdminToast(currentPinned ? "Announcement unpinned." : "Announcement pinned!", "success");
};

window.confirmDeleteAnnouncement = function(annId, title) {
  showConfirmModal("Delete Announcement", `Delete "${title}"?`, async () => {
    await deleteAnnouncement(annId);
    showAdminToast("Announcement deleted.", "success");
    logActivity(`Deleted announcement: "${title}"`);
  });
};

// ============================================================
// BRACKET MANAGER
// ============================================================

window.generateKnockoutFixturesHandler = async function() {
  const groupMatches = allMatches.filter(m => m.stage === "group");
  const isGroupStageComplete = groupMatches.length > 0 && groupMatches.every(m => m.status === "completed");

  if (!isGroupStageComplete) {
    showAdminToast("Group stage matches are not fully completed yet.", "error");
    return;
  }

  const standings = calculateStandings(allTeams, allMatches);
  const qualified = getQualifiedTeams(standings, allMatches);

  if (qualified.length !== 8) {
    showAdminToast("Could not find exactly 8 qualified teams. Make sure all group matches are run and completed.", "error");
    return;
  }

  showConfirmModal(
    "Generate Knockout Fixtures",
    "This will auto-schedule the Quarter Finals, Semi Finals, and Grand Final for the 8 qualified teams. Any existing knockout fixtures will be overwritten. Continue?",
    async () => {
      try {
        const btn = document.getElementById("generate-knockouts-btn");
        if (btn) { btn.disabled = true; btn.textContent = "Generating..."; }
        
        await generateKnockoutFixtures(qualified);
        
        logActivity("Generated knockout fixtures for the 8 qualified teams");
        showAdminToast("✅ Knockout fixtures generated successfully!", "success");
        
        // Update tournament status in settings to "knockout"
        await updateSettings({ status: "knockout", currentRound: "Knockout Stage" });
      } catch (err) {
        console.error(err);
        showAdminToast("Failed to generate knockout fixtures: " + err.message, "error");
      }
    }
  );
};

window.resetKnockoutsHandler = function() {
  showConfirmModal(
    "Reset Knockout Stage",
    "This will permanently delete all Quarter Final, Semi Final, and Grand Final fixtures. Group stage fixtures will NOT be affected. Continue?",
    async () => {
      try {
        const btn = document.getElementById("reset-knockouts-btn");
        if (btn) { btn.disabled = true; btn.textContent = "Resetting..."; }
        
        await resetKnockouts();
        
        logActivity("Reset all knockout fixtures");
        showAdminToast("Knockout fixtures deleted.", "success");
        
        // Update settings status back to "group_stage"
        await updateSettings({ status: "group_stage", currentRound: "Group Stage" });
      } catch (err) {
        console.error(err);
        showAdminToast("Failed to reset knockout fixtures: " + err.message, "error");
      }
    }
  );
};

function renderBracketAdmin() {
  const container = document.getElementById("bracket-admin-panel");
  if (!container) return;

  const groupMatches = allMatches.filter(m => m.stage === "group");
  const completedGroupCount = groupMatches.filter(m => m.status === "completed").length;
  const totalGroupCount = groupMatches.length;
  const isGroupStageComplete = totalGroupCount > 0 && completedGroupCount === totalGroupCount;

  const qf = allMatches.filter(m => m.stage === "QF").sort((a,b) => (a.matchLabel || "").localeCompare(b.matchLabel || ""));
  const sf = allMatches.filter(m => m.stage === "SF").sort((a,b) => (a.matchLabel || "").localeCompare(b.matchLabel || ""));
  const final = allMatches.filter(m => m.stage === "Final");

  const hasKnockouts = qf.length > 0 || sf.length > 0 || final.length > 0;

  const makeMatchRow = (match) => {
    if (!match) return `<div class="bracket-slot"><div class="bracket-slot-num">?</div><div class="bracket-slot-team" style="color:#6b7280;">Not set up yet</div></div>`;
    const score = match.status !== "upcoming" ? ` (${match.teamA_goals??'?'}-${match.teamB_goals??'?'})` : "";
    return `
      <div class="bracket-slot">
        <div style="flex:1;">
          <div style="font-size:0.9rem; font-weight:700; color:#ffffff;">${match.teamA_name || 'TBD'} vs ${match.teamB_name || 'TBD'}${score}</div>
          <div style="font-size:0.75rem; color:#00f0ff;">${match.matchLabel} · <span style="text-transform: uppercase;">${match.status}</span></div>
        </div>
        <button class="admin-btn admin-btn-secondary admin-btn-sm" onclick="openEditFixture('${match.id}')">✏️ Edit</button>
      </div>
    `;
  };

  let generatorHtml = "";
  if (!hasKnockouts) {
    if (isGroupStageComplete) {
      generatorHtml = `
        <div class="alert alert-success" style="margin-bottom:16px; border-color:rgba(16,185,129,0.4); background:rgba(16,185,129,0.05);">
          🎉 <strong>Group Stage Complete!</strong> All ${totalGroupCount} group matches have been played. You can now automatically seed the 8 qualified teams and generate the knockout brackets.
        </div>
        <button class="admin-btn admin-btn-gold admin-btn-full" id="generate-knockouts-btn" onclick="generateKnockoutFixturesHandler()" style="margin-bottom:24px;">
          🏆 Generate Knockout Fixtures
        </button>
      `;
    } else {
      generatorHtml = `
        <div class="alert alert-warning" style="margin-bottom:16px; border-color:rgba(245,158,11,0.3); background:rgba(245,158,11,0.04);">
          ⏳ <strong>Group Stage In Progress:</strong> Completed ${completedGroupCount} of ${totalGroupCount || 24} matches. Once all matches are completed, you will be able to generate the knockout fixtures here.
        </div>
        <button class="admin-btn admin-btn-full" disabled style="background:#374151; color:#9ca3af; border:1px solid #4b5563; cursor:not-allowed; margin-bottom:24px;">
          🏆 Generate Knockout Fixtures (Locked)
        </button>
      `;
    }
  } else {
    generatorHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:10px;">
        <span style="font-size:0.875rem; color:var(--text-muted);">Knockout stage is active. Need to restart?</span>
        <button class="admin-btn admin-btn-danger admin-btn-sm" id="reset-knockouts-btn" onclick="resetKnockoutsHandler()">
          🚨 Reset Knockouts
        </button>
      </div>
    `;
  }

  container.innerHTML = `
    ${generatorHtml}

    <h4 style="color:#00f0ff; font-weight:700; margin-bottom:10px;">⚡ Quarter Finals</h4>
    ${makeMatchRow(qf[0])}
    ${makeMatchRow(qf[1])}
    ${makeMatchRow(qf[2])}
    ${makeMatchRow(qf[3])}

    <h4 style="color:#00f0ff; font-weight:700; margin:16px 0 10px;">🏟️ Semi Finals</h4>
    ${makeMatchRow(sf[0])}
    ${makeMatchRow(sf[1])}

    <h4 style="color:#00f0ff; font-weight:700; margin:16px 0 10px;">🏆 Grand Final</h4>
    ${makeMatchRow(final[0])}
  `;
}

// ============================================================
// SETTINGS
// ============================================================

function applySettingsToForm(settings) {
  const fields = {
    "setting-status": settings.status,
    "setting-round": settings.currentRound,
    "setting-banner": settings.bannerMessage,
    "setting-champion": settings.championTeam
  };
  Object.entries(fields).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val || "";
  });

  const showBracket = document.getElementById("setting-show-bracket");
  if (showBracket) showBracket.checked = settings.showBracket !== false;

  const complete = document.getElementById("setting-complete");
  if (complete) complete.checked = !!settings.tournamentComplete;
}

// ============================================================
// TEAM DROPDOWNS
// ============================================================

function populateTeamDropdowns() {
  const dropdowns = [
    "fix-team-a",
    "fix-team-b",
    "score-mom-team"
  ];

  const options = `<option value="">Select team...</option>` +
    allTeams.map(t => `<option value="${t.id}">${t.name} (Group ${t.group})</option>`).join("");

  dropdowns.forEach(id => {
    const el = document.getElementById(id);
    if (el && el.tagName === "SELECT") {
      el.innerHTML = options;
    }
  });
}

// ============================================================
// ADMIN UI UTILITIES
// ============================================================

function showAdminToast(message, type = "default") {
  let container = document.getElementById("admin-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "admin-toast-container";
    container.style.cssText = "position:fixed; bottom:24px; right:16px; z-index:9999; display:flex; flex-direction:column; gap:8px;";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  const colors = { success: "#10b981", error: "#ef4444", warning: "#f59e0b", default: "#005eff" };
  toast.style.cssText = `background:#1a1035; border:1px solid #2d1f6e; border-left:3px solid ${colors[type] || colors.default}; border-radius:10px; padding:12px 16px; max-width:300px; font-size:0.875rem; color:#ffffff; font-family:'Poppins',sans-serif; animation:toast-slide-in 0.3s ease; box-shadow:0 8px 24px rgba(0,0,0,0.4);`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = "toast-slide-out 0.3s ease forwards";
    setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 300);
  }, 3500);
}

function showConfirmModal(title, text, onConfirm) {
  let overlay = document.getElementById("confirm-overlay");
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "confirm-overlay";
    overlay.className = "confirm-modal-overlay";
    overlay.innerHTML = `
      <div class="confirm-modal">
        <div class="confirm-modal-title" id="cm-title"></div>
        <div class="confirm-modal-text" id="cm-text"></div>
        <div class="confirm-modal-actions">
          <button class="admin-btn admin-btn-secondary" id="cm-cancel">Cancel</button>
          <button class="admin-btn admin-btn-danger" id="cm-confirm">Delete</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
  }

  document.getElementById("cm-title").textContent = title;
  document.getElementById("cm-text").textContent = text;
  overlay.style.display = "flex";

  const confirmBtn = document.getElementById("cm-confirm");
  const cancelBtn = document.getElementById("cm-cancel");

  // Clone to remove old listeners
  const newConfirm = confirmBtn.cloneNode(true);
  const newCancel = cancelBtn.cloneNode(true);
  confirmBtn.parentNode.replaceChild(newConfirm, confirmBtn);
  cancelBtn.parentNode.replaceChild(newCancel, cancelBtn);

  newConfirm.textContent = title.toLowerCase().includes("delete") ? "Delete" : "Confirm";
  newConfirm.addEventListener("click", async () => {
    overlay.style.display = "none";
    if (typeof onConfirm === "function") await onConfirm();
  });
  newCancel.addEventListener("click", () => {
    overlay.style.display = "none";
  });
}

// ============================================================
// HELPER UTILITIES
// ============================================================

function setEl(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function escapeStr(str) {
  return (str || "").replace(/'/g, "\\'").replace(/\\/g, "\\\\");
}
// ============================================================
// FACTORY RESET HANDLER
// ============================================================
const factoryResetBtn = document.getElementById("factory-reset-btn");
if (factoryResetBtn) {
  factoryResetBtn.addEventListener("click", async () => {
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    const promptAns = prompt(`🚨 DANGER ZONE 🚨\n\nThis will permanently delete all teams, fixtures, scorers, and announcements, and reset all settings.\n\nType the code [ ${code} ] below to confirm:`);
    
    if (promptAns !== code) {
      if (promptAns !== null) alert("Incorrect code. Factory reset cancelled.");
      return;
    }
    
    if (confirm("Are you ABSOLUTELY sure? This action cannot be undone.")) {
      factoryResetBtn.disabled = true;
      factoryResetBtn.textContent = "⏳ Wiping database...";
      try {
        await factoryReset();
        alert("✅ Factory Reset Complete. The system is now blank.");
        window.location.reload();
      } catch (err) {
        console.error("Factory Reset Error", err);
        alert("❌ Error during factory reset. Check console.");
        factoryResetBtn.disabled = false;
        factoryResetBtn.textContent = "🚨 Factory Reset Tournament";
      }
    }
  });
}

// ============================================================
// FACTORY RESET & SEED AFC TOURNAMENT HANDLER
// ============================================================
const factoryResetSeedBtn = document.getElementById("factory-reset-seed-btn");
if (factoryResetSeedBtn) {
  factoryResetSeedBtn.addEventListener("click", async () => {
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    const promptAns = prompt(`🚨 SEED NEW TOURNAMENT 🚨\n\nThis will permanently delete all existing data, reset settings, and populate the database with the 16 teams for the Champions Cup 2026.\n\nType the code [ ${code} ] below to confirm:`);
    
    if (promptAns !== code) {
      if (promptAns !== null) alert("Incorrect code. Seeding cancelled.");
      return;
    }
    
    if (confirm("Are you ABSOLUTELY sure? This will overwrite the current database contents.")) {
      factoryResetSeedBtn.disabled = true;
      factoryResetSeedBtn.textContent = "⏳ Seeding tournament...";
      try {
        await seedAFCTournament();
        alert("✅ Champions Cup 2026 seeded successfully! 16 teams added in Groups A, B, C, and D.");
        window.location.reload();
      } catch (err) {
        console.error("Seeding Error", err);
        alert("❌ Error during seeding. Check console.");
        factoryResetSeedBtn.disabled = false;
        factoryResetSeedBtn.textContent = "🚨 Factory Reset & Setup AFC Tournament";
      }
    }
  });
}

// ============================================================
// GALLERY MANAGER
// ============================================================
function renderGalleryList() {
  const tbody = document.getElementById("gallery-list-tbody");
  if (!tbody) return;

  if (allPhotos.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="3" class="empty-state">
          <div class="empty-state-icon">📸</div>
          <div class="empty-state-text">No photos uploaded yet.</div>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = allPhotos.map(photo => `
    <tr>
      <td>
        <img src="${escapeStr(photo.url)}" alt="${escapeStr(photo.caption)}" style="width: 80px; height: 60px; object-fit: cover; border-radius: 4px;" onerror="this.src='https://placehold.co/80x60?text=Error'"/>
      </td>
      <td>${escapeStr(photo.caption)}</td>
      <td>
        <button class="admin-btn admin-btn-danger admin-btn-sm" onclick="confirmDeletePhoto('${photo.id}', '${escapeStr(photo.caption)}')">🗑️ Delete</button>
      </td>
    </tr>
  `).join("");
}

window.confirmDeletePhoto = function(photoId, caption) {
  showConfirmModal(
    "Delete Photo",
    `Are you sure you want to delete the photo "${caption}"?`,
    async () => {
      await deleteGalleryPhoto(photoId);
      logActivity(`Deleted photo: "${caption}"`);
      showAdminToast("Photo deleted!", "success");
    }
  );
};
