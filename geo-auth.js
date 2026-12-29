// Optional Google Sign-In and private owner-only Pinpoint score tracking (Firebase Auth + Cloud Firestore).
// Guest/QR play continues cleanly if offline or if Firebase CDN files cannot load.

const FIREBASE_VER = '11.10.0';
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyA7VFYXTDfWL2w_C2crIVsHnRTYrhrakkE',
  appId: '1:196736052030:web:31fef7d29f8e8acdb49a6f',
  authDomain: 'polar-conduit-6m2sj.firebaseapp.com',
  messagingSenderId: '196736052030',
  projectId: 'polar-conduit-6m2sj',
  projectNumber: '196736052030',
  storageBucket: 'polar-conduit-6m2sj.firebasestorage.app',
  firestoreDatabaseId: 'pinpoint-db',
};

const VALID_PACKS = new Set(['world', 'landmarks', 'eu', 'us']);
const VALID_ROUNDS = new Set([3, 5, 10]);

export const round2 = x => Math.round(Math.max(0, Number.isFinite(Number(x)) ? Number(x) : 0) * 100) / 100;

export function cleanNick(raw, fallback = 'Player') {
  const s = String(raw ?? '').replace(/[@\r\n\t]/g, '').trim().slice(0, 14).trim();
  if (s.length >= 1) return s;
  return String(fallback || 'Player').replace(/[@\r\n\t]/g, '').trim().slice(0, 14).trim() || 'Player';
}

export function makeMatchId(room, startTs) {
  const r = String(room || '').toLowerCase();
  const ts = String(Math.floor(Number(startTs) || 0));
  if (!/^[a-z0-9]{5}$/.test(r) || !/^[0-9]{10,15}$/.test(ts)) return '';
  return r + '-' + ts;
}

export function buildMatchDoc(payload, uid, createdAt = null) {
  if (!payload || typeof uid !== 'string' || !uid || uid.length > 128) return null;
  const matchId = String(payload.matchId || '');
  if (!/^[a-z0-9]{5}-[0-9]{10,15}$/.test(matchId)) return null;
  const pack = VALID_PACKS.has(payload.pack) ? payload.pack : '';
  const rounds = VALID_ROUNDS.has(payload.rounds) ? payload.rounds : 0;
  if (!pack || !rounds) return null;
  const rawScores = Array.isArray(payload.roundScores) ? payload.roundScores : [];
  if (rawScores.length !== rounds) return null;
  const roundScores = rawScores.map(s => Math.max(0, Math.min(5000, Math.round(Number(s) || 0))));
  const score = roundScores.reduce((a, b) => a + b, 0);
  const maxScore = rounds * 5000;
  const mode = payload.mode === 'solo' ? 'solo' : payload.mode === 'multi' ? 'multi' : '';
  if (!mode) return null;
  const playerCount = mode === 'solo' ? 1 : Math.max(1, Math.min(12, Math.round(Number(payload.playerCount) || 1)));
  const place = mode === 'solo' ? 1 : Math.max(1, Math.min(playerCount, Math.round(Number(payload.place) || 1)));
  const totalKm = Math.min(rounds * 21000, round2(payload.totalKm));
  return {
    matchId,
    ownerId: uid,
    game: 'pinpoint',
    mode,
    pack,
    rounds,
    score,
    maxScore,
    place,
    playerCount,
    totalKm,
    roundScores,
    createdAt,
  };
}

export function nextUserStats(prev, matchDoc, uid, nickname, serverTime = null) {
  const safeNick = cleanNick(prev?.nickname || nickname, 'Player');
  if (!matchDoc) {
    return {
      uid,
      nickname: safeNick,
      gamesPlayed: 0,
      wins: 0,
      totalScore: 0,
      bestGameScore: 0,
      bestRoundScore: 0,
      totalRounds: 0,
      totalKm: 0,
      byPack: {},
      lastMatchId: '',
      lastMatchAt: null,
      updatedAt: serverTime,
    };
  }
  const isWin = matchDoc.mode === 'multi' && matchDoc.playerCount >= 2 && matchDoc.place === 1 ? 1 : 0;
  const bestRoundInMatch = Math.max(...matchDoc.roundScores);
  const oldPack = prev?.byPack?.[matchDoc.pack] || { games: 0, bestScore: 0 };
  const byPack = { ...(prev?.byPack || {}) };
  byPack[matchDoc.pack] = {
    games: oldPack.games + 1,
    bestScore: Math.max(oldPack.bestScore, matchDoc.score),
  };
  return {
    uid,
    nickname: safeNick,
    gamesPlayed: (prev?.gamesPlayed || 0) + 1,
    wins: (prev?.wins || 0) + isWin,
    totalScore: (prev?.totalScore || 0) + matchDoc.score,
    bestGameScore: Math.max(prev?.bestGameScore || 0, matchDoc.score),
    bestRoundScore: Math.max(prev?.bestRoundScore || 0, bestRoundInMatch),
    totalRounds: (prev?.totalRounds || 0) + matchDoc.rounds,
    totalKm: round2((prev?.totalKm || 0) + matchDoc.totalKm),
    byPack,
    lastMatchId: matchDoc.matchId,
    lastMatchAt: serverTime,
    updatedAt: serverTime,
  };
}

// Goes to the browser console, so it must never include an email address.
export function formatFirestoreError(error, operationType, path, user) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path: path || null,
    authInfo: {
      userId: user?.uid || null,
      providerInfo: Array.isArray(user?.providerData)
        ? user.providerData.map(p => ({ providerId: p.providerId || null }))
        : [],
    },
  };
  return JSON.stringify(errInfo);
}

const PENDING_KEY = 'geo-pending-match';

export function createPinpointAccounts(onChange = () => {}) {
  let sdk = null, auth = null, db = null, user = null, profile = null;
  let matches = [], ready = false, failed = false, saving = false, authMsg = '', popupFallbackUrl = '', initPromise = null;
  const savedIds = new Set();
  const isIframe = () => { try { return window.self !== window.top; } catch { return true; } };
  const standaloneHref = () => {
    const u = new URL(location.href);
    if (u.hostname === '127.0.0.1') u.hostname = 'localhost';
    return u.toString();
  };
  const readPending = () => {
    try { return JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null'); } catch { return null; }
  };
  const writePending = p => {
    try { if (p) sessionStorage.setItem(PENDING_KEY, JSON.stringify(p)); else sessionStorage.removeItem(PENDING_KEY); } catch {}
  };
  const logErr = (err, op, path) => {
    const msg = formatFirestoreError(err, op, path, auth?.currentUser);
    console.error('Firestore Error: ', msg);
    return msg;
  };
  const emit = () => { try { onChange(state()); } catch {} };
  const state = () => ({
    ready,
    failed,
    signedIn: !!user,
    nickname: profile?.nickname || cleanNick(user?.displayName || '', 'Player'),
    profile,
    matches,
    saving,
    authMsg,
    popupFallbackUrl,
    savedIds: new Set(savedIds),
  });

  function init() {
    if (sdk) return Promise.resolve(true);
    if (failed) return Promise.resolve(false);
    if (initPromise) return initPromise;
    initPromise = (async () => {
      try {
        const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VER}/`;
        const [appMod, authMod, fsMod] = await Promise.all([
          import(base + 'firebase-app.js'),
          import(base + 'firebase-auth.js'),
          import(base + 'firebase-firestore.js'),
        ]);
        sdk = { ...appMod, ...authMod, ...fsMod };
        const app = sdk.getApps().length ? sdk.getApps()[0] : sdk.initializeApp(FIREBASE_CONFIG);
        auth = sdk.getAuth(app);
        db = sdk.getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId);
        sdk.onAuthStateChanged(auth, async u => {
          user = u || null;
          profile = null;
          matches = [];
          popupFallbackUrl = '';
          if (!user) {
            ready = true;
            emit();
            return;
          }
          try {
            await loadProfile();
          } catch (e) {
            authMsg = 'Could not load your stats right now.';
            logErr(e, 'get', 'users/' + user?.uid);
          }
          ready = true;
          emit();
          const pend = readPending();
          if (pend && !savedIds.has(pend.matchId)) {
            await saveMatch(pend);
          }
        });
        return true;
      } catch {
        failed = true;
        ready = true;
        initPromise = null;
        emit();
        return false;
      }
    })();
    return initPromise;
  }

  async function loadProfile() {
    if (!user || !db) return null;
    const uid = user.uid;
    const ref = sdk.doc(db, 'users', uid);
    const snap = await sdk.getDoc(ref);
    if (user?.uid !== uid) return null; // signed out while loading
    profile = snap.exists() ? snap.data() : null;
    if (profile?.lastMatchId) savedIds.add(profile.lastMatchId);
    return profile;
  }

  async function loadHistory() {
    if (!user || !db) return { profile: null, matches: [] };
    const uid = user.uid;
    try {
      await loadProfile();
      if (user?.uid !== uid) return { profile: null, matches: [] };
      const q = sdk.query(
        sdk.collection(db, 'users', uid, 'matches'),
        sdk.orderBy('createdAt', 'desc'),
        sdk.limit(25)
      );
      const snap = await sdk.getDocs(q);
      if (user?.uid !== uid) return { profile: null, matches: [] };
      matches = snap.docs.map(d => d.data());
      for (const m of matches) if (m.matchId) savedIds.add(m.matchId);
      authMsg = '';
      emit();
      return { profile, matches };
    } catch (e) {
      if (user?.uid !== uid) return { profile: null, matches: [] };
      logErr(e, 'list', 'users/' + uid + '/matches');
      authMsg = 'Could not load your saved games right now.';
      emit();
      return { profile, matches };
    }
  }

  async function signIn(pendingPayload = null) {
    if (pendingPayload) writePending(pendingPayload);
    authMsg = '';
    popupFallbackUrl = '';
    if (location.hostname === '127.0.0.1') {
      location.replace(standaloneHref());
      return { ok: false, redirecting: true };
    }
    if (isIframe()) {
      popupFallbackUrl = standaloneHref();
      authMsg = 'Open Pinpoint in its own browser tab to sign in.';
      emit();
      return { ok: false, popupFallback: true, url: popupFallbackUrl };
    }
    const ok = await init();
    if (!ok) {
      authMsg = 'Sign-in is unavailable right now. Keep playing as guest.';
      emit();
      return { ok: false };
    }
    try {
      const provider = new sdk.GoogleAuthProvider();
      await sdk.signInWithPopup(auth, provider);
      return { ok: true };
    } catch (e) {
      const code = e?.code || '';
      if (['auth/popup-blocked', 'auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/unauthorized-domain'].includes(code)) {
        popupFallbackUrl = standaloneHref();
        authMsg = code === 'auth/unauthorized-domain'
          ? 'Sign-in is not allowed on this address yet.'
          : 'Sign-in window closed or blocked.';
      } else {
        authMsg = 'Could not sign in right now. Try again in a moment.';
      }
      emit();
      return { ok: false, code, popupFallback: !!popupFallbackUrl, url: popupFallbackUrl };
    }
  }

  async function signOut() {
    if (!auth) return;
    writePending(null);
    authMsg = '';
    popupFallbackUrl = '';
    savedIds.clear();
    try { await sdk.signOut(auth); } catch {}
  }

  async function saveMatch(payload) {
    if (!payload) return { ok: false };
    if (!user || !db) {
      writePending(payload);
      return { ok: false, needsSignIn: true };
    }
    if (savedIds.has(payload.matchId)) {
      writePending(null);
      return { ok: true, already: true };
    }
    if (saving) return { ok: false, busy: true };
    saving = true;
    authMsg = '';
    emit();
    try {
      const userRef = sdk.doc(db, 'users', user.uid);
      const userSnap = await sdk.getDoc(userRef);
      const prev = userSnap.exists() ? userSnap.data() : null;
      profile = prev;
      const matchDoc = buildMatchDoc(payload, user.uid, sdk.serverTimestamp());
      if (!matchDoc) {
        saving = false;
        emit();
        return { ok: false, invalid: true };
      }
      const matchRef = sdk.doc(db, 'users', user.uid, 'matches', matchDoc.matchId);
      const existingMatch = await sdk.getDoc(matchRef);
      if (existingMatch.exists()) {
        savedIds.add(matchDoc.matchId);
        writePending(null);
        saving = false;
        authMsg = 'Saved to your stats.';
        emit();
        return { ok: true, already: true };
      }
      // Respect the 10-second cooldown on rapid back-to-back saves
      const lastMs = prev?.lastMatchAt?.toMillis?.() || 0;
      const waitMs = lastMs ? Math.max(0, 10500 - (Date.now() - lastMs)) : 0;
      if (waitMs > 0) {
        writePending(payload);
        saving = false;
        const waitSec = Math.ceil(waitMs / 1000);
        authMsg = `Wait ${waitSec} sec before saving this game.`;
        emit();
        return { ok: false, waitSec };
      }
      const statsDoc = nextUserStats(prev, matchDoc, user.uid, prev?.nickname || user.displayName, sdk.serverTimestamp());
      const batch = sdk.writeBatch(db);
      batch.set(matchRef, matchDoc);
      batch.set(userRef, statsDoc);
      await batch.commit();
      savedIds.add(matchDoc.matchId);
      writePending(null);
      await loadProfile();
      if (user && !matches.some(m => m.matchId === matchDoc.matchId)) matches = [{ ...matchDoc, createdAt: profile?.lastMatchAt }, ...matches].slice(0, 25);
      saving = false;
      authMsg = 'Saved to your stats.';
      emit();
      return { ok: true };
    } catch (e) {
      saving = false;
      logErr(e, 'write', 'users/' + user?.uid + '/matches/' + (payload.matchId || ''));
      authMsg = 'Could not save this score right now. Try again.';
      emit();
      return { ok: false };
    }
  }

  async function updateNickname(rawNick) {
    if (!user || !db) return { ok: false };
    const nickname = cleanNick(rawNick, '');
    if (!nickname) {
      authMsg = 'Enter a nickname without @.';
      emit();
      return { ok: false };
    }
    try {
      const userRef = sdk.doc(db, 'users', user.uid);
      const snap = await sdk.getDoc(userRef);
      if (!snap.exists()) {
        await sdk.setDoc(userRef, nextUserStats(null, null, user.uid, nickname, sdk.serverTimestamp()));
      } else {
        await sdk.updateDoc(userRef, { nickname, updatedAt: sdk.serverTimestamp() });
      }
      await loadProfile();
      authMsg = 'Nickname saved.';
      emit();
      return { ok: true };
    } catch (e) {
      logErr(e, 'update', 'users/' + user?.uid);
      authMsg = 'Could not update your nickname.';
      emit();
      return { ok: false };
    }
  }

  async function deleteAllData() {
    if (!user || !db) return { ok: false };
    try {
      // Google wants a fresh sign-in before an account can go. Ask first, so closing that window deletes nothing.
      const lastSignIn = Date.parse(user.metadata?.lastSignInTime || '') || 0;
      if (Date.now() - lastSignIn > 4 * 60 * 1000) {
        try {
          await sdk.reauthenticateWithPopup(user, new sdk.GoogleAuthProvider());
        } catch {
          authMsg = 'Nothing was deleted. Sign in with the same Google account to confirm.';
          emit();
          return { ok: false };
        }
      }
      // Collect all match refs in bounded pages (limit <= 50 per security rules)
      const allRefs = [];
      let cursor = null;
      while (true) {
        const parts = [sdk.collection(db, 'users', user.uid, 'matches'), sdk.orderBy('createdAt', 'desc'), sdk.limit(50)];
        if (cursor) parts.push(sdk.startAfter(cursor));
        const snap = await sdk.getDocs(sdk.query(...parts));
        for (const d of snap.docs) allRefs.push(d.ref);
        if (snap.docs.length < 50) break;
        cursor = snap.docs[snap.docs.length - 1];
      }
      const userRef = sdk.doc(db, 'users', user.uid);
      const firstChunk = allRefs.splice(0, 18);
      const b1 = sdk.writeBatch(db);
      b1.delete(userRef);
      for (const r of firstChunk) b1.delete(r);
      await b1.commit();
      while (allRefs.length) {
        const chunk = allRefs.splice(0, 18);
        const bn = sdk.writeBatch(db);
        for (const r of chunk) bn.delete(r);
        await bn.commit();
      }
      try {
        await sdk.deleteUser(user);
      } catch (reErr) {
        if (reErr?.code === 'auth/requires-recent-login') {
          await sdk.reauthenticateWithPopup(user, new sdk.GoogleAuthProvider());
          await sdk.deleteUser(user);
        } else {
          throw reErr;
        }
      }
      writePending(null);
      savedIds.clear();
      profile = null;
      matches = [];
      authMsg = '';
      emit();
      return { ok: true };
    } catch (e) {
      logErr(e, 'delete', 'users/' + user?.uid);
      authMsg = 'Could not finish deleting your account. Try again.';
      emit();
      return { ok: false };
    }
  }

  // Kick off root SDK initialization non-blockingly so returning users restore sign-in seamlessly
  init();

  return { state, init, signIn, signOut, saveMatch, updateNickname, loadHistory, deleteAllData };
}
