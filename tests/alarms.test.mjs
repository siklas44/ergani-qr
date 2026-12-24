// Tests of the alarm sender (functions/alarms.js) against the Firestore emulator (port 8085).
//   (cd functions && npm ci)
//   npx firebase emulators:start --only firestore --project demo-test
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node tests/alarms.test.mjs
import { createRequire } from "module";
const require = createRequire(new URL("../functions/index.js", import.meta.url));
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const { runTick, publishPublicKey, isPushEndpoint } = require("./alarms.js");

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error("emulator only");
initializeApp({ projectId: "demo-alarms" });
const db = getFirestore();
let pass = 0, fail = 0;
const eq = (name, got, want) => {
  if (JSON.stringify(got) === JSON.stringify(want)) pass++;
  else { fail++; console.log("FAIL:", name, "\n  got ", JSON.stringify(got), "\n  want", JSON.stringify(want)); }
};
const NOW = Date.now(), MIN = 60e3;
const at = (min) => Timestamp.fromMillis(NOW + min * MIN);
let sent, behave;
const send = async (sub, payload) => {
  const code = behave[sub.endpoint];
  if (code) throw Object.assign(new Error("x"), { statusCode: code === "net" ? undefined : code });
  sent.push([sub.endpoint.split("/").pop(), JSON.parse(payload).notification.body]);
};
const tick = (now = NOW) => runTick({ db, send, appUrl: "https://qr-aiq.gr/", now });
const url = (n) => `https://web.push.apple.com/${n}`;
const alarmRef = (id) => db.doc(`stores/s1/alarms/${id}`);
const alarm = (uid, due, extra = {}) => ({ empId: "e1", ownerUid: uid, ownerRole: "cashier", hours: 8, dueAt: at(due), secondAt: null, ring: 1, ...extra });

async function reset() {
  await db.recursiveDelete(db.collection("stores")); await db.recursiveDelete(db.collection("users")); await db.recursiveDelete(db.collection("tenants"));
  sent = []; behave = {};
  await db.doc("tenants/t1").set({ active: true });
  await db.doc("stores/s1").set({ tenantId: "t1" });
  await db.doc("stores/s1/employees/e1").set({ name: "ΝΙΚΟΣ" });
  const perms = { showQR: true };
  for (const [id, u] of Object.entries({
    A: { role: "cashier", tenantId: "t1", storeIds: ["s1"], permissions: perms },
    B: { role: "cashier", tenantId: "t1", storeIds: ["s1"], permissions: perms },
    O: { role: "owner", tenantId: "t1" }, X: { role: "owner", tenantId: "t2" }, L: { role: "admin" },
  })) {
    await db.doc(`users/${id}`).set(u);
    await db.doc(`users/${id}/pushDevices/d`).set({ endpoint: url(id), p256dh: "p", auth: "a" });
  }
}

await reset();
await alarmRef("a").set(alarm("A", -1, { secondAt: at(4) })); await alarmRef("later").set(alarm("B", 30));
await tick();
eq("rings only for its owner", sent, [["A", "⏰ ΝΙΚΟΣ: πέρασαν 8 ώρες"]]);
eq("second ring prepared", [(await alarmRef("a").get()).get("ring"), (await alarmRef("a").get()).get("secondAt")], [2, null]);
await tick(); eq("not twice in a row", sent.length, 1);
await tick(NOW + 5 * MIN); eq("second ring", sent[1], ["A", "⏰ Υπενθύμιση: ΝΙΚΟΣ"]);
eq("removed after the second", (await alarmRef("a").get()).exists, false);
eq("future one untouched", (await alarmRef("later").get()).exists, true);

await reset(); await alarmRef("a").set(alarm("A", -1, { hours: 1 })); await alarmRef("a").update({ ownerUid: "B" }); await tick();
eq("taken over: rings only for the new owner", sent, [["B", "⏰ ΝΙΚΟΣ: πέρασε 1 ώρα"]]);

await reset(); await db.doc("users/A/pushDevices/d2").set({ endpoint: url("A2"), p256dh: "p", auth: "a" });
behave[url("A")] = 410; await alarmRef("a").set(alarm("A", -1)); await tick();
eq("dead device removed, the other rings", [sent.map((s) => s[0]), (await db.doc("users/A/pushDevices/d").get()).exists], [["A2"], false]);

await reset(); behave[url("A")] = "net"; await alarmRef("a").set(alarm("A", -1)); await tick();
eq("temporary failure keeps the alarm", (await alarmRef("a").get()).exists, true);
behave = {}; await tick(NOW + MIN); eq("and it rings on the next try", sent.length, 1);
await reset(); behave[url("A")] = 503; await alarmRef("a").set(alarm("A", -11)); await tick();
eq("gives up after 10 minutes", (await alarmRef("a").get()).exists, false);
await reset(); await alarmRef("a").set(alarm("A", -61)); await tick(); eq("older than an hour is not sent", sent, []);

for (const [name, change] of [
  ["removed from the store", () => db.doc("users/A").update({ storeIds: [] })],
  ["account card deleted", () => db.doc("users/A").delete()],
  ["showQR taken away", () => db.doc("users/A").update({ permissions: {} })],
  ["client deactivated", () => db.doc("tenants/t1").update({ active: false })],
  ["employee deleted", () => db.doc("stores/s1/employees/e1").delete()],
]) { await reset(); await alarmRef("a").set(alarm("A", -1)); await change(); await tick(); eq(name + ": nothing sent", sent, []); }
await reset(); for (const u of ["O", "X", "L"]) await alarmRef(u).set(alarm(u, -1)); await tick();
eq("owner and old admin yes, other client no", sent.map((s) => s[0]).sort(), ["L", "O"]);

await reset(); await alarmRef("bad").set({ dueAt: at(-2) }); await alarmRef("a").set(alarm("A", -1)); await tick();
eq("a broken alarm does not stop the rest", sent.map((s) => s[0]), ["A"]);

eq("push hosts", ["https://web.push.apple.com/x", "https://fcm.googleapis.com/fcm/send/x", "http://web.push.apple.com/x", "https://evil.example/push.apple.com", "https://notpush.apple.com.evil.example/", "x"].map(isPushEndpoint), [true, true, false, false, false, false]);
await publishPublicKey(db, "PUB"); eq("public key published", (await db.doc("config/push").get()).data(), { vapidPublicKey: "PUB" });

console.log(`PASS ${pass}  FAIL ${fail}`);
process.exit(fail ? 1 : 0);
