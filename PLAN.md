# School Lost and Found — Project Plan

> Goal: Keep it **simple, free, and actually usable** by busy school office staff and middle/high school students. Not over-engineered, not monetized.

---

## 1. The Idea & Target Rollout

Schools pile up huge amounts of lost items (water bottles, hoodies, lunch boxes, earbuds, glasses). Students rarely check the physical bins because it's a mess, and office staff don't have time to type up spreadsheets.

- **Pilot school:** Fallon Middle School (Dublin, CA)
- **Phase 2 (Local Dublin expansion):** Wells Middle School, Emerald High School, Dublin High School, Cottonwood Creek (focus on middle/high grades), and Shamrock (note: confirm if Shamrock is an elementary school/district office before onboarding, since elementary kids won't use the app directly — though parents could).
- **Phase 3 (Regional):** Other Tri-Valley districts (Pleasanton, San Ramon, Livermore).

---

## 2. How It Works (User Flows)

### Student Flow (No Account Required)
1. Open the app/web app → pick your school from a clean list (saved in browser `localStorage`, easy one-tap switch anytime).
2. Browse a simple visual feed filtered by auto-generated tags (`Water Bottle`, `Clothing`, `Electronics`, `Keys/ID`, `Other`).
3. **Smart AI Search:** Type a natural description (e.g., *"blue hydroflask with stickers and the name Joe"*). Search matches against AI-extracted descriptions, OCR text (names/labels on items), and tags.
4. **Action depending on item mode:**
   - **Info Only:** Shows where and when to pick it up (e.g., *"Main Office — Room A1, Mon–Fri 8am–3pm"*).
   - **Claimable:** Student submits a quick claim (First name + Last initial, Student ID, or Parent email — no password, no full student account) so the office gets notified and sets the item aside.
   - **High-Value Item:** Hidden details / proof-of-ownership step required (see Gaps & Fixes below).

### Admin Flow (School Office Staff)
1. Sign in to the school's admin dashboard (simple magic link or school-verified login).
2. Tap **+ Post Item** (feels like posting on social media).
3. Snap or upload 1–2 photos (prompted to capture **unique details** like names, stickers, scratches, brand logos).
4. **AI Auto-Fill (One Tap):** Vision AI analyzes the photo and generates:
   - Short title (e.g., *"Blue Insulated Water Bottle"*)
   - Description including distinctive marks (e.g., *"Has handwritten name 'Joe' near the base and a green mountain sticker"*)
   - Category & searchable tags
   - Suggested sensitivity level (`Standard` vs. `High-Value`)
   - *Optional:* Admin can edit any field, add custom tags, or skip editing entirely.
5. Choose pickup mode: **Info Only** or **Claim** (and toggle **High-Value** if needed).
6. Tap **Publish**.
7. Manage claims / mark items **Returned** or **Expired/Donated**.

---

## 3. Gaps & Holes in the Original Plan (And Simple Fixes)

These are the practical issues that trip up school lost-and-found apps in the real world:

| # | Gap / Risk | Why It Matters | Simple Fix |
|---|-----------|----------------|------------|
| 1 | **High-value item spoilers (theft risk)** | If you post a crisp photo + AI description of AirPods or a phone showing stickers/engraving, anyone can pretend they own it by repeating what they saw in the app. | For **High-Value** items, blur/hide the photo or crop out unique marks. Only show a generic listing (e.g., *"Single White Earbud — Found near Gym, 12/10"*). Require the claimant to describe the unique mark, bring the matching case/AirPod to pair, or unlock the phone at the office. |
| 2 | **Claim notifications need *some* lightweight storage** | "No database, nothing" makes it impossible for items to sync between the admin's phone and students' phones, or to track claims and prevent duplicates. | Keep **students** accountless (no login/password), *but* use a lightweight backend (e.g., Supabase or Firebase free tier) to store items, photos, and claim requests. Claims are just a simple row tied to an item ID. |
| 3 | **Admin spam / fake posts & fake claims** | Without auth on the admin side, anyone could post fake items. Without guardrails on claims, students could prank-claim everything. | Protect **admin posting** with real auth (one verified staff email per school, approved by you/TIOA). For student **claims**, add basic rate limiting, optional parent/school email confirmation (`@dublinusd.org`), and keep items visible until the office *physically* hands them over. |
| 4 | **Student privacy & COPPA (Middle schoolers are 11–14)** | Under-13 students (6th/7th grade at Fallon/Wells) have strict privacy rules around collecting personal info (COPPA) and school data (FERPA). | **Do not collect personal info on students for browsing.** For claiming, only ask for minimal info (e.g., parent email or student ID *only* when claiming, never displayed publicly). Add a simple Privacy Policy & Terms page and auto-delete claim data once an item is picked up. |
| 5 | **Photos accidentally containing faces or student ID numbers** | Admins snapping quick photos might capture a full school ID card, another student in the background, or a phone number written on a bottle. | Prompt admins in the camera screen (*"Keep faces and full phone numbers out of frame"*). Add an optional quick AI check that flags if a face, credit card, or readable phone number/address is detected before publishing. |
| 6 | **Parent verification flow** | Mentioned "we will have the parents verify them" — but requiring parent verification just to *search* will kill usage. | Only involve parents if needed for **claiming** (especially high-value items) or school-wide onboarding. Let anyone browse & search freely with zero friction. |
| 7 | **Stale / cluttering items ("it's still there from 4 months ago")** | Schools donate unclaimed items every few weeks/months; old listings ruin trust in the app. | Add an automatic expiration date (e.g., 30 days → moves to *"Archived / Pending Donation"*). Give admins a 1-tap **"Mark Returned"** and **"Bulk Clear"** button. |
| 8 | **What if an item is *already* gone?** | For `Info Only` items, students might walk to the office and find someone else already picked it up. | Let admins quickly mark items `Returned` right from the item list (single tap) and add a short note: *"Items are held on a first-verified basis."* |
| 9 | **Admin adoption ("Will the front office actually use it?")** | Office staff are slammed. If uploading takes >15 seconds, they'll stop using it in a week. | Design as a **mobile-first web app (PWA)** — no App Store download needed for staff or students. Open camera → snap → AI fills → tap Post. Target **under 10 seconds per item**. |
| 10 | **AI API costs & limits** | Even with TIOA API access, free/shared keys can hit rate limits or leak if called directly from the frontend. | Put AI calls behind a tiny serverless backend function (never expose API keys in frontend code). Resize/compress photos before sending to the vision model. Run AI **once at upload time** and save the text/tags — don't re-analyze every photo on every search! |
| 11 | **Offline / bad school Wi-Fi** | School gyms and offices often have terrible cell reception. | Compress images client-side before upload so posting works quickly on weak Wi-Fi. Show clear loading/retry states. |
| 12 | **Handwriting / OCR accuracy** | Cursive or faded marker names ("Joe" on a bottle) might be misread by AI. | Combine AI vision description + keyword search + simple fuzzy matching so *"Jo"* or *"Joe"* or *"blue bottle"* all still surface the right item. |
| 13 | **Accessibility & languages** | Parents in diverse districts like Dublin may prefer another language. | Keep UI copy super short and clear, high-contrast, with clean alt text (which the AI description gives you for free!). |
| 14 | **School onboarding & approval** | Schools won't let students put up posters or share a link without principal/VP sign-off. | Start with a 1-page pilot pitch to Fallon's VP/office manager: *"Free, no student accounts, reduces lost-and-found clutter, takes 10 seconds to post."* |

---

## 4. Recommended Simple Tech Stack (All Free Tier)

Keep it dead simple so you and TIOA teammates can actually finish and maintain it:

- **Frontend:** Next.js (or Vite + React) styled as a **mobile-first PWA** (installable on phones, works in any browser — no App Store approval delays).
- **Backend / Database / Storage / Auth:** **Supabase** (free tier gives Postgres DB, image storage, and admin magic-link auth in one place).
- **AI Integration (via TIOA APIs):**
  - Vision model (e.g., Gemini Flash / GPT-4o-mini) called **once on upload** to generate title, description, tags, and sensitive-content flag.
  - Lightweight search: Postgres full-text search on title + AI description + tags (upgrade to embeddings later *only* if search feels weak).
- **Hosting:** Vercel or Netlify (free tier, auto-deploys from GitHub).

---

## 5. Minimum Viable Product (MVP) Roadmap

### Milestone 1 — Core Demo (Build First)
- [ ] School picker (Fallon Middle School + 1–2 dummy schools) saved in `localStorage`
- [ ] Student feed + tag filter + search bar
- [ ] Admin upload page: photo upload → AI auto-fill (title, description, tags) → publish
- [ ] Item detail page with `Info Only` vs. `Claim` vs. `High-Value` badge

### Milestone 2 — Pilot-Ready (Fallon Middle School)
- [ ] Admin login (only verified staff can post/edit/delete)
- [ ] Claim form (minimal info, sends notification/shows in admin queue)
- [ ] High-value blur/hide-details mode
- [ ] 1-tap `Mark Returned` & auto-archive after 30 days
- [ ] Privacy Policy, Terms, and photo safety prompt

### Milestone 3 — District Expansion
- [ ] Self-serve onboarding request for new schools (Wells, Emerald High, Dublin High, etc.)
- [ ] Admin analytics (items found vs. returned, monthly impact for schools/TIOA)
- [ ] QR code poster generator for school offices & hallways (*"Lost something? Scan to check!"*)

---

## 6. Open Decisions Before Writing Code

1. **Repo ownership:** Keep under `theceoofcoding-create` with TIOA members as collaborators, fork to `Tech-Innovators-of-America`, or transfer to the org later.
2. **Which TIOA API key/provider** is available (Gemini, OpenAI, etc.)?
3. **Web App (PWA) vs. Native Mobile App?** (Strongly recommend PWA first so students/admins don't have to download anything.)
4. **Claim notification method:** Email to the office, or just a simple "Claims" tab inside the admin dashboard (or both)?
5. **Pilot contact:** Who at Fallon Middle School will test the first version?
