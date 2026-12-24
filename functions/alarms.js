// Sending logic for ⏰ alarms, kept apart from Firebase wiring so that
// tests/alarms.test.mjs can run it against the Firestore emulator.
//
// /stores/{storeId}/alarms/{id}: { empId, ownerUid, ownerRole, ownerName, hours, dueAt, secondAt|null, ring }
// /users/{uid}/pushDevices/{id}: { endpoint, p256dh, auth }
// An alarm rings only on the devices of the account that owns it.

const TITLE = "QR AIQ";
const RETRY_FOR_MS = 10 * 60 * 1000;     // push service unreachable: try again every minute this long
const TOO_OLD_MS = 60 * 60 * 1000;       // after a long outage do not ring for ancient alarms
const BATCH = 200;
const PARALLEL = 10;

// Only real browser push services: the address is written by the user's device.
const PUSH_HOST_RE = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

function isPushEndpoint(endpoint) {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && PUSH_HOST_RE.test(u.hostname);
  } catch (e) {
    return false;
  }
}

async function publishPublicKey(db, publicKey) {
  const ref = db.doc("config/push");
  const snap = await ref.get();
  if (snap.get("vapidPublicKey") !== publicKey) await ref.set({ vapidPublicKey: publicKey });
}

// Same meaning as ownsStore() / hasStore() + showQR in firestore.rules: someone
// removed from the store must not keep receiving employee names.
async function mayReceive(db, uid, storeId) {
  const [userSnap, storeSnap] = await Promise.all([db.doc(`users/${uid}`).get(), db.doc(`stores/${storeId}`).get()]);
  if (!userSnap.exists || !storeSnap.exists) return false;
  const user = userSnap.data();
  const userTenant = user.tenantId || null;
  const storeTenant = storeSnap.get("tenantId") || null;
  if (user.role === "admin" && !userTenant) return true;
  if (userTenant !== storeTenant) return false;
  if (userTenant) {
    const tenant = await db.doc(`tenants/${userTenant}`).get();
    if (!tenant.exists || tenant.get("active") === false) return false;
  }
  if (user.role === "owner" || user.role === "admin") return !!userTenant;
  return Array.isArray(user.storeIds) && user.storeIds.includes(storeId)
    && !!(user.permissions && user.permissions.showQR);
}

function alarmText(alarm, empName) {
  if (alarm.ring === 2) return `⏰ Υπενθύμιση: ${empName}`;
  return alarm.hours === 1 ? `⏰ ${empName}: πέρασε 1 ώρα` : `⏰ ${empName}: πέρασαν ${alarm.hours} ώρες`;
}

// "ok" = accepted for at least one device, "retry" = only temporary failures, "none" = nowhere to send.
async function sendToOwner({ db, send, uid, payload, onError }) {
  const devices = await db.collection(`users/${uid}/pushDevices`).get();
  const results = await Promise.all(devices.docs.map(async (d) => {
    const { endpoint, p256dh, auth } = d.data();
    if (!isPushEndpoint(endpoint)) { await d.ref.delete(); return "none"; }
    try {
      await send({ endpoint, keys: { p256dh, auth } }, payload);
      return "ok";
    } catch (err) {
      const code = err && err.statusCode;
      if (code === 404 || code === 410) { await d.ref.delete(); return "none"; }  // permission withdrawn
      onError(code || (err && err.code) || "error");
      return !code || code === 429 || code >= 500 ? "retry" : "none";
    }
  }));
  if (results.includes("ok")) return "ok";
  return results.includes("retry") ? "retry" : "none";
}

// Move to the second ring or remove, unless it was cancelled / changed meanwhile.
async function finishRing(db, ref, sentDueAt) {
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists || !snap.get("dueAt").isEqual(sentDueAt)) return;
    const secondAt = snap.get("secondAt");
    if (secondAt) tx.update(ref, { dueAt: secondAt, secondAt: null, ring: 2 });
    else tx.delete(ref);
  });
}

async function handleAlarm({ db, send, appUrl, now, doc, result }) {
  const alarm = doc.data();
  const storeId = doc.ref.parent.parent.id;
  const late = now - alarm.dueAt.toMillis();
  let outcome = "none";
  if (late <= TOO_OLD_MS && await mayReceive(db, alarm.ownerUid, storeId)) {
    const emp = await db.doc(`stores/${storeId}/employees/${alarm.empId}`).get();
    if (emp.exists) {
      const body = alarmText(alarm, (emp.get("name") || "").trim() || "Εργαζόμενος");
      // web_push 8030 = declarative format: iOS 18.4+ shows it even if the service worker fails.
      const payload = JSON.stringify({ web_push: 8030, notification: { title: TITLE, body, navigate: appUrl } });
      outcome = await sendToOwner({
        db, send, uid: alarm.ownerUid, payload,
        onError: (code) => result.errors.push(String(code)),
      });
    }
  }
  if (outcome === "retry" && late < RETRY_FOR_MS) { result.retry++; return; }
  if (outcome === "ok") result.sent++; else result.dropped++;
  await finishRing(db, doc.ref, alarm.dueAt);
}

async function runTick({ db, send, appUrl, now = Date.now() }) {
  const result = { due: 0, sent: 0, retry: 0, dropped: 0, errors: [] };
  const snap = await db.collectionGroup("alarms")
    .where("dueAt", "<=", new Date(now)).orderBy("dueAt").limit(BATCH).get();
  result.due = snap.size;
  for (let i = 0; i < snap.docs.length; i += PARALLEL) {
    await Promise.all(snap.docs.slice(i, i + PARALLEL).map((doc) =>
      // One broken alarm must not stop the others.
      handleAlarm({ db, send, appUrl, now, doc, result }).catch((err) => {
        result.errors.push(String((err && (err.code || err.message)) || err));
      })));
  }
  return result;
}

module.exports = { runTick, publishPublicKey, isPushEndpoint };
