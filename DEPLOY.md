# BCC Football Tournament 2026 — Deployment Guide

## Prerequisites

Before deploying, make sure you have completed everything in SETUP.md:
- ✅ Firebase project created (`bcc-football-2026`)
- ✅ Firestore database enabled (asia-south1)
- ✅ Email/Password auth enabled
- ✅ Your `firebaseConfig` is pasted into `public/js/firebase-config.js`
- ✅ Firebase CLI installed (`npm install -g firebase-tools`)
- ✅ You are logged in (`firebase login`)

---

## Step 1: Open the Project Folder in Terminal

Open **Command Prompt** or **PowerShell**, then navigate to your project:

```bash
cd C:\path\to\bcc-football-2026
```
*(Replace the path with where you saved the project folder)*

---

## Step 2: Initialize Firebase (First Time Only)

If you haven't done this yet:

```bash
firebase init
```

When prompted:
- Select **Firestore** and **Hosting** (use SPACE to select, ENTER to confirm)
- Choose your `bcc-football-2026` project
- Firestore rules file: press ENTER (keep default `firestore.rules`)
- Firestore indexes file: press ENTER (keep default `firestore.indexes.json`)
- Public directory: type `public` then ENTER
- Single-page app: type `n` then ENTER
- GitHub auto-deploy: type `n` then ENTER

---

## Step 3: Deploy Everything

```bash
firebase deploy
```

This deploys:
- **Hosting**: All files in the `/public` folder go live
- **Firestore Rules**: Security rules are applied to your database
- **Firestore Indexes**: Composite indexes for efficient queries

**Expected output:**
```
✔  Deploy complete!

Project Console: https://console.firebase.google.com/project/bcc-football-2026/overview
Hosting URL: https://bcc-football-2026.web.app
```

---

## Step 4: Deploy Only Hosting (Future Updates)

After making changes to HTML/CSS/JS files:

```bash
firebase deploy --only hosting
```

---

## Step 5: Deploy Only Rules (If You Change Security Rules)

```bash
firebase deploy --only firestore:rules
```

---

## Step 6: Create Your Admin Account

1. Go to **Firebase Console** → https://console.firebase.google.com
2. Open your `bcc-football-2026` project
3. Click **Authentication** → **Users** tab
4. Click **Add user**
5. Enter:
   - Email: `your-email@gmail.com`
   - Password: (choose a strong password)
6. Click **Add user**

---

## Step 7: Access the Admin Panel

1. Open your browser
2. Go to: `https://bcc-football-2026.web.app/admin-login.html`
3. Enter the email and password from Step 6
4. Click **Sign In**
5. You'll be taken to the **Admin Panel**

> ⚠️ Bookmark this URL or save it privately. There is no link to admin login from any public page.

---

## Step 8: Initial Setup in Admin Panel

After logging in, follow this order:

### A. Configure Settings
1. Go to **Settings** in the sidebar
2. Set **Tournament Status** to "Registration Open"
3. Set a **Banner Message** like "Registration open! Call 74180 80710"
4. Click **Save Settings**

### B. Add All 12 Teams
1. Go to **Teams Manager**
2. Add 4 teams for **Group A**, 4 for **Group B**, 4 for **Group C**
3. Use the "Group" dropdown to assign each team correctly

### C. Generate Fixtures
1. Go to **Fixtures Manager**
2. Click **"Generate Group Stage Fixtures"**
3. This creates all 18 group stage matches automatically
4. Then manually edit each fixture to set the correct times

### D. Update Times
1. In **Fixtures Manager**, click ✏️ on each fixture
2. Set the correct time for each match (e.g., 09:00 AM, 10:30 AM, etc.)
3. Save each fixture

---

## How to Enter Scores on Match Day

1. Log in to admin panel: `https://bcc-football-2026.web.app/admin-login.html`
2. Go to **Enter Scores** in the sidebar
3. Click the match you want to update
4. When the match starts: set Status to **Live** → click **Save Score**
5. Use the **+** and **−** buttons to update goals as they happen
6. After the match: set Status to **Completed** → enter Man of the Match → click **Save Score**
7. ✅ All 1000+ public viewers see the update within 1-2 seconds!

---

## How to Post an Announcement

1. Go to **Announcements** in admin sidebar
2. Enter a Title and Message body
3. Check "Pin to top" if it's important
4. Click **Publish Announcement**
5. It immediately appears on the public home page

---

## How to Mark Tournament Complete

1. Go to **Settings**
2. Enter the **Champion Team Name** (the winning team)
3. Toggle **Tournament Complete** to ON
4. Click **Save Settings**
5. The home page shows a gold champion banner with confetti 🏆

---

## Your URLs After Deployment

| Page | URL |
|------|-----|
| Home | `https://bcc-football-2026.web.app` |
| Fixtures | `https://bcc-football-2026.web.app/fixtures.html` |
| Standings | `https://bcc-football-2026.web.app/standings.html` |
| Bracket | `https://bcc-football-2026.web.app/bracket.html` |
| Top Scorers | `https://bcc-football-2026.web.app/scorers.html` |
| Teams | `https://bcc-football-2026.web.app/teams.html` |
| Rules | `https://bcc-football-2026.web.app/rules.html` |
| Admin Login | `https://bcc-football-2026.web.app/admin-login.html` |
| Admin Panel | `https://bcc-football-2026.web.app/admin.html` |

---

## Verify Firestore Collections

After first use, your Firestore should have these collections:

```
📂 teams         → each team document with name, group, createdAt
📂 matches       → each fixture with stage, teams, scores, status
📂 scorers       → player scorers with goals count
📂 announcements → announcements with pinned flag
📂 settings      → single document "tournament" with all settings
📂 admins        → your email as document ID with role: "admin"
```

---

## Troubleshooting

**"Firebase: No Firebase App has been initialized"**
→ Make sure you replaced the firebaseConfig in `public/js/firebase-config.js`

**"Permission denied" errors in browser console**
→ Make sure Firestore rules are deployed: `firebase deploy --only firestore:rules`

**Admin panel shows blank page**
→ Open browser DevTools (F12) → Console → look for the error message

**"auth/invalid-api-key" error**
→ Your API key in firebase-config.js is wrong. Copy it again from Firebase Console → Project Settings

**Changes not showing on public pages**
→ Try hard refresh (Ctrl+Shift+R). Also check that Firestore has real data in the collections.

**Too many requests error when logging in**
→ Wait 5 minutes. Firebase temporarily blocks too many failed login attempts for security.

---

## Firebase CLI Reference

```bash
# Check which project is active
firebase use

# Switch project
firebase use bcc-football-2026

# Full deploy (hosting + rules + indexes)
firebase deploy

# Deploy hosting only
firebase deploy --only hosting

# Deploy rules only
firebase deploy --only firestore:rules

# View deployment history
firebase hosting:sites:list

# Open project in Firebase Console
firebase open
```

---

*Deployment guide for BCC Football Tournament 2026 — Organized by Taw Boyz*
*Venue: BCC Bismi Turf, Ambur | Date: June 7, 2026*
