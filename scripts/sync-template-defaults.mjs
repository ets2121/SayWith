import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { cert, getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';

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

const env = { ...loadEnv(), ...process.env };
const databaseURL = env.FIREBASE_DATABASE_URL || env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;

if (!databaseURL) {
  console.error('Error: NEXT_PUBLIC_FIREBASE_DATABASE_URL (or FIREBASE_DATABASE_URL) is missing in environment files.');
  process.exit(1);
}

function resolveServiceAccount() {
  const rawJson = env.FIREBASE_SERVICE_ACCOUNT_KEY || env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && rawJson.trim()) {
    const trimmed = rawJson.trim().replace(/^["']|["']$/g, '');
    const parsed = JSON.parse(trimmed.startsWith('{') ? trimmed : Buffer.from(trimmed, 'base64').toString('utf8'));
    return {
      projectId: parsed.project_id || parsed.projectId,
      clientEmail: parsed.client_email || parsed.clientEmail,
      privateKey: String(parsed.private_key || parsed.privateKey).replace(/\\n/g, '\n'),
    };
  }
  const projectId = env.FIREBASE_PROJECT_ID || env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = env.FIREBASE_CLIENT_EMAIL;
  const privateKey = env.FIREBASE_PRIVATE_KEY;
  if (projectId && clientEmail && privateKey) {
    return {
      projectId: projectId.trim(),
      clientEmail: clientEmail.trim(),
      privateKey: privateKey.replace(/^["']|["']$/g, '').replace(/\\n/g, '\n'),
    };
  }
  if (env.GOOGLE_APPLICATION_CREDENTIALS && fs.existsSync(env.GOOGLE_APPLICATION_CREDENTIALS)) {
    const parsed = JSON.parse(fs.readFileSync(env.GOOGLE_APPLICATION_CREDENTIALS, 'utf8'));
    return {
      projectId: parsed.project_id,
      clientEmail: parsed.client_email,
      privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
    };
  }
  return null;
}

const serviceAccount = resolveServiceAccount();
if (!serviceAccount) {
  console.error('Error: Firebase service account credentials missing in .env (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY or FIREBASE_SERVICE_ACCOUNT_KEY).');
  process.exit(1);
}

const app = !getApps().length
  ? initializeApp({
      credential: cert(serviceAccount),
      databaseURL,
    })
  : getApp();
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
  const targetRef = db.ref('template_defaults');
  await targetRef.set(enrichedDefaults);

  // 2. Write metadata
  const metaRef = db.ref('template_defaults_meta');
  await metaRef.set({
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

