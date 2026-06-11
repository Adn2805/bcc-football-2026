# BCC Football Tournament 2026  Management System

A premium, real-time sports tournament management system designed and developed by me "Mohammed Adnan" ([@__adnan__28](https://www.instagram.com/__adnan__28?igsh=MWVrbDIwc3R4MjBvNQ==))** as a custom freelance project for hosting a 12-team football tournament in Ambur.

The application features a sleek, dark-mode glassmorphic user interface fully optimized for mobile devices (iOS/Android) and laptops, backed by a real-time cloud database to sync scores and standings instantly to viewers.

---

## 🚀 Live Site & Deployment
- **Live Vercel Site:** [https://bcc-football-2026.vercel.app](https://bcc-football-2026.vercel.app)
- **Source Code Repository:** [https://github.com/Adn2805/bcc-football-2026](https://github.com/Adn2805/bcc-football-2026)

---

## 🌟 Key Features

### 1. UCL-Style Knockout Bracket
- Automatically calculates group standings and seeds the top 6 qualifying teams (Seeds 1–6).
- Auto-schedules matches based on seed pairings:
  - **Quarter Final 1 (QF1):** Seed 3 vs Seed 4 (Winner goes to SF2).
  - **Quarter Final 2 (QF2):** Seed 5 vs Seed 6 (Winner goes to SF1).
  - **Semi Final 1 (SF1):** Seed 1 vs Winner of QF2.
  - **Semi Final 2 (SF2):** Seed 2 vs Winner of QF1.
  - **Grand Final:** Winner of SF1 vs Winner of SF2.
- Dimmed visual styling for placeholder matchups (`Winner of QF1`, `Winner of SF1`, etc.).

### 2. Automatic Winner Progression & Rollbacks
- **Real-Time Seeding:** Marking a QF or SF match completed in the Admin Panel automatically updates the next stage's team slot in the database.
- **Victory crowning:** Completing the Grand Final automatically triggers victory settings, setting the champion and displaying home page banners.
- **Self-Healing Rollbacks:** Reverting a completed match back to "live" or "upcoming" automatically clears the advanced team and restores the placeholder names.

### 3. Interactive Standings & Points Table
- Live calculation of W/D/L/GF/GA/GD/Points for Groups A, B, and C based on completed match scores.
- Highlights the top 2 teams in each group with a green boundary and "Q" badge.
- **Mobile-Responsive Sticky columns:** Rank (`#`) and `Team` name freeze on the left while users horizontally swipe standings statistics on narrow mobile screens.

### 4. Admin Live Scoring Control Panel
- Live score clickers ($+$ / $-$ buttons) for matching goals.
- Kick off controls (marking matches as "Live", resetting scores to 0).
- Real-time global notifications: Triggers toast popups showing `⚽ GOAL FOR TEAM!`, `🔴 MATCH IS LIVE!`, or `🏁 FULL TIME RESULT!` to all viewers on the site instantly without reload.
- Save Man of the Match awards and edit fixtures.

### 5. Tournament Statistics & Custom Modules
- **Top Scorers:** Real-time leaderboard for Golden Boot candidates.
- **Stats Page:** General analytics (total goals, averages, wins, matches played).
- **Gallery Manager:** Upload action shots from devices directly to a Firestore-backed gallery grid.
- **Scrolling Banner Ticker:** Broadcast important news across the top of all public pages in real-time.

---

## 🛠️ Tech Stack
- **Frontend:** Vanilla HTML5, CSS3, JavaScript (ES6 Modules).
- **Database:** Google Firebase Cloud Firestore (Real-time web sockets).
- **Hosting & CI/CD:** Vercel (connected to GitHub for automated build previews).

---

## ⚙️ Deployment & Update Procedure

### How to Update & Push Code
1. Install Git on your system.
2. Clone or modify files in the `public` directory.
3. Run standard git commands to commit and push changes:
   ```bash
   git add .
   git commit -m "Update message"
   git push origin main
   ```

### Vercel Hosting Configuration
- Vercel automatically deploys the website on every push to the `main` branch.
- **Important Settings on Vercel Dashboard:**
  - **Root Directory:** Make sure it is set to **`public`** so the website launches from the correct folder.
  - **Clean URLs:** Handled automatically by the project's root `vercel.json` file.
