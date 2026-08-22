/**
 * db.js — All Firestore Read/Write Functions
 * Champions Cup 2026
 * Robust version with error handling on all listeners
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import { db } from "./firebase-config.js";

// ── Error handler ─────────────────────────────────────────────
function onErr(label) {
  return (err) => console.error(`[Firestore] ${label} error:`, err.code, err.message);
}

// ============================================================
// TEAMS
// ============================================================

export function onTeamsSnapshot(callback) {
  // No orderBy — avoids composite index requirement; sort client-side
  return onSnapshot(
    collection(db, "teams"),
    (snapshot) => {
      const teams = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      teams.sort((a, b) => (a.group + a.name).localeCompare(b.group + b.name));
      callback(teams);
    },
    onErr("teams")
  );
}

export async function getTeams() {
  const snap = await getDocs(collection(db, "teams"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

export async function addTeam(name, group) {
  const ref = await addDoc(collection(db, "teams"), {
    name: name.trim(),
    group: group,
    createdAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateTeamName(teamId, name) {
  await updateDoc(doc(db, "teams", teamId), { name: name.trim() });
}

export async function deleteTeam(teamId) {
  await deleteDoc(doc(db, "teams", teamId));
}

// ============================================================
// MATCHES
// ============================================================

export function onMatchesSnapshot(callback) {
  return onSnapshot(
    query(collection(db, "matches"), orderBy("createdAt")),
    (snapshot) => {
      const matches = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      callback(matches);
    },
    onErr("matches")
  );
}

export async function getMatch(matchId) {
  const snap = await getDoc(doc(db, "matches", matchId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export function onMatchSnapshot(matchId, callback) {
  return onSnapshot(
    doc(db, "matches", matchId),
    (snap) => { if (snap.exists()) callback({ id: snap.id, ...snap.data() }); },
    onErr("match:" + matchId)
  );
}

export async function addMatch(matchData) {
  const ref = await addDoc(collection(db, "matches"), {
    ...matchData,
    createdAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateMatch(matchId, updates) {
  await updateDoc(doc(db, "matches", matchId), updates);
}

export async function deleteMatch(matchId) {
  await deleteDoc(doc(db, "matches", matchId));
}

export async function generateGroupFixtures(teams, defaultDate = "2026-08-23") {
  const groups = ["A", "B", "C", "D"];
  let count = 0;
  for (const group of groups) {
    const gt = teams.filter(t => t.group === group);
    let num = 1;
    for (let i = 0; i < gt.length; i++) {
      for (let j = i + 1; j < gt.length; j++) {
        await addMatch({
          stage: "group", group,
          matchLabel: `Group ${group} — Match ${num}`,
          teamA_id: gt[i].id, teamA_name: gt[i].name,
          teamB_id: gt[j].id, teamB_name: gt[j].name,
          teamA_goals: null, teamB_goals: null,
          date: defaultDate, time: "09:00 AM",
          venue: "BCC (bismi) turf, Ambur",
          status: "upcoming", mom_player: null, mom_team: null
        });
        num++; count++;
      }
    }
  }
  return count;
}

export async function generateKnockoutFixtures(qualifiedTeams, defaultDate = "2026-08-23") {
  if (!qualifiedTeams || qualifiedTeams.length !== 8) {
    throw new Error("Exactly 8 qualified teams are required to generate knockout fixtures.");
  }

  // Delete any existing knockout matches (stage !== "group") first to avoid duplicates
  const querySnap = await getDocs(collection(db, "matches"));
  const deletePromises = querySnap.docs
    .filter(d => d.data().stage !== "group")
    .map(d => deleteDoc(doc(db, "matches", d.id)));
  await Promise.all(deletePromises);

  // 1. Create QF1: Group A (A1 vs A2)
  const qf1Id = await addMatch({
    stage: "QF",
    matchLabel: "Quarter Final 1 (Group A)",
    teamA_id: qualifiedTeams[0].id,
    teamA_name: qualifiedTeams[0].name,
    teamB_id: qualifiedTeams[1].id,
    teamB_name: qualifiedTeams[1].name,
    teamA_goals: null,
    teamB_goals: null,
    date: defaultDate,
    time: "08:00 AM",
    venue: "BCC (bismi) turf, Ambur",
    status: "upcoming",
    mom_player: null,
    mom_team: null
  });

  // 2. Create QF2: Group C (C1 vs C2)
  const qf2Id = await addMatch({
    stage: "QF",
    matchLabel: "Quarter Final 2 (Group C)",
    teamA_id: qualifiedTeams[2].id,
    teamA_name: qualifiedTeams[2].name,
    teamB_id: qualifiedTeams[3].id,
    teamB_name: qualifiedTeams[3].name,
    teamA_goals: null,
    teamB_goals: null,
    date: defaultDate,
    time: "09:00 AM",
    venue: "BCC (bismi) turf, Ambur",
    status: "upcoming",
    mom_player: null,
    mom_team: null
  });

  // 3. Create QF3: Group B (B1 vs B2)
  const qf3Id = await addMatch({
    stage: "QF",
    matchLabel: "Quarter Final 3 (Group B)",
    teamA_id: qualifiedTeams[4].id,
    teamA_name: qualifiedTeams[4].name,
    teamB_id: qualifiedTeams[5].id,
    teamB_name: qualifiedTeams[5].name,
    teamA_goals: null,
    teamB_goals: null,
    date: defaultDate,
    time: "10:00 AM",
    venue: "BCC (bismi) turf, Ambur",
    status: "upcoming",
    mom_player: null,
    mom_team: null
  });

  // 4. Create QF4: Group D (D1 vs D2)
  const qf4Id = await addMatch({
    stage: "QF",
    matchLabel: "Quarter Final 4 (Group D)",
    teamA_id: qualifiedTeams[6].id,
    teamA_name: qualifiedTeams[6].name,
    teamB_id: qualifiedTeams[7].id,
    teamB_name: qualifiedTeams[7].name,
    teamA_goals: null,
    teamB_goals: null,
    date: defaultDate,
    time: "11:00 AM",
    venue: "BCC (bismi) turf, Ambur",
    status: "upcoming",
    mom_player: null,
    mom_team: null
  });

  // 5. Create SF1: Winner of QF1 vs Winner of QF2
  const sf1Id = await addMatch({
    stage: "SF",
    matchLabel: "Semi Final 1",
    teamA_id: "TBD_QF1",
    teamA_name: "Winner of QF1",
    teamB_id: "TBD_QF2",
    teamB_name: "Winner of QF2",
    teamA_goals: null,
    teamB_goals: null,
    date: defaultDate,
    time: "03:00 PM",
    venue: "BCC (bismi) turf, Ambur",
    status: "upcoming",
    mom_player: null,
    mom_team: null
  });

  // 6. Create SF2: Winner of QF3 vs Winner of QF4
  const sf2Id = await addMatch({
    stage: "SF",
    matchLabel: "Semi Final 2",
    teamA_id: "TBD_QF3",
    teamA_name: "Winner of QF3",
    teamB_id: "TBD_QF4",
    teamB_name: "Winner of QF4",
    teamA_goals: null,
    teamB_goals: null,
    date: defaultDate,
    time: "04:00 PM",
    venue: "BCC (bismi) turf, Ambur",
    status: "upcoming",
    mom_player: null,
    mom_team: null
  });

  // 7. Create Grand Final: Winner SF1 vs Winner SF2
  const finalId = await addMatch({
    stage: "Final",
    matchLabel: "Grand Final",
    teamA_id: "TBD_SF1",
    teamA_name: "Winner of SF1",
    teamB_id: "TBD_SF2",
    teamB_name: "Winner of SF2",
    teamA_goals: null,
    teamB_goals: null,
    date: defaultDate,
    time: "06:00 PM",
    venue: "BCC (bismi) turf, Ambur",
    status: "upcoming",
    mom_player: null,
    mom_team: null
  });

  return { qf1Id, qf2Id, qf3Id, qf4Id, sf1Id, sf2Id, finalId };
}

export async function resetKnockouts() {
  const querySnap = await getDocs(collection(db, "matches"));
  const deletePromises = querySnap.docs
    .filter(d => d.data().stage !== "group")
    .map(d => deleteDoc(doc(db, "matches", d.id)));
  await Promise.all(deletePromises);
}

// ============================================================
// SCORERS
// ============================================================

export function onScorersSnapshot(callback) {
  return onSnapshot(
    query(collection(db, "scorers"), orderBy("goals", "desc")),
    (snapshot) => {
      callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    },
    onErr("scorers")
  );
}

export async function addScorer(playerName, teamName, goals, matchesPlayed) {
  const ref = await addDoc(collection(db, "scorers"), {
    playerName: playerName.trim(),
    teamName: teamName.trim(),
    goals: Number(goals),
    matchesPlayed: Number(matchesPlayed),
    updatedAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateScorer(scorerId, updates) {
  await updateDoc(doc(db, "scorers", scorerId), { ...updates, updatedAt: serverTimestamp() });
}

export async function deleteScorer(scorerId) {
  await deleteDoc(doc(db, "scorers", scorerId));
}

// ============================================================
// ANNOUNCEMENTS
// ============================================================

export function onAnnouncementsSnapshot(callback) {
  return onSnapshot(
    query(collection(db, "announcements"), orderBy("createdAt", "desc")),
    (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort pinned first, client-side
      list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
      callback(list);
    },
    onErr("announcements")
  );
}

export async function addAnnouncement(title, body, pinned = false) {
  const ref = await addDoc(collection(db, "announcements"), {
    title: title.trim(), body: body.trim(),
    pinned, createdAt: serverTimestamp()
  });
  return ref.id;
}

export async function updateAnnouncement(id, updates) {
  await updateDoc(doc(db, "announcements", id), updates);
}

export async function deleteAnnouncement(id) {
  await deleteDoc(doc(db, "announcements", id));
}

// ============================================================
// SETTINGS (single doc "tournament")
// ============================================================

const DEFAULTS = {
  name: "Champions Cup 2026",
  status: "registration",
  currentRound: "Registration Open",
  showBracket: true,
  tournamentComplete: false,
  bannerMessage: "",
  championTeam: ""
};

export function onSettingsSnapshot(callback) {
  return onSnapshot(
    doc(db, "settings", "tournament"),
    (snap) => callback(snap.exists() ? snap.data() : DEFAULTS),
    onErr("settings")
  );
}

export async function updateSettings(updates) {
  await setDoc(doc(db, "settings", "tournament"), updates, { merge: true });
}

export async function initSettings() {
  const snap = await getDoc(doc(db, "settings", "tournament"));
  if (!snap.exists()) {
    await setDoc(doc(db, "settings", "tournament"), DEFAULTS);
  }
}

// ============================================================
// GALLERY
// ============================================================

export function onGallerySnapshot(callback) {
  return onSnapshot(
    query(collection(db, "gallery"), orderBy("createdAt", "desc")),
    (snapshot) => {
      callback(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    },
    onErr("gallery")
  );
}

export async function addGalleryPhoto(url, caption) {
  const ref = await addDoc(collection(db, "gallery"), {
    url: url.trim(),
    caption: caption.trim(),
    createdAt: serverTimestamp()
  });
  return ref.id;
}

export async function deleteGalleryPhoto(photoId) {
  await deleteDoc(doc(db, "gallery", photoId));
}

// ============================================================
// FACTORY RESET
// ============================================================
export async function factoryReset() {
  const collections = ["teams", "matches", "scorers", "announcements", "gallery"];
  for (const coll of collections) {
    const snap = await getDocs(collection(db, coll));
    const promises = snap.docs.map(d => deleteDoc(doc(db, coll, d.id)));
    await Promise.all(promises);
  }
  await setDoc(doc(db, "settings", "tournament"), DEFAULTS);
}

export async function seedAFCTournament() {
  await factoryReset();
  
  const initialTeams = [
    { name: "JASST FC", group: "A" },
    { name: "VNB FC", group: "A" },
    { name: "IFC JR", group: "A" },
    { name: "DEEPU BROTHERS", group: "A" },
    { name: "313", group: "B" },
    { name: "AMBUR WARRIORS", group: "B" },
    { name: "AFC A", group: "B" },
    { name: "SUFC", group: "B" },
    { name: "FFC A", group: "C" },
    { name: "IFC", group: "C" },
    { name: "TAW", group: "C" },
    { name: "NFC", group: "C" },
    { name: "AFC B", group: "D" },
    { name: "OG ISLAMIA", group: "D" },
    { name: "FFC B", group: "D" },
    { name: "SUPA STRIKAS", group: "D" }
  ];
  
  for (const team of initialTeams) {
    await addTeam(team.name, team.group);
  }
}
