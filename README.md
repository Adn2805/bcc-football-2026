# AFC Football League Management System

A premium, real-time sports tournament management system designed and developed by **Mohammed Adnan** ([@__adnan__28](https://www.instagram.com/__adnan__28?igsh=MWVrbDIwc3R4MjBvNQ==)) as a custom freelance project for hosting a 16-team football tournament in Ambur.

The application features a sleek, dark-mode glassmorphic user interface fully optimized for mobile devices (iOS/Android) and laptops, backed by a real-time cloud database to sync scores and standings instantly to viewers.

---

## 🏆 Freelance Achievement & Project Impact
*   **Commercial Freelance Project:** This application was commissioned as a custom freelance project for a real-world local football tournament.
*   **Paid Engagement:** Contracted and successfully paid for designing, building, and deploying the complete software solution.
*   **Real-World Production Use:** Used live on-turf by organizers and referees to enter scores, and followed by hundreds of local fans and players to track real-time standings and qualifiers.
*   **Production Deployment:** Delivered end-to-end deployment pipelines (Vercel & Firebase Firestore) with robust synchronization.

---

## 🚀 Live Site & Deployment
- **Live Vercel Site:** [https://bcc-football-2026.vercel.app](https://bcc-football-2026.vercel.app)
- **Source Code Repository:** [https://github.com/Adn2805/bcc-football-2026](https://github.com/Adn2805/bcc-football-2026)

---

## 🌟 Key Features

### 1. 8-Team Knockout Bracket (Quarter-Final Tree)
- Automatically calculates group standings and seeds the top 8 qualifying teams (top 2 from Groups A, B, C, and D).
- Group Winners are seeded 1–4, and Group Runners-up are seeded 5–8 based on their overall records.
- Auto-schedules matches based on standard seed pairings:
  - **Quarter Final 1 (QF1):** Seed 1 vs Seed 8 (Winner goes to SF1).
  - **Quarter Final 2 (QF2):** Seed 2 vs Seed 7 (Winner goes to SF2).
  - **Quarter Final 3 (QF3):** Seed 3 vs Seed 6 (Winner goes to SF2).
  - **Quarter Final 4 (QF4):** Seed 4 vs Seed 5 (Winner goes to SF1).
  - **Semi Final 1 (SF1):** Winner of QF1 vs Winner of QF4.
  - **Semi Final 2 (SF2):** Winner of QF2 vs Winner of QF3.
  - **Grand Final:** Winner of SF1 vs Winner of SF2.
- Dimmed visual styling for placeholder matchups (`Winner of QF1`, `Winner of SF1`, etc.).

### 2. Automatic Winner Progression & Rollbacks
- **Real-Time Seeding:** Marking a QF or SF match completed in the Admin Panel automatically updates the next stage's team slot in the database.
- **Victory Crowning:** Completing the Grand Final automatically triggers victory settings, setting the champion and displaying home page banners.
- **Self-Healing Rollbacks:** Reverting a completed match back to "live" or "upcoming" automatically clears the advanced team and restores the placeholder names.

### 3. Interactive Standings & Points Table
- Live calculation of W/D/L/GF/GA/GD/Points for Groups A, B, C, and D based on completed match scores.
- Highlights the top 2 teams in each group with a green boundary and "Q" badge.
- **Mobile-Responsive Sticky Columns:** Rank (`#`) and `Team` name freeze on the left while users horizontally swipe standings statistics on narrow mobile screens.

### 4. Admin Live Scoring Control Panel
- Live score clickers ($+$ / $-$ buttons) for matching goals.
- Kick off controls (marking matches as "Live", resetting scores to 0).
- Real-time global notifications: Triggers toast popups showing `⚽ GOAL FOR TEAM!`, `🔴 MATCH IS LIVE!`, or `🏁 FULL TIME RESULT!` to all viewers on the site instantly without reload.
- Save Man of the Match awards and edit fixtures.
- **Factory Reset & Seed Button:** Single-click database seeder to reset and pre-populate the 16 teams into Groups A, B, C, D as shown on the tournament notice.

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
