# 🏥 Cancer Journey Companion — Build Handoff

## What It Is
A multi-person health tracking app at `/wellness` — designed for patients and caregivers managing cancer/chronic illness. Follows the "experience-first" pattern: guests can explore without login, data persists on sign-in.

## Database Tables (11 tables, all `wellness_` prefixed)

| Table | Purpose |
|-------|---------|
| `wellness_people` | Multi-person support (track multiple patients per account) |
| `wellness_journal_entries` | Daily mood/symptom logging with body map, modifiers |
| `wellness_medications` | Med list with dosing intervals |
| `wellness_dose_logs` | Timestamped dose tracking with countdown timers |
| `wellness_appointments` | Upcoming medical appointments |
| `wellness_doctor_items` | Doctor visit prep (questions/topics to bring up) |
| `wellness_family_updates` | Shareable status updates for family/friends |
| `wellness_family_comments` | Comments on family updates |
| `wellness_support_calendar` | Coordinating help (meals, rides, visits) |
| `wellness_labs_uploads` | Lab result file uploads |
| `wellness_contacts` | Care team contact directory |

## UI Components (9 files in `src/components/wellness/`)

- **JourneyHome** — Dashboard with today's mood, med count, upcoming appointments
- **JourneyCompanionChat** — AI chat with two modes: "Companion" (emotional support) and "Translator" (medical jargon → plain English)
- **JourneyAppointments** — Appointment scheduling and tracking
- **JourneyDoctorVisit** — Pre-visit question prep list
- **JourneyFamilyUpdates** — CaringBridge-style status posts with comments
- **JourneySupportCalendar** — Meal train / ride coordination
- **JourneyLabsRecords** — Lab result uploads and viewing
- **JourneyDisclaimer** — Medical disclaimer component
- **WellnessBodyMap** — Interactive body diagram for pain/symptom location

## Main Page
- **`src/pages/WellnessPage.tsx`** (~986 lines) — Orchestrator with tab navigation (Home, Log, Meds, Doctor, Appts, Updates, Support, Records, Chat), person picker, medication cards with live countdown timers, guest mode with local-only journaling

## Key Architecture Patterns

- **Person Picker**: Users select which patient they're tracking before entering
- **Guest Mode**: Full journal UI works without login (local state), shows "Sign in to save" prompt
- **Medication Timers**: Live countdown to next safe dose with "take early" override
- **AI Chat**: Uses the `chat` edge function with health context injection (recent moods, meds, appointments)
- **Medical Disclaimers**: Every AI response and key screens include "not medical advice" warnings

## If Building as a Freestanding Satellite Project

### What You Need
1. Copy all 9 wellness components + WellnessPage.tsx
2. Re-create the 11 `wellness_*` database tables (migrations available in the main project)
3. Deploy a `chat` edge function (or connect back to Glass AI's via the tool contract)
4. Set up auth (can use Glass AI SSO or standalone)

### Integration Back to Glass AI
Use the satellite tool contract:
- Receive context via URL params (`?user_id=`, `?person_id=`)
- Return data via `postMessage` (`type: 'glass-tool-result'`)
- Glass AI handles auth handoff and longitudinal data

## Design Decisions
- Tabs (not pages) for mobile-first navigation
- Warm, compassionate tone throughout — not clinical
- Every AI interaction includes medical disclaimer
- Body map is SVG-based, tap-to-select regions
- Family updates designed like CaringBridge (shareable, commentable)
- Support calendar is a coordination tool (meals, rides, visits — others can claim slots)
