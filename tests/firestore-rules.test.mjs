// Firestore rules tests for the multi-client ("tenants") rules.
// Run (needs Java + Node): npm i firebase-tools @firebase/rules-unit-testing firebase
//   npx firebase emulators:start --only firestore --project demo-test   (port 8085)
//   node tests/firestore-rules.test.mjs firestore.rules
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, writeBatch, deleteField, Timestamp } from "firebase/firestore";

const env = await initializeTestEnvironment({
  projectId: "demo-test",
  firestore: { rules: readFileSync(process.argv[2], "utf8"), host: "127.0.0.1", port: 8085 },
});
let pass = 0, fail = 0;
async function t(name, p, ok) {
  try { await (ok ? assertSucceeds(p) : assertFails(p)); pass++; }
  catch (e) { fail++; console.log("FAIL:", name, "-", (e.message||"").slice(0,120)); }
}
const P = ["viewEmployees","showQR","tickDays"];
const perms = (extra=[]) => Object.fromEntries([...P, ...extra].map(k=>[k,true]));

async function seed(fn) { await env.withSecurityRulesDisabled(async (c) => fn(c.firestore())); }
const db = (uid, email) => env.authenticatedContext(uid, email ? { email } : {}).firestore();

// ───────── PRE-MIGRATION (no tenant anywhere) ─────────
await env.clearFirestore();
await seed(async (f) => {
  await setDoc(doc(f, "users/L"), { email: "l@x", role: "admin" });
  await setDoc(doc(f, "users/M"), { email: "m@x", role: "manager", storeIds: ["s1"], permissions: perms(["editEmployees"]) });
  await setDoc(doc(f, "stores/s1"), { name: "S1" });
  await setDoc(doc(f, "stores/s2"), { name: "S2" });
  await setDoc(doc(f, "stores/s1/employees/e1"), { name: "E1", code: "1" });
  await setDoc(doc(f, "stores/s2/employees/e2"), { name: "E2", code: "2" });
});
{
  const L = db("L"), M = db("M");
  await t("pre L list stores", getDocs(collection(L, "stores")), true);
  await t("pre L list users", getDocs(collection(L, "users")), true);
  await t("pre L create store", setDoc(doc(L, "stores/s9"), { name: "x" }), true);
  await t("pre L read emps", getDocs(collection(L, "stores/s2/employees")), true);
  await t("pre M get s1", getDoc(doc(M, "stores/s1")), true);
  await t("pre M get s2", getDoc(doc(M, "stores/s2")), false);
  await t("pre M list s1 emps", getDocs(collection(M, "stores/s1/employees")), true);
  await t("pre M list s2 emps", getDocs(collection(M, "stores/s2/employees")), false);
  await t("pre M edit e1", updateDoc(doc(M, "stores/s1/employees/e1"), { name: "Z" }), true);
  await t("pre M list stores", getDocs(collection(M, "stores")), false);
  await t("pre M get own user", getDoc(doc(M, "users/M")), true);
  await t("pre no e-mail is special: self-create admin denied", setDoc(doc(db("B", "siklas44@gmail.com"), "users/B"), { email: "siklas44@gmail.com", role: "admin" }), false);
  await t("pre random self-create null", setDoc(doc(db("R", "r@x"), "users/R"), { email: "r@x", role: null }), true);
  await t("pre random self-create admin", setDoc(doc(db("R2", "r2@x"), "users/R2"), { email: "r2@x", role: "admin" }), false);
  await t("pre random self-create platform", setDoc(doc(db("R3", "r3@x"), "users/R3"), { email: "r3@x", role: "platform" }), false);
  await t("pre random self-create tenant", setDoc(doc(db("R4", "r4@x"), "users/R4"), { email: "r4@x", role: null, tenantId: "t1" }), false);
  await t("pre M tenants list", getDocs(collection(M, "tenants")), false);
  // migration done by legacy admin
  await t("pre L create tenant", setDoc(doc(L, "tenants/client-1"), { name: "Πελάτης 1", active: true }), true);
  const b = writeBatch(L);
  b.update(doc(L, "stores/s1"), { tenantId: "client-1" });
  b.update(doc(L, "stores/s2"), { tenantId: "client-1" });
  b.update(doc(L, "users/M"), { tenantId: "client-1" });
  await t("pre L migration batch", b.commit(), true);
  await t("post-mig M still get s1", getDoc(doc(M, "stores/s1")), true);
  await t("post-mig M still emps s1", getDocs(collection(M, "stores/s1/employees")), true);
  await t("post-mig L still all", getDocs(collection(L, "stores")), true);
  await t("L undo migration", updateDoc(doc(L, "stores/s1"), { tenantId: deleteField() }), true);
  await t("after undo M loses s1 (tenant mismatch)", getDoc(doc(M, "stores/s1")), false);
}

// ───────── MULTI-TENANT ─────────
await env.clearFirestore();
await seed(async (f) => {
  await setDoc(doc(f, "tenants/t1"), { name: "T1", active: true });
  await setDoc(doc(f, "tenants/t2"), { name: "T2", active: true });
  await setDoc(doc(f, "tenants/t3"), { name: "T3", active: false });
  for (const [s, tn] of [["s1","t1"],["s2","t2"],["s3","t3"]]) {
    await setDoc(doc(f, `stores/${s}`), { name: s, tenantId: tn });
    await setDoc(doc(f, `stores/${s}/employees/e`), { name: "E", code: s });
  }
  await setDoc(doc(f, "users/L"), { email: "l@x", role: "admin" });
  await setDoc(doc(f, "users/P"), { email: "p@x", role: "platform" });
  await setDoc(doc(f, "users/O1"), { email: "o1@x", role: "owner", tenantId: "t1", storeIds: [] });
  await setDoc(doc(f, "users/O2"), { email: "o2@x", role: "admin", tenantId: "t2", storeIds: [] });
  await setDoc(doc(f, "users/O3"), { email: "o3@x", role: "owner", tenantId: "t3", storeIds: [] });
  await setDoc(doc(f, "users/M1"), { email: "m1@x", role: "manager", tenantId: "t1", storeIds: ["s1","s2"], permissions: perms(["editEmployees"]) });
  await setDoc(doc(f, "users/C1"), { email: "c1@x", role: "cashier", tenantId: "t1", storeIds: ["s1"], permissions: perms() });
  await setDoc(doc(f, "users/C3"), { email: "c3@x", role: "cashier", tenantId: "t3", storeIds: ["s3"], permissions: perms() });
  await setDoc(doc(f, "users/U2"), { email: "u2@x", role: "cashier", tenantId: "t2", storeIds: ["s2"], permissions: perms() });
});
const O1 = db("O1"), O2 = db("O2"), O3 = db("O3"), M1 = db("M1"), C1 = db("C1"), C3 = db("C3"), P2 = db("P"), L = db("L");
const st = (d, tn) => query(collection(d, "stores"), where("tenantId", "==", tn));
const us = (d, tn) => query(collection(d, "users"), where("tenantId", "==", tn));

await t("O1 list own stores", getDocs(st(O1, "t1")), true);
await t("O1 list all stores", getDocs(collection(O1, "stores")), false);
await t("O1 list t2 stores", getDocs(st(O1, "t2")), false);
await t("O1 get s1", getDoc(doc(O1, "stores/s1")), true);
await t("O1 get s2", getDoc(doc(O1, "stores/s2")), false);
await t("O1 create store t1", setDoc(doc(O1, "stores/n1"), { name: "n", tenantId: "t1" }), true);
await t("O1 create store t2", setDoc(doc(O1, "stores/n2"), { name: "n", tenantId: "t2" }), false);
await t("O1 create store no tenant", setDoc(doc(O1, "stores/n3"), { name: "n" }), false);
await t("O1 move s1 to t2", updateDoc(doc(O1, "stores/s1"), { tenantId: "t2" }), false);
await t("O1 edit s1 name", updateDoc(doc(O1, "stores/s1"), { name: "x" }), true);
await t("O1 edit s2", updateDoc(doc(O1, "stores/s2"), { name: "x" }), false);
await t("O1 delete s2", deleteDoc(doc(O1, "stores/s2")), false);
await t("O1 emps s1", getDocs(collection(O1, "stores/s1/employees")), true);
await t("O1 emps s2", getDocs(collection(O1, "stores/s2/employees")), false);
await t("O1 add emp s2", setDoc(doc(O1, "stores/s2/employees/x"), { name: "x" }), false);
await t("O1 list own users", getDocs(us(O1, "t1")), true);
await t("O1 list all users", getDocs(collection(O1, "users")), false);
await t("O1 list t2 users", getDocs(us(O1, "t2")), false);
await t("O1 get U2", getDoc(doc(O1, "users/U2")), false);
await t("O1 create mgr t1", setDoc(doc(O1, "users/n1"), { email: "a", role: "manager", tenantId: "t1", storeIds: ["s1"] }), true);
await t("O1 create owner t1", setDoc(doc(O1, "users/n2"), { email: "a", role: "owner", tenantId: "t1" }), true);
await t("O1 create mgr t2", setDoc(doc(O1, "users/n3"), { email: "a", role: "manager", tenantId: "t2" }), false);
await t("O1 create admin", setDoc(doc(O1, "users/n4"), { email: "a", role: "admin", tenantId: "t1" }), false);
await t("O1 create platform", setDoc(doc(O1, "users/n5"), { email: "a", role: "platform", tenantId: "t1" }), false);
await t("O1 create no tenant", setDoc(doc(O1, "users/n6"), { email: "a", role: "manager" }), false);
await t("O1 move C1 to t2", updateDoc(doc(O1, "users/C1"), { tenantId: "t2" }), false);
await t("O1 make C1 platform", updateDoc(doc(O1, "users/C1"), { role: "platform" }), false);
await t("O1 make C1 manager", updateDoc(doc(O1, "users/C1"), { role: "manager" }), true);
await t("O1 edit U2", updateDoc(doc(O1, "users/U2"), { role: "manager" }), false);
await t("O1 delete U2", deleteDoc(doc(O1, "users/U2")), false);
await t("O1 get tenant t1", getDoc(doc(O1, "tenants/t1")), true);
await t("O1 get tenant t2", getDoc(doc(O1, "tenants/t2")), false);
await t("O1 list tenants", getDocs(collection(O1, "tenants")), false);
await t("O1 update own tenant", updateDoc(doc(O1, "tenants/t1"), { active: true, name: "x" }), false);
await t("O2(admin+tenant) get s2", getDoc(doc(O2, "stores/s2")), true);
await t("O2 get s1", getDoc(doc(O2, "stores/s1")), false);
await t("O2 list all stores", getDocs(collection(O2, "stores")), false);
await t("O3 inactive list stores", getDocs(st(O3, "t3")), false);
await t("O3 inactive emps", getDocs(collection(O3, "stores/s3/employees")), false);
await t("O3 inactive get own tenant (for message)", getDoc(doc(O3, "tenants/t3")), true);
await t("C3 inactive get s3", getDoc(doc(C3, "stores/s3")), false);
await t("C3 inactive emps", getDocs(collection(C3, "stores/s3/employees")), false);
await t("M1 get s1", getDoc(doc(M1, "stores/s1")), true);
await t("M1 get s2 (other tenant in storeIds)", getDoc(doc(M1, "stores/s2")), false);
await t("M1 emps s2", getDocs(collection(M1, "stores/s2/employees")), false);
await t("M1 edit emp s2", updateDoc(doc(M1, "stores/s2/employees/e"), { name: "x" }), false);
await t("C1 tick s1", updateDoc(doc(C1, "stores/s1/employees/e"), { weekTicks: { weekId: "w", days: {} } }), true);
await t("C1 rename s1 emp", updateDoc(doc(C1, "stores/s1/employees/e"), { name: "x" }), false);
await t("C1 list stores", getDocs(st(C1, "t1")), false);
await t("P list tenants", getDocs(collection(P2, "tenants")), true);
await t("P create tenant", setDoc(doc(P2, "tenants/t9"), { name: "T9", active: true }), true);
await t("P bad tenant", setDoc(doc(P2, "tenants/t8"), { name: "T8" }), false);
await t("P deactivate t1", updateDoc(doc(P2, "tenants/t1"), { active: false }), true);
await t("O1 after deactivation", getDocs(st(O1, "t1")), false);
await t("P reactivate t1", updateDoc(doc(P2, "tenants/t1"), { active: true }), true);
await t("O1 after reactivation", getDocs(st(O1, "t1")), true);
await t("P delete tenant", deleteDoc(doc(P2, "tenants/t9")), false);
await t("P get s1", getDoc(doc(P2, "stores/s1")), false);
await t("P list stores", getDocs(collection(P2, "stores")), false);
await t("P emps", getDocs(collection(P2, "stores/s1/employees")), false);
await t("P list users", getDocs(collection(P2, "users")), false);
await t("P get O1 (owner)", getDoc(doc(P2, "users/O1")), true);
await t("P get M1 (manager)", getDoc(doc(P2, "users/M1")), false);
await t("P list owners", getDocs(query(collection(P2, "users"), where("role", "==", "owner"))), true);
await t("P list platform admins", getDocs(query(collection(P2, "users"), where("role", "==", "platform"))), true);
await t("P list managers", getDocs(query(collection(P2, "users"), where("role", "==", "manager"))), false);
await t("P create platform admin", setDoc(doc(P2, "users/np1"), { email: "p2@x", role: "platform" }), true);
await t("P create platform with tenant", setDoc(doc(P2, "users/np2"), { email: "p3@x", role: "platform", tenantId: "t1" }), false);
await t("P create legacy admin", setDoc(doc(P2, "users/np3"), { email: "p4@x", role: "admin" }), false);
await t("P delete manager", deleteDoc(doc(P2, "users/M1")), false);
await t("P delete other platform admin", deleteDoc(doc(P2, "users/np1")), true);
await t("P update owner role", updateDoc(doc(P2, "users/O1"), { role: "admin" }), false);
await t("O1 create platform admin", setDoc(doc(O1, "users/np4"), { email: "x", role: "platform" }), false);
await t("O1 delete platform admin", deleteDoc(doc(O1, "users/P")), false);
await t("P create owner t9", setDoc(doc(P2, "users/n9"), { email: "a", role: "owner", tenantId: "t9" }), true);
await t("P create owner missing tenant", setDoc(doc(P2, "users/n10"), { email: "a", role: "owner", tenantId: "nope" }), false);
await t("P create manager", setDoc(doc(P2, "users/n11"), { email: "a", role: "manager", tenantId: "t1" }), false);
await t("L list all stores", getDocs(collection(L, "stores")), true);
await t("L list tenants", getDocs(collection(L, "tenants")), true);
await t("L emps s3", getDocs(collection(L, "stores/s3/employees")), true);
await t("L list users", getDocs(collection(L, "users")), true);
await t("L set store tenant", updateDoc(doc(L, "stores/s1"), { tenantId: "t2" }), true);
await t("L create platform admin", setDoc(doc(L, "users/np5"), { email: "p5@x", role: "platform" }), true);
await t("L becomes owner of t1", updateDoc(doc(L, "users/L"), { role: "owner", tenantId: "t1" }), true);
await t("ex-L no longer global", getDocs(collection(L, "stores")), false);
await t("ex-L sees own client", getDocs(query(collection(L, "stores"), where("tenantId", "==", "t1"))), true);

// ───────── «Διαγραφή λογαριασμού»: anyone may delete their OWN card only ─────────
await seed(async (f) => {
  await setDoc(doc(f, "users/SD1"), { email: "sd1@x", role: "cashier", tenantId: "t1", storeIds: [] });
  await setDoc(doc(f, "users/SD2"), { email: "sd2@x", role: "manager", tenantId: "t1", storeIds: [] });
  await setDoc(doc(f, "users/SD3"), { email: "sd3@x", role: null });
});
{
  const A = db("SD1"), C = db("SD3");
  await t("self-delete: other user's card", deleteDoc(doc(A, "users/SD2")), false);
  await t("self-delete: own card", deleteDoc(doc(A, "users/SD1")), true);
  await t("self-delete: pending sign-up own card", deleteDoc(doc(C, "users/SD3")), true);
  await t("self-delete: signed out", deleteDoc(doc(env.unauthenticatedContext().firestore(), "users/SD2")), false);
}

// ───────── HOURS-ONLY EDIT (editSchedule) ─────────
await env.clearFirestore();
await seed(async (f) => {
  await setDoc(doc(f, "tenants/t1"), { name: "T1", active: true });
  await setDoc(doc(f, "stores/s1"), { name: "S1", tenantId: "t1" });
  await setDoc(doc(f, "stores/s2"), { name: "S2", tenantId: "t1" });
  await setDoc(doc(f, "users/CH"), { email: "ch@x", role: "cashier", tenantId: "t1", storeIds: ["s1"], permissions: perms(["editSchedule"]) });
  await setDoc(doc(f, "users/CN"), { email: "cn@x", role: "cashier", tenantId: "t1", storeIds: ["s1"], permissions: perms() });
  await setDoc(doc(f, "stores/s1/employees/e1"), { name: "E1", code: "1", schedule: null, alarmHours: 0 });
  await setDoc(doc(f, "stores/s2/employees/e2"), { name: "E2", code: "2", schedule: null });
});
{
  const H = db("CH"), N = db("CN");
  const sched = { mon: { from: "09:00", to: "17:00" } };
  await t("hours: cashier+editSchedule changes schedule", updateDoc(doc(H, "stores/s1/employees/e1"), { schedule: sched, alarmHours: 8 }), true);
  await t("hours: cashier+editSchedule cannot rename", updateDoc(doc(H, "stores/s1/employees/e1"), { name: "Z" }), false);
  await t("hours: cashier+editSchedule cannot sneak name with schedule", updateDoc(doc(H, "stores/s1/employees/e1"), { schedule: sched, code: "9" }), false);
  await t("hours: cashier+editSchedule other store denied", updateDoc(doc(H, "stores/s2/employees/e2"), { schedule: sched }), false);
  await t("hours: cashier without editSchedule denied", updateDoc(doc(N, "stores/s1/employees/e1"), { schedule: { tue: { off: true } } }), false);
}

// ───────── ⏰ own push alarms ─────────
await env.clearFirestore();
await seed(async (f) => {
  await setDoc(doc(f, "config/push"), { vapidPublicKey: "k" });
  await setDoc(doc(f, "tenants/t1"), { name: "T1", active: true });
  await setDoc(doc(f, "tenants/t2"), { name: "T2", active: true });
  for (const [id, role, tenantId, storeIds, showQR] of [
    ["C1", "cashier", "t1", ["s1"], true], ["C2", "cashier", "t1", ["s1"], true], ["C3", "cashier", "t1", ["s9"], true],
    ["CX", "cashier", "t1", ["s1"], false], ["M1", "manager", "t1", ["s1"], true], ["O1", "owner", "t1", [], true], ["O2", "owner", "t2", [], true],
  ]) await setDoc(doc(f, "users", id), { email: id, role, tenantId, storeIds, permissions: { viewEmployees: true, showQR } });
  await setDoc(doc(f, "stores/s1"), { name: "S1", tenantId: "t1" });
  await setDoc(doc(f, "stores/s1/employees/e1"), { name: "E1" });
});
{
  const inH = (h) => Timestamp.fromMillis(Date.now() + h * 3600e3);
  const alarm = (uid, role, extra = {}) => ({ empId: "e1", ownerUid: uid, ownerRole: role, ownerName: uid, hours: 8, dueAt: inH(1), secondAt: null, ring: 1, createdAt: inH(0), ...extra });
  const A = (d, id) => doc(d, "stores/s1/alarms", id);
  const C1 = db("C1"), C2 = db("C2"), C3 = db("C3"), CX = db("CX"), M1 = db("M1"), O1 = db("O1"), O2 = db("O2");
  const list = (d, field, v) => getDocs(query(collection(d, "stores/s1/alarms"), where(field, "==", v)));
  await t("push: signed-in reads public key", getDoc(doc(C1, "config/push")), true);
  await t("push: anonymous cannot read key", getDoc(doc(env.unauthenticatedContext().firestore(), "config/push")), false);
  await t("push: nobody writes key", setDoc(doc(O1, "config/push"), { vapidPublicKey: "x" }), false);
  await t("alarm: cashier sets own", setDoc(A(C1, "a1"), alarm("C1", "cashier", { secondAt: inH(1.1) })), true);
  await t("alarm: manager sets own", setDoc(A(M1, "m1"), alarm("M1", "manager")), true);
  await t("alarm: owner sets own", setDoc(A(O1, "o1"), alarm("O1", "owner")), true);
  await t("alarm: cannot set for another account", setDoc(A(C1, "x"), alarm("C2", "cashier")), false);
  await t("alarm: cannot fake role", setDoc(A(M1, "x"), alarm("M1", "cashier")), false);
  await t("alarm: without showQR denied", setDoc(A(CX, "x"), alarm("CX", "cashier")), false);
  await t("alarm: other store's cashier denied", setDoc(A(C3, "x"), alarm("C3", "cashier")), false);
  await t("alarm: other client's owner denied", setDoc(A(O2, "x"), alarm("O2", "owner")), false);
  await t("alarm: unknown employee denied", setDoc(A(C1, "x"), alarm("C1", "cashier", { empId: "nope" })), false);
  await t("alarm: too far ahead denied", setDoc(A(C1, "x"), alarm("C1", "cashier", { dueAt: inH(72) })), false);
  await t("alarm: extra field denied", setDoc(A(C1, "x"), alarm("C1", "cashier", { z: 1 })), false);
  await t("alarm: cashier lists cashiers' alarms", list(C2, "ownerRole", "cashier"), true);
  await t("alarm: cashier cannot list manager's", list(C2, "ownerRole", "manager"), false);
  await t("alarm: manager lists own", list(M1, "ownerUid", "M1"), true);
  await t("alarm: manager cannot list cashier's", list(M1, "ownerUid", "C1"), false);
  await t("alarm: owner lists own", list(O1, "ownerUid", "O1"), true);
  await t("alarm: other client cannot list", list(O2, "ownerUid", "O2"), false);
  await t("take: cashier from cashier", updateDoc(A(C2, "a1"), { ownerUid: "C2", ownerName: "C2" }), true);
  await t("take: cannot hand to someone else", updateDoc(A(C2, "a1"), { ownerUid: "C1", ownerName: "C1" }), false);
  await t("take: cannot change the time", updateDoc(A(C1, "a1"), { ownerUid: "C1", ownerName: "C1", dueAt: inH(2) }), false);
  await t("take: cashier not from manager", updateDoc(A(C1, "m1"), { ownerUid: "C1", ownerName: "C1" }), false);
  await t("take: manager not from cashier", updateDoc(A(M1, "a1"), { ownerUid: "M1", ownerName: "M1" }), false);
  await t("take: other store's cashier denied", updateDoc(A(C3, "a1"), { ownerUid: "C3", ownerName: "C3" }), false);
  await t("cancel: not someone else's", deleteDoc(A(C1, "a1")), false);
  await t("cancel: own", deleteDoc(A(C2, "a1")), true);
  const dev = { endpoint: "https://web.push.apple.com/abc", p256dh: "p", auth: "a", updatedAt: inH(0) };
  await t("device: save own", setDoc(doc(C1, "users/C1/pushDevices/d"), dev), true);
  await t("device: list own", getDocs(collection(C1, "users/C1/pushDevices")), true);
  await t("device: not another's", setDoc(doc(C1, "users/C2/pushDevices/d"), dev), false);
  await t("device: owner cannot read staff's", getDocs(collection(O1, "users/C1/pushDevices")), false);
  await t("device: foreign address denied", setDoc(doc(C1, "users/C1/pushDevices/e"), { ...dev, endpoint: "https://evil.example/push.apple.com/x" }), false);
  await t("device: look-alike host denied", setDoc(doc(C1, "users/C1/pushDevices/e"), { ...dev, endpoint: "https://xpush.apple.com.evil.example/x" }), false);
  await t("device: delete own", deleteDoc(doc(C1, "users/C1/pushDevices/d")), true);
}

console.log(`PASS ${pass}  FAIL ${fail}`);
await env.cleanup();
process.exit(fail ? 1 : 0);
