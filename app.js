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
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  bulkImportBtn: document.getElementById('bulkImportBtn'),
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
  photoLightboxClose: document.getElementById('photoLightboxClose'),
  // Bulk import modal
  bulkImportModal: document.getElementById('bulkImportModal'),
  bulkImportClose: document.getElementById('bulkImportClose'),
  bulkImportText: document.getElementById('bulkImportText'),
  bulkDefaultTeam: document.getElementById('bulkDefaultTeam'),
  bulkDefaultPriority: document.getElementById('bulkDefaultPriority'),
  bulkImportRunBtn: document.getElementById('bulkImportRunBtn'),
  bulkImportCancelBtn: document.getElementById('bulkImportCancelBtn'),
  bulkImportProgress: document.getElementById('bulkImportProgress'),
  bulkProgressFill: document.getElementById('bulkProgressFill'),
  bulkProgressLabel: document.getElementById('bulkProgressLabel'),
  bulkImportResults: document.getElementById('bulkImportResults'),
  // Help modal
  helpBtn: document.getElementById('helpBtn'),
  helpModal: document.getElementById('helpModal'),
  helpClose: document.getElementById('helpClose'),
  helpSearch: document.getElementById('helpSearch'),
  helpSearchCount: document.getElementById('helpSearchCount'),
  helpContent: document.getElementById('helpContent')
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
  activeDrawer: null,
  bulkImportCancel: false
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

function hasRealFirebaseConfig(config) {
  if (!config) return false;
  return ['apiKey','authDomain','projectId','appId'].every(k =>
    typeof config[k] === 'string' && config[k].length > 0 && !placeholderValues.has(config[k])
  );
}

/* ---------- Firebase init (guarded — no throw) ---------- */
let app, auth, db, storage;
if (hasRealFirebaseConfig(firebaseConfig)) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
    });
  } catch (err) {
    console.warn('Persistent cache unavailable, falling back to memory:', err);
    db = initializeFirestore(app, {});
  }
  storage = getStorage(app);
} else {
  setAuthStatus('Paste your Firebase project values into firebase-config.js to start using the app.');
  disableInteractiveActions(true);
}

/* ---------- Helpers ---------- */
function setAuthStatus(message) { if (els.authStatus) els.authStatus.textContent = message; }
function setFormStatus(message) { if (els.formStatus) els.formStatus.textContent = message; }

function disableInteractiveActions(disabled) {
  [
    els.signInBtn, els.signUpBtn, els.resetPasswordBtn, els.logoutBtn,
    els.createCampaignBtn, els.joinCampaignBtn, els.leaveCampaignBtn,
    els.useGpsBtn, els.addSignBtn, els.optimizeBtn, els.exportBtn,
    els.exportCsvBtn, els.bulkImportBtn,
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
    'auth/invalid-credential': 'Email or password is wrong, or no account exists yet. Use Sign Up to create one.',
    'auth/email-already-in-use': 'An account with that email already exists.',
    'auth/weak-password': 'Password needs at least 6 characters.',
    'auth/too-many-requests': 'Too many attempts. Wait a moment and try again.',
    'permission-denied': 'You do not have permission for that action.',
    'unavailable': 'Network unavailable. Your change was saved locally and will sync when you reconnect.'
  };
  return map[code] || err?.message || String(err);
}

async function ensureUserSignedIn() {
  if (!auth || !auth.currentUser) throw new Error('Please sign in first.');
  return auth.currentUser;
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

/* ---------- Photo handling ---------- */
async function compressImage(file, maxDim = 1280, quality = 0.8) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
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
  try { await deleteObject(storageRef(storage, path)); } catch (_) {}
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
    if (!auth) throw new Error('Firebase is not configured.');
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
  } catch (error) { setAuthStatus(friendlyError(error)); }
}

async function signIn() {
  try {
    if (!auth) throw new Error('Firebase is not configured.');
    const email = els.email.value.trim();
    const password = els.password.value;
    if (!email || !password) throw new Error('Enter your email and password.');
    await withLoading('Signing in...', () => signInWithEmailAndPassword(auth, email, password));
    setAuthStatus('Signed in.');
  } catch (error) { setAuthStatus(friendlyError(error)); }
}

async function resetPassword() {
  try {
    if (!auth) throw new Error('Firebase is not configured.');
    const email = els.email.value.trim();
    if (!email) throw new Error('Enter your email above first.');
    await withLoading('Sending reset email...', () => sendPasswordResetEmail(auth, email));
    setAuthStatus('Password reset email sent. Check your inbox.');
  } catch (error) { setAuthStatus(friendlyError(error)); }
}

async function logOut() {
  if (!auth) return;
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

/* ---------- Campaigns ---------- */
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
      await setDoc(campaignRef, {
        campaignCode,
        campaignName,
        createdBy: user.uid,
        createdByEmail: user.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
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
  } catch (error) { setAuthStatus(friendlyError(error)); }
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
  } catch (error) { setAuthStatus(friendlyError(error)); }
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
  } catch (error) { setAuthStatus(friendlyError(error)); }
}

/* ---------- Subscriptions ---------- */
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
  } catch (error) { setFormStatus(friendlyError(error)); }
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
      collected: false, collectedAt: null, collectedAtClient: null, collectedBy: null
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

/* ---------- JSON / CSV export ---------- */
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

function csvEscape(value) {
  const s = String(value ?? '');
  if (/[,"\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function formatDateForCsv(value) {
  if (!value) return '';
  if (typeof value === 'object' && typeof value.toDate === 'function') return value.toDate().toISOString();
  const d = new Date(value);
  return isNaN(d) ? '' : d.toISOString();
}

function exportCsv() {
  if (!localState.signs.length) {
    setFormStatus('No signs to export yet.');
    return;
  }
  const headers = [
    'location_label','sign_type','quantity','team','priority','permission',
    'latitude','longitude','status','placed_by','placed_at',
    'collected_by','collected_at','notes','photo_url'
  ];
  const rows = localState.signs.map(s => [
    s.locationLabel || '',
    s.signType || '',
    s.quantity ?? '',
    s.assignedTeam || '',
    s.priority || '',
    s.permissionStatus || '',
    s.latitude ?? '',
    s.longitude ?? '',
    s.collected ? 'Collected' : 'Out',
    s.placedBy || '',
    formatDateForCsv(s.placedAt || s.placedAtClient),
    s.collectedBy || '',
    formatDateForCsv(s.collectedAt || s.collectedAtClient),
    s.notes || '',
    s.photoURL || ''
  ]);
  const csv = [headers, ...rows].map(r => r.map(csvEscape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${localState.userProfile?.activeCampaignCode || 'campaign'}-signs.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  setFormStatus(`Exported ${rows.length} sign${rows.length === 1 ? '' : 's'} to CSV.`);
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
          ...sign, campaignCode: code,
          campaignName: localState.userProfile.activeCampaignName || '',
          placedAt: serverTimestamp(),
          placedAtClient: Date.now() - Math.round(Math.random() * 86400000),
          placedBy: localState.membership?.displayName || user.email,
          createdByUid: user.uid,
          collected: false, collectedAt: null, collectedAtClient: null, collectedBy: null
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
      await Promise.allSettled(snapshot.docs.map(d => {
        const path = d.data().photoPath;
        return path ? deleteSignPhoto(path) : null;
      }));
      const batch = writeBatch(db);
      snapshot.docs.forEach(item => batch.delete(item.ref));
      await batch.commit();
    });
    localState.route = []; localState.routeDistanceMiles = 0;
    setFormStatus('All signs cleared.');
  } catch (error) { setFormStatus(friendlyError(error)); }
}

/* ---------- Bulk Import (paste CSV, geocode via Nominatim, batch save) ---------- */

function parseCsv(text) {
  // Returns { rows: [{address, team, ...}], errors: [...] }
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.length) return { rows: [], errors: ['No content to import.'] };
  const firstLine = lines[0].toLowerCase();
  const looksLikeHeader = /address|street|location|zip/.test(firstLine) && lines[0].includes(',');
  let headers, rowLines;
  if (looksLikeHeader) {
    headers = splitCsvLine(lines[0]).map(h => h.toLowerCase().trim());
    rowLines = lines.slice(1);
  } else {
    headers = ['address'];
    rowLines = lines;
  }
  const rows = rowLines.map((line, idx) => {
    const values = headers.length === 1 ? [line] : splitCsvLine(line);
    const obj = { _line: idx + (looksLikeHeader ? 2 : 1) };
    headers.forEach((h, i) => { obj[h] = (values[i] || '').trim(); });
    return obj;
  });
  return { rows, errors: [] };
}

function splitCsvLine(line) {
  const out = [];
  let cur = '', inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (c === ',' && !inQuotes) {
      out.push(cur); cur = '';
    } else {
      cur += c;
    }
  }
  out.push(cur);
  return out;
}

async function geocodeAddress(address) {
  // Uses OpenStreetMap Nominatim. Free, no key, but please respect 1 req/sec.
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`;
  const resp = await fetch(url, {
    headers: { 'Accept-Language': 'en' }
  });
  if (!resp.ok) throw new Error(`Geocode HTTP ${resp.status}`);
  const data = await resp.json();
  if (!Array.isArray(data) || !data.length) return null;
  return {
    latitude: parseFloat(data[0].lat),
    longitude: parseFloat(data[0].lon),
    displayName: data[0].display_name
  };
}

function openBulkImport() {
  if (!localState.userProfile?.activeCampaignCode) {
    setFormStatus('Create or join a campaign first.');
    return;
  }
  els.bulkImportText.value = '';
  els.bulkDefaultTeam.value = '';
  els.bulkDefaultPriority.value = 'Normal';
  els.bulkImportProgress.hidden = true;
  els.bulkImportResults.hidden = true;
  els.bulkImportResults.innerHTML = '';
  els.bulkProgressFill.style.width = '0%';
  els.bulkImportRunBtn.disabled = false;
  els.bulkImportRunBtn.textContent = 'Geocode & Import';
  localState.bulkImportCancel = false;
  els.bulkImportModal.hidden = false;
  els.bulkImportText.focus();
}

function closeBulkImport() {
  els.bulkImportModal.hidden = true;
  localState.bulkImportCancel = true;
}

async function runBulkImport() {
  try {
    const user = await ensureUserSignedIn();
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) throw new Error('No campaign selected.');
    const text = els.bulkImportText.value;
    const { rows, errors } = parseCsv(text);
    if (errors.length) { alert(errors.join('\n')); return; }
    if (!rows.length) { alert('No rows to import.'); return; }
    if (rows.length > 200) {
      if (!confirm(`You're about to import ${rows.length} rows. Geocoding takes ~1 second each. Continue?`)) return;
    }

    const defaultTeam = els.bulkDefaultTeam.value.trim() || 'Unassigned';
    const defaultPriority = els.bulkDefaultPriority.value || 'Normal';

    els.bulkImportProgress.hidden = false;
    els.bulkImportResults.hidden = false;
    els.bulkImportResults.innerHTML = '';
    els.bulkImportRunBtn.disabled = true;
    els.bulkImportRunBtn.textContent = 'Importing...';
    localState.bulkImportCancel = false;

    const results = [];
    for (let i = 0; i < rows.length; i++) {
      if (localState.bulkImportCancel) {
        appendBulkRow({ address: '(cancelled)', status: 'fail', detail: 'Import cancelled by user.' });
        break;
      }
      const row = rows[i];
      const address = (row.address || row.location || row.street || '').trim();
      if (!address) {
        appendBulkRow({ address: `Line ${row._line}`, status: 'fail', detail: 'Missing address column.' });
        results.push(null);
      } else {
        try {
          const geo = await geocodeAddress(address);
          if (!geo) {
            appendBulkRow({ address, status: 'fail', detail: 'Address not found.' });
            results.push(null);
          } else {
            results.push({ row, geo, address });
            appendBulkRow({ address, status: 'ok', detail: geo.displayName });
          }
        } catch (err) {
          appendBulkRow({ address, status: 'fail', detail: friendlyError(err) });
          results.push(null);
        }
      }
      const pct = Math.round(((i + 1) / rows.length) * 100);
      els.bulkProgressFill.style.width = `${pct}%`;
      els.bulkProgressLabel.textContent = `Geocoded ${i + 1} of ${rows.length} (${pct}%)`;
      // Respect Nominatim's 1 req/sec rate limit. Sleep 1100ms between requests.
      if (i < rows.length - 1) await sleep(1100);
    }

    const successful = results.filter(Boolean);
    if (!successful.length) {
      els.bulkImportRunBtn.disabled = false;
      els.bulkImportRunBtn.textContent = 'Geocode & Import';
      els.bulkProgressLabel.textContent = 'No valid addresses to import.';
      return;
    }

    els.bulkProgressLabel.textContent = `Saving ${successful.length} sign${successful.length === 1 ? '' : 's'} to Firebase...`;

    // Firestore batches max 500 writes; chunk if needed.
    for (let chunkStart = 0; chunkStart < successful.length; chunkStart += 400) {
      const chunk = successful.slice(chunkStart, chunkStart + 400);
      const batch = writeBatch(db);
      chunk.forEach(({ row, geo, address }) => {
        const ref = doc(collection(db, 'campaigns', code, 'signs'));
        const turf = findTurfForPoint(geo.latitude, geo.longitude);
        const team = (row.team || row.assigned_team || '').trim() || (turf ? turf.team : defaultTeam);
        batch.set(ref, {
          campaignCode: code,
          campaignName: localState.userProfile.activeCampaignName || '',
          signType: (row.type || row.sign_type || 'Yard Sign').trim(),
          quantity: Math.max(1, Math.min(500, Number(row.quantity) || 1)),
          assignedTeam: team,
          locationLabel: (row.label || row.location_label || address).trim().slice(0, 200),
          permissionStatus: (row.permission || 'Confirmed').trim(),
          latitude: geo.latitude,
          longitude: geo.longitude,
          priority: (row.priority || defaultPriority).trim(),
          notes: (row.notes || '').trim().slice(0, 1000),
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
        });
      });
      await batch.commit();
    }

    els.bulkProgressLabel.textContent = `Imported ${successful.length} sign${successful.length === 1 ? '' : 's'}. ${rows.length - successful.length} failed.`;
    els.bulkImportRunBtn.disabled = false;
    els.bulkImportRunBtn.textContent = 'Done — close';
    els.bulkImportRunBtn.onclick = closeBulkImport;
  } catch (error) {
    setFormStatus(friendlyError(error));
    els.bulkImportRunBtn.disabled = false;
    els.bulkImportRunBtn.textContent = 'Geocode & Import';
  }
}

function appendBulkRow({ address, status, detail }) {
  const row = document.createElement('div');
  row.className = status === 'ok' ? 'row-ok' : 'row-fail';
  const icon = status === 'ok' ? '✓' : '✗';
  row.innerHTML = `${icon} <strong>${escapeHtml(address)}</strong><span class="row-detail">${escapeHtml(detail)}</span>`;
  els.bulkImportResults.append(row);
  els.bulkImportResults.scrollTop = els.bulkImportResults.scrollHeight;
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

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
          name: name.slice(0, 80), team: team.slice(0, 80), coords,
          createdBy: auth.currentUser.uid, createdAt: serverTimestamp()
        }));
        setFormStatus(`Turf "${name}" saved.`);
      } catch (err) { setFormStatus(friendlyError(err)); }
    };
    map.on(L.Draw.Event.CREATED, onCreated);
  } catch (error) { setFormStatus(friendlyError(error)); }
}

async function deleteTurf(id) {
  try {
    if (!isManager()) throw new Error('Only managers can delete turfs.');
    const code = localState.userProfile?.activeCampaignCode;
    if (!code) return;
    if (!confirm('Delete this turf? Signs already placed inside keep their team assignment.')) return;
    await deleteDoc(doc(db, 'campaigns', code, 'turfs', id));
  } catch (error) { setFormStatus(friendlyError(error)); }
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
      localState.route = []; localState.routeDistanceMiles = 0;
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
  } catch (error) { setFormStatus(friendlyError(error)); }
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

/* ---------- Help / Knowledge Base ---------- */
const HELP_TOPICS = [
  {
    category: 'Getting Started',
    title: 'What this app does',
    keywords: 'overview welcome intro purpose campaign signs',
    body: `
      <p>Sign Locator Pro is a shared workspace for political campaigns to track every yard sign, banner, and roadside sign your team places, then recover them after election day.</p>
      <p>The four things it does well:</p>
      <ul>
        <li><strong>Track placement</strong> — capture GPS, photo, team, and notes for every sign.</li>
        <li><strong>Real-time sync</strong> — every volunteer sees the same data instantly.</li>
        <li><strong>Optimize pickup</strong> — build a driving route to recover all the signs.</li>
        <li><strong>Works offline</strong> — keep adding signs when you have no signal; they sync when you reconnect.</li>
      </ul>
    `
  },
  {
    category: 'Getting Started',
    title: 'Create your account',
    keywords: 'sign up signup register account email password',
    body: `
      <p>Open the app and find the <strong>Account</strong> section in the left sidebar.</p>
      <ol>
        <li>Type your email address.</li>
        <li>Type a password (at least 6 characters).</li>
        <li>Type a display name (your real name works best — other volunteers will see it).</li>
        <li>Click <strong>Sign Up</strong>.</li>
      </ol>
      <p>You'll get an email with a verification link. You can use the app immediately, but verifying confirms it's really you.</p>
      <p>The "Role (new signup)" dropdown doesn't matter for sign-up itself — your role is determined by what campaign you create or join next.</p>
    `
  },
  {
    category: 'Getting Started',
    title: 'Sign in and sign out',
    keywords: 'sign in login logout signin signout',
    body: `
      <p><strong>To sign in:</strong> enter your email and password in the <strong>Account</strong> panel and click <strong>Sign In</strong>.</p>
      <p><strong>To sign out:</strong> click <strong>Log Out</strong> at the bottom of the Account buttons. Your data stays in Firebase — signing out just clears this device.</p>
      <p>If you're using the app in a private/incognito window, you'll need to sign in fresh every time. In a normal window, the app remembers you.</p>
    `
  },
  {
    category: 'Getting Started',
    title: 'Reset a forgotten password',
    keywords: 'forgot password reset',
    body: `
      <p>In the <strong>Account</strong> section, type your email address in the email field, then click <strong>Reset Password</strong>.</p>
      <p>You'll get an email with a link. Click the link, choose a new password, and come back here to sign in with it.</p>
      <p>The reset email can land in spam — check there if you don't see it within a minute.</p>
    `
  },

  {
    category: 'Campaigns',
    title: 'What is a campaign?',
    keywords: 'campaign workspace project',
    body: `
      <p>A campaign is your shared workspace. All signs, turfs, and members live inside one campaign. You join one campaign at a time.</p>
      <p>You'll either <strong>create</strong> a campaign (if you're running it — you become its manager) or <strong>join</strong> a campaign someone else created (using the campaign code they share).</p>
    `
  },
  {
    category: 'Campaigns',
    title: 'Create a campaign (you become manager)',
    keywords: 'create new campaign manager start',
    body: `
      <p>In the <strong>Campaign</strong> panel:</p>
      <ol>
        <li>Type a campaign name (e.g. "Payne for Council 2026").</li>
        <li>Type a short campaign code — lowercase letters, numbers, and hyphens only (e.g. <code>payne-2026</code>). This is what volunteers will type to join.</li>
        <li>Click <strong>Create Campaign</strong>.</li>
      </ol>
      <p>You're now the campaign's <strong>manager</strong>. Share the campaign code with your volunteers via text, email, or Slack — anything works. They'll use it to join.</p>
    `
  },
  {
    category: 'Campaigns',
    title: 'Join a campaign (volunteer)',
    keywords: 'join volunteer code',
    body: `
      <p>Get the campaign code from your campaign manager. In the <strong>Campaign</strong> panel:</p>
      <ol>
        <li>Type the code into the <strong>Campaign code</strong> field.</li>
        <li>You can leave the campaign name blank — it'll fill in automatically.</li>
        <li>Click <strong>Join Campaign</strong>.</li>
      </ol>
      <p>Once joined, the dashboard, map, and signs all populate with the campaign's data.</p>
    `
  },
  {
    category: 'Campaigns',
    title: 'Leave a campaign',
    keywords: 'leave quit exit',
    body: `
      <p>Click the <strong>Leave</strong> button in the Campaign panel. You'll be asked to confirm.</p>
      <p>Leaving doesn't delete any signs you placed — they stay with the campaign. It just removes you from the member list. You can join again later if you change your mind.</p>
    `
  },
  {
    category: 'Campaigns',
    title: 'Manager vs volunteer roles',
    keywords: 'role permission manager volunteer admin access',
    body: `
      <p><strong>Volunteers</strong> can:</p>
      <ul>
        <li>Add signs</li>
        <li>Edit or delete signs they personally placed</li>
        <li>Mark any sign as collected (or restore it)</li>
        <li>Build pickup routes</li>
        <li>Export data</li>
      </ul>
      <p><strong>Managers</strong> can do all of that, plus:</p>
      <ul>
        <li>Delete any sign (not just their own)</li>
        <li>Clear all signs in the campaign</li>
        <li>Create and delete turf zones</li>
        <li>Delete the campaign</li>
      </ul>
      <p>The campaign creator automatically becomes the first manager. Promoting other volunteers to manager isn't in the UI yet — for now, only the original creator is the manager.</p>
    `
  },

  {
    category: 'Adding Signs',
    title: 'Add one sign with the form',
    keywords: 'add sign new place form single',
    body: `
      <p>In the <strong>Add a Sign</strong> panel, fill in:</p>
      <ul>
        <li><strong>Type</strong> — yard sign, large roadside, banner, etc.</li>
        <li><strong>Quantity</strong> — how many signs at this one location.</li>
        <li><strong>Assigned team</strong> — who's responsible (e.g. "North Route"). Optional.</li>
        <li><strong>Location label</strong> — a friendly name like "Main &amp; Oak". Optional.</li>
        <li><strong>Latitude / Longitude</strong> — required. Use the GPS button to auto-fill.</li>
        <li><strong>Permission</strong> — Confirmed if you have homeowner sign-off, Pending if waiting, Public Right-of-Way for street easements.</li>
        <li><strong>Priority</strong> — Normal, High, or Urgent. Used to prioritize the pickup route.</li>
        <li><strong>Notes</strong> — anything worth remembering at pickup.</li>
        <li><strong>Photo</strong> — optional but useful.</li>
      </ul>
      <p>Click <strong>Add Sign</strong>. The sign appears immediately on the map and in everyone's sign list.</p>
    `
  },
  {
    category: 'Adding Signs',
    title: 'Use GPS to capture coordinates',
    keywords: 'gps location current position coordinates',
    body: `
      <p>While standing at the sign location, click <strong>Use GPS</strong>. Your browser will ask for permission to use location — say yes.</p>
      <p>The latitude and longitude fields fill in automatically with your current position (accurate to a few meters in good conditions).</p>
      <p>If GPS doesn't work, see the troubleshooting topic "GPS not working".</p>
    `
  },
  {
    category: 'Adding Signs',
    title: 'Bulk import from a spreadsheet',
    keywords: 'bulk import csv addresses paste spreadsheet upload many',
    body: `
      <p>Click <strong>Bulk Import</strong> in the Tools section. A modal opens with a paste area.</p>
      <p>You can paste either:</p>
      <ul>
        <li><strong>One address per line</strong> — easy mode. Uses the default team and priority you set in the modal.</li>
        <li><strong>A CSV with headers</strong> — full control. Available columns: <code>address</code> (required), <code>team</code>, <code>quantity</code>, <code>priority</code>, <code>permission</code>, <code>type</code>, <code>label</code>, <code>notes</code>.</li>
      </ul>
      <p>The app uses OpenStreetMap to look up each address (about one second per address — be patient with long lists). You'll see a progress bar and a per-row success/fail list.</p>
      <p>Successfully geocoded addresses are saved as signs in one batch at the end.</p>
      <p><strong>Tip:</strong> include city and state in the address for best results — "123 Main St Norfolk VA" is much more accurate than "123 Main St".</p>
    `
  },
  {
    category: 'Adding Signs',
    title: 'Attach a photo to a sign',
    keywords: 'photo image picture upload camera capture',
    body: `
      <p>In the Add a Sign form, scroll to <strong>Photo (optional)</strong>. Click the file input.</p>
      <p>On a phone, this opens your camera so you can take a fresh shot.</p>
      <p>On a laptop, it opens a file picker.</p>
      <p>Photos are compressed automatically before upload (full-resolution phone photos shrink to about 200–400 KB). The thumbnail appears on the sign card; clicking the thumbnail opens it full-size.</p>
      <p>If you change your mind, click <strong>Remove photo</strong> before saving.</p>
    `
  },
  {
    category: 'Adding Signs',
    title: 'Auto-fill team via turf zones',
    keywords: 'turf zone auto assign team polygon area',
    body: `
      <p>If a manager has drawn turf zones on the map, the "Assigned team" field fills in automatically when you enter coordinates that fall inside a zone — but only if you haven't already typed a team name.</p>
      <p>This saves time when bulk-importing or rapid-placing signs across an area divided among teams.</p>
    `
  },

  {
    category: 'Working with Signs',
    title: 'Mark a sign as collected',
    keywords: 'collect collected pickup recover',
    body: `
      <p>On any sign card, click <strong>Mark Collected</strong>. The card flips to a green "Collected" status, and the map pin turns green.</p>
      <p>Anyone in the campaign can mark any sign collected — you don't have to have placed it yourself. This is intentional: pickup day is all-hands.</p>
    `
  },
  {
    category: 'Working with Signs',
    title: 'Restore (uncollect) a sign',
    keywords: 'restore uncollect mistake unmark',
    body: `
      <p>If you marked a sign collected by mistake, find it in the sign list and click <strong>Restore</strong>. It goes back to "Placed" or "Urgent Pickup" status.</p>
    `
  },
  {
    category: 'Working with Signs',
    title: 'Search and filter signs',
    keywords: 'search filter find',
    body: `
      <p>The search box at the top of the dashboard filters the sign list as you type. It searches across:</p>
      <ul>
        <li>Location label</li>
        <li>Team name</li>
        <li>Notes</li>
        <li>Sign type</li>
        <li>Who placed it</li>
      </ul>
      <p>Clearing the search box brings everything back.</p>
    `
  },
  {
    category: 'Working with Signs',
    title: 'Delete a sign (manager only)',
    keywords: 'delete remove erase manager',
    body: `
      <p>If you're a manager, every sign card has a red <strong>Delete</strong> button. Clicking it asks for confirmation and then permanently removes the sign and its photo (if any).</p>
      <p>Volunteers don't see a Delete button — they can only edit signs they placed themselves.</p>
    `
  },

  {
    category: 'Routes',
    title: 'Optimize a pickup route',
    keywords: 'route pickup optimize path drive',
    body: `
      <p>Click <strong>Optimize Route</strong> in Tools.</p>
      <p>The app builds a route across all signs that aren't yet collected, prioritizing Urgent &gt; High &gt; Normal. The route is shown as a numbered list and as a dashed yellow line on the map.</p>
      <p>It uses a "nearest-neighbor" algorithm — fast but not perfect. For under ~20 signs the route is usually pretty close to optimal.</p>
      <p>The total mileage is shown as a yellow badge in the dashboard topbar.</p>
    `
  },
  {
    category: 'Routes',
    title: 'Start the route from your location',
    keywords: 'route start gps current location',
    body: `
      <p>When you click Optimize Route, you'll see a confirmation popup asking whether to start from your current GPS location.</p>
      <ul>
        <li><strong>OK</strong> — the app gets your location and routes from there. Use this if you're about to leave HQ to go pick up signs.</li>
        <li><strong>Cancel</strong> — the route starts from the highest-priority sign instead.</li>
      </ul>
    `
  },

  {
    category: 'Map &amp; Turfs',
    title: 'Reading the map (pin colors and turf overlays)',
    keywords: 'map pin color legend turf zone',
    body: `
      <p>Pin colors:</p>
      <ul>
        <li><strong>Blue</strong> — sign is placed and waiting for pickup.</li>
        <li><strong>Red</strong> — sign is placed and marked Urgent priority.</li>
        <li><strong>Green</strong> — sign has been collected.</li>
      </ul>
      <p>Click any pin to open a popup with the location label, sign type, team, and a Navigate link that opens Google Maps.</p>
      <p>Colored translucent shapes are turf zones drawn by managers. Each turf has a tooltip showing its name and assigned team.</p>
    `
  },
  {
    category: 'Map &amp; Turfs',
    title: 'Draw a turf zone (manager only)',
    keywords: 'draw turf zone polygon manager territory',
    body: `
      <p>Managers see a "Turf Zones" panel in the sidebar. Click <strong>Draw New Turf</strong>.</p>
      <ol>
        <li>Click on the map to drop the first corner of your turf polygon.</li>
        <li>Continue clicking to add more corners.</li>
        <li>Click the first corner again (or double-click anywhere) to finish.</li>
        <li>Type a name for the turf (e.g. "North Side").</li>
        <li>Type the team that owns this turf.</li>
      </ol>
      <p>The turf appears as a colored translucent overlay on the map. New signs placed inside the polygon will auto-fill that team name.</p>
    `
  },
  {
    category: 'Map &amp; Turfs',
    title: 'Delete a turf',
    keywords: 'delete turf remove zone',
    body: `
      <p>In the Turf Zones panel, each turf has a red <strong>Delete</strong> button. Click it and confirm.</p>
      <p>Deleting a turf doesn't change any signs that were already placed inside — they keep whatever team they were assigned at placement time.</p>
    `
  },

  {
    category: 'Data',
    title: 'Export to CSV or JSON',
    keywords: 'export csv json download backup spreadsheet',
    body: `
      <p>Two export buttons in Tools:</p>
      <ul>
        <li><strong>Export CSV</strong> — opens cleanly in Excel or Google Sheets. Use this for end-of-cycle reports.</li>
        <li><strong>Export JSON</strong> — full structured backup including all turfs and route data. Use this if you want to archive the campaign.</li>
      </ul>
      <p>Both include every sign — placed, collected, every detail. The download starts immediately.</p>
    `
  },
  {
    category: 'Data',
    title: '"Clear All Signs" — what it does',
    keywords: 'clear delete all wipe reset',
    body: `
      <p>Manager-only. Deletes <strong>every sign in the campaign</strong>, including their photos in storage. There's no undo — once you confirm, it's gone.</p>
      <p>Use this only when starting a new cycle or if you imported test data and want a clean slate.</p>
      <p><strong>Tip:</strong> export a JSON backup first, just in case.</p>
    `
  },

  {
    category: 'Install &amp; Offline',
    title: 'Install on your phone (PWA)',
    keywords: 'install pwa home screen mobile app',
    body: `
      <p>The app can install like a native app, with its own icon on your home screen.</p>
      <p><strong>iPhone (Safari):</strong> tap the Share button → "Add to Home Screen".</p>
      <p><strong>Android (Chrome):</strong> tap the three-dot menu → "Install app" or "Add to Home screen".</p>
      <p>Once installed, opening the app is one tap. It runs full-screen with no browser bar, and works offline if you've signed in at least once.</p>
    `
  },
  {
    category: 'Install &amp; Offline',
    title: 'Use the app offline',
    keywords: 'offline no signal sync queue',
    body: `
      <p>If you lose signal in the field, you can keep using the app:</p>
      <ul>
        <li>Adding signs still works — they save locally and sync when you reconnect.</li>
        <li>Marking signs collected still works.</li>
        <li>The map background tiles you've already loaded stay cached.</li>
      </ul>
      <p>Photo uploads and GPS still need the actual hardware (camera, GPS chip), but they don't need internet.</p>
      <p>Tiles for areas you haven't viewed yet won't load until you're back online.</p>
    `
  },

  {
    category: 'Troubleshooting',
    title: 'GPS not working',
    keywords: 'gps location permission error not working',
    body: `
      <p>Most common causes:</p>
      <ul>
        <li><strong>You denied permission.</strong> Click the lock icon in your browser's address bar and re-enable Location for this site, then refresh.</li>
        <li><strong>Indoor / weak signal.</strong> GPS needs sky view. Step outside or near a window.</li>
        <li><strong>Browser doesn't support it.</strong> Use Chrome, Safari, Firefox, or Edge — recent versions all support GPS.</li>
        <li><strong>HTTP instead of HTTPS.</strong> GPS only works on secure sites. The deployed app should always be HTTPS.</li>
      </ul>
    `
  },
  {
    category: 'Troubleshooting',
    title: 'Photo upload failed',
    keywords: 'photo upload error fail size large',
    body: `
      <p>If you see "photo upload failed" after saving a sign, try:</p>
      <ul>
        <li><strong>Smaller image.</strong> The limit is 5 MB after compression. The app shrinks photos automatically but very large originals can still hit the cap.</li>
        <li><strong>Reconnect.</strong> If you were offline, the sign was saved but the photo couldn't upload. Take the photo again with signal.</li>
        <li><strong>Storage not enabled.</strong> If your campaign manager hasn't set up Firebase Storage yet, photos won't upload. Tell them to check the README.</li>
      </ul>
      <p>The sign itself saves either way — only the photo is at risk. You can always delete the sign and re-add it with the photo later.</p>
    `
  },
  {
    category: 'Troubleshooting',
    title: 'Can\'t sign in / "permission denied" errors',
    keywords: 'permission denied auth domain unauthorized error',
    body: `
      <p>If sign-up or sign-in silently fails, the most likely cause is that your campaign hasn't authorized this URL in Firebase yet.</p>
      <p>Tell your campaign manager: "Add this URL to Firebase Authentication → Settings → Authorized domains." They can copy the URL from your address bar.</p>
      <p>Other causes: wrong password (use Reset Password), or the email already has an account (use Sign In, not Sign Up).</p>
    `
  },
  {
    category: 'Troubleshooting',
    title: 'App appears stuck or black',
    keywords: 'black screen frozen stuck cache refresh hard reload',
    body: `
      <p>This is almost always a stale-cache problem from an earlier visit.</p>
      <p><strong>Try in order:</strong></p>
      <ol>
        <li><strong>Hard refresh.</strong> Ctrl+Shift+R (Cmd+Shift+R on Mac). Forces the browser to bypass its cache.</li>
        <li><strong>Open in incognito / private window.</strong> If it works there, your regular browser has stale cache.</li>
        <li><strong>Clear site data.</strong> Open DevTools (F12) → Application tab → Storage → "Clear site data". Then close and re-open the tab.</li>
        <li><strong>Try a different browser.</strong> If the problem follows you across browsers, the campaign URL itself might be down — contact the campaign manager.</li>
      </ol>
    `
  }
];

function helpHaystack(t) {
  return `${t.title} ${t.category} ${t.keywords || ''} ${t.body.replace(/<[^>]+>/g, ' ')}`.toLowerCase();
}

function highlightMatches(html, query) {
  if (!query) return html;
  const safe = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${safe})(?![^<]*>)`, 'gi');
  return html.replace(re, '<mark>$1</mark>');
}

function renderHelpTopics(query) {
  const q = (query || '').trim().toLowerCase();
  const filtered = q ? HELP_TOPICS.filter(t => helpHaystack(t).includes(q)) : HELP_TOPICS;
  els.helpSearchCount.textContent = q
    ? `${filtered.length} topic${filtered.length === 1 ? '' : 's'} match`
    : `${HELP_TOPICS.length} topics`;
  if (!filtered.length) {
    els.helpContent.innerHTML = '<div class="empty-state">No topics match. Try simpler search words like "photo", "sign up", or "route".</div>';
    return;
  }
  const grouped = {};
  filtered.forEach(t => {
    if (!grouped[t.category]) grouped[t.category] = [];
    grouped[t.category].push(t);
  });
  els.helpContent.innerHTML = Object.entries(grouped).map(([cat, topics]) => `
    <div class="help-category">
      <h3>${cat}</h3>
      ${topics.map(t => `
        <details class="help-topic"${q ? ' open' : ''}>
          <summary>${highlightMatches(escapeHtml(t.title), q)}</summary>
          <div class="help-body">${highlightMatches(t.body, q)}</div>
        </details>
      `).join('')}
    </div>
  `).join('');
}

function openHelp() {
  els.helpModal.hidden = false;
  els.helpSearch.value = '';
  renderHelpTopics('');
  setTimeout(() => els.helpSearch?.focus(), 50);
}
function closeHelp() { els.helpModal.hidden = true; }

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
els.exportCsvBtn?.addEventListener('click', exportCsv);
els.bulkImportBtn?.addEventListener('click', openBulkImport);
els.bulkImportClose?.addEventListener('click', closeBulkImport);
els.bulkImportCancelBtn?.addEventListener('click', closeBulkImport);
els.bulkImportRunBtn?.addEventListener('click', runBulkImport);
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
els.helpBtn?.addEventListener('click', openHelp);
els.helpClose?.addEventListener('click', closeHelp);
els.helpModal?.addEventListener('click', e => { if (e.target === els.helpModal) closeHelp(); });
els.helpSearch?.addEventListener('input', e => renderHelpTopics(e.target.value));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (els.photoLightbox && !els.photoLightbox.hidden) closeLightbox();
    else if (els.helpModal && !els.helpModal.hidden) closeHelp();
    else if (els.bulkImportModal && !els.bulkImportModal.hidden) closeBulkImport();
  }
});

/* ---------- Auth observer (guarded) ---------- */
if (auth) {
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
}

/* ---------- Service worker ---------- */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./service-worker.js').catch(() => {});
}

/* ---------- First paint ---------- */
renderAll();
