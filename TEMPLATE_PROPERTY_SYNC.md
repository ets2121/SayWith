# Centralized Template Typography & Property Sync

This document explains the architecture, database schema, synchronization workflow, and integration for SayWith template properties between the main **SayWith** player application and the **Saywith-managev2** management dashboard.

---

## 1. Architectural Overview

Each template in SayWith possesses distinct visual styling, including dedicated CSS typography classes, Google Fonts, and sizing rules for both:
1. **Title / Content Name** (`{name}`)
2. **Subtitles** (`{line}` or `{currentSubtitle}`)

To ensure that `Saywith-managev2` renders accurate default fonts and font sizes (especially in the Create and Edit tabs' typography customizer and live preview), a centralized database node (`template_defaults`) stores the single source of truth in Firebase Realtime Database.

```
                           +-------------------------------+
                           |      Main SayWith App         |
                           |  - 50 Template Components     |
                           |  - src/data/templateDefaults  |
                           +---------------+---------------+
                                           |
                                [npm run sync:templates]
                                           |
                                           v
                        +-------------------------------------+
                        |     Firebase Realtime Database      |
                        |      Node: `template_defaults`      |
                        |    Metadata: `template_defaults_meta`|
                        +------------------+------------------+
                                           |
                              (Realtime Listener / Fetch)
                                           |
                                           v
                        +-------------------------------------+
                        |         Saywith-managev2            |
                        |  - Create Tab Customizer & Preview  |
                        |  - Edit Tab Customizer & Preview    |
                        |  - Local Fallback Cache             |
                        +-------------------------------------+
```

---

## 2. Database Schema

### Target Node: `template_defaults`
Under the root of Firebase Realtime Database, `template_defaults` stores a key-value map keyed by template identifier (e.g., `template1` ... `template50`).

```json
{
  "template_defaults": {
    "template1": {
      "id": "template1",
      "name": "Template 1",
      "titleFont": "Poppins",
      "titleSize": "18px",
      "titleWeight": "600",
      "subtitleFont": "Playfair Display",
      "subtitleSize": "20px",
      "subtitleWeight": "200",
      "description": "Headline style with serif subtitles and dark backdrop",
      "updatedAt": 1733012604000
    },
    "template14": {
      "id": "template14",
      "name": "Template 14",
      "titleFont": "Playfair Display",
      "titleSize": "30px",
      "titleWeight": "400",
      "subtitleFont": "Caveat",
      "subtitleSize": "24px",
      "subtitleWeight": "400",
      "description": "Handwritten subtitle with editorial serif title",
      "updatedAt": 1733012604000
    }
  },
  "template_defaults_meta": {
    "lastSyncedAt": 1733012604000,
    "lastSyncedIso": "2026-11-30T16:23:24.000Z",
    "templateCount": 50,
    "source": "SayWith scripts/sync-template-defaults.mjs"
  }
}
```

### Field Definitions

| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique template identifier (e.g., `"template1"`) |
| `name` | `string` | Human-readable template display name |
| `titleFont` | `string` | Default font family for the title / content name |
| `titleSize` | `string` | Default font size in pixels (e.g., `"18px"`, `"24px"`) |
| `titleWeight` | `string` | Font weight (e.g., `"400"`, `"600"`, `"700"`) |
| `subtitleFont` | `string` | Default font family for the active subtitle lines |
| `subtitleSize` | `string` | Default subtitle font size in pixels (e.g., `"18px"`, `"20px"`) |
| `subtitleWeight`| `string` | Subtitle font weight (e.g., `"200"`, `"400"`) |
| `description` | `string` | Brief aesthetic description of the template |
| `updatedAt` | `number` | Unix timestamp (milliseconds) of the last sync |

---

## 3. How to Run Property Sync

Whenever a new template is added to `SayWith`, or when a template's default CSS/classes are modified, sync the changes to Firebase with a single command:

```bash
# In the SayWith project root:
npm run sync:templates
```

### What This Script Does:
1. Loads environment variables from `.env` or `.env.local` (`NEXT_PUBLIC_FIREBASE_*`).
2. Reads the verified template configurations from `src/data/templateDefaults.json`.
3. Pushes the complete dictionary to `template_defaults` in Firebase Realtime Database.
4. Updates `template_defaults_meta` with the sync timestamp.

---

## 4. How `Saywith-managev2` Consumes Centralized Defaults

1. **Local Instant Fallback**:
   `Saywith-managev2` includes a bundled copy of `templateDefaults.json`. When the app boots or opens a modal, it immediately has access to all 50 template defaults with zero loading lag.
2. **Live Firebase Realtime Sync**:
   `Saywith-managev2` listens to the `template_defaults` database reference via Firebase Realtime Database. If any template property is updated or synced from SayWith, the manager updates its internal state in real time.
3. **Accurate Defaults in the Customizer**:
   - In both the **Create Tab** and **Edit Tab**, clicking **"Customize Fonts & Size"** inspects the currently selected template.
   - If no custom overrides exist for that record, the dialog inputs and live preview immediately reflect that template's exact default fonts and sizes.
   - If custom overrides were saved, the dialog displays the custom settings with a "Customized" badge, and clicking **"Reset to Template Defaults"** snaps everything back to that template's specific defaults.
4. **Playback Fallback in `SayWith`**:
   - For all legacy records (records created before this update without `fontConfig`), `SayWith`'s `TemplateTypographyWrapper` leaves native template styling 100% untouched.
   - For records with custom font choices, `TemplateTypographyWrapper` loads Google Fonts dynamically and applies scoped CSS to the title and subtitle elements.

