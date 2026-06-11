/**
 * app.js
 * Shared Public Page Utilities for BCC Football Tournament 2026
 *
 * Includes: nav, countdown, toast notifications, skeletons,
 * back-to-top, match card rendering, WhatsApp share, calendar download, QR code
 */

import { SITE_URL, TOURNAMENT_DATE } from "./firebase-config.js";
import { onMatchesSnapshot } from "./db.js?v=7";

// ============================================================
// NAVIGATION
// ============================================================

/**
 * Initialize sticky navbar with hamburger menu for mobile
 * Call on every page
 */
export function initNav() {
  const hamburger = document.getElementById("nav-hamburger");
  const mobileMenu = document.getElementById("mobile-menu");
  const overlay = document.getElementById("nav-overlay");

  if (!hamburger || !mobileMenu) return;

  const toggleMenu = () => {
    const isOpen = mobileMenu.classList.toggle("open");
    hamburger.classList.toggle("open", isOpen);
    if (overlay) overlay.style.display = isOpen ? "block" : "none";
    document.body.style.overflow = isOpen ? "hidden" : "";
  };

  hamburger.addEventListener("click", toggleMenu);
  if (overlay) overlay.addEventListener("click", toggleMenu);

  // Close on nav link click
  mobileMenu.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      mobileMenu.classList.remove("open");
      hamburger.classList.remove("open");
      if (overlay) overlay.style.display = "none";
      document.body.style.overflow = "";
    });
  });

  // Highlight active nav link
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a, .mobile-menu a").forEach(link => {
    const href = link.getAttribute("href") || "";
    const page = href.split("/").pop();
    if (page === currentPage || (currentPage === "" && page === "index.html")) {
      link.classList.add("active");
    }
  });
}

// ============================================================
// TICKER BANNER
// ============================================================

/**
 * Show scrolling banner message if set in settings
 * @param {string} message - The banner message text
 */
export function showBanner(message) {
  const wrap = document.getElementById("ticker-wrap");
  const content = document.getElementById("ticker-content");
  if (!wrap || !content) return;

  if (message && message.trim()) {
    content.textContent = message;
    wrap.classList.add("active");
  } else {
    wrap.classList.remove("active");
  }
}

// ============================================================
// COUNTDOWN TIMER
// ============================================================

/**
 * Start a live countdown timer to the tournament date
 * Updates every second in the DOM elements: #cd-days, #cd-hours, #cd-mins, #cd-secs
 */
export function startCountdown() {
  const daysEl = document.getElementById("cd-days");
  const hoursEl = document.getElementById("cd-hours");
  const minsEl = document.getElementById("cd-mins");
  const secsEl = document.getElementById("cd-secs");
  const countdownEl = document.getElementById("countdown");

  if (!daysEl) return;

  const update = () => {
    const now = new Date();
    const diff = TOURNAMENT_DATE - now;

    if (diff <= 0) {
      // Tournament has started
      if (countdownEl) {
        countdownEl.innerHTML = `<div style="font-size:1.2rem; font-weight:700; color: var(--accent-gold); padding: 16px;">🏆 Tournament Day is HERE! Good Luck to all teams!</div>`;
      }
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);

    daysEl.textContent = String(days).padStart(2, "0");
    hoursEl.textContent = String(hours).padStart(2, "0");
    minsEl.textContent = String(mins).padStart(2, "0");
    secsEl.textContent = String(secs).padStart(2, "0");
  };

  update();
  setInterval(update, 1000);
}

// ============================================================
// TOAST NOTIFICATIONS
// ============================================================

let toastContainer = null;

/**
 * Get or create toast container
 */
function getToastContainer() {
  if (!toastContainer) {
    toastContainer = document.getElementById("toast-container");
    if (!toastContainer) {
      toastContainer = document.createElement("div");
      toastContainer.className = "toast-container";
      toastContainer.id = "toast-container";
      document.body.appendChild(toastContainer);
    }
  }
  return toastContainer;
}

/**
 * Show a toast notification
 * @param {string} message - Message to show
 * @param {string} type - "default" | "live" | "success" | "warning"
 * @param {number} duration - Duration in ms (default 4000)
 */
export function showToast(message, type = "default", duration = 4000) {
  const container = getToastContainer();
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("hide");
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, duration);
}

// ============================================================
// LOADING SKELETONS
// ============================================================

/**
 * Show loading skeleton cards in a container
 * @param {string} containerId - ID of the container element
 * @param {number} count - Number of skeleton cards to show
 */
export function showSkeletons(containerId, count = 3) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = Array.from({ length: count }, () => `
    <div class="skeleton-card skeleton" style="border-radius:12px; margin-bottom:12px;"></div>
  `).join("");
}

// ============================================================
// BACK TO TOP
// ============================================================

/**
 * Initialize floating "back to top" button
 */
export function initBackToTop() {
  const btn = document.getElementById("back-to-top");
  if (!btn) return;

  window.addEventListener("scroll", () => {
    if (window.scrollY > 400) {
      btn.classList.add("visible");
    } else {
      btn.classList.remove("visible");
    }
  });

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// ============================================================
// MATCH CARD RENDERING
// ============================================================

/**
 * Render a match fixture card HTML
 * @param {Object} match - Match data from Firestore
 * @returns {string} HTML string
 */
export function renderMatchCard(match) {
  const statusBadge = match.status === "live"
    ? `<span class="badge badge-live">LIVE</span>`
    : match.status === "completed"
    ? `<span class="badge badge-completed">COMPLETED</span>`
    : `<span class="badge badge-upcoming">UPCOMING</span>`;

  const scoreOrVs = match.status === "upcoming"
    ? `<div class="match-score-box"><span class="match-vs">VS</span></div>`
    : `<div class="match-score-box">
        <span class="match-score">${match.teamA_goals ?? "-"}</span>
        <span class="match-score-sep">—</span>
        <span class="match-score">${match.teamB_goals ?? "-"}</span>
      </div>`;

  const groupBadge = match.group
    ? `<span class="group-badge group-${(match.group || '').toLowerCase()}">${match.group}</span>`
    : "";

  const whatsappBtn = match.status === "completed"
    ? `<button class="whatsapp-btn" onclick="shareWhatsApp('${match.id}', '${escapeAttr(match.teamA_name)}', '${escapeAttr(match.teamB_name)}', ${match.teamA_goals}, ${match.teamB_goals}, '${escapeAttr(match.matchLabel)}')">
        📱 Share
      </button>`
    : "";

  const calendarBtn = match.status === "upcoming"
    ? `<button class="calendar-btn" onclick="addToCalendar('${escapeAttr(match.matchLabel)}', '${match.date}', '${match.time}', '${escapeAttr(match.venue)}')">
        📅 Add to Calendar
      </button>`
    : "";

  const clickable = match.status === "completed"
    ? `onclick="window.location.href='match.html?id=${match.id}'" style="cursor:pointer;"`
    : "";

  return `
    <div class="match-card ${match.status === 'live' ? 'live' : ''} fade-in" data-match-id="${match.id}" data-status="${match.status}" data-stage="${match.stage}" data-group="${match.group || ''}" ${clickable}>
      <div class="match-card-header">
        <div style="display:flex; align-items:center; gap:8px;">
          ${groupBadge}
          <span class="match-label">${match.matchLabel || ""}</span>
        </div>
        ${statusBadge}
      </div>
      <div class="match-teams">
        <div class="match-team">
          <div class="match-team-name">${match.teamA_name || "TBD"}</div>
        </div>
        ${scoreOrVs}
        <div class="match-team">
          <div class="match-team-name">${match.teamB_name || "TBD"}</div>
        </div>
      </div>
      <div class="match-card-footer">
        <div class="match-meta">
          ${match.date ? `<span class="match-meta-item">📅 ${formatDate(match.date)}</span>` : ''}
          ${match.time ? `<span class="match-meta-item">🕐 ${match.time}</span>` : ''}
          ${match.venue ? `<span class="match-meta-item">📍 ${match.venue}</span>` : ''}
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          ${whatsappBtn}
          ${calendarBtn}
        </div>
      </div>
      ${match.mom_player ? `
        <div style="margin-top:10px; padding-top:10px; border-top:1px solid var(--border-color); display:flex; align-items:center; gap:8px;">
          <span style="font-size:1rem;">⭐</span>
          <span style="font-size:0.8rem; color:var(--accent-gold); font-weight:600;">Man of the Match:</span>
          <span style="font-size:0.8rem; color:var(--text-primary);">${match.mom_player}</span>
          ${match.mom_team ? `<span style="font-size:0.75rem; color:var(--text-muted);">(${match.mom_team})</span>` : ''}
        </div>
      ` : ''}
    </div>
  `;
}

// ============================================================
// LIVE MATCH DETECTION FOR TOAST
// ============================================================

const prevMatchStates = {}; // { id: { status, teamA_goals, teamB_goals } }

/**
 * Detect live match events and show rich toast alerts
 */
export function detectLiveMatches(matches) {
  matches.forEach(match => {
    const prevState = prevMatchStates[match.id];
    
    // Store initial state on page load/first snapshot and skip notification
    if (!prevState) {
      prevMatchStates[match.id] = {
        status: match.status,
        teamA_goals: Number(match.teamA_goals) || 0,
        teamB_goals: Number(match.teamB_goals) || 0
      };
      return;
    }
    
    // 1. Kickoff Notification
    if (match.status === "live" && prevState.status !== "live") {
      showToast(
        `<strong>🔴 MATCH IS LIVE!</strong><br>${match.teamA_name} vs ${match.teamB_name} has kicked off!`,
        "live",
        8000
      );
    }
    
    // 2. Goal Alerts
    if (match.status === "live" && prevState.status === "live") {
      const currentA = Number(match.teamA_goals) || 0;
      const currentB = Number(match.teamB_goals) || 0;
      const prevA = prevState.teamA_goals;
      const prevB = prevState.teamB_goals;
      
      if (currentA > prevA) {
        showToast(
          `<strong>⚽ GOAL FOR ${match.teamA_name.toUpperCase()}!</strong><br>Score: ${match.teamA_name} ${currentA} – ${currentB} ${match.teamB_name}`,
          "success",
          8000
        );
      } else if (currentB > prevB) {
        showToast(
          `<strong>⚽ GOAL FOR ${match.teamB_name.toUpperCase()}!</strong><br>Score: ${match.teamA_name} ${currentA} – ${currentB} ${match.teamB_name}`,
          "success",
          8000
        );
      }
    }
    
    // 3. Full Time Notification
    if (match.status === "completed" && prevState.status === "live") {
      showToast(
        `<strong>🏁 FULL TIME RESULT!</strong><br>${match.teamA_name} ${match.teamA_goals} – ${match.teamB_goals} ${match.teamB_name}`,
        "success",
        10000
      );
    }
    
    // Update stored state
    prevMatchStates[match.id] = {
      status: match.status,
      teamA_goals: Number(match.teamA_goals) || 0,
      teamB_goals: Number(match.teamB_goals) || 0
    };
  });
}

// ============================================================
// WHATSAPP SHARE
// ============================================================

/**
 * Share match result via WhatsApp
 */
window.shareWhatsApp = function(matchId, teamA, teamB, goalsA, goalsB, label) {
  const text = encodeURIComponent(
    `⚽ BCC Football Tournament 2026\n${teamA} ${goalsA} — ${goalsB} ${teamB}\n📌 ${label}\n🔗 View: ${SITE_URL}/match.html?id=${matchId}`
  );
  window.open(`https://wa.me/?text=${text}`, "_blank");
};

// ============================================================
// ADD TO CALENDAR (.ics)
// ============================================================

/**
 * Generate and download an .ics calendar event
 */
window.addToCalendar = function(title, date, time, venue) {
  // Parse date and time
  const [year, month, day] = date.split("-");
  const timeMatch = time.match(/(\d+):(\d+)\s?(AM|PM)/i);
  let hour = parseInt(timeMatch?.[1] || "9", 10);
  const minute = parseInt(timeMatch?.[2] || "0", 10);
  const isPM = (timeMatch?.[3] || "").toUpperCase() === "PM";
  if (isPM && hour !== 12) hour += 12;
  if (!isPM && hour === 12) hour = 0;

  const pad = n => String(n).padStart(2, "0");
  const dtStart = `${year}${month}${day}T${pad(hour)}${pad(minute)}00`;
  const dtEnd = `${year}${month}${day}T${pad(hour + 1)}${pad(minute)}00`;

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BCC Football Tournament 2026//EN",
    "BEGIN:VEVENT",
    `DTSTART;TZID=Asia/Kolkata:${dtStart}`,
    `DTEND;TZID=Asia/Kolkata:${dtEnd}`,
    `SUMMARY:${title} - BCC Football 2026`,
    `DESCRIPTION:BCC Football Tournament 2026 organized by Taw Boyz`,
    `LOCATION:${venue}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\n");

  const blob = new Blob([ics], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `bcc-football-${title.replace(/[^a-z0-9]/gi, "-")}.ics`;
  a.click();
  URL.revokeObjectURL(url);
};

// ============================================================
// QR CODE GENERATOR
// ============================================================

/**
 * Generate QR code for website URL using qrcode.js CDN
 * @param {string} elementId - ID of the element to render QR into
 * @param {string} url - URL to encode
 */
export function generateQRCode(elementId, url) {
  const el = document.getElementById(elementId);
  if (!el) return;

  // Use qrcode-generator via CDN (loaded in HTML)
  if (typeof QRCode !== "undefined") {
    el.innerHTML = "";
    new QRCode(el, {
      text: url || SITE_URL,
      width: 150,
      height: 150,
      colorDark: "#005eff",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M
    });
  }
}

// ============================================================
// UTILITY HELPERS
// ============================================================

/**
 * Format date string "YYYY-MM-DD" to "7 June 2026"
 * @param {string} dateStr
 * @returns {string} formatted date
 */
export function formatDate(dateStr) {
  if (!dateStr) return "";
  try {
    const [year, month, day] = dateStr.split("-");
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${parseInt(day)} ${months[parseInt(month) - 1]} ${year}`;
  } catch {
    return dateStr;
  }
}

/**
 * Sort matches: LIVE first → UPCOMING by date/time → COMPLETED newest first
 * @param {Array} matches
 * @returns {Array} sorted
 */
export function sortMatches(matches) {
  return [...matches].sort((a, b) => {
    const order = { live: 0, upcoming: 1, completed: 2 };
    const aOrder = order[a.status] ?? 3;
    const bOrder = order[b.status] ?? 3;
    if (aOrder !== bOrder) return aOrder - bOrder;

    // Same status
    if (a.status === "completed") {
      // 1. Sort by completedAt descending if present
      const compA = a.completedAt || 0;
      const compB = b.completedAt || 0;
      if (compA && compB) return compB - compA;
      if (compA) return -1;
      if (compB) return 1;

      // 2. Fallback to match number descending (e.g. Match 3 before Match 2)
      const numA = parseInt(a.matchLabel?.match(/(?:Match|Final|QF|SF)\s*(\d+)/i)?.[1] || a.matchLabel?.match(/(\d+)/)?.[0] || 0, 10);
      const numB = parseInt(b.matchLabel?.match(/(?:Match|Final|QF|SF)\s*(\d+)/i)?.[1] || b.matchLabel?.match(/(\d+)/)?.[0] || 0, 10);
      if (numA !== numB) return numB - numA;

      // 3. Fallback to createdAt descending
      const createA = a.createdAt?.seconds || 0;
      const createB = b.createdAt?.seconds || 0;
      if (createA !== createB) return createB - createA;

      // 4. Fallback to date+time descending
      return (b.date + b.time).localeCompare(a.date + a.time);
    }
    return (a.date + a.time).localeCompare(b.date + b.time);
  });
}

/**
 * Escape string for use in HTML attribute
 */
function escapeAttr(str) {
  return (str || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");
}

/**
 * Get team stats (W/D/L/Pts) from completed matches
 * @param {string} teamId
 * @param {Array} matches
 * @returns {Object} { W, D, L, Pts, GF, GA }
 */
export function getTeamStats(teamId, matches) {
  const stats = { W: 0, D: 0, L: 0, Pts: 0, GF: 0, GA: 0 };
  const completed = matches.filter(
    m => m.status === "completed" &&
    (m.teamA_id === teamId || m.teamB_id === teamId)
  );

  completed.forEach(m => {
    const isA = m.teamA_id === teamId;
    const myGoals = isA ? Number(m.teamA_goals) : Number(m.teamB_goals);
    const theirGoals = isA ? Number(m.teamB_goals) : Number(m.teamA_goals);
    stats.GF += myGoals;
    stats.GA += theirGoals;
    if (myGoals > theirGoals) { stats.W++; stats.Pts += 3; }
    else if (myGoals < theirGoals) { stats.L++; }
    else { stats.D++; stats.Pts++; }
  });
  return stats;
}

// Start global live match notification listener
try {
  onMatchesSnapshot((matches) => {
    detectLiveMatches(matches);
  });
} catch (e) {
  console.error("Failed to start global live match listener:", e);
}
