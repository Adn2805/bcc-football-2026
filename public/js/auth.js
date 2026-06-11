/**
 * auth.js
 * Firebase Authentication Logic for BCC Football Tournament 2026
 *
 * Handles: admin login, logout, auth state checking, page protection
 */

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import { auth } from "./firebase-config.js";

// ============================================================
// AUTH STATE CHECK — used on admin.html to protect page
// ============================================================

/**
 * Check if user is authenticated. If not, redirect to login page.
 * Call this on every admin page load.
 * @param {Function} onAuthenticated - Callback when user IS logged in
 */
export function requireAuth(onAuthenticated) {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      // User is logged in — allow access
      if (typeof onAuthenticated === "function") {
        onAuthenticated(user);
      }
    } else {
      // Not logged in — redirect to login page
      window.location.href = "admin-login.html";
    }
  });
}

/**
 * Check auth state and redirect to admin.html if already logged in
 * Call this on the login page so logged-in admin isn't asked to login again.
 */
export function redirectIfLoggedIn() {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      window.location.href = "admin.html";
    }
  });
}

// ============================================================
// LOGIN
// ============================================================

/**
 * Sign in with email and password
 * @param {string} email
 * @param {string} password
 * @returns {Promise<Object>} Firebase user credential
 * @throws {Error} Firebase auth error
 */
export async function loginWithEmail(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
}

// ============================================================
// LOGOUT
// ============================================================

/**
 * Sign out and redirect to login page
 */
export async function logout() {
  await signOut(auth);
  window.location.href = "admin-login.html";
}

// ============================================================
// GET CURRENT USER
// ============================================================

/**
 * Get the currently logged in user (synchronous, may be null)
 * @returns {Object|null} Firebase user object or null
 */
export function getCurrentUser() {
  return auth.currentUser;
}

/**
 * Get user email display string
 * @returns {string} email or "Admin"
 */
export function getAdminEmail() {
  return auth.currentUser?.email || "Admin";
}
