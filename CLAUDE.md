# QR AIQ (πρώην «Εργάνη QR») — Project Instructions

## Σκοπός
Web εφαρμογή για διαχείριση QR codes εργαζομένων (Ψηφιακή Κάρτα Εργασίας).
Multi-store, role-based (admin / manager / cashier).

## Tech Stack
- **Frontend**: vanilla HTML/CSS/JS σε ένα `index.html` (single-page, no build step)
- **Auth**: Firebase Authentication (Email/Password)
- **DB**: Firebase Firestore
- **QR lib**: qrcodejs (CDN)
- **Hosting**: GitHub Pages
- **Repo**: `siklas44/ergani-qr`
- **Live URL**: https://qr-aiq.gr/ (μετά το merge του PR με το `CNAME`· το παλιό https://siklas44.github.io/ergani-qr/ πάει αυτόματα εκεί)
- **Domain**: `qr-aiq.gr` στο Papaki. DNS (21/12/2026): 4 εγγραφές A `@` → 185.199.108.153 / .109 / .110 / .111, `www` CNAME → `siklas44.github.io.`. Αρχείο `CNAME` στο repo. Firebase → Authentication → Authorized domains: `qr-aiq.gr` + `www.qr-aiq.gr` (ΠΡΙΝ το merge, αλλιώς δεν γίνεται σύνδεση).
  Ο Φώτης 21/12/2026: «Πάμε να αλλάξουμε το όνομα». Γιατί: δική του διεύθυνση για την εφαρμογή (προοπτική πώλησης).
- **Firebase project**: `ergani44`

## Branches
- `main` → deployed από GitHub Pages
- `claude/build-ergani-app-grrhF` → dev branch (δουλεύουμε εδώ)
- Όταν ολοκληρώνεται κάτι: merge `claude/build-ergani-app-grrhF` → `main` με fast-forward

## Admin — ΚΑΝΕΝΑ σταθερό email στον κώδικα ή στους κανόνες
- **2026-12-07, Φώτης:** «το e-mail πρέπει να μπορεί ο καθένας να πάει και να βάζει τα e-mail που θέλει».
  Γιατί: να μη χρειάζεται αλλαγή κώδικα για να αλλάξει διαχειριστής/ιδιοκτήτης.
- Διαχειριστές λίστας πελατών (`platform`): προσθήκη/αφαίρεση από tab «🏢 Πελάτες» (από άλλον platform ή τον παλιό admin).
  Υπάρχων λογαριασμός → ο παλιός admin του δίνει ρόλο «🏢 Λίστα πελατών» από «👥 Χρήστες».
- Ιδιοκτήτες: «+ Ιδιοκτήτης» / 🗑️ σε κάθε πελάτη (platform), ή από «👥 Χρήστες» του ίδιου πελάτη (owner).
- Πρώτο στήσιμο: ο σημερινός παλιός admin (υπάρχει ήδη στη βάση) προσθέτει διαχειριστή λίστας πελατών και πατά
  «Γίνομαι Ιδιοκτήτης του Πελάτη 1». Από εκεί και πέρα κανείς δεν βλέπει τα πάντα.
- Νέος λογαριασμός χωρίς καρτέλα στη βάση → αποσυνδέεται («δεν είναι ενεργός»). Κανείς δεν γίνεται admin αυτόματα.
- Αφαίρεση = σβήσιμο καρτέλας χρήστη με πληκτρολόγηση «ΔΙΑΓΡΑΦΗ»· ο λογαριασμός σύνδεσης μένει στο Firebase Auth.

## Ρόλοι
| Ρόλος | Δικαιώματα |
|---|---|
| `platform` | Μόνο λίστα πελατών (tenants) + ιδιοκτήτες + άλλοι platform: προσθήκη/αφαίρεση, ενεργός/ανενεργός. ΔΕΝ βλέπει καταστήματα/υπευθύνους/ταμίες/εργαζόμενους |
| `admin` χωρίς `tenantId` | «Παλιός» admin όλων (μεταβατικό, μέχρι το «Γίνομαι Ιδιοκτήτης του Πελάτη 1») |
| `owner` (ή `admin` με `tenantId`) | Ό,τι ο παλιός admin, μόνο για τον δικό του πελάτη |
| `manager` | Διαχείριση εργαζομένων στα assigned καταστήματα |
| `cashier` | Εμφανίζει QR εργαζομένων στα assigned καταστήματα |

Δικαιώματα ανά χρήστη ορίζονται από admin (checkboxes), όχι hardcoded.

## Πολλοί πελάτες (tenants) — PR «multi-client»
- Κάθε store και κάθε user έχει `tenantId` (εργαζόμενοι ΔΕΝ μετακινούνται, ακολουθούν το store).
- Απομόνωση στα `firestore.rules`: `hasStore` ελέγχει ΚΑΙ ότι το store ανήκει στον πελάτη του χρήστη
  (αλλιώς ένας owner θα έβαζε ξένο store στα storeIds χρήστη του). Ανενεργός πελάτης → καμία πρόσβαση.
- Owners ρωτούν με `where("tenantId","==",…)` χωρίς orderBy (θα ήθελε composite index) — ταξινόμηση στον browser.
- Πρώτος πελάτης: id `client-1`, όνομα «Πελάτης 1». Μεταφορά/αναίρεση/αντίγραφο από tab «🏢 Πελάτες» (μόνο παλιός admin).
- Παλιοί κανόνες για άμεση επιστροφή: `firestore.rules.previous`. Έλεγχοι κανόνων: `tests/firestore-rules.test.mjs`.
- **2026-12-06, Φώτης:** «θα μπαίνεις online και θα κάνεις ό,τι θες σ' ένα κατάστημα» → ΟΧΙ δεύτερο Firebase·
  δοκιμές στη ζωντανή εφαρμογή σε «Δοκιμαστικό πελάτη». Γιατί: απλότητα, ένα σύστημα.
- **2026-12-06, Φώτης:** «Δε χρειάζεται να φτιάξουμε τον τρόπο που θα το αγοράσει κάποιος· όλοι οι υπόλοιποι
  μηχανισμοί όμως πρέπει να υπάρχουν». Γιατί: πώληση σε άλλα μαγαζιά αργότερα.
- Σχέδιο & ανοιχτά ερωτήματα: https://claude.ai/artifact/Ux284Ga7yGB9jReJyo3ozr

## Data Model (Firestore)
```
/tenants/{tenantId}
  name, active: boolean, createdAt, createdBy        (delete: απαγορεύεται στους κανόνες)

/users/{uid}
  email, role: "platform"|"admin"|"owner"|"manager"|"cashier", tenantId?, name?, storeIds: [string],
  permissions: {
    viewEmployees, showQR, scanQR, addEmployees, editEmployees, deleteEmployees
  },
  createdAt, createdBy

/stores/{storeId}
  tenantId?, name, address?, showSchedule?: boolean, ntfyTopic?: string|null, createdAt, createdBy

/stores/{storeId}/employees/{empId}
  name, nickname? (χαϊδευτικό, προαιρετικό), code, schedule: { mon:{from,to|off}, tue:..., ..., sun:... },
  alarmHours?: 0..12   (0 / λείπει = χωρίς),
  createdAt, createdBy

/stores/{storeId}/clockEvents/{eventId}   (μελλοντικό)
  empId, type: "in"|"out", timestamp, recordedBy
```

## Files
- `index.html` — main app (~2900 γραμμές)
- `firestore.rules` — security rules (apply to Firebase Console manually)
- `firestore.rules.previous` — οι κανόνες πριν τους «πελάτες» (για επιστροφή σε 1 λεπτό)
- `tests/firestore-rules.test.mjs` — αυτόματοι έλεγχοι κανόνων (emulator)
- `manifest.json` — PWA manifest για Add-to-Home-Screen
- `lib/jsQR.js` — vendored QR scanner (camera decode)
- `lib/qrcode-gen.js` — vendored QR generator (UTF-8-safe display)
- `icons/logo-1-monogram.svg` — εικονίδιο εφαρμογής (επιλεγμένο)
- `icons/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon-32.png`
- `icons/preview.html` — preview των 3 logo options
- `privacy.html` — πολιτική απορρήτου (προσχέδιο)
- `package.json`, `capacitor.config.json`, `scripts/build-www.mjs`, `ios/`, `codemagic.yaml` — iPhone εφαρμογή
- `CLAUDE.md` — project instructions
- `STATE.md` — current progress

## Notable removals
- 2026-05-07: αφαιρέθηκαν Cloud Functions / FCM / push notifications
  (FCM επέστρεφε success αλλά browser/OS δεν εμφάνιζε τα notifications).

## Schedule data model
⚠️ Δύο ΔΙΑΦΟΡΕΤΙΚΑ πεδία — μην τα μπερδεύεις:
- `schedule` = **μόνιμο** ωράριο (roster). Δεν σβήνεται ποτέ αυτόματα.
  Επεξεργασία: καρτέλα εργαζόμενου (renderWeekGrid/readWeekGrid) ή Εισαγωγή από Εργάνη.
  Κενή μέρα στη φόρμα αποθηκεύεται ως `{ off: true }` (= ρεπό).
- `weekTicks` = παρουσίες ✓/✗ **της τρέχουσας εβδομάδας**. Μηδενίζεται κάθε Δευτέρα
  (σύγκριση ISO `weekId`). ΠΟΤΕ μην αποθηκεύεις ωράριο εδώ — χάνεται τη Δευτέρα.

Per-store switch `showSchedule` (στο store doc, λείπει = false), από το κατάστημα →
«Εμφάνιση ωραρίου στη λίστα εργαζομένων». Όταν είναι true, τα κουτάκια ημερών στη λίστα
εργαζομένων δείχνουν ώρες από το `schedule` (π.χ. "14-20", "ΡΕΠ") — μόνο ως κείμενο,
η λογική ✓/✗ μένει ίδια. Μόνο ο admin το αλλάζει (rules: `allow write: if isAdmin()`).
Το tab «Όλοι» ΔΕΝ δείχνει ώρες.

Per employee schedule field:
```
schedule: {
  mon: { from: "09:00", to: "17:00" } | { off: true },
  tue: ...,
  ...
  sun: ...
}
```

Per employee weekly tick boxes (auto-reset Δευτέρα):
```
weekTicks: {
  weekId: "2026-W17",   // ISO week
  days: { mon: "tick" | "x" | "" }
}
```

## ⏰ Ειδοποιήσεις μέσω ntfy.sh
- **Η εφαρμογή ΔΕΝ καταγράφει πουθενά ώρα έναρξης/λήξης εργασίας** — ούτε το 📱 QR,
  ούτε το ✓, ούτε το scan. Δεν προσθέτουμε event «έναρξη βάρδιας». Η ειδοποίηση
  ορίζεται **χειροκίνητα** από το κουμπί «⏰ Ειδοποίηση» στην καρτέλα εργαζόμενου.
- `ntfyTopic` (store, μόνο admin, κενό = off). Κανόνας: μόνο `[A-Za-z0-9_-]`, έως 64.
  **Πρέπει να είναι τυχαίο**: λειτουργεί σαν κωδικός, και το διαβάζουν ΟΛΟΙ οι χρήστες
  του καταστήματος (rules: `allow read: if isAdmin() || hasStore(storeId)` — χρειάζεται,
  αφού στέλνει η δική τους συσκευή). **Μην το γράφεις ποτέ σε log/console.**
- Κουμπί ⏰ φαίνεται μόνο αν το κατάστημα έχει topic ΚΑΙ (admin ή `showQR`).
- `alarmHours` (employee) = μόνο προεπιλογή ωρών στο ⏰ (0/λείπει → προτείνει 8).
- Αποστολή από τον browser: `POST https://ntfy.sh/` με JSON σώμα
  `{topic, title, message, priority:4, delay}` — **ΟΧΙ ελληνικά σε headers** (χαλάνε).
  Χωρίς custom headers / Content-Type = «simple request» → χωρίς CORS preflight.
  `delay` = unix timestamp σε δευτερόλεπτα (string). ntfy: ελάχιστο 10 δευτ.,
  μέγιστο 3 μέρες (κατά τον χρήστη· δεν επαληθεύτηκε από τα docs).
- Ένα μήνυμα = μία προσπάθεια (χωρίς αυτόματη επανάληψη), timeout 5 δευτ.,
  δεν μπλοκάρει τίποτα άλλο. Η «δεύτερη ειδοποίηση» είναι απλά 2ο μήνυμα +2/+5 λεπτά.
- Χωρίς backend: αν η συσκευή είναι offline τη στιγμή του «Ορισμός», δεν στέλνεται.
- **«Από πότε» — προεπιλογή:** ανοίγει σε «Ώρα προγράμματος» όταν το πρόγραμμα δίνει
  ώρα: η σημερινή `from` (όχι ρεπό), ή — αν σήμερα δεν έχει — η χθεσινή `from` όταν η
  χθεσινή βάρδια περνά τα μεσάνυχτα (`to` < `from`, π.χ. 22:00–06:00). Αλλιώς «Τώρα».
- **Κανόνας ώρας έναρξης** (`resolveStart`, ΙΔΙΟΣ για «Άλλη ώρα» και «Ώρα προγράμματος»):
  ώρα έναρξης ΑΡΓΟΤΕΡΑ από τώρα → θεωρείται ΧΘΕΣΙΝΗ (βάρδια σε εξέλιξη)· αν όμως
  έναρξη + ώρες έχει ήδη περάσει → θεωρείται ΑΠΟΨΙΝΗ. Αλλιώς → ΣΗΜΕΡΙΝΗ. Αν η τελική
  ειδοποίηση είναι παρελθόν → «έχει ήδη περάσει», δεν στέλνεται τίποτα.
  Π.χ. (8 ώρες): 01:30 & 22:00 → σήμερα 06:00 · 20:00 & 22:00 → αύριο 06:00 ·
  10:00 & 09:00 → 17:00 · 18:00 & 09:00 → άρνηση.
  Η ετικέτα δείχνει τη μέρα που διάλεξε ο κανόνας («(χθες 22:00)» / «(22:00)»)·
  προεπισκόπηση «αύριο στις …». Τοπικό ρολόι / τοπικά μεσάνυχτα (setDate, DST-safe).
  Ο κανόνας δεν «ξέρει» το πρόγραμμα: σε σπάνιες περιπτώσεις βάζει «απόψε» ενώ
  απόψε είναι ρεπό (βλ. STATE.md, ανοιχτό ερώτημα).

## Πρόγραμμα εβδομάδας στη φόρμα (renderWeekGrid) — responsive
- Κάθε μέρα σε `.wg-row`. Πλάτος > 480px: `display: contents` → ίδιο πλέγμα 4 στηλών.
  ≤ 480px: 2 γραμμές ανά μέρα («Δευτέρα … ☐ Ρεπό» / [από] [έως]).
- Ώρες: 16px παντού (αλλιώς zoom στο iPhone). «Ρεπό»: 44px σε κινητά/οθόνες αφής.
- Το `readWeekGrid` διαβάζει μόνο `data-day`/`data-field` → η μορφή δεδομένων δεν αλλάζει.

## Αρχική οθόνη / φόρτωμα (2026-12-20)
- `header` + `.tabs` μέσα σε `.topbar` (sticky μαζί). ΜΗΝ τα κάνεις ξεχωριστά sticky top:0 — οι καρτέλες χώνονται κάτω από το μπλε.
  2026-12-20, Φώτης (φωτογραφία iPhone): «την πρώτη φορά που το ανοίγω… δεν είναι ωραίο».
- ❌ ΔΕΝ αποθηκεύουμε δεδομένα στη συσκευή (καμία Firestore persistence / localStorage με εργαζόμενους).
  2026-12-20, Φώτης: «Μόνο μικρές βελτιώσεις». Γιατί: κοινό κινητό ταμία — δεν μένουν ονόματα πάνω του.
- Οθόνη εκκίνησης `#loadingView.splash`: μπλε με το λογότυπο (όχι ⏳). Τα 3 scripts της Firebase είναι στο ΤΕΛΟΣ του body
  (πριν το κύριο script), ώστε η μπλε οθόνη να φαίνεται όσο κατεβαίνουν. Δεδομένα ΔΕΝ κρατιούνται στη συσκευή.
  2026-12-20, Φώτης: «Μόνο μικρές βελτιώσεις… αντί για την κλεψύδρα να εμφανίζουμε το σήμα… το μπλε». Γιατί: να μη φαίνεται ότι αργεί.
- Καρτέλες: σε ≤480px εικονίδιο (`.tab-ico`) πάνω, λέξη κάτω, όλες στην οθόνη. Η σελίδα δεν πρέπει ποτέ να είναι πιο φαρδιά από την οθόνη.
- `addBtn` / `importBtn` μένουν πάντα κρυφά (εργαζόμενοι μπαίνουν με σάρωση).
- Λίστα: κάτω από το όνομα το `nickname` («…»), ΟΧΙ ο κωδικός QR. Αναζήτηση: `searchKey` (χωρίς τόνους/κεφαλαία).
- `lib/jsQR.js` φορτώνεται μόνο με `loadJsQR()` (σάρωση ή 3″ μετά τη σύνδεση σε συσκευή χωρίς BarcodeDetector).
- «Όλοι»: `ensureAllEmployeesListener()` μόνο όταν χρειάζεται (tab «Όλοι», εισαγωγή ωραρίων).
- 2026-12-20, Φώτης: «να γράφω όνομα χαϊδευτικό». Γιατί: να βρίσκει γρήγορα τον εργαζόμενο με το όνομα που τον φωνάζουν.

## Σαρωτής QR (jsQR, iPhone)
- Κάμερα με `width/height ideal 1280×720` — χωρίς αυτό το iPhone δίνει ~640×480 και το πυκνό QR Εργάνης δεν διαβάζεται.
- `scanTickJsQR` διαβάζει μόνο το κεντρικό τετράγωνο, έως `SCAN_DECODE_PX` (720), με `setTimeout` `SCAN_GAP_MS`, όχι κάθε καρέ.
- 2026-12-20, Φώτης: «δε μου διαβάζει καλά το barcode αργεί πάρα πολύ». Γιατί: ο ταμίας σαρώνει πολλούς στη σειρά.
- Ταυτότητα εργαζόμενου στη σάρωση = ΟΝΟΜΑ (ln + nm από το QR, χωρίς τόνους/κεφαλαία/διπλά κενά), ΟΧΙ ΑΦΜ.
  2026-12-20, Φώτης: «δε μας ενδιαφέρει το ΑΦΜ… αν από πίσω χρειάζεται κάτι να διαβάσει είναι το όνομα».
  Νέο doc id = `idFromCode("name|"+όνομα)`. Χωρίς όνομα στο QR → όπως πριν (ολόκληρο κείμενο).
- Ένα QR γίνεται δεκτό μόνο όταν δύο αναγνώσεις στη σειρά δίνουν ίδιο κείμενο (θολό καρέ μπορεί να «διαβαστεί» λάθος).
  Καρέ εναλλάξ: κεντρικό τετράγωνο / ολόκληρη εικόνα (σμικρυμένη).
- 2026-12-20, Φώτης: «δε γνωρίζει ποιος έχει μέσα και ποιος δεν έχει». Γιατί: έβγαιναν διπλοί εργαζόμενοι.
- Κάθε άνθρωπος αναφέρεται ΜΙΑ φορά ανά άνοιγμα σαρωτή (`scanReported`): μετά το ✅ ή το «υπάρχει ήδη» δεν ξαναγράφεται.
  2026-12-20, Φώτης: «όταν υπάρχει μέσα απλά να με ενημερώνει ότι υπάρχει αυτός». Γιατί: έβγαινε ✅ και μετά «υπάρχει ήδη» για την ίδια κάρτα.
- QR που ΔΕΝ ξεκινά με `erg|` απορρίπτεται («❌ Δεν είναι κάρτα Εργάνης», μία φορά ανά άνοιγμα).
  2026-12-20, Φώτης: «αν δεν είναι του Εργάνη ε βέβαια απορρίπτεται». Γιατί: έμπαιναν εργαζόμενοι «(άγνωστο)».
- `scan-test.html`: σελίδα δοκιμής σάρωσης, δεν αγγίζει βάση.

## Ματάκι κωδικού (show/hide)
- Κάθε πεδίο `type="password"` μπαίνει σε `.pwd-wrap` με κουμπί `.pwd-eye data-target="<id>"` (44×44).
  Ο κώδικας τα βρίσκει όλα αυτόματα· `hideAllPasswords()` τα ξανακρύβει (καλείται στο submit σύνδεσης).
- 2026-12-07, Φώτης: «ματάκι για να βλέπω τον κωδικό που γράφω». Γιατί: λάθη πληκτρολόγησης στο κινητό.

## iPhone εφαρμογή (Capacitor) — 2026-12-21
- 2026-12-21, Φώτης: «να ετοιμάσουμε την εφαρμογή να είναι έτοιμη να μπει στο Apple store» → διάλεξε δρόμο Α
  (Capacitor + δικά του χαρακτηριστικά). Γιατί: ίδιος κώδικας, χωρίς Mac, μικρός κίνδυνος απόρριψης (κανόνας Apple 4.2).
- Ο ίδιος `index.html` τρέχει και στο site και στην εφαρμογή. `npm run build:www` αντιγράφει τα αρχεία στο `www/` (δεν μπαίνει στο git),
  `npx cap sync ios` (θέλει Node 24). Χτίσιμο/TestFlight: `codemagic.yaml` (κλειδί App Store Connect με όνομα `ASC` στο Codemagic).
- Κώδικας μόνο-για-εφαρμογή περνά από `isNativeApp()` / `nativePlugin(name)` — στο site δεν αλλάζει τίποτα.
  Σαρωτής: `CapacitorBarcodeScanner` (Apple Vision, μία ανάγνωση αρκεί). ⏰: `LocalNotifications` ΚΑΙ ntfy. Δόνηση: `Haptics`.
- Apple: πολιτική απορρήτου (`privacy.html`) + «Διαγραφή λογαριασμού» από τον ίδιο τον χρήστη (5.1.1 v) είναι ΥΠΟΧΡΕΩΤΙΚΑ.
  Ο χρήστης σβήνει μόνο τη ΔΙΚΗ του καρτέλα (κανόνες)· όχι ο κεντρικός admin / ο τελευταίος ιδιοκτήτης / ο τελευταίος platform.
- Bundle id `gr.qraiq.app`, μόνο iPhone, μόνο όρθια. Εικονίδιο/οθόνη εκκίνησης από `icons/logo-1-monogram.svg`.
- **Όνομα εφαρμογής: «QR AIQ» παντού** (site, εφαρμογή, App Store)· εικονίδιο γράφει «QR».
  2026-12-21, Φώτης: «Το αλλάζουμε το όνομα δε μας πειράζει κρατάμε το QR» → διάλεξε «QR AIQ» παντού.
  Γιατί: η λέξη «Εργάνη» είναι κρατικό σύστημα — κίνδυνος απόρριψης από την Apple. Το «κάρτα Εργάνης» στα μηνύματα σάρωσης μένει (περιγράφει την κάρτα).
- Λογαριασμός Apple: ιδιώτης (2026-12-21, Φώτης: «Ως ιδιώτης προς το παρόν»).

## Ergani import format (Excel paste)
Tab-separated rows with schedule string in one column:
```
NAME (CODE)\tEDRA\tDATE\t\tFixed\t ΔΕ HH:MM-HH:MM, ΤΡ ΑΝΑΠ, ...\tSentToErgani\t...
```
Day codes: ΔΕ→mon, ΤΡ→tue, ΤΕ→wed, ΠΕ→thu, ΠΑ→fri, ΣΑ→sat, ΚΥ→sun
Cell values: HH:MM-HH:MM (work) / ΑΝΑΠ / ΜΗ-ΕΡΓ (off)

## Conventions
- Γλώσσα UI: **Ελληνικά**
- Σχόλια κώδικα: αγγλικά, μόνο όπου χρειάζεται (γιατί, όχι τι)
- Όλος ο κώδικας σε `index.html` εκτός αν γίνει >1500 γραμμές
- Firestore rules σε `firestore.rules`
- Setup steps για χρήστη σε `README.md`
- Μικρά commits, fast-forward merges

## Workflow Reminders
- Ο χρήστης (siklas44) **δεν είναι developer** — μη γράφεις jargon
- Πάντα ενημέρωνε STATE.md μετά από κάθε σημαντικό βήμα
- Πριν μεγάλη αλλαγή: confirm με τον χρήστη
- Το σύστημα κολλάει σε μεγάλα μηνύματα → κράτα τις απαντήσεις σύντομες

## ⚡ Κανόνες χρήστη (ΥΠΟΧΡΕΩΤΙΚΟΙ)
- **«ενημέρωσε τη μνήμη»** → ενημέρωσε ΑΜΕΣΩΣ `CLAUDE.md` + `STATE.md` με ό,τι νέο έχει συζητηθεί/αποφασιστεί/αλλάξει, και κάνε commit + push.

## User-side actions (απαιτούν χειρωνακτική ενέργεια)
1. Firebase Console → Authentication → Sign-in method → Email/Password → Enable
2. Firebase Console → Firestore → Rules → paste από `firestore.rules` → Publish
3. GitHub → Settings → Pages → already enabled (main / root)
