#!/usr/bin/env bash
# Run in Google Cloud Shell, signed in as the owner of the Firebase project.
# Safe to run again: it creates the secret key only the first time.
set -euo pipefail
cd "$(dirname "$0")/.."
PROJECT=ergani44

if [ "$(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)' || true)" = "False" ]; then
  echo "❌ Το Firebase δεν έχει ακόμα κάρτα (πακέτο Blaze). Βάλε την κάρτα και ξανατρέξε την ίδια εντολή."
  exit 1
fi

gcloud services enable secretmanager.googleapis.com --project "$PROJECT"
if ! gcloud secrets describe VAPID_PRIVATE_KEY --project "$PROJECT" >/dev/null 2>&1; then
  gcloud secrets create VAPID_PRIVATE_KEY --project "$PROJECT" --replication-policy=automatic
fi
# The key never appears on screen. Changing it later would cut off every phone.
if [ -z "$(gcloud secrets versions list VAPID_PRIVATE_KEY --project "$PROJECT" --filter='state=ENABLED' --format='value(name)' --limit=1)" ]; then
  node -e 'const e=require("crypto").createECDH("prime256v1");e.generateKeys();const k=e.getPrivateKey();process.stdout.write(Buffer.concat([Buffer.alloc(32-k.length),k]).toString("base64url"))' \
    | gcloud secrets versions add VAPID_PRIVATE_KEY --project "$PROJECT" --data-file=-
fi

npm ci --prefix functions
firebase deploy --only firestore --project "$PROJECT" --non-interactive
# --force: also removes the unused May 2026 function (scheduleReminders) and sets image clean-up.
firebase deploy --only functions --project "$PROJECT" --non-interactive --force
echo "✅ Έτοιμο. Σε 1-2 λεπτά ξεκινά η αποστολή ειδοποιήσεων."
