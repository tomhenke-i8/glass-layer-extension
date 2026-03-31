# Care Journey — Complete Feature Checklist

Use this as a prompt for the separate project: **"Check which of these features are built and working, then build the rest."**

---

## 1. Multi-Person Tracking
- Users can track multiple people (e.g., a parent and a spouse) under one account
- Person picker at the top lets you switch between people
- Add new person with a name
- All data (meds, journal, labs, etc.) is scoped to the selected person

## 2. Home Dashboard Tab
- Shows a quick summary for the selected person
- Recent journal entries with mood emoji
- Current medications count
- Upcoming appointments count
- Quick-nav cards to jump to any section

## 3. Journal / Daily Log Tab
- **Mood selector**: 5 moods (Great 😊, Good 🙂, Okay 😐, Low 😔, Rough 😢)
- **Symptom modifiers**: Nausea 🤮, Dizzy 😵‍💫, Fatigue 🥱, Headache 🤕 — toggle on/off, multiple allowed
- **Body pain map**: Interactive SVG body outline with tappable regions (Head, Neck, Chest, Left Arm, Right Arm, Abdomen, Left Leg, Right Leg) — selected regions highlight
- **Free-text notes**: Open text field for anything else ("slept poorly", "appetite returning")
- **Date picker**: Can back-date entries (e.g., logging yesterday's entry today)
- **Entry history**: Scrollable list of past entries showing mood, modifiers, body parts, notes, and timestamp
- **Expandable entries**: Click to see full details of any past entry
- **Guest mode**: Works without login using local state; shows "Sign in to save" prompt; flushes to DB on login

## 4. Medications Tab
- **Add medication**: Name + hours between doses + optional "last dose taken" time
- **Live countdown timer**: Each med card shows a real-time countdown (hours:minutes:seconds) until next dose is due
- **Next dose time**: Shows the exact clock time the next dose is due
- **Overdue indicator**: Red highlight when a dose is overdue
- **Log dose now**: One-tap button to record taking a dose (disabled during cooldown)
- **Log past dose**: Expand to enter a specific past time for a dose you already took
- **Delete medication**: Remove a med from the list
- **Dose history panel**: Full scrollable history of all doses taken for that person, with timestamps and which medication

## 5. Doctor Visit Tab
- **Question list**: Add questions to ask the doctor before the visit
- **Mark answered**: Check off questions during/after the visit with the doctor's answer
- **Audio recording**: Record the doctor visit conversation (uses browser MediaRecorder API)
- **Playback**: Listen to saved recordings inline
- **Storage**: Audio files stored in the `wellness-recordings` storage bucket

## 6. Appointments Tab
- **Add appointment**: Title, date/time, location, notes
- **Upcoming vs past**: Sorted list showing upcoming appointments first
- **Edit/delete**: Modify or remove appointments
- **Status display**: Visual indicator for upcoming vs completed

## 7. Family Updates Tab
- **Post updates**: Write an update about the person's condition for family members to see
- **Shareable link**: Generate a public link family can visit without needing an account
- **Comments**: Family members can leave comments on updates
- **Privacy-first**: Updates are opt-in, only shared when you explicitly create one

## 8. Support Calendar Tab
- **Coordination calendar**: Family & friends can sign up to bring meals, run errands, or provide support on specific days
- **Request types**: Different categories of help (meals, rides, visits, errands)
- **Status tracking**: Pending → Approved workflow for coordination
- **Public view**: Supporters can see available slots and sign up

## 9. Labs & Records Tab
- **Upload lab results**: Upload PDFs or images of lab reports
- **File storage**: Files stored in the `wellness-labs` storage bucket
- **View/download**: Access uploaded files anytime
- **Date tracking**: Each upload tagged with the date it was uploaded
- **Notes field**: Add context to each upload ("CBC from March visit")

## 10. AI Companion Chat Tab
- **Two modes**:
  - **Companion mode**: Warm, empathetic support assistant — helps spot patterns in journal entries, suggests logging activities, provides encouragement
  - **Translator mode**: Paste medical terms, lab values, or healthcare jargon and get plain-English explanations
- **Context-aware**: Automatically pulls in recent journal entries (mood, symptoms, body parts) and current medications to personalize responses
- **Medical disclaimer**: Every response ends with "This is not medical advice. Always discuss with your care team."
- **Safety rules**: Never diagnoses, prescribes, or contradicts medical professionals
- **Markdown rendering**: AI responses render with proper formatting (bold, lists, etc.)

## 11. Guest Mode (No Login Required)
- Journal tab works fully without an account using browser local storage
- Mood, modifiers, body map, and notes all persist locally
- Subtle banner prompts sign-in to save permanently
- On login, local entries should flush to the database (this may or may not be fully wired)

---

## Features NOT Yet Built (Build These)

### A. Menu / Meal Planning
- Suggest easy-to-digest meals based on current symptoms (e.g., if nausea is logged, suggest bland foods)
- Weekly meal plan view
- Grocery list generator from meal plan
- Track what was actually eaten vs planned
- Nutrition notes (high protein days for recovery, hydration tracking)

### B. Medication Side Effects Tracking
- Link common side effects to each medication
- After logging a dose, prompt "any side effects?" with quick-select options
- Trend view: correlate side effects with specific meds over time

### C. Symptom Trends & Charts
- Visual charts showing mood over time (line/bar chart)
- Body pain frequency heatmap (which regions hurt most often)
- Modifier frequency (how often nausea, dizziness, fatigue appear)
- Correlation view: overlay medication schedule with symptom patterns

### D. Treatment Timeline
- Visual timeline of the overall treatment journey
- Key milestones (diagnosis date, surgery, chemo cycles, remission check)
- Auto-populated from appointments and journal entries

### E. Emergency Info Card
- One-tap access to: diagnosis, current meds, allergies, emergency contacts, doctor's name/number
- Exportable/printable for ER visits

### F. Caregiver Dashboard
- Separate view for the primary caregiver
- Summary of all tracked people
- Alerts for missed doses or skipped journal entries
- Quick-share recent updates with extended family

---

## Database Tables (Already Exist)
| Table | Purpose |
|-------|---------|
| `wellness_people` | People being tracked |
| `wellness_medications` | Medication list per person |
| `wellness_dose_logs` | Every dose taken |
| `wellness_journal_entries` | Daily mood/symptom logs |
| `wellness_doctor_items` | Questions & answers for doctor visits |
| `wellness_appointments` | Scheduled appointments |
| `wellness_family_updates` | Shareable condition updates |
| `wellness_family_comments` | Comments on family updates |
| `wellness_support_calendar` | Coordination calendar entries |
| `wellness_labs_uploads` | Lab result file uploads |
| `wellness_contacts` | Emergency/care team contacts |

## Storage Buckets (Already Exist)
- `wellness-labs` — Lab result files (PDFs, images)
- `wellness-recordings` — Doctor visit audio recordings
