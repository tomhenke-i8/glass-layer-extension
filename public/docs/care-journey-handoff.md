# 🏥 Cancer Journey Companion — Complete Build Handoff

## What It Is
A multi-person health tracking app at `/wellness` (also accessible at `/journey-companion`) — designed for patients and caregivers managing cancer/chronic illness. Follows the "experience-first" pattern: guests can explore without login, data persists on sign-in.

---

## Database Tables (11 tables, all `wellness_` prefixed)

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `wellness_people` | Multi-person support (track multiple patients per account) | `id`, `user_id`, `name`, `created_at` |
| `wellness_journal_entries` | Daily mood/symptom logging with body map, modifiers | `id`, `person_id`, `user_id`, `mood` (emoji), `body` (text), `modifiers` (text[]), `body_parts` (text[]), `created_at` |
| `wellness_medications` | Med list with dosing intervals | `id`, `person_id`, `user_id`, `name`, `hours_between_doses` (float) |
| `wellness_dose_logs` | Timestamped dose tracking with countdown timers | `id`, `medication_id`, `person_id`, `user_id`, `taken_at`, `logged_by` (name string) |
| `wellness_appointments` | Upcoming medical appointments | `id`, `person_id`, `user_id`, `title`, `appointment_type`, `scheduled_at`, `location`, `notes` |
| `wellness_doctor_items` | Doctor visit prep (questions/topics to bring up) | `id`, `person_id`, `user_id`, `item_type` (question/note/recording), `content`, `is_answered`, `answer_notes`, `recording_url`, `recording_duration_seconds`, `sort_order` |
| `wellness_family_updates` | Shareable status updates for family/friends | `id`, `person_id`, `user_id`, `title`, `body`, `visibility` (family/public), `share_token` |
| `wellness_family_comments` | Comments on family updates | `id`, `update_id`, `author_name`, `body`, `created_at` |
| `wellness_support_calendar` | Coordinating help (meals, rides, visits) | `id`, `person_id`, `user_id`, `scheduled_date`, `supporter_name`, `description`, `notes`, `status` (pending/approved/declined) |
| `wellness_labs_uploads` | Lab result file uploads | `id`, `person_id`, `user_id`, `file_name`, `file_url`, `file_type`, `lab_date` |
| `wellness_contacts` | Care team contact directory | `id`, `person_id`, `user_id`, `name`, `role`, `phone`, `email` |

### Storage Buckets
- **`wellness-labs`** — Lab result file uploads (PDFs, images, docs). Max 20MB per file.
- **`wellness-recordings`** — Doctor visit audio recordings (WebM format).

### Appointment Types (enum-like)
`Chemo`, `Blood Draw`, `Scan`, `Refill`, `Follow-Up`, `Surgery`, `Radiation`, `Therapy`, `General`

### Realtime
The Meds tab subscribes to realtime changes on `wellness_dose_logs` and `wellness_medications` tables so multiple caregivers see dose updates instantly.

---

## UI Components (9 files in `src/components/wellness/`)

### 1. JourneyHome (`JourneyHome.tsx`)
Dashboard with summary cards:
- **Today's mood** — shows latest journal entry for today, or "tap to check in"
- **Medications count** — "Tracking N medications. Tap to see timers."
- **Upcoming appointments** — next 3 appointments with type, date, time
- Each card is clickable → navigates to the relevant tab

### 2. JourneyCompanionChat (`JourneyCompanionChat.tsx`)
AI chat with two modes:
- **Companion** (default) — warm emotional support, pattern recognition from logs
- **Translator** — paste medical terms or lab values for plain-English explanations
- Injects health context: recent 5 journal entries + current medications
- Uses the `chat` edge function
- Every AI response appended with medical disclaimer
- Toggle button switches modes

### 3. JourneyAppointments (`JourneyAppointments.tsx`)
- Add appointments with title, type (dropdown), datetime, location, notes
- Split view: **Upcoming** and **Past** (past shows last 5, dimmed)
- **Calendar export**: generates `.ics` file for each appointment (download)
- Delete functionality

### 4. JourneyDoctorVisit (`JourneyDoctorVisit.tsx`)
Three-tab interface:
- **Questions** — Pre-visit checklist. Add questions, check off as answered, add doctor's response notes inline
- **Visit Notes** — Free-text notes taken during/after visits
- **Record** — Audio recording with microphone permission, timer display, saves to `wellness-recordings` bucket
- Past recordings are playable inline with `<audio>` controls

### 5. JourneyFamilyUpdates (`JourneyFamilyUpdates.tsx`)
CaringBridge-style status posts:
- Compose with title, body, visibility (Family Only / Public)
- Each update has a `share_token` → shareable link at `/journey-companion/share/{token}`
- Comments: anyone can comment with name + message
- Copy share link button

### 6. JourneySupportCalendar (`JourneySupportCalendar.tsx`)
Meal train / ride coordination:
- Calendar view with highlighted dates that have support scheduled
- Sign up form: name, description (what you're bringing/doing), notes, date
- Status workflow: pending → approved/declined (approve/decline buttons)

### 7. JourneyLabsRecords (`JourneyLabsRecords.tsx`)
- File upload to `wellness-labs` bucket (PDF, JPG, PNG, HEIC, DOC, DOCX)
- Max 20MB per file
- File list with view (opens in new tab) and delete
- **Care Team Contacts** collapsible: add/remove contacts with name, role, phone, email

### 8. JourneyDisclaimer (`JourneyDisclaimer.tsx`)
Two variants:
- `compact` — one-line disclaimer ("Personal documentation tool only...")
- Full — bordered warning box with detailed medical disclaimer

### 9. WellnessBodyMap (`WellnessBodyMap.tsx`)
Interactive SVG body diagram:
- 20 tap-to-select regions (head, neck, shoulders, chest, stomach, arms, hands, hips, thighs, knees, shins, feet, lower back)
- Selected regions highlight in red/destructive
- Labels appear beside the body when regions are selected
- CSS position-based hit areas over an SVG outline

---

## Main Page (`src/pages/WellnessPage.tsx`, ~986 lines)

### Tab Navigation (9 tabs)
| Tab | Component | Auth Required |
|-----|-----------|---------------|
| Home | `JourneyHome` | Yes |
| Log | `JournalTab` (inline) | Guest can view, login to save |
| Meds | `MedsTab` (inline) | Yes |
| Doctor | `JourneyDoctorVisit` | Yes |
| Appts | `JourneyAppointments` | Yes |
| Updates | `JourneyFamilyUpdates` | Yes |
| Support | `JourneySupportCalendar` | Yes |
| Records | `JourneyLabsRecords` | Yes |
| Chat | `JourneyCompanionChat` | Yes |

### Inline Components (defined in WellnessPage.tsx)

**PersonPicker** — Shown when authenticated but no person selected. Lists existing people, "Add person" button.

**MedicationCard** — Per-medication card with:
- Live countdown timer (updates every second) showing `Xh Ym Zs remaining`
- Next dose time display
- Green "I took this" button (when safe to take)
- Yellow "Take early" button (when timer still running)
- "I took it earlier..." — datetime picker for past doses
- Delete medication
- Visual indicator: green left border = safe to take, yellow = waiting

**AddMedicationForm** — Name, hours between doses, optional "last dose taken" datetime

**DoseHistoryPanel** — Last 20 doses across all medications with med name, time, and who logged it

**GuestJournalTab** — Full journal UI (mood picker, modifiers, body map, notes) that works without login. Save button triggers "sign in to save" prompt.

**JournalTab** (authenticated) — Same UI as guest but saves to database. Shows **Past Entries** list with expandable cards showing mood, modifiers, body parts, notes, date.

**MedsTab** — Lists MedicationCards + AddMedicationForm + DoseHistoryPanel. Subscribes to realtime updates.

**BottomNav** — Fixed bottom navigation bar, scrollable on small screens.

### Guest Experience
- Guests see: GuestBanner (dismissible privacy message) + GuestJournalTab + limited bottom nav (Log, Meds, Chat — all trigger sign-in prompt)
- Full experience requires authentication

### Person Selection
- Persisted in `localStorage` (`wellness-person-id`, `wellness-person-name`)
- "Switch person" button in header → returns to PersonPicker

---

## Mood & Modifier System

**Moods** (5 levels):
| Emoji | Label |
|-------|-------|
| 😊 | Great |
| 🙂 | Good |
| 😐 | Okay |
| 😔 | Low |
| 😢 | Rough |

**Modifiers** (optional extras):
| Emoji | Label |
|-------|-------|
| 🤮 | Nausea |
| 😵‍💫 | Dizzy |
| 🥱 | Fatigue |
| 🤕 | Headache |

---

## Tracking & History Features (What You Asked About)

### Journal History
- All past entries displayed in reverse chronological order
- Each entry shows: mood emoji + label, modifiers (inline emojis), body parts with pain, date/time
- Expandable: tap to reveal full text notes
- Date picker allows backdating entries

### Dose History Dashboard
- Last 20 doses in a "Recent Doses" panel
- Each log shows: medication name (via join on `wellness_medications`), timestamp, who logged it
- Live countdown timers on each medication card (1-second interval)
- Real-time updates via Supabase realtime subscription

### Appointment History
- Split into Upcoming and Past sections
- Past appointments shown (last 5, dimmed at 60% opacity)
- Calendar export (.ics) for each appointment

### Doctor Visit History
- Questions tab: answered/unanswered count, checkbox toggle, inline answer notes
- Visit Notes tab: timestamped notes with relative time ("2 hours ago")
- Recordings tab: past recordings with inline audio playback

### Family Updates History
- All updates shown in reverse chronological order with comment counts
- Expandable comment threads
- Share links for each update

### Support Calendar History
- Calendar view highlights dates with scheduled support
- Day view shows all support entries with status badges (pending/approved/declined)

### Lab Records History
- Chronological file list with file name, date, view/delete buttons

---

## If Building as a Freestanding Project

### What You Need
1. Copy all 9 wellness components + WellnessPage.tsx
2. Re-create the 11 `wellness_*` database tables
3. Create 2 storage buckets: `wellness-labs`, `wellness-recordings`
4. Deploy a `chat` edge function (or connect back to Glass AI's)
5. Set up auth (can use Glass AI SSO or standalone)
6. Enable realtime on `wellness_dose_logs` and `wellness_medications`

### SQL to create tables (approximate — adapt types to your setup):
```sql
-- wellness_people
CREATE TABLE wellness_people (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- wellness_journal_entries
CREATE TABLE wellness_journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid REFERENCES wellness_people(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  mood text NOT NULL,
  body text,
  modifiers text[] DEFAULT '{}',
  body_parts text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- wellness_medications
CREATE TABLE wellness_medications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid REFERENCES wellness_people(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  name text NOT NULL,
  hours_between_doses float NOT NULL DEFAULT 6,
  created_at timestamptz DEFAULT now()
);

-- wellness_dose_logs
CREATE TABLE wellness_dose_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medication_id uuid REFERENCES wellness_medications(id) ON DELETE CASCADE,
  person_id uuid NOT NULL,
  user_id uuid NOT NULL,
  taken_at timestamptz DEFAULT now(),
  logged_by text,
  created_at timestamptz DEFAULT now()
);

-- wellness_appointments
CREATE TABLE wellness_appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL,
  appointment_type text DEFAULT 'General',
  scheduled_at timestamptz NOT NULL,
  location text,
  notes text,
  created_at timestamptz DEFAULT now()
);

-- wellness_doctor_items
CREATE TABLE wellness_doctor_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL,
  user_id uuid NOT NULL,
  item_type text NOT NULL, -- 'question', 'note', 'recording'
  content text NOT NULL,
  is_answered boolean DEFAULT false,
  answer_notes text,
  recording_url text,
  recording_duration_seconds integer,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- wellness_family_updates
CREATE TABLE wellness_family_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL,
  user_id uuid NOT NULL,
  title text,
  body text NOT NULL,
  visibility text DEFAULT 'family', -- 'family' or 'public'
  share_token text DEFAULT gen_random_uuid()::text,
  created_at timestamptz DEFAULT now()
);

-- wellness_family_comments
CREATE TABLE wellness_family_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  update_id uuid REFERENCES wellness_family_updates(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  body text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- wellness_support_calendar
CREATE TABLE wellness_support_calendar (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL,
  user_id uuid NOT NULL,
  scheduled_date date NOT NULL,
  supporter_name text NOT NULL,
  description text NOT NULL,
  notes text,
  status text DEFAULT 'pending', -- 'pending', 'approved', 'declined'
  created_at timestamptz DEFAULT now()
);

-- wellness_labs_uploads
CREATE TABLE wellness_labs_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL,
  user_id uuid NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  lab_date date,
  created_at timestamptz DEFAULT now()
);

-- wellness_contacts
CREATE TABLE wellness_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL,
  user_id uuid NOT NULL,
  name text NOT NULL,
  role text,
  phone text,
  email text,
  created_at timestamptz DEFAULT now()
);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE wellness_dose_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE wellness_medications;
```

### RLS Policies (basic pattern for all tables)
```sql
ALTER TABLE wellness_people ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own people" ON wellness_people
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
-- Repeat pattern for all wellness_* tables
```

### Integration Back to Glass AI
Use the satellite tool contract:
- Receive context via URL params (`?user_id=`, `?person_id=`)
- Return data via `postMessage` (`type: 'glass-tool-result'`)
- Glass AI handles auth handoff and longitudinal data

---

## Design Decisions
- Tabs (not pages) for mobile-first navigation
- Warm, compassionate tone throughout — not clinical
- Every AI interaction includes medical disclaimer
- Body map is SVG-based, tap-to-select regions
- Family updates designed like CaringBridge (shareable, commentable)
- Support calendar is a coordination tool (meals, rides, visits — others can claim slots)
- Medication timers use 1-second intervals for real-time countdown
- Guest mode lets people try journaling before committing to sign up
- Person picker persisted in localStorage for quick return visits

---

## Dependencies Used
- `@tanstack/react-query` — data fetching and caching
- `@supabase/supabase-js` — database, storage, realtime, edge functions
- `date-fns` — date formatting
- `react-markdown` — rendering AI chat responses
- `sonner` — toast notifications
- `lucide-react` — icons
- `react-day-picker` — calendar component (via shadcn)
- Standard shadcn/ui components: Card, Button, Input, Textarea, Badge, Tabs, Calendar, Popover, Select, ScrollArea, Collapsible, Label
