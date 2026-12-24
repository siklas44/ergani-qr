// Every minute: send the ⏰ alarms whose time has come. All logic is in alarms.js.
const { onSchedule } = require("firebase-functions/v2/scheduler");
const { defineSecret } = require("firebase-functions/params");
const { logger } = require("firebase-functions");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { createECDH } = require("crypto");
const webpush = require("web-push");
const { runTick, publishPublicKey } = require("./alarms");

initializeApp();

// Created once by deploy.sh; lives only in Google Secret Manager.
const vapidPrivateKey = defineSecret("VAPID_PRIVATE_KEY");
const APP_URL = "https://qr-aiq.gr/";

function vapidDetails() {
  const privateKey = vapidPrivateKey.value().trim();
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(Buffer.from(privateKey, "base64url"));
  return { subject: APP_URL, privateKey, publicKey: ecdh.getPublicKey("base64url") };
}

let keyPublished = false;

exports.sendDueAlarms = onSchedule(
  {
    schedule: "every 1 minutes",
    timeZone: "Europe/Athens",
    region: "europe-west1",
    secrets: [vapidPrivateKey],
    memory: "256MiB",
    maxInstances: 1,
    timeoutSeconds: 50,
  },
  async () => {
    const db = getFirestore();
    const vapid = vapidDetails();
    if (!keyPublished) {
      await publishPublicKey(db, vapid.publicKey);
      keyPublished = true;
    }
    const send = (subscription, payload) =>
      webpush.sendNotification(subscription, payload, {
        vapidDetails: vapid, TTL: 3600, urgency: "high", timeout: 10000,
      });
    const result = await runTick({ db, send, appUrl: APP_URL });
    if (result.due) logger.info("alarms", result);
  }
);
