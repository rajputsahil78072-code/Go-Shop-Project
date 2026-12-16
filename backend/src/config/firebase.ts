import admin from "firebase-admin";

const firebaseAdmin = admin.apps.length
    ? admin.app()
    : admin.initializeApp({
        storageBucket: process.env.FIREBASE_BUCKET_URL
    });

export const firebaseAdminApp = firebaseAdmin;
export const auth = firebaseAdmin.auth();
export const storage = firebaseAdmin.storage();
