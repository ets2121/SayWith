import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase, ref, set } from 'firebase/database';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// Helper to load .env variables
function loadEnv() {
  const envFiles = ['.env', '.env.local', '.env.production'];
  const env = {};
  for (const ef of envFiles) {
    const p = path.join(projectRoot, ef);
    if (fs.existsSync(p)) {
      const content = fs.readFileSync(p, 'utf-8');
      for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
          const idx = trimmed.indexOf('=');
          const k = trimmed.substring(0, idx).trim();
          const v = trimmed.substring(idx + 1).trim();
          if (!env[k]) env[k] = v;
        }
      }
    }
  }
  return env;
}

const env = loadEnv();

const firebaseConfig = {
  apiKey: env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

if (!firebaseConfig.databaseURL) {
  console.error('Error: NEXT_PUBLIC_FIREBASE_DATABASE_URL is missing in environment files.');
  process.exit(1);
}

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getDatabase(app);

async function syncTemplateDefaults() {
  const jsonPath = path.join(projectRoot, 'src/data/templateDefaults.json');
  if (!fs.existsSync(jsonPath)) {
    console.error(`Error: templateDefaults.json not found at ${jsonPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(jsonPath, 'utf8');
  const templateDefaults = JSON.parse(raw);
  const templateCount = Object.keys(templateDefaults).length;

  console.log(`\n======================================================`);
  console.log(`Syncing ${templateCount} template properties to Firebase RTDB...`);
  console.log(`Database URL: ${firebaseConfig.databaseURL}`);
  console.log(`Database Node: template_defaults`);
  console.log(`======================================================\n`);

  const syncTime = Date.now();
  const enrichedDefaults = {};

  for (const [key, value] of Object.entries(templateDefaults)) {
    enrichedDefaults[key] = {
      ...value,
      updatedAt: syncTime,
    };
    console.log(`  -> Prepared: ${value.name} (${key})`);
    console.log(`     Title:    ${value.titleFont} (${value.titleSize}, weight ${value.titleWeight})`);
    console.log(`     Subtitle: ${value.subtitleFont} (${value.subtitleSize}, weight ${value.subtitleWeight})`);
  }

  // 1. Write to template_defaults
  const targetRef = ref(db, 'template_defaults');
  await set(targetRef, enrichedDefaults);

  // 2. Write metadata
  const metaRef = ref(db, 'template_defaults_meta');
  await set(metaRef, {
    lastSyncedAt: syncTime,
    lastSyncedIso: new Date(syncTime).toISOString(),
    templateCount,
    source: 'SayWith scripts/sync-template-defaults.mjs',
  });

  console.log(`\n Successfully synced ${templateCount} templates to 'template_defaults' node in Firebase!`);
  console.log(` Metadata recorded at 'template_defaults_meta'.`);
  console.log(`======================================================\n`);
  process.exit(0);
}

syncTemplateDefaults().catch((err) => {
  console.error('Failed to sync template defaults:', err);
  process.exit(1);
});

