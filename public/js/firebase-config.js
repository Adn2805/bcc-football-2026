/**
 * firebase-config.js
 * Firebase Initialization for BCC Football Tournament 2026
 * 
 * IMPORTANT: Replace the firebaseConfig below with your own project config.
 * Get it from: Firebase Console → Project Settings → Your Apps → Web App → Config
 */

// Firebase SDK imports via CDN module (ES Module style used in all HTML files)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// ============================================================
// FIREBASE PROJECT CONFIG — bcc-football-2026-b09d6
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyDEMcvIgSAhfngwkCIOmbFx-hcUYHwD-yw",
  authDomain: "bcc-football-2026-b09d6.firebaseapp.com",
  projectId: "bcc-football-2026-b09d6",
  storageBucket: "bcc-football-2026-b09d6.firebasestorage.app",
  messagingSenderId: "1076521292342",
  appId: "1:1076521292342:web:61b7802fee7cd86f3e3e97",
  measurementId: "G-4XPBQLGDG0"
};
// ============================================================

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firestore (database)
const db = getFirestore(app);

// Initialize Auth
const auth = getAuth(app);

// Site URL for sharing
const SITE_URL = "https://bcc-football-2026-b09d6.web.app";

// Tournament date for countdown timer
const TOURNAMENT_DATE = new Date("2026-06-07T08:00:00+05:30");

// Export for use in other modules
export { app, db, auth, SITE_URL, TOURNAMENT_DATE };
