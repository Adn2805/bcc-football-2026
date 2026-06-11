# BCC Football Tournament 2026 — Firebase Setup Guide

## What You Need Before Starting
- A Google account (Gmail)
- Node.js installed on your computer (download from https://nodejs.org — choose LTS version)
- A browser (Chrome recommended)

---

## STEP 1: Create a Firebase Project

1. Open your browser and go to: **https://console.firebase.google.com**
2. Sign in with your Google account
3. Click the big **"Add project"** button
4. Enter project name: `bcc-football-2026`
5. On the next screen, **turn OFF** Google Analytics (toggle it off — you don't need it)
6. Click **"Create project"**
7. Wait about 30 seconds for Firebase to set up your project
8. Click **"Continue"** when it's done

---

## STEP 2: Set Up Firestore Database

1. In the left sidebar of Firebase Console, click **"Firestore Database"**
2. Click **"Create database"**
3. Choose **"Start in test mode"** (we'll add security rules later)
4. Click **"Next"**
5. For the location, select **"asia-south1 (Mumbai)"** — this is the closest server to Tamil Nadu
6. Click **"Enable"**
7. Wait for it to set up (about 30 seconds)

---

## STEP 3: Enable Email/Password Authentication

1. In the left sidebar, click **"Authentication"**
2. Click **"Get started"**
3. Click on **"Email/Password"** in the list
4. Toggle the **first switch** to ON (just Email/Password, not Email link)
5. Click **"Save"**

---

## STEP 4: Register Your Web App & Get the Config

1. Click on the **gear icon** (⚙️) next to "Project Overview" in the top left
2. Click **"Project settings"**
3. Scroll down to **"Your apps"** section
4. Click the **"</>"** (Web) icon to add a web app
5. Enter app nickname: `bcc-football-web`
6. **Do NOT** check "Firebase Hosting" here (we'll set that up separately)
7. Click **"Register app"**
8. You will see a code block that looks like this:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "bcc-football-2026.firebaseapp.com",
  projectId: "bcc-football-2026",
  storageBucket: "bcc-football-2026.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};
```

9. **COPY THIS ENTIRE BLOCK** — you will need it in Step 5
10. Click **"Continue to console"**

---

## STEP 5: Add Your Firebase Config to the Website Code

1. Open the file: `public/js/firebase-config.js`
2. Find the section that says `// REPLACE WITH YOUR FIREBASE CONFIG`
3. Replace the placeholder `firebaseConfig` object with the one you copied in Step 4
4. Save the file

---

## STEP 6: Install Firebase CLI (Command Line Tool)

1. Open **Command Prompt** (Windows) or **Terminal** (Mac)
2. Run this command:
   ```
   npm install -g firebase-tools
   ```
3. Wait for it to install (may take 1-2 minutes)
4. Verify it worked by running:
   ```
   firebase --version
   ```
   You should see a version number like `13.x.x`

---

## STEP 7: Log In to Firebase via Command Line

1. In Command Prompt / Terminal, run:
   ```
   firebase login
   ```
2. A browser window will open — sign in with your Google account
3. Click **"Allow"** to give Firebase CLI access
4. Go back to the terminal — you should see "Login successful"

---

## STEP 8: Set Up Firebase Hosting

1. In the terminal, navigate to your project folder:
   ```
   cd path\to\bcc-football-2026
   ```
   *(Replace `path\to\` with where you saved the project)*
2. Run:
   ```
   firebase init
   ```
3. When asked **"Which Firebase features?"** — use arrow keys and SPACE to select:
   - ✅ **Firestore**
   - ✅ **Hosting**
   Then press ENTER
4. When asked **"Use an existing project"** → select your `bcc-football-2026` project
5. For Firestore rules file → press ENTER (keep default: `firestore.rules`)
6. For Firestore indexes file → press ENTER (keep default: `firestore.indexes.json`)
7. For **"What do you want to use as your public directory?"** → type `public` and press ENTER
8. For **"Configure as single-page app?"** → type `n` (No) and press ENTER
9. For **"Set up automatic builds with GitHub?"** → type `n` (No) and press ENTER

---

## STEP 9: Deploy Your Website

1. In the terminal (still in your project folder), run:
   ```
   firebase deploy
   ```
2. Wait about 1-2 minutes for deployment
3. When done, you'll see:
   ```
   ✔ Deploy complete!
   Hosting URL: https://bcc-football-2026.web.app
   ```
4. **Your website is now LIVE!** Open that URL in your browser to see it.

---

## STEP 10: Create Your Admin Account

1. Go back to **Firebase Console** → your project → **Authentication**
2. Click the **"Users"** tab
3. Click **"Add user"**
4. Enter:
   - **Email**: your email address (e.g., `admin@gmail.com`)
   - **Password**: choose a strong password (at least 8 characters)
5. Click **"Add user"**
6. Copy the **User UID** shown (the long string of letters/numbers next to your email)

---

## STEP 11: Set Up Admin Collection in Firestore

1. Go to **Firestore Database** in Firebase Console
2. Click **"Start collection"**
3. Collection ID: `admins`
4. Click **"Next"**
5. Document ID: use your **email address** (e.g., `admin@gmail.com`)
6. Add a field:
   - Field: `role`
   - Type: string
   - Value: `admin`
7. Click **"Save"**

---

## STEP 12: Access Your Admin Panel

1. Open your website: `https://bcc-football-2026.web.app`
2. In the browser address bar, type: `https://bcc-football-2026.web.app/admin-login.html`
3. Enter your admin email and password (from Step 10)
4. Click **"Sign In"**
5. You'll be redirected to the admin panel

---

## STEP 13: Set Up Initial Tournament Data

1. In the Admin Panel, go to **"Settings"**
2. Set Tournament Status to **"Registration"**
3. Go to **"Teams Manager"**
4. Add all 12 teams (4 per group: A, B, C)
5. Go to **"Fixtures Manager"**
6. Click **"Generate Group Stage Fixtures"** to auto-create all round-robin matches
7. Set dates and times for each match
8. Your site is ready!

---

## Quick Reference

| What | Where |
|------|-------|
| Your website | `https://bcc-football-2026.web.app` |
| Admin login | `https://bcc-football-2026.web.app/admin-login.html` |
| Firebase Console | `https://console.firebase.google.com` |
| Admin panel | `https://bcc-football-2026.web.app/admin.html` |

---

## Troubleshooting

**Problem**: "Firebase not found" error  
**Fix**: Make sure you replaced the firebaseConfig in `public/js/firebase-config.js`

**Problem**: Admin login says "Invalid credentials"  
**Fix**: Double-check the email and password you set in Firebase Auth → Users

**Problem**: Website shows blank page  
**Fix**: Open browser DevTools (F12) → Console tab → look for error messages

**Problem**: Changes don't appear on public pages  
**Fix**: Make sure your Firestore security rules allow reads — they should already be set correctly

---

*Guide written for BCC Football Tournament 2026 organized by Taw Boyz*
