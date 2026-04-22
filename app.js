import { firebaseConfig } from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  setDoc,
  addDoc,
  deleteDoc,
  collection,
  onSnapshot,
  serverTimestamp,
  query,
  orderBy,
  updateDoc,
  writeBatch,
  getDocs
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js';

/* ---------- DOM ---------- */
const els = {
  email: document.getElementById('email'),
  password: document.getElementById('password'),
  displayName: document.getElementById('displayName'),
  userRole: document.getElementById('userRole'),
  signInBtn: document.getElementById('signInBtn'),
  signUpBtn: document.getElementById('signUpBtn'),
  resetPasswordBtn: document.getElementById('resetPasswordBtn'),
  logoutBtn: document.getElementById('logoutBtn'),
  authStatus: document.getElementById('authStatus'),
  campaignName: document.getElementById('campaignName'),
  campaignCode: document.getElementById('campaignCode'),
  createCampaignBtn: document.getElementById('createCampaignBtn'),
  joinCampaignBtn: document.getElementById('joinCampaignBtn'),
  leaveCampaignBtn: document.getElementById('leaveCampaignBtn'),
  useGpsBtn: document.getElementById('useGpsBtn'),
  addSignBtn: document.getElementById('addSignBtn'),
  optimizeBtn: document.getElementById('optimizeBtn'),
  exportBtn: document.getElementById('exportBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  installBtn: document.getElementById('installBtn'),
  statsGrid: document.getElementById('statsGrid'),
  routeList: document.getElementById('routeList'),
  routeDistanceBadge: document.getElementById('routeDistanceBadge'),
  profileSummary: document.getElementById('profileSummary'),
  seedBtn: document.getElementById('seedBtn'),
  clearBtn: document.getElementById('clearBtn'),
  signType: document.getElementById('signType'),
  quantity: document.getElementById('quantity'),
  assignedTeam: document.getElementById('assignedTeam'),
  locationLabel: document.getElementById('locationLabel'),
  permissionStatus: document.getElementById('permissionStatus'),
  latitude: document.getElementById('latitude'),
  longitude: document.getElementById('longitude'),
  priority: document.getElementById('priority'),
  notes: document.getElementById('notes'),
  formStatus: document.getElementById('formStatus'),
  mapCanvas: document.getElementById('mapCanvas'),
  signList: document.getElementById('signList'),
  searchInput: document.getElementById('searchInput'),
  mobileRouteSummary: document.getElementById('mobileRouteSummary'),
  mobileProgressSummary: document.getElementById('mobileProgressSummary'),
  signCardTemplate: document.getElementById('signCardTemplate'),
  loadingOverlay: document.getElementById('loadingOverlay'),
  loadingLabel: document.getElementById('loadingLabel'),
  signPhoto: document.getElementById('signPhoto'),
  photoPreview: document.getElementById('photoPreview'),
  photoPreviewWrap: document.getElementById('photoPreviewWrap'),
  removePhotoBtn: document.getElementById('removePhotoBtn'),
  turfPanel: document.getElementById('turfPanel'),
  turfList: document.getElementById('turfList'),
  drawTurfBtn: document.getElementById('drawTurfBtn'),
  photoLightbox: document.getElementById('photoLightbox'),
  photoLightboxImg: document.getElementById('photoLightboxImg'),
  photoLightboxClose: document.getElementById('photoLightboxClose')
};

/* ---------- State ---------- */
const localState = {
  signs: [],
  route: [],
  routeDistanceMiles: 0,
  userProfile: null,
  membership: null,
  user: null,
  unsubscribeSigns: null,
  unsubscribeProfile: null,
  unsubscribeMembership: null,
  unsubscribeTurfs: null,
  deferredPrompt: null,
  map: null,
  markerLayer: null,
  routeLayer: null,
  turfLayer: null,
  hasFitToSigns: false,
  turfs: [],
  pendingPhoto: null,
  activeDrawer: null
};

const DEMO_SIGNS = [
  { locationLabel: 'Main & Oak', latitude: 40.3011, longitude: -79.5442, signType: 'Yard Sign', quantity: 3, assignedTeam: 'North Route', permissionStatus: 'Confirmed', priority: 'Normal', notes: 'Front lawn near stop sign.' },
  { locationLabel: 'County Fair Gate', latitude: 40.3151, longitude: -79.5302, signType: 'Large Roadside', quantity: 1, assignedTeam: 'North Route', permissionStatus: 'Confirmed', priority: 'Urgent', notes: 'High visibility entrance placement.' },
  { locationLabel: 'Library Parking Lot', latitude: 40.2981, longitude: -79.5212, signType: 'Banner', quantity: 1, assignedTeam: 'Central Team', permissionStatus: 'Pending', priority: 'High', notes: 'Confirm with property manager.' },
  { locationLabel: 'South Ridge Plaza', latitude: 40.2874, longitude: -79.5086, signType: 'Yard Sign', quantity: 5, assignedTeam: 'South Route', permissionStatus: 'Confirmed', priority: 'Normal', notes: 'By eastern entrance shrubs.' }
];

const placeholderValues = new Set([
  'PASTE_YOUR_API_KEY',
  'PASTE_YOUR_AUTH_DOMAIN',
  'PASTE_YOUR_PROJECT_ID',
  'PASTE_YOUR_STORAGE_BUCKET',
  'PASTE_YOUR_MESSAGING_SENDER_ID',
  'PASTE_YOUR_APP_ID'
]);

let auth;

/* ---------- Config guard ---------- */
function hasRealFirebaseConfig(config) {
  if (!config) return false;
  return ['apiKey','authDomain','projectId','appId'].every(k =>
    typeof config[k] === 'string' && config[k].length > 0 && !placeholderValues.has(config[k])
  );
}

if (!hasRealFirebaseConfig(firebaseConfig)) {
  setAuthStatus('Paste your Firebase project values into firebase-config.js to start using the app.');
  disableInteractiveActions(true);
  renderAll();
  throw new Error('Firebase config placeholders detected.');
}

/* ---------- Firebase init with offline persistence ---------- */
const app = initializeApp(firebaseConfig);
auth = getAuth(app);
let db;
try {
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
} catch (err) {
  console.warn('Persistent cache unavailable, falling back to memory:', err);
  db = initializeFirestore(app, {});
}
const storage = getStorage(app);

/* ---------- Helpers ---------- */
function setAuthStatus(message) { if (els.authStatus) els.authStatus.textContent = message; }
function setFormStatus(message) { if (els.formStatus) els.formStatus.textContent = message; }

function disableInteractiveActions(disabled) {
  [
    els.signInBtn, els.signUpBtn, els.resetPasswordBtn, els.logoutBtn,
    els.createCampaignBtn, els.joinCampaignBtn, els.leaveCampaignBtn,
    els.useGpsBtn, els.addSignBtn, els.optimizeBtn, els.exportBtn,
    els.refreshBtn, els.seedBtn, els.clearBtn
  ].forEach(el => { if (el) el.disabled = disabled; });
}

function showLoading(label = 'Working...') {
  if (!els.loadingOverlay) return;
  els.loadingLabel.textContent = label;
  els.loadingOverlay.hidden = false;
}
function hideLoading() {
  if (els.loadingOverlay) els.loadingOverlay.hidden = true;
}
async function withLoading(label, fn) {
  showLoading(label);
  try { return await fn(); }
  finally { hideLoading(); }
}

function normalizeCampaignCode(value) {
  return (value || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
}

function friendlyError(err) {
  const code = err?.code || '';
  const map = {
    'auth/invalid-email': 'That email address looks off.',
    'auth/user-not-found': 'No account with that email.',
    'auth/wrong-password': 'Wrong password.',
    'auth/email-already-in-use': 'An account with that email already exists.',
    'auth/weak-password': 'Password needs at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
    'permission-denied': 'You do not have permission for that action.',
    'unavailable': 'Network unavailable. Your change was saved locally and will sync when you reconnect.'
  };
  return map[code] || err?.message || String(err);
}

async function ensureUserSignedIn() {
  if (!auth.currentUser) throw new Error('Please sign in first.');
  return auth.currentUser;
}

/* ---------- Photo handling ---------- */
async function compressImage(file, maxDim = 1280, quality = 0.8) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
    return await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
  } catch (err) {
    console.warn('Image compression failed, uploading original:', err);
    return file;
  }
}

async function onPhotoChange(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { setFormStatus('Please choose an image file.'); return; }
  if (file.size > 15 * 1024 * 1024) { setFormStatus('Image too large (15 MB max).'); return; }
  setFormStatus('Preparing photo...');
  const compressed = await compressImage(file);
  localState.pendingPhoto = compressed || file;
  if (els.photoPreview.src) { try { URL.revokeObjectURL(els.photoPreview.src); } catch (_) {} }
  els.photoPreview.src = URL.createObjectURL(localState.pendingPhoto);
  els.photoPreviewWrap.hidden = false;
  setFormStatus('Photo attached. It will upload when you save the sign.');
}

function removePendingPhoto() {
  localState.pendingPhoto = null;
  if (els.signPhoto) els.signPhoto.value = '';
  if (els.photoPreviewWrap) els.photoPreviewWrap.hidden = true;
  if (els.photoPreview?.src) { try { URL.revokeObjectURL(els.photoPreview.src); } catch (_) {} els.photoPreview.removeAttribute('src'); }
}

async function uploadSignPhoto(campaignCode, signId, blob) {
  const path = `campaigns/${campaignCode}/signs/${signId}/photo.jpg`;
  const r = storageRef(storage, path);
  await uploadBytes(r, blob, { contentType: 'image/jpeg' });
  const url = await getDownloadURL(r);
  return { url, path };
}

async function deleteSignPhoto(path) {
  if (!path) return;
  try { await deleteObject(storageRef(storage, path)); } catch (_) { /* best-effort */ }
}

function openLightbox(url) {
  if (!els.photoLightbox) return;
  els.photoLightboxImg.src = url;
  els.photoLightbox.hidden = false;
}
function closeLightbox() {
  if (!els.photoLightbox) return;
  els.photoLightbox.hidden = true;
  els.photoLightboxImg.removeAttribute('src');
}

/* ---------- Auth ---------- */
async function signUp() {
  try {
    const email = els.email.value.trim();
    const password = els.password.value;
    const name = els.displayName.value.trim();
    if (!email || !password || password.length < 6) {
      throw new Error('Enter an email and a password with at least 6 characters.');
    }
    await withLoading('Creating account...', async () => {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (name) await updateProfile(cred.user, { displayName: name });
      await setDoc(doc(db, 'users', cred.user.uid), {
        email: cred.user.email,
        displayName: name || 'Campaign User',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
      try { await sendEmailVerification(cred.user); } catch (_) {}
    });
    setAuthStatus('Account created. Check your email to verify, then create or join a campaign.');
  } catch (error) {
    setAuthStatus(friendlyError(error));
  }
}

async function signIn() {
  try {
    const email = els.email.value.trim();
    const password = els.password.value;
    if (!email || !password) throw new Error('Enter your email and password.');
    await withLoading('Signing in...', () => signInWithEmailAndPassword(auth, email, password));
    setAuthStatus('Signed in.');
  } catch (error) {
    setAuthStatus(friendlyError(error));
  }
}

async function resetPassword() {
  try {
    const email = els.email.value.trim();
    if (!email) throw new Error('Enter your email above first.');
    await withLoading('Sending reset email...', () => sendPasswordResetEmail(auth, email));
    setAuthStatus('Password reset email sent. Check your inbox.');
  } catch (error) {
    setAuthStatus(friendlyError(error));
  }
}

async function logOut() {
  await signOut(auth);
  setAuthStatus('Signed out.');
}

/* ---------- Profile ---------- */
async function upsertUserProfile(extra = {}) {
  const user = await ensureUserSignedIn();
  const name = (els.displayName.value || user.displayName || '').trim() || 'Campaign User';
  await setDoc(doc(db, 'users', user.uid), {
    email: user.email,
    displayName: name,
    updatedAt: serverTimestamp(),
    ...extra
  }, { merge: true });
  if (user.displayName !== name) {
    try { await updateProfile(user, { displayName: name }); } catch (_) {}
  }
}

/* ---------- Campaigns (members subcollection model) ---------- */
async function createCampaign() {
  try {
    const user = await ensureUserSignedIn();
    const campaignName = els.campaignName.value.trim();
    const campaignCode = normalizeCampaignCode(els.campaignCode.value);
    if (!campaignName || !campaignCode) throw new Error('Enter both a campaign name and a campaign code.');
    await withLoading('Creating campaign...', async () => {
      const campaignRef = doc(db, 'campaigns', campaignCode);
      const existing = await getDoc(campaignRef);
      if (existing.exists()) throw new Error('That campaign code already exists. Use Join Campaign instead.');
      // Create campaign doc first (rules require createdBy == auth.uid).
      await setDoc(campaignRef, {
        campaignCode,
        campaignName,
        createdBy: user.uid,
        createdByEmail: user.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      // Creator adds themselves as a manager member.
      await setDoc(doc(db, 'campaigns', campaignCode, 'members', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: (els.displayName.value || user.displayName || '').trim() || 'Campaign User',
        role: 'manager',
        joinedAt: serverTimestamp()
      });
      await upsertUserProfile({ activeCampaignCode: campaignCode, activeCampaignName: campaignName });
    });
    setAuthStatus(`Campaign "${campaignName}" created. You are the manager.`);
  } catch (error) {
    setAuthStatus(friendlyError(error));
  }
}

async function joinCampaign() {
  try {
    const user = await ensureUserSignedIn();
    const campaignCode = normalizeCampaignCode(els.campaignCode.value);
    if (!campaignCode) throw new Error('Enter the campaign code to join.');
    await withLoading('Joining campaign...', async () => {
      const campaignRef = doc(db, 'campaigns', campaignCode);
      const campaignSnap = await getDoc(campaignRef);
      if (!campaignSnap.exists()) throw new Error('Campaign code not found.');
      const campaign = campaignSnap.data();
      // Volunteers self-register; managers are promoted by existing managers, not here.
      await setDoc(doc(db, 'campaigns', campaignCode, 'members', user.uid), {
        uid: user.uid,
        email: user.email,
        displayName: (els.displayName.value || user.displayName || '').trim() || 'Campaign User',
        role: 'volunteer',
        joinedAt: serverTimestamp()
      }, { merge: true });
      await upsertUserProfile({ activeCampaignCode: campaignCode, activeCampaignName: campaign.campaignName });
    });
    setAuthStatus('Joined campaign.');
  } catch (error) {
    setAuthStatus(friendlyError(error));
  }
}

async function leaveCampaign() {
  try {
    const user = await ensureUserSignedIn();
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) throw new Error('You are not in a campaign.');
    if (!confirm(`Leave "${localState.userProfile.activeCampaignName || code}"?`)) return;
    await withLoading('Leaving...', async () => {
      await deleteDoc(doc(db, 'campaigns', code, 'members', user.uid));
      await upsertUserProfile({ activeCampaignCode: null, activeCampaignName: null });
    });
    setAuthStatus('Left campaign.');
  } catch (error) {
    setAuthStatus(friendlyError(error));
  }
}

/* ---------- Profile + subscriptions ---------- */
function unsubAll() {
  [localState.unsubscribeSigns, localState.unsubscribeProfile, localState.unsubscribeMembership, localState.unsubscribeTurfs]
    .forEach(fn => { try { fn && fn(); } catch (_) {} });
  localState.unsubscribeSigns = null;
  localState.unsubscribeProfile = null;
  localState.unsubscribeMembership = null;
  localState.unsubscribeTurfs = null;
}

function subscribeToProfile(user) {
  localState.unsubscribeProfile = onSnapshot(doc(db, 'users', user.uid), snap => {
    localState.userProfile = snap.exists() ? snap.data() : null;
    if (localState.userProfile) {
      els.displayName.value = localState.userProfile.displayName || user.displayName || '';
      els.campaignName.value = localState.userProfile.activeCampaignName || '';
      els.campaignCode.value = localState.userProfile.activeCampaignCode || '';
    }
    subscribeToMembership(user);
    renderAll();
  });
}

function subscribeToMembership(user) {
  if (localState.unsubscribeMembership) {
    localState.unsubscribeMembership();
    localState.unsubscribeMembership = null;
  }
  const code = localState.userProfile?.activeCampaignCode;
  if (!code) {
    localState.membership = null;
    subscribeToCampaignSigns();
    return;
  }
  localState.unsubscribeMembership = onSnapshot(doc(db, 'campaigns', code, 'members', user.uid), snap => {
    localState.membership = snap.exists() ? snap.data() : null;
    subscribeToCampaignSigns();
    subscribeToTurfs();
    renderAll();
  }, err => setFormStatus(friendlyError(err)));
}

function subscribeToTurfs() {
  if (localState.unsubscribeTurfs) { localState.unsubscribeTurfs(); localState.unsubscribeTurfs = null; }
  const code = localState.userProfile?.activeCampaignCode;
  if (!code || !localState.membership) {
    localState.turfs = [];
    renderTurfs();
    renderTurfList();
    return;
  }
  localState.unsubscribeTurfs = onSnapshot(collection(db, 'campaigns', code, 'turfs'), snap => {
    localState.turfs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderTurfs();
    renderTurfList();
  }, err => setFormStatus(friendlyError(err)));
}

function subscribeToCampaignSigns() {
  if (localState.unsubscribeSigns) {
    localState.unsubscribeSigns();
    localState.unsubscribeSigns = null;
  }
  const code = localState.userProfile?.activeCampaignCode;
  if (!code || !localState.membership) {
    localState.signs = [];
    localState.hasFitToSigns = false;
    renderAll();
    return;
  }
  const signsQuery = query(
    collection(db, 'campaigns', code, 'signs'),
    orderBy('placedAtClient', 'desc')
  );
  localState.unsubscribeSigns = onSnapshot(signsQuery, snapshot => {
    localState.signs = snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
    renderAll();
  }, error => setFormStatus(friendlyError(error)));
}

function currentRole() { return localState.membership?.role || null; }
function isManager() { return currentRole() === 'manager'; }

/* ---------- Signs ---------- */
function getFilteredSigns() {
  const q = els.searchInput.value.trim().toLowerCase();
  if (!q) return localState.signs;
  return localState.signs.filter(sign =>
    [sign.locationLabel, sign.assignedTeam, sign.notes, sign.signType, sign.placedBy]
      .filter(Boolean)
      .some(value => String(value).toLowerCase().includes(q))
  );
}

async function addSign() {
  try {
    const user = await ensureUserSignedIn();
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) throw new Error('Create or join a campaign first.');
    const lat = Number(els.latitude.value);
    const lng = Number(els.longitude.value);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error('Latitude and longitude are required.');
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) throw new Error('Coordinates out of range.');

    // Auto-assign turf team if the user didn't specify one.
    let team = els.assignedTeam.value.trim();
    if (!team) {
      const turf = findTurfForPoint(lat, lng);
      if (turf) team = turf.team;
    }
    team = team || 'Unassigned';

    const newDocRef = await withLoading('Saving sign...', () => addDoc(collection(db, 'campaigns', code, 'signs'), {
      campaignCode: code,
      campaignName: localState.userProfile.activeCampaignName || '',
      signType: els.signType.value,
      quantity: Math.max(1, Number(els.quantity.value) || 1),
      assignedTeam: team,
      locationLabel: els.locationLabel.value.trim() || `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      permissionStatus: els.permissionStatus.value,
      latitude: lat,
      longitude: lng,
      priority: els.priority.value,
      notes: (els.notes.value || '').trim().slice(0, 1000),
      placedAt: serverTimestamp(),
      placedAtClient: Date.now(),
      placedBy: localState.membership?.displayName || user.email,
      createdByUid: user.uid,
      collected: false,
      collectedAt: null,
      collectedAtClient: null,
      collectedBy: null,
      photoURL: null,
      photoPath: null
    }));

    if (localState.pendingPhoto) {
      try {
        const { url, path } = await withLoading('Uploading photo...', () => uploadSignPhoto(code, newDocRef.id, localState.pendingPhoto));
        await updateDoc(newDocRef, { photoURL: url, photoPath: path });
      } catch (err) {
        setFormStatus(`Sign saved, but photo upload failed: ${friendlyError(err)}`);
        removePendingPhoto();
        resetForm();
        return;
      }
    }

    removePendingPhoto();
    resetForm();
    setFormStatus('Sign saved.');
  } catch (error) {
    setFormStatus(friendlyError(error));
  }
}

async function markCollected(id) {
  try {
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) throw new Error('No campaign selected.');
    await updateDoc(doc(db, 'campaigns', code, 'signs', id), {
      collected: true,
      collectedAt: serverTimestamp(),
      collectedAtClient: Date.now(),
      collectedBy: localState.membership?.displayName || auth.currentUser.email
    });
  } catch (error) { setFormStatus(friendlyError(error)); }
}

async function restoreSign(id) {
  try {
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) throw new Error('No campaign selected.');
    await updateDoc(doc(db, 'campaigns', code, 'signs', id), {
      collected: false,
      collectedAt: null,
      collectedAtClient: null,
      collectedBy: null
    });
  } catch (error) { setFormStatus(friendlyError(error)); }
}

async function removeSign(id) {
  try {
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) throw new Error('No campaign selected.');
    if (!isManager()) throw new Error('Only managers can delete sign records.');
    if (!confirm('Delete this sign record? This cannot be undone.')) return;
    const sign = localState.signs.find(s => s.id === id);
    if (sign?.photoPath) await deleteSignPhoto(sign.photoPath);
    await deleteDoc(doc(db, 'campaigns', code, 'signs', id));
  } catch (error) { setFormStatus(friendlyError(error)); }
}

function openNav(sign) {
  window.open(`https://www.google.com/maps?q=${sign.latitude},${sign.longitude}`, '_blank');
}

function resetForm() {
  els.quantity.value = 1;
  els.locationLabel.value = '';
  els.notes.value = '';
  els.assignedTeam.value = '';
  els.priority.value = 'Normal';
}

function exportData() {
  const payload = {
    exportedAt: new Date().toISOString(),
    campaign: localState.userProfile?.activeCampaignName || null,
    campaignCode: localState.userProfile?.activeCampaignCode || null,
    signs: localState.signs,
    route: localState.route,
    turfs: localState.turfs
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${localState.userProfile?.activeCampaignCode || 'campaign'}-signs.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function seedDemoSigns() {
  try {
    const user = await ensureUserSignedIn();
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) throw new Error('Create or join a campaign first.');
    await withLoading('Seeding demo signs...', async () => {
      const batch = writeBatch(db);
      DEMO_SIGNS.forEach(sign => {
        const ref = doc(collection(db, 'campaigns', code, 'signs'));
        batch.set(ref, {
          ...sign,
          campaignCode: code,
          campaignName: localState.userProfile.activeCampaignName || '',
          placedAt: serverTimestamp(),
          placedAtClient: Date.now() - Math.round(Math.random() * 86400000),
          placedBy: localState.membership?.displayName || user.email,
          createdByUid: user.uid,
          collected: false,
          collectedAt: null,
          collectedAtClient: null,
          collectedBy: null
        });
      });
      await batch.commit();
    });
    setFormStatus('Demo signs added.');
  } catch (error) { setFormStatus(friendlyError(error)); }
}

async function clearCampaignSigns() {
  try {
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) throw new Error('No campaign selected.');
    if (!isManager()) throw new Error('Only managers can clear campaign signs.');
    if (!confirm('Delete ALL signs for this campaign? This cannot be undone.')) return;
    await withLoading('Clearing...', async () => {
      const snapshot = await getDocs(collection(db, 'campaigns', code, 'signs'));
      // Best-effort photo cleanup first.
      await Promise.allSettled(snapshot.docs.map(d => {
        const path = d.data().photoPath;
        return path ? deleteSignPhoto(path) : null;
      }));
      const batch = writeBatch(db);
      snapshot.docs.forEach(item => batch.delete(item.ref));
      await batch.commit();
    });
    localState.route = [];
    localState.routeDistanceMiles = 0;
    setFormStatus('All signs cleared.');
  } catch (error) { setFormStatus(friendlyError(error)); }
}

/* ---------- Stats & Lists ---------- */
function renderStats() {
  const totalSigns = localState.signs.reduce((sum, s) => sum + Number(s.quantity || 0), 0);
  const openSigns = localState.signs.filter(s => !s.collected).reduce((sum, s) => sum + Number(s.quantity || 0), 0);
  const collectedSigns = localState.signs.filter(s => s.collected).reduce((sum, s) => sum + Number(s.quantity || 0), 0);
  const urgentSites = localState.signs.filter(s => !s.collected && s.priority === 'Urgent').length;
  const stats = [
    ['Active Locations', localState.signs.filter(s => !s.collected).length],
    ['Signs Placed', totalSigns],
    ['Recovered', collectedSigns],
    ['Urgent Pickups', urgentSites],
    ['Still Out', openSigns],
    ['Teams Used', new Set(localState.signs.map(s => s.assignedTeam || 'Unassigned')).size || 0]
  ];
  els.statsGrid.innerHTML = stats.map(([label, value]) => `
    <div class="stat-box">
      <small>${label}</small>
      <strong>${value}</strong>
    </div>
  `).join('');
  els.mobileProgressSummary.textContent = `${collectedSigns} of ${totalSigns} recovered`;
}

function prettyDate(value) {
  if (!value) return '—';
  if (typeof value === 'object' && typeof value.toDate === 'function') return value.toDate().toLocaleString();
  return new Date(value).toLocaleString();
}

function renderProfileSummary() {
  const profile = localState.userProfile;
  if (!auth || !auth.currentUser) { els.profileSummary.textContent = 'Not signed in.'; return; }
  if (!profile?.activeCampaignCode) {
    els.profileSummary.textContent = `${auth.currentUser.email} • no campaign joined`;
    return;
  }
  const role = currentRole() || '…';
  els.profileSummary.textContent = `${profile.activeCampaignName || profile.activeCampaignCode} • ${role} • ${profile.displayName || auth.currentUser.email}`;
}

function button(label, onClick, className = '') {
  const btn = document.createElement('button');
  btn.textContent = label;
  if (className) btn.className = className;
  btn.addEventListener('click', onClick);
  return btn;
}

function renderSigns() {
  const signs = getFilteredSigns();
  els.signList.innerHTML = '';
  if (!signs.length) {
    els.signList.innerHTML = '<div class="empty-state">No sign records found.</div>';
    return;
  }
  signs.forEach(sign => {
    const fragment = els.signCardTemplate.content.cloneNode(true);
    const title = fragment.querySelector('.sign-title');
    const subtitle = fragment.querySelector('.sign-subtitle');
    const statusPill = fragment.querySelector('.status-pill');
    const meta = fragment.querySelector('.sign-meta');
    const notes = fragment.querySelector('.sign-notes');
    const actions = fragment.querySelector('.sign-actions');

    title.textContent = `${sign.signType} • ${sign.quantity}`;
    subtitle.textContent = sign.locationLabel;
    const statusText = sign.collected ? 'Collected' : sign.priority === 'Urgent' ? 'Urgent Pickup' : 'Placed';
    const statusClass = sign.collected ? 'status-collected' : sign.priority === 'Urgent' ? 'status-urgent' : 'status-placed';
    statusPill.textContent = statusText;
    statusPill.className = `status-pill ${statusClass}`;

    if (sign.photoURL) {
      const wrap = fragment.querySelector('.sign-photo-wrap');
      const img = fragment.querySelector('.sign-photo-thumb');
      if (wrap && img) {
        img.src = sign.photoURL;
        img.addEventListener('click', () => openLightbox(sign.photoURL));
        wrap.hidden = false;
      }
    }

    meta.innerHTML = [
      `Team: <strong>${sign.assignedTeam || 'Unassigned'}</strong>`,
      `Permission: <strong>${sign.permissionStatus || 'Unknown'}</strong>`,
      `Placed: <strong>${prettyDate(sign.placedAt || sign.placedAtClient)}</strong>`,
      `By: <strong>${sign.placedBy || '—'}</strong>`,
      `Coordinates: <strong>${Number(sign.latitude).toFixed(5)}, ${Number(sign.longitude).toFixed(5)}</strong>`
    ].join('<br>');
    notes.textContent = sign.notes || 'No notes.';

    actions.append(button('Navigate', () => openNav(sign)));
    if (!sign.collected) actions.append(button('Mark Collected', () => markCollected(sign.id), 'primary-btn'));
    else actions.append(button('Restore', () => restoreSign(sign.id)));
    if (isManager()) actions.append(button('Delete', () => removeSign(sign.id), 'danger-btn'));
    els.signList.append(fragment);
  });
}

/* ---------- Leaflet map ---------- */
function ensureMap() {
  if (localState.map || typeof L === 'undefined') return localState.map;
  const map = L.map(els.mapCanvas, { zoomControl: true, scrollWheelZoom: true })
    .setView([39.8283, -98.5795], 4);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  localState.map = map;
  // Turf layer added first so polygons sit under pins and route line.
  localState.turfLayer = L.layerGroup().addTo(map);
  localState.routeLayer = L.layerGroup().addTo(map);
  localState.markerLayer = L.layerGroup().addTo(map);
  setTimeout(() => map.invalidateSize(), 200);
  return map;
}

function pinColor(sign) {
  if (sign.collected) return '#1f9d55';
  if (sign.priority === 'Urgent') return '#dc2626';
  return '#2f80ed';
}

function pinIcon(sign) {
  const color = pinColor(sign);
  const html = `<span class="leaflet-pin" style="background:${color}"></span>`;
  return L.divIcon({ html, className: 'leaflet-pin-wrap', iconSize: [18, 18], iconAnchor: [9, 9] });
}

function renderMap() {
  const map = ensureMap();
  if (!map) { els.mapCanvas.innerHTML = '<div class="empty-state" style="margin:1rem;">Map library loading…</div>'; return; }
  localState.markerLayer.clearLayers();
  localState.routeLayer.clearLayers();
  renderTurfs();
  if (!localState.signs.length) return;

  const latlngs = [];
  localState.signs.forEach(sign => {
    if (!Number.isFinite(Number(sign.latitude)) || !Number.isFinite(Number(sign.longitude))) return;
    const marker = L.marker([sign.latitude, sign.longitude], { icon: pinIcon(sign) });
    const popup = `
      <strong>${escapeHtml(sign.locationLabel || 'Sign')}</strong><br>
      ${escapeHtml(sign.signType)} • ${sign.quantity || 1}<br>
      Team: ${escapeHtml(sign.assignedTeam || 'Unassigned')}<br>
      <a href="https://www.google.com/maps?q=${sign.latitude},${sign.longitude}" target="_blank" rel="noopener">Navigate</a>
    `;
    marker.bindPopup(popup);
    marker.addTo(localState.markerLayer);
    latlngs.push([sign.latitude, sign.longitude]);
  });

  if (localState.route.length > 1) {
    const coords = localState.route
      .filter(s => Number.isFinite(Number(s.latitude)) && Number.isFinite(Number(s.longitude)))
      .map(s => [s.latitude, s.longitude]);
    if (coords.length > 1) {
      L.polyline(coords, { color: '#fde68a', weight: 3, dashArray: '8 6' }).addTo(localState.routeLayer);
    }
  }

  if (!localState.hasFitToSigns && latlngs.length) {
    map.fitBounds(L.latLngBounds(latlngs).pad(0.2));
    localState.hasFitToSigns = true;
  }
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

/* ---------- Turfs ---------- */
function colorForTeam(team) {
  const palette = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316','#eab308','#22d3ee'];
  const s = String(team || '');
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = ((hash * 31) + s.charCodeAt(i)) | 0;
  return palette[Math.abs(hash) % palette.length];
}

function renderTurfs() {
  if (!localState.map || !localState.turfLayer) return;
  localState.turfLayer.clearLayers();
  localState.turfs.forEach(turf => {
    if (!Array.isArray(turf.coords) || turf.coords.length < 3) return;
    const latlngs = turf.coords.map(c => [c.lat, c.lng]);
    const color = colorForTeam(turf.team);
    const polygon = L.polygon(latlngs, { color, fillColor: color, fillOpacity: 0.18, weight: 2 });
    polygon.bindTooltip(`${escapeHtml(turf.name || 'Turf')} — ${escapeHtml(turf.team || 'Unassigned')}`);
    polygon.addTo(localState.turfLayer);
  });
}

function renderTurfList() {
  if (!els.turfPanel || !els.turfList) return;
  els.turfPanel.hidden = !isManager();
  if (!localState.turfs.length) {
    els.turfList.className = 'turf-list empty-state';
    els.turfList.innerHTML = 'No turfs yet. Click "Draw New Turf" and click on the map to lay out corners.';
    return;
  }
  els.turfList.className = 'turf-list';
  els.turfList.innerHTML = '';
  localState.turfs.forEach(turf => {
    const el = document.createElement('div');
    el.className = 'turf-item';
    const color = colorForTeam(turf.team);
    const label = document.createElement('span');
    label.className = 'turf-item-label';
    label.innerHTML = `<span class="turf-swatch" style="background:${color}"></span><strong>${escapeHtml(turf.name || 'Unnamed')}</strong><br><small>${escapeHtml(turf.team || 'Unassigned')}</small>`;
    el.append(label);
    const del = button('Delete', () => deleteTurf(turf.id), 'danger-btn');
    del.classList.add('tiny-btn');
    el.append(del);
    els.turfList.append(el);
  });
}

async function startDrawTurf() {
  try {
    if (!isManager()) throw new Error('Only managers can create turfs.');
    const map = ensureMap();
    if (!map) throw new Error('Map not ready.');
    if (typeof L === 'undefined' || !L.Draw || !L.Draw.Polygon) {
      throw new Error('Drawing library still loading. Try again in a moment.');
    }
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) throw new Error('No campaign selected.');

    if (localState.activeDrawer) {
      try { localState.activeDrawer.disable(); } catch (_) {}
      localState.activeDrawer = null;
    }

    const drawer = new L.Draw.Polygon(map, { allowIntersection: false, showArea: false });
    localState.activeDrawer = drawer;
    drawer.enable();
    setFormStatus('Click the map to add turf corners. Click the first point (or double-click) to finish.');

    const onCreated = async (e) => {
      map.off(L.Draw.Event.CREATED, onCreated);
      localState.activeDrawer = null;
      const rings = e.layer.getLatLngs();
      const ring = Array.isArray(rings[0]) ? rings[0] : rings;
      const coords = ring.map(p => ({ lat: p.lat, lng: p.lng }));
      if (coords.length < 3) { setFormStatus('Turf needs at least 3 points.'); return; }
      const name = (prompt('Turf name (e.g. "North Side"):') || '').trim();
      if (!name) { setFormStatus('Turf cancelled.'); return; }
      const team = (prompt('Assigned team for this turf:') || '').trim();
      if (!team) { setFormStatus('Turf cancelled.'); return; }
      try {
        await withLoading('Saving turf...', () => addDoc(collection(db, 'campaigns', code, 'turfs'), {
          name: name.slice(0, 80),
          team: team.slice(0, 80),
          coords,
          createdBy: auth.currentUser.uid,
          createdAt: serverTimestamp()
        }));
        setFormStatus(`Turf "${name}" saved.`);
      } catch (err) {
        setFormStatus(friendlyError(err));
      }
    };
    map.on(L.Draw.Event.CREATED, onCreated);
  } catch (error) {
    setFormStatus(friendlyError(error));
  }
}

async function deleteTurf(id) {
  try {
    if (!isManager()) throw new Error('Only managers can delete turfs.');
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) return;
    if (!confirm('Delete this turf? Signs already placed inside keep their team assignment.')) return;
    await deleteDoc(doc(db, 'campaigns', code, 'turfs', id));
  } catch (error) {
    setFormStatus(friendlyError(error));
  }
}

function pointInPolygon(lat, lng, polygon) {
  let inside = false;
  const x = lng, y = lat;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng, yi = polygon[i].lat;
    const xj = polygon[j].lng, yj = polygon[j].lat;
    const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function findTurfForPoint(lat, lng) {
  return localState.turfs.find(t =>
    Array.isArray(t.coords) && t.coords.length >= 3 && pointInPolygon(lat, lng, t.coords)
  );
}

function maybeAutoAssignTurf() {
  if (els.assignedTeam.value.trim()) return;
  const lat = Number(els.latitude.value);
  const lng = Number(els.longitude.value);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  const turf = findTurfForPoint(lat, lng);
  if (turf) {
    els.assignedTeam.value = turf.team;
    setFormStatus(`Auto-assigned to turf "${turf.name}" (team: ${turf.team}).`);
  }
}

/* ---------- Route ---------- */
function haversineMiles(a, b) {
  const toRad = d => (d * Math.PI) / 180;
  const r = 3958.8;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}

function sortRouteCandidates(signs) {
  const rank = { Urgent: 0, High: 1, Normal: 2 };
  return [...signs].sort((a, b) => {
    const diff = (rank[a.priority] ?? 9) - (rank[b.priority] ?? 9);
    if (diff !== 0) return diff;
    return String(a.assignedTeam || '').localeCompare(String(b.assignedTeam || ''));
  });
}

async function getCurrentCoords(timeoutMs = 8000) {
  return new Promise(resolve => {
    if (!navigator.geolocation) return resolve(null);
    const timer = setTimeout(() => resolve(null), timeoutMs);
    navigator.geolocation.getCurrentPosition(
      pos => { clearTimeout(timer); resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }); },
      () => { clearTimeout(timer); resolve(null); },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 }
    );
  });
}

async function optimizeRoute() {
  try {
    const open = sortRouteCandidates(localState.signs.filter(s => !s.collected && Number.isFinite(Number(s.latitude)) && Number.isFinite(Number(s.longitude))));
    if (!open.length) {
      localState.route = [];
      localState.routeDistanceMiles = 0;
      renderRoute(); renderMap();
      setFormStatus('No open signs to route.');
      return;
    }
    const useCurrent = confirm('Start the route from your current location? (Cancel to start from the highest-priority sign.)');
    let start = null;
    if (useCurrent) start = await withLoading('Getting your location...', () => getCurrentCoords());
    let remaining = [...open];
    let route = [];
    let cursor;
    if (start) { cursor = start; }
    else { cursor = remaining.shift(); route.push(cursor); }

    while (remaining.length) {
      let bestIndex = 0, bestDistance = Infinity;
      remaining.forEach((c, i) => {
        const d = haversineMiles(cursor, c);
        if (d < bestDistance) { bestDistance = d; bestIndex = i; }
      });
      const next = remaining.splice(bestIndex, 1)[0];
      route.push(next);
      cursor = next;
    }

    let distance = 0;
    for (let i = 1; i < route.length; i++) distance += haversineMiles(route[i-1], route[i]);
    if (start && route.length) distance += haversineMiles(start, route[0]);

    localState.route = route;
    localState.routeDistanceMiles = distance;
    renderRoute(); renderMap();
    setFormStatus(start ? 'Route built from your location.' : 'Route built.');
  } catch (error) {
    setFormStatus(friendlyError(error));
  }
}

function renderRoute() {
  if (!localState.route.length) {
    els.routeList.className = 'route-list empty-state';
    els.routeList.innerHTML = 'No route built yet.';
    els.routeDistanceBadge.textContent = '0 mi';
    els.mobileRouteSummary.textContent = 'No assignments yet.';
    return;
  }
  els.routeList.className = 'route-list';
  els.routeList.innerHTML = localState.route.map((s, i) => `
    <div class="route-item">
      <strong>${i + 1}. ${escapeHtml(s.locationLabel)}</strong><br>
      <small>${escapeHtml(s.assignedTeam || 'Unassigned')} • ${s.priority || 'Normal'} • ${s.quantity} sign(s)</small>
    </div>
  `).join('');
  els.routeDistanceBadge.textContent = `${localState.routeDistanceMiles.toFixed(1)} mi`;
  els.mobileRouteSummary.textContent = `${localState.route.length} stop${localState.route.length === 1 ? '' : 's'} • ${localState.routeDistanceMiles.toFixed(1)} mi`;
}

function renderAll() {
  renderProfileSummary();
  renderStats();
  renderSigns();
  renderRoute();
  renderMap();
  renderTurfList();
}

/* ---------- GPS ---------- */
function useGps() {
  if (!navigator.geolocation) { setFormStatus('GPS is not supported on this device.'); return; }
  setFormStatus('Getting GPS...');
  navigator.geolocation.getCurrentPosition(
    pos => {
      els.latitude.value = pos.coords.latitude.toFixed(6);
      els.longitude.value = pos.coords.longitude.toFixed(6);
      setFormStatus('GPS coordinates loaded.');
      maybeAutoAssignTurf();
    },
    err => setFormStatus(`GPS error: ${err.message}`),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
}

/* ---------- PWA install ---------- */
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  localState.deferredPrompt = event;
  els.installBtn.hidden = false;
});

els.installBtn?.addEventListener('click', async () => {
  if (!localState.deferredPrompt) return;
  localState.deferredPrompt.prompt();
  await localState.deferredPrompt.userChoice;
  localState.deferredPrompt = null;
  els.installBtn.hidden = true;
});

/* ---------- Event wiring ---------- */
els.signUpBtn.addEventListener('click', signUp);
els.signInBtn.addEventListener('click', signIn);
els.resetPasswordBtn.addEventListener('click', resetPassword);
els.logoutBtn.addEventListener('click', logOut);
els.createCampaignBtn.addEventListener('click', createCampaign);
els.joinCampaignBtn.addEventListener('click', joinCampaign);
els.leaveCampaignBtn.addEventListener('click', leaveCampaign);
els.useGpsBtn.addEventListener('click', useGps);
els.addSignBtn.addEventListener('click', addSign);
els.optimizeBtn.addEventListener('click', optimizeRoute);
els.exportBtn.addEventListener('click', exportData);
els.refreshBtn.addEventListener('click', () => subscribeToCampaignSigns());
els.seedBtn.addEventListener('click', seedDemoSigns);
els.clearBtn.addEventListener('click', clearCampaignSigns);
els.searchInput.addEventListener('input', renderSigns);
els.signPhoto?.addEventListener('change', onPhotoChange);
els.removePhotoBtn?.addEventListener('click', removePendingPhoto);
els.drawTurfBtn?.addEventListener('click', startDrawTurf);
els.latitude.addEventListener('change', maybeAutoAssignTurf);
els.longitude.addEventListener('change', maybeAutoAssignTurf);
els.photoLightboxClose?.addEventListener('click', closeLightbox);
els.photoLightbox?.addEventListener('click', e => { if (e.target === els.photoLightbox) closeLightbox(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && els.photoLightbox && !els.photoLightbox.hidden) closeLightbox(); });

/* ---------- Auth observer ---------- */
onAuthStateChanged(auth, async user => {
  localState.user = user;
  els.logoutBtn.hidden = !user;
  disableInteractiveActions(false);
  unsubAll();
  if (!user) {
    localState.userProfile = null;
    localState.membership = null;
    localState.signs = [];
    localState.route = [];
    localState.routeDistanceMiles = 0;
    localState.hasFitToSigns = false;
    localState.turfs = [];
    removePendingPhoto();
    renderAll();
    return;
  }
  subscribeToProfile(user);
  setAuthStatus(`Signed in as ${user.email}${user.emailVerified ? '' : ' (unverified)'}.`);
});

/* ---------- Service worker ---------- */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}

/* ---------- First paint ---------- */
renderAll();
