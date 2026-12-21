// Firestore rules tests for the multi-client ("tenants") rules.
// Run (needs Java + Node): npm i firebase-tools @firebase/rules-unit-testing firebase
//   npx firebase emulators:start --only firestore --project demo-test   (port 8085)
//   node tests/firestore-rules.test.mjs firestore.rules
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, writeBatch, deleteField } from "firebase/firestore";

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

// ───────── SELF SIGN-UP (from the sign-up URL) + APPROVAL ─────────
await env.clearFirestore();
await seed(async (f) => {
  await setDoc(doc(f, "users/L"), { email: "l@x", role: "admin" });
  await setDoc(doc(f, "users/P"), { email: "p@x", role: "platform" });
  await setDoc(doc(f, "tenants/t1"), { name: "T1", active: true });
  await setDoc(doc(f, "stores/s1"), { name: "S1", tenantId: "t1" });
  await setDoc(doc(f, "users/O1"), { email: "o1@x", role: "owner", tenantId: "t1" });
});
{
  const ctx = (uid, email, verified) => env.authenticatedContext(uid, { email, email_verified: verified }).firestore();
  const N = ctx("N", "n@x", false);
  const req = { email: "n@x", name: "Νίκος", shopName: "Καφέ Νίκος", status: "pending", emailVerified: false, createdAt: new Date() };
  await t("su self user doc", setDoc(doc(N, "users/N"), { email: "n@x", role: null, name: "Νίκος", createdAt: new Date() }), true);
  await t("su self user doc with storeIds denied", setDoc(doc(ctx("X", "x@x", false), "users/X"), { email: "x@x", role: null, storeIds: ["s1"], permissions: { viewEmployees: true } }), false);
  await t("su request ok", setDoc(doc(N, "signupRequests/N"), req), true);
  await t("su request for someone else", setDoc(doc(N, "signupRequests/Z"), req), false);
  await t("su request already verified", setDoc(doc(ctx("Y", "y@x", true), "signupRequests/Y"), { ...req, email: "y@x", emailVerified: true }), false);
  await t("su request approved by self", setDoc(doc(ctx("Y2", "y2@x", true), "signupRequests/Y2"), { ...req, email: "y2@x", status: "approved" }), false);
  await t("su request wrong email", setDoc(doc(ctx("Y3", "y3@x", false), "signupRequests/Y3"), { ...req }), false);
  await t("su request empty shop", setDoc(doc(ctx("Y4", "y4@x", false), "signupRequests/Y4"), { ...req, email: "y4@x", shopName: "" }), false);
  await t("su request extra field", setDoc(doc(ctx("Y5", "y5@x", false), "signupRequests/Y5"), { ...req, email: "y5@x", tenantId: "t1" }), false);
  await t("su self read request", getDoc(doc(N, "signupRequests/N")), true);
  await t("su owner cannot list requests", getDocs(collection(db("O1"), "signupRequests")), false);
  await t("su owner cannot read request", getDoc(doc(db("O1"), "signupRequests/N")), false);
  await t("su P list pending", getDocs(query(collection(db("P"), "signupRequests"), where("status", "==", "pending"))), true);
  await t("su L list pending", getDocs(query(collection(db("L"), "signupRequests"), where("status", "==", "pending"))), true);
  await t("su mark verified while not verified", updateDoc(doc(N, "signupRequests/N"), { emailVerified: true }), false);
  await t("su self approve", updateDoc(doc(ctx("N", "n@x", true), "signupRequests/N"), { status: "approved" }), false);
  // approve before the e-mail is confirmed → denied
  {
    const P = db("P"); const b = writeBatch(P);
    b.set(doc(P, "tenants/tn"), { name: "Καφέ Νίκος", active: true });
    b.update(doc(P, "users/N"), { role: "owner", tenantId: "tn", name: "Νίκος" });
    b.update(doc(P, "signupRequests/N"), { status: "approved", tenantId: "tn" });
    await t("su P approve unverified denied", b.commit(), false);
  }
  await t("su mark verified", updateDoc(doc(ctx("N", "n@x", true), "signupRequests/N"), { emailVerified: true }), true);
  await t("su still no access before approval", getDoc(doc(N, "stores/s1")), false);
  await t("su P cannot make waiting user a manager", updateDoc(doc(db("P"), "users/N"), { role: "manager", tenantId: "t1" }), false);
  await t("su P cannot make waiting user owner of missing client", updateDoc(doc(db("P"), "users/N"), { role: "owner", tenantId: "nope" }), false);
  await t("su P cannot move owner O1", updateDoc(doc(db("P"), "users/O1"), { role: "owner", tenantId: "tn" }), false);
  {
    const P = db("P"); const b = writeBatch(P);
    b.set(doc(P, "tenants/tn"), { name: "Καφέ Νίκος", active: true });
    b.update(doc(P, "users/N"), { role: "owner", tenantId: "tn", name: "Νίκος" });
    b.update(doc(P, "signupRequests/N"), { status: "approved", tenantId: "tn", decidedBy: "P" });
    await t("su P approve verified", b.commit(), true);
  }
  const N2 = ctx("N", "n@x", true);
  await t("su new owner creates store", setDoc(doc(N2, "stores/sn"), { name: "Μαγαζί", tenantId: "tn" }), true);
  await t("su new owner cannot see t1", getDoc(doc(N2, "stores/s1")), false);
  await t("su new owner lists own stores", getDocs(query(collection(N2, "stores"), where("tenantId", "==", "tn"))), true);
  await t("su decided request cannot change", updateDoc(doc(db("P"), "signupRequests/N"), { status: "rejected" }), false);
  await t("su request delete denied", deleteDoc(doc(db("L"), "signupRequests/N")), false);
  // rejection
  const R = ctx("R", "r@x", false);
  await setDoc(doc(R, "users/R"), { email: "r@x", role: null });
  await setDoc(doc(R, "signupRequests/R"), { ...req, email: "r@x" });
  await t("su L reject", updateDoc(doc(db("L"), "signupRequests/R"), { status: "rejected", decidedBy: "L" }), true);
  await t("su rejected cannot mark verified", updateDoc(doc(ctx("R", "r@x", true), "signupRequests/R"), { emailVerified: true }), false);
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

console.log(`PASS ${pass}  FAIL ${fail}`);
await env.cleanup();
process.exit(fail ? 1 : 0);
