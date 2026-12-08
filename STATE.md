# STATE — Πού είμαστε

> Τελευταία ενημέρωση: 2026-12-08 (εγγραφή πελάτη από URL)

## 🆕 Πρόσφατο (2026-12-07b) — Ματάκι στον κωδικό σύνδεσης (PR #27, merged)
- Φώτης: «Μπορείς να βάλεις ματάκι για να βλέπω τον κωδικό που γράφω;»
- Οθόνη σύνδεσης/εγγραφής: κουμπί 👁 μέσα στο πεδίο «Κωδικός» (44×44), εμφάνιση/απόκρυψη.
  Μετά το «Σύνδεση» ο κωδικός ξανακρύβεται.
- Τα πεδία «Αρχικός κωδικός» (νέος χρήστης / ιδιοκτήτης) φαίνονται ήδη ανοιχτά — δεν χρειάζονται ματάκι.
- Ελέγχθηκε σε Chromium (κινητό + υπολογιστής). ΟΧΙ σε iPhone.

## 🆕 Πρόσφατο (2026-12-08) — Εγγραφή νέου πελάτη από URL (PR ανοιχτό, ΟΧΙ merged)
- Φώτης: «θα δίνω εγώ το URL και θα πηγαίνει να κάνει εγγραφή ο άνθρωπος» (+ επιβεβαίωση email + έγκριση από αυτόν).
  Γιατί: να μη φτιάχνει ο ίδιος λογαριασμούς· προοπτική πώλησης.
- URL εγγραφής: `https://siklas44.github.io/ergani-qr/?eggrafi` (φαίνεται και αντιγράφεται στο «🏢 Πελάτες»).
- Εγγραφή: όνομα επιχείρησης, ονοματεπώνυμο, email, κωδικός → χρήστης χωρίς ρόλο + `signupRequests/{uid}` → email
  επιβεβαίωσης Firebase (ελληνικά). Οθόνη αναμονής: «Επιβεβαίωσε το email» → «Περιμένει έγκριση» → «Δεν εγκρίθηκε».
- «🏢 Πελάτες» → «Αιτήσεις εγγραφής»: Έγκριση (μόνο αφού επιβεβαιωθεί το email) = νέος πελάτης + ιδιοκτήτης σε μία
  κίνηση· Απόρριψη = καμία πρόσβαση. Τίποτα δεν σβήνεται.
- Κανόνες: νέο `signupRequests`· ο platform κάνει «ιδιοκτήτη» μόνο λογαριασμό σε αναμονή με επιβεβαιωμένο email·
  η αυτο-εγγραφή γράφει ΜΟΝΟ email/role/name/createdAt (έκλεισε παλιό κενό: μπορούσε να βάλει μόνος του καταστήματα).
- Έλεγχοι: κανόνες 141/141, οθόνες 28/28 (emulator). Όχι σε αληθινό Firebase / iPhone.
- ⚠️ Μετά το merge πρέπει να δημοσιευτούν ξανά οι κανόνες (`firestore.rules`).
- ⚠️ Τα email του Firebase (επαναφορά) δεν έφταναν στον Φώτη → ίσως ούτε η επιβεβαίωση. Να ελεγχθεί (spam / Console).

## Ενδιάμεσα (2026-12-07/08)
- PR #26 merged 07/12. Νέοι κανόνες δημοσιεύτηκαν 07/12 (οι ζωντανοί πριν ήταν ΠΑΛΑΙΟΤΕΡΟΙ από το
  `firestore.rules.previous` — ακριβές αντίγραφο στα project files: `rules-backup/firestore-rules-live-before-2026-12-07.txt`).
- 08/12: έλεγχος OK (φωτογραφία Φώτη). Μεταφορά στον «Πελάτη 1»: 1η φορά πατήθηκε «Ακύρωση» → ΔΕΝ έγινε ακόμα.
- Φώτης 08/12: «δεν λειτουργεί η εφαρμογή… δεν υπάρχουν εργαζόμενοι… φτιάχνουμε μόνο» → όλα τα δεδομένα δοκιμαστικά.

## Παλιότερο (2026-12-07) — Email διαχειριστών από την εφαρμογή (στο ίδιο PR #26)
- Φώτης: «το e-mail πρέπει να μπορεί ο καθένας να πάει και να βάζει τα e-mail που θέλει».
- Αφαιρέθηκε το σταθερό `siklas44@gmail.com` από κώδικα και κανόνες (κανείς δεν γίνεται admin αυτόματα).
- «🏢 Πελάτες»: κουτί «Διαχειριστές λίστας πελατών» (+ / 🗑️ με «ΔΙΑΓΡΑΦΗ»), ιδιοκτήτες σε κάθε πελάτη (+ / 🗑️),
  «Τέλος μετάβασης: Γίνομαι Ιδιοκτήτης του Πελάτη 1» (μόνο αν υπάρχει ≥1 διαχειριστής). Ρόλος «🏢 Λίστα πελατών» στους Χρήστες.
- Η μεταφορά κάνει τους άλλους παλιούς admin «owner» του Πελάτη 1.
- Έλεγχοι: κανόνες 111/111, οθόνες 34/34 + 16/16 νέες. Όχι σε αληθινό Firebase / iPhone.
- ⚠️ Πριν το merge: ο λογαριασμός του Φώτη πρέπει να υπάρχει ήδη στη βάση ως admin (υπάρχει — μπαίνει σήμερα).
- Γνωστό: η «Αναίρεση μεταφοράς» δεν ξανακάνει «admin» όσους έγιναν owner.

## 🆕 Πρόσφατο (2026-12-06b) — Πολλοί πελάτες (PR ανοιχτό, ΟΧΙ merged, κανόνες ΟΧΙ δημοσιευμένοι)
**Έγινε (branch `claude/project-thread-k674ce`):**
- Ετικέτα πελάτη (`tenantId`) σε καταστήματα/χρήστες, νέα συλλογή `tenants`, ρόλοι `owner` και `platform`.
- Tab «🏢 Πελάτες» (παλιός admin + platform): λίστα, νέος πελάτης + πρώτος ιδιοκτήτης, διακόπτης ενεργός (πράσινος),
  μετονομασία, «+ Ιδιοκτήτης». Μόνο για παλιό admin: μεταφορά στον «Πελάτη 1» (πρώτα κατεβάζει αντίγραφο, μετά μετρά
  πριν/μετά), «Αντίγραφο ασφαλείας», «Αναίρεση μεταφοράς».
- Ιδιοκτήτης: ίδιες οθόνες με τον παλιό admin, μόνο τα δικά του. Ανενεργός πελάτης → μήνυμα και έξω.
- Νέοι κανόνες: δουλεύουν ΚΑΙ πριν ΚΑΙ μετά τη μεταφορά. 94/94 έλεγχοι σε emulator.
- Browser (emulator): 34/34 (μεταφορά, νέος πελάτης, ιδιοκτήτης, ταμίας, απενεργοποίηση, platform, αναίρεση)
  + 5/5 με τους ΠΑΛΙΟΥΣ κανόνες (η εφαρμογή δουλεύει κανονικά, η μεταφορά αρνείται χωρίς να αλλάξει τίποτα).
- ΔΕΝ δοκιμάστηκε στο αληθινό Firebase / iPhone.

**Σειρά για τον Φώτη (μετά το «ναι»):** merge → Publish `firestore.rules` → «Πελάτες» → «Μεταφορά» →
«+ Νέος Πελάτης» «Δοκιμαστικός πελάτης» → δοκιμές εκεί. Επιστροφή: επικόλληση `firestore.rules.previous`.

**❓ Ανοιχτά (απόφαση Φώτη):**
1. ~~Ποιο email πού~~ → λύθηκε 2026-12-07: ορίζονται από την εφαρμογή.
2. Ερωτήματα 3–10 του σχεδίου (όνομα Πελάτη 1, πολλοί ιδιοκτήτες — τώρα επιτρέπεται όπως ο admin σήμερα,
   ανενεργός = καθόλου είσοδος — τώρα έτσι, όρια, τι βλέπει η πλατφόρμα — τώρα μόνο όνομα+ενεργός,
   «Δημιουργία λογαριασμού», λογότυπο ανά πελάτη, αποχώρηση πελάτη).

## 🆕 Πρόσφατο (2026-12-06) — Διορθώσεις ⏰ + φόρμα σε κινητό (PR #25 ανοιχτό, ΟΧΙ merged)
**Έγινε (branch `claude/alarm-fixes`):**
- **Κανόνας ώρας έναρξης** (ίδιος για «Άλλη ώρα» και «Ώρα προγράμματος»): ώρα έναρξης
  αργότερα από τώρα → χθεσινή· αν έτσι η ειδοποίηση έχει περάσει → αποψινή· αλλιώς
  σημερινή. Π.χ. (8 ώρες): 01:30 & 22:00 → 06:00 · 20:00 & 22:00 → αύριο 06:00 ·
  10:00 & 09:00 → 17:00 · 18:00 & 09:00 → άρνηση. Λύνει και τα 2 βράδια στη σειρά.
- «Από πότε»: ανοίγει σε «Ώρα προγράμματος» όταν το πρόγραμμα δίνει ώρα — και όταν είναι
  μόνο η νυχτερινή «(χθες 22:00)» — αλλιώς «Τώρα». Η ετικέτα δείχνει τη μέρα που διαλέγει.
- Δοκιμάστηκε: τα 4 παραδείγματα και στους 2 τρόπους, αλλαγή μήνα, και οι 2 αλλαγές ώρας
  (Οκτ./Μάρτ.) — πάντα ακριβώς 8 πραγματικές ώρες.
- «Άλλη ώρα» δεν ξεφεύγει πια δεξιά (διόρθωση για iPhone Safari).
- Φόρμα εργαζόμενου σε κινητό: κάθε μέρα σε 2 γραμμές, «Ρεπό» 44px, ώρες 16px.
  Σε υπολογιστή το πλέγμα μένει ίδιο (μόνο τα γράμματα ώρας λίγο μεγαλύτερα).
- Ελέγχθηκε σε Chromium. Πραγματικό ntfy.sh και Safari/iPhone **ΔΕΝ** δοκιμάστηκαν εδώ.

**❓ Ανοιχτά (χρειάζονται απόφαση χρήστη):**
1. Ο κανόνας δεν «ξέρει» το πρόγραμμα. Σπάνια βάζει «απόψε» ενώ απόψε είναι ρεπό:
   - 01:30, χθες 22:00–06:00, σήμερα ρεπό, 1 ώρα → «στις 23:00» (απόψε) αντί για άρνηση.
   - 07:00, ίδιο πρόγραμμα, 8 ώρες → «(22:00)» → «αύριο 06:00» αντί για άρνηση.
   Πρόταση: η «(χθες)» επιλογή να φαίνεται μόνο όσο η χθεσινή βάρδια τρέχει ακόμα, και
   για ώρα από το πρόγραμμα να μη μεταφέρεται σε μέρα που είναι ρεπό.
2. Η διόρθωση «Άλλη ώρα» για iPhone θέλει έλεγχο στο κινητό (δεν υπάρχει Safari εδώ).
- Από PR #24: ανοιχτό μένει μόνο το 3 (timeout → πιθανή διπλή).

**Επόμενο:** έλεγχος στο iPhone, απάντηση στο 1, μετά «ναι» για merge.

## Παλιότερο (2026-12-05c) — ⏰ Ειδοποιήσεις μέσω ntfy.sh (PR #24, merged)
**Έγινε (branch `claude/ntfy-alarm`):**
- Καρτέλα εργαζόμενου (φόρμα): νέο «Ειδοποίηση μετά από» (`alarmHours`: Χωρίς/1–12).
- Παράθυρο καταστήματος (admin): νέο «Όνομα για ειδοποιήσεις στο κινητό (ntfy)»
  (`ntfyTopic`, κενό = off, έλεγχος γραμμάτων) + κουμπί «Δοκιμαστική ειδοποίηση».
- Καρτέλα εργαζόμενου: κουμπί «⏰ Ειδοποίηση» → «Από πότε» (πρόγραμμα/Τώρα/Άλλη ώρα),
  «Μετά από», «Δεύτερη ειδοποίηση», προεπισκόπηση «Θα χτυπήσει στις…», «Ορισμός».
- Δεν χρειάστηκε αλλαγή στα firestore.rules.
- Ελέγχθηκε σε browser (Firebase + ntfy ψεύτικα): 80 έλεγχοι + layout 360/390/414/desktop.
  Πραγματικό ntfy.sh **ΔΕΝ** δοκιμάστηκε (μπλοκαρισμένο δίκτυο στο session).

**❓ Ανοιχτά (χρειάζονται απόφαση χρήστη):**
1. Προεπιλογή «Από πότε» = «Τώρα» (δική μου επιλογή).
2. «Άλλη ώρα» = πάντα ΣΗΜΕΡΑ. Νυχτερινή βάρδια μετά τα μεσάνυχτα (ξεκίνησε 22:00 χθες)
   θα υπολογιστεί λάθος (+24 ώρες). Χρειάζεστε νυχτερινές βάρδιες;
3. Αν το ntfy δεν απαντήσει σε 5 δευτ., γράφει «Δεν στάλθηκε» — μπορεί όμως να στάλθηκε·
   αν ξαναπατηθεί «Ορισμός» → ίσως 2 ειδοποιήσεις.
4. Αν το ntfy.sh δεν επιτρέπει στον browser να διαβάσει την απάντηση (CORS), ΚΑΘΕ
   αποστολή θα γράφει «Δεν στάλθηκε» ενώ φτάνει. Το δείχνει η δοκιμή στο κινητό.
5. Ανεπιβεβαίωτα (χωρίς docs/δίκτυο): ότι το ntfy δέχεται JSON στο root χωρίς
   Content-Type JSON, και η μορφή `delay` (unix timestamp). Τα δείχνει η δοκιμή.
(Από PR #23 παραμένουν ανοιχτά τα 1–6 της παρακάτω ενότητας.)

**Επόμενο:** ο χρήστης κάνει τη δοκιμή στο κινητό (βήματα στο PR). Νέο session με
περιβάλλον «ergani-qr» μπορεί να δοκιμάσει το πραγματικό ntfy.sh. ΜΗΝ γίνει merge χωρίς «ναι».

## 🆕 Πρόσφατο (2026-12-05) — «Εμφάνιση ωραρίου στη λίστα» (PR #23, merged)
**Έγινε (branch `claude/store-show-schedule`):**
- Νέος διακόπτης ανά κατάστημα στο παράθυρο καταστήματος (μόνο admin):
  «Εμφάνιση ωραρίου στη λίστα εργαζομένων». Πεδίο `showSchedule` στο store doc (λείπει = off).
- Όταν ON: τα κουτάκια ημερών στη λίστα δείχνουν ώρες από το `schedule`
  ("14-20", "ΡΕΠ"· μισές ώρες σε 2 γραμμές "09:30 / 17:30"). Χωρίς ωράριο → "Δευ" κτλ.
- Όταν OFF: η λίστα είναι **byte-για-byte ίδια** με πριν (ελέγχθηκε σε browser).
- ✓/✗, εβδομαδιαίο reset, μπλοκάρισμα QR στο ✗, δικαιώματα: **αμετάβλητα** (ελέγχθηκαν).
- Δεν χρειάστηκε αλλαγή στα firestore.rules (`allow write: if isAdmin()` ήδη το επιτρέπει).

**❓ Ανοιχτά (χρειάζονται απόφαση χρήστη):**
1. Κουτάκια 44×44: σε 360px/390px είναι ΗΔΗ σήμερα 37/42px πλάτος (7 δεν χωράνε).
   Για 44px θέλει αλλαγή διάταξης (π.χ. 2 σειρές) → αλλάζει και τη λίστα όταν OFF.
2. Όταν τσεκάρεις μέρα (✓/✗), οι ώρες κρύβονται (κράτησα την παλιά συμπεριφορά).
3. Υπεύθυνοι/ταμίες βλέπουν αλλαγή του διακόπτη μόνο μετά από ανανέωση σελίδας.
4. Το tab «Όλοι» δεν δείχνει ώρες.
5. Μορφή μισής ώρας "09:30 / 17:30" σε 2 γραμμές — δική μου επιλογή, να επιβεβαιωθεί.
6. Καρτέλα εργαζόμενου σε κινητό ≤390px: το κουτάκι «Ρεπό» (και στα 360px το «έως»)
   βγαίνει έξω από την οθόνη· inputs ώρας 14.7px (<16px → zoom σε iPhone). Δεν διορθώθηκε.

**Επόμενο:** ο χρήστης ελέγχει το PR και απαντά στα ανοιχτά. ΜΗΝ γίνει merge χωρίς «ναι».

## 🆕 Πρόσφατο (2026-09-11b)
- Fix mobile: τα δύο κουμπιά στο 📦 Αρχείο έγιναν icon-only (↩️ / 🗑️ με
  aria-label/title) — τα ονόματα δεν κόβονται πια σε κινητά (<525px).

## 🆕 Πρόσφατο (2026-09-11)
- Νέο «🗑️ Οριστική διαγραφή» στο 📦 Αρχείο (δίπλα στο ↩️ Επαναφορά): πραγματικό
  Firestore delete με επιβεβαίωση πληκτρολόγησης ονόματος — μετά, ο ίδιος κωδικός
  QR ξανα-σκανάρεται κανονικά και δημιουργεί νέα εγγραφή.

## 🆕 Πρόσφατο (2026-06-28)
- Fix: το dropdown καταστήματος έδειχνε «— Επίλεξε κατάστημα —» ενώ ήταν
  επιλεγμένο κατάστημα· η `setCurrentStore()` συγχρονίζει πλέον το
  `storeSelector.value` (single authority) + belt-and-braces στη
  `renderStoreSelector()`.

## 🆕 Πρόσφατο (2026-06-27)
- 👥 Χρήστες: ο κωδικός νέου χρήστη εμφανίζεται πλέον με κουμπί «📋 Αντιγραφή» και
  panel επιβεβαίωσης μετά τη δημιουργία («δεν εμφανίζεται ξανά»)· στο edit μπήκε
  «📧 Αποστολή e-mail ορισμού κωδικού» (ο κωδικός δεν αλλάζει από την εφαρμογή —
  client-only, χωρίς Admin SDK)· η διαγραφή λέει ρητά ότι ο λογαριασμός σύνδεσης
  παραμένει στο Firebase Auth.

## 🆕 Πρόσφατο (2026-06-13) — consolidated PR
- Στο scan, ένας archived employee πλέον δίνει μόνο skip log («υπάρχει στο
  Αρχείο, επαναφορά χειροκίνητα») — αφαιρέθηκε το auto-restore confirm.
- Database-level uniqueness για εργαζομένους: deterministic doc IDs
  `c_<sha256-base64url(code)>` + Firestore transaction abort-if-exists σε
  scan / manual add / bulk import. Παλιά auto-ID docs δεν αλλάζουν.
- Robust server-side guard: query `where("code","==", text)` (συμπεριλαμβάνει
  archived) ΠΡΙΝ το transaction — πιάνει legacy auto-ID docs και race με τον
  in-memory snapshot. Καμία διπλή εγγραφή.
- Scanner robustness: αφαίρεση backdrop-close (μόνο για scan modal), reuse
  single AudioContext για beep, retry-after-error στο debounce.
- Αντικαθιστά τα ανοιχτά PR #15/#16/#17.



## 🆕 Πρόσφατο (2026-06-06)
- Fix race στο sorting εργαζομένων: αν το frozen-order cache είχε
  παγώσει με κενή λίστα πριν φτάσει το Firestore snapshot, τώρα γίνεται
  πλήρης αλφαβητική + ticked-today ταξινόμηση μόλις έρθουν τα δεδομένα.
  Διορθώνει hard refresh, αλλαγή store, initial auto-select.


- Soft-delete εργαζομένων (αρχείο) με `archived: true` + `archivedAt`
  αντί για διαγραφή του document.
- Νέο per-store toggle «📦 Αρχείο» στο tab Εργαζόμενοι — λίστα
  αρχειοθετημένων με «↩️ Επαναφορά».
- Duplicate-prevention στο σκανάρισμα: αν υπάρχει ενεργός με ίδιο `code`
  → skip. Αν υπάρχει στο αρχείο → confirm για επαναφορά.
- `firestore.rules` ενημερώθηκαν: chairs με `deleteEmployees` permission
  μπορούν να κάνουν archive/restore (μόνο πεδία `archived`/`archivedAt`).
  **User action**: republish rules στο Firebase Console.

## ✅ Έτοιμα

### Βάση & Deploy
- [x] `index.html` single-page app, deployed στο GitHub Pages
- [x] Live URL: https://siklas44.github.io/ergani-qr/
- [x] Repo public, branch flow: `claude/build-ergani-app-grrhF` → `main` (ff)
- [x] CLAUDE.md + STATE.md (project docs)

### Φάση 1A — Authentication
- [x] Firebase Auth (email + password)
- [x] Login screen με signup toggle + forgot password
- [x] Bootstrap admin: `siklas44@gmail.com` → role=admin αυτόματα
- [x] **Άλλαξε:** Δεν αυτο-δημιουργεί πια pending docs. Όποιος δεν έχει user doc και δεν είναι bootstrap → sign-out + μήνυμα «Λογαριασμός δεν είναι ενεργός»

### Φάση 1B — Multi-store admin
- [x] Tabs: 🏪 Καταστήματα / 👷 Εργαζόμενοι / 👥 Χρήστες (admin only)
- [x] Stores CRUD (cascade delete εργαζομένων)
- [x] Employees CRUD ανά store
- [x] Tap κατάστημα → πάει στους εργαζομένους
- [x] **UI hide:** Όταν δεν έχει επιλεγεί κατάστημα → κρύβονται search + κουμπιά
- [x] Camera QR scanner (jsQR + native BarcodeDetector fallback)
- [x] QR display fullscreen (qrcode-generator, σωστό UTF-8)
- [x] Hidden manual add + bulk import (τα κρύψαμε — μόνο scanner ορατό)
- [x] **Local libs:** `lib/jsQR.js` + `lib/qrcode-gen.js` (no external CDN)

### Φάση 2A — User management (admin)
- [x] Tab «👥 Χρήστες» μόνο για admin
- [x] Add/edit/delete users με ρόλο + καταστήματα + δικαιώματα (checkboxes)
- [x] Secondary Firebase app για να μπορεί ο admin να δημιουργεί χρήστες χωρίς να βγαίνει
- [x] Auto-generated password + 🎲 button
- [x] **Recovery flow:** Αν admin ξανα-δημιουργήσει email που υπάρχει στο Auth → fallback σε sign-in + reset link
- [x] **Inline error display** στο user modal (όχι μόνο toast — δεν χάνεται)

### Φάση 2B — Manager/Cashier views
- [x] Non-admin: μόνο tab Εργαζόμενοι
- [x] Filter στα assigned καταστήματα
- [x] Auto-select αν 1 κατάστημα
- [x] Permission gating: εμφάνιση/απόκρυψη κουμπιών (📷, ✏️, 🗑️, 📱) με βάση δικαιώματα

### Φάση 3 — Employee features + tracking
- [x] Detail view (tap κάρτα): avatar, όνομα, ωράριο, κωδικός
- [x] **Δομημένο εβδομαδιαίο πρόγραμμα** (Δευ-Κυρ + ώρες + Ρεπό checkbox)
- [x] QR display μόνο μέσω 📱 button (ξεχωριστό από detail)
- [x] Backwards-compat για παλιά string schedule
- [x] **7 weekly tick boxes** ανά εργαζόμενο (κάτω από κάθε γραμμή)
- [x] Tri-state ticks: empty → ✓ μπλε → ✗ κόκκινο → empty
- [x] Auto-reset κάθε Δευτέρα (ISO week-id check)
- [x] Permission `tickDays` για cashiers (Firestore rule allows weekTicks-only update)
- [x] **Ωράρια εμφανείς μέσα στα κουτάκια** (10-18 / ΡΕΠ) — ώρες παραμένουν ορατές με tick
- [x] Νέο tab «📋 Όλοι» admin: όλοι οι εργαζόμενοι όλων των καταστημάτων με headers ανά store
- [x] **Εισαγωγή ωραρίων από Εργάνη** (paste από Excel) — desktop only, hidden on mobile
- [x] Parser για Ergani format `ΔΕ X, ΤΡ Y, ...` με `ΑΝΑΠ`/`ΜΗ-ΕΡΓ` mapping
- [x] Match by name (case-insensitive, two word orders), preview πριν εφαρμογή
- [x] Skip παλιών εργαζομένων που δεν είναι στη βάση
- [x] Edit + Delete actions μετακινήθηκαν μέσα στο detail card
- [x] Auto-select store on first load αν υπάρχει 1 μόνο
- [x] Hide search/buttons όταν δεν έχει επιλεγεί κατάστημα

### Logo & PWA
- [x] 3 SVG λογότυπα designed (icons/logo-1-monogram.svg κλπ)
- [x] Επιλέχθηκε **#1: ΕQ Monogram** (μπλε→μωβ gradient)
- [x] manifest.json για PWA install
- [x] PNG sizes: 192/512/180 (apple-touch) + 32 favicon — via rsvg-convert
- [x] Add-to-Home-Screen δουλεύει σε iPhone Safari + Android Chrome

### Firestore Security Rules
- [x] `firestore.rules` deployed (admin/manager/cashier path)
- [x] Helpers: hasStore, hasPermission, isAdmin, isBootstrapAdmin
- [x] User must republish στο Firebase Console όποτε αλλάζουν

## 🧹 Αφαιρέθηκαν (2026-05-07)
- ❌ **Push notifications / FCM / Cloud Functions** — αποτελέσματα FCM `sent=1` αλλά τα notifications δεν έφταναν στον χρήστη (browser/OS layer).
  Αφαιρέθηκαν: `functions/`, `firebase.json`, `.firebaserc`, `firebase-messaging-sw.js`,
  `.github/workflows/deploy-functions.yml`, καμπανάκι, FCM client setup, per-store
  recipients UI, σχετικοί Firestore rules.
- Αν χρειαστεί ποτέ ξανά: ο user μπορεί να καθαρίσει manually:
  - Firebase Console → Functions → delete `scheduleReminders`
  - Cloud Scheduler → delete `firebase-schedule-...`
  - GitHub → Secrets → delete `FIREBASE_SERVICE_ACCOUNT`
  - Firebase plan → downgrade σε Spark (αν θέλει)

## 📋 Επόμενα candidates
- [ ] Bookmarklet «1-click extract» από Εργάνη σελίδα
- [ ] Direct Ergani API integration (μεγάλο project, χρειάζεται backend)
- [ ] Templates ωραρίων (πρωί/απόγευμα/πλήρες)
- [ ] Μαζική εφαρμογή ωραρίου (σε πολλούς ταυτόχρονα)
- [ ] 🟢/⚪ IN/OUT clock-in tracking με Firestore clockEvents
- [ ] 💾 Export QR ως PNG για εκτύπωση
- [ ] 🌐 PWA / offline service worker
- [ ] 📊 Στατιστικά εβδομάδας (πόσοι σκαναρίστηκαν, παρουσίες)
- [ ] Επανα-ενεργοποίηση μαζικής εισαγωγής CSV (αν χρειαστεί)

## 🔑 Decisions Log
- **Auth**: Email + Password (όχι Google login)
- **Bootstrap admin**: hardcoded `siklas44@gmail.com`
- **Permissions**: configurable από admin (όχι hardcoded ανά ρόλο)
- **Multi-store**: stores top-level collection, employees subcollection
- **No pending state**: όποιος δεν έχει user doc και δεν είναι bootstrap → sign-out
- **Schedule**: δομημένο object `{ mon: {from,to|off}, ... }` ανά εργαζόμενο
- **QR libraries**: vendored locally (lib/) — user network δεν έφτανε σε jsdelivr/unpkg
- **QR generator**: qrcode-generator (Kazuhiko Arase) λόγω UTF-8 bug στο qrcodejs
- **Old `employees` flat collection**: orphan junk — αγνοείται
- **Tick boxes**: tri-state + ώρες ορατές, auto-reset Δευ via ISO weekId
- **Schedule import**: paste από Εργάνη Excel (tab-separated), match by name, desktop only
- **Logo**: SVG bundled + PNG via rsvg-convert για apple-touch-icon
- **Mobile**: schedule import κρυμμένο, χειροκίνητη επεξεργασία στην καρτέλα εργαζομένου

## ⚠️ User-side actions
- [x] Firebase Console → Authentication → Email/Password → Enable
- [x] Firebase Console → Firestore → Rules → Publish (νεότερη έκδοση)
- [x] GitHub Pages enabled στο main / root

## 🛠 Σημειώσεις για επόμενο session
Αν χαθεί το context, διάβασε:
1. `CLAUDE.md` για οδηγίες project
2. Αυτό το αρχείο για τρέχουσα κατάσταση
3. `index.html` για τον κώδικα (~2700 γραμμές)
4. `firestore.rules` για security rules
5. `lib/` για bundled libraries
6. Συνέχισε από τα «Επόμενα candidates»
