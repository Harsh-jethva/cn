# Product Requirements Document (PRD)
## CampNav — Campus Navigation & Event Management App

**Version:** 1.0
**Date:** September 15, 2026
**Prepared for:** CHARUSAT (Charotar University of Science and Technology) Campus
**Document Owner:** [Your Name]

---

## 1. Executive Summary

CampNav is a mobile application designed for CHARUSAT students, faculty, and staff that solves two everyday campus problems in one place: **finding your way around a large, multi-institute campus** and **discovering and registering for college events** without hunting through WhatsApp groups, notice boards, or Instagram pages.

The app authenticates users with their official CHARUSAT credentials, then gets them straight into the two things they open the app for — locating a place on campus, and finding out what's happening.

**Campus context:** CHARUSAT houses multiple institutes across one campus — DEPSTAR, CSPIT, RPCP, CMPICA, I2IM, PDPIAS, and MTIN — along with a Central Library, Central Canteen, Sports Oval, and hostel blocks. The campus also hosts large annual fests such as **Spandan** (cultural) and **SPOORAL** (sports), plus technical events like hackathons — exactly the kind of event traffic CampNav is built to centralize.

---

## 2. Problem Statement

| Problem | Current Situation | Impact |
|---|---|---|
| Campus navigation | New students, freshers, and visitors struggle to locate blocks, labs, departments, canteens, and auditoriums across a large campus | Wasted time, late arrivals to classes/events, poor first impression for guests |
| Event discovery | Event info is scattered across WhatsApp groups, Instagram, posters, and word-of-mouth | Students miss events, low turnout, no single source of truth |
| Event registration | Students register via Google Forms shared inconsistently across channels | Duplicate/lost entries, no centralized record of participation |
| Personal event history | No record of what events a student has attended/participated in | No proof of participation for resumes, portfolios, or certificates |

---

## 3. Goals & Objectives

- **Primary Goal:** Provide a single app where a CHARUSAT student can log in, find any location on campus, and discover + register for events — with zero need to search elsewhere.
- **Secondary Goals:**
  - Reduce the time it takes a fresher to locate any campus facility
  - Increase event participation/turnout through centralized visibility
  - Give students a personal record of the events they've participated in
  - Provide event organizers with real registration data instead of manual forms

---

## 4. Target Users

| Persona | Description | Key Need |
|---|---|---|
| **Fresher Student** | New to campus, doesn't know block layout | Quick location search, wayfinding |
| **Senior Student** | Wants to stay updated on fests, seminars, workshops | Central event feed, easy registration |
| **Event Organizer (Club/Committee)** | Publishes events, tracks registrations | Post events, view registered participants |
| **Faculty/Admin** | Occasionally needs to locate departments or check event stats | Navigation + event overview |

---

## 5. Scope

### 5.1 In Scope (v1.0)
- CHARUSAT credential-based login (institutional authentication)
- Campus location search & navigation (map-based wayfinding)
- Centralized event listing (all colleges/departments under CHARUSAT)
- Event registration directly within the app
- Navigation from an event listing straight to the event's location
- User profile with participated/registered event history

### 5.2 Out of Scope (v1.0 — Future Consideration)
- Indoor navigation (room-level, floor-level AR guidance)
- Push notifications / reminders (recommended for v1.1)
- Event certificates/QR-based attendance
- Admin dashboard/web portal for organizers
- Payment integration for paid events
- Chat/community features

---

## 6. Core Features (Functional Requirements)

### FR1 — Authentication (CHARUSAT Login)
- Users log in using their official CHARUSAT student credentials (institutional email/ID + password)
- CHARUSAT provides API/SSO access for student authentication — integrate directly against this institutional API rather than maintaining a separate synced student database
- Session persistence (auto-login until logout)
- Role-based flag: Student vs Organizer (organizers get a "Create Event" option)

### FR2 — Campus Navigation (Landing Screen After Login)
- This is the **first screen** shown post-login
- Search bar to look up any campus location: blocks, departments, labs, library, canteen, auditorium, sports ground, hostel, parking, ATM, etc.
- Map view (Google Maps SDK) showing:
  - User's current location (if permission granted)
  - Pin for searched destination
  - Walking route/direction from current location to destination
- Category shortcuts (e.g., "Academic Blocks," "Hostels," "Food Court," "Sports") — real examples: DEPSTAR, CSPIT, RPCP, Central Library, Central Canteen, Sports Oval
- Distance & estimated walking time to destination

### FR3 — Event Discovery (Second Screen)
- Feed of **all** college/department events happening at CHARUSAT — no external search needed
- Each event card shows: title, organizing department/club, date & time, venue, short description, banner image
- Filter/sort options: by date, by category (technical, cultural, sports, workshop, seminar), by department
- Tap an event → Event Detail page with:
  - Full description, rules/eligibility, organizer contact
  - **Register button** (in-app registration, no external form)
  - **Navigate button** → jumps straight into the navigation module (FR2) with the event venue pre-filled as destination

### FR4 — Event Registration
- One-tap registration using logged-in profile data (auto-fills name, enrollment no., department, email)
- Confirmation screen/toast after successful registration
- Registered events automatically appear in the user's profile
- (Organizer side) Registered participant list visible to the event creator

### FR5 — Profile
- Displays: name, enrollment number, department, semester, profile photo
- **"My Events" tab:**
  - Upcoming registered events
  - Past participated events (history)
- Edit profile option (limited fields — most data pulled from institutional record)
- Logout

---

## 7. User Flow

```
[Splash Screen]
      ↓
[Login with CHARUSAT Credentials]
      ↓
[Screen 1: Campus Navigation / Location Search] ←──────────┐
      ↓ (bottom nav)                                        │
[Screen 2: Event Listing Feed]                               │
      ↓                                                      │
[Event Detail Page]                                          │
      ↓                              ↓                       │
[Register for Event]         [Navigate to Venue] ────────────┘
      ↓
[Confirmation → Added to Profile > My Events]

[Screen 3: Profile]
  - My Registered / Past Events
  - Edit Profile
  - Logout
```

**Bottom Navigation Bar (persistent):** Navigate | Events | Profile

---

## 8. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Performance | Location search results in <2 seconds; event feed loads in <3 seconds |
| Availability | 99% uptime during event seasons (fests, admissions) |
| Security | Encrypted credential storage; HTTPS/TLS for all API calls; no plaintext password storage |
| Scalability | Should handle spikes during major fests (thousands of concurrent registrations) |
| Usability | Simple 3-tab structure; usable by a fresher within first use, no tutorial needed |
| Platform | Android first (largest student base), iOS in phase 2 |
| Offline handling | Cached campus map for basic navigation even with weak connectivity |

---

## 9. Suggested Tech Stack

| Layer | Recommendation |
|---|---|
| Frontend (Mobile) | Expo (React Native), Android first |
| Backend | Node.js (Express) or Django REST Framework |
| Database | MongoDB (Mongoose) |
| Authentication | Integration against CHARUSAT's confirmed institutional SSO/API (no separate manual student database needed) |
| Maps/Navigation | Google Maps SDK — campus (including hospital and complex) is already mapped on Google Maps, so no custom static map is needed |
| Hosting | Firebase / AWS / Render |
| Notifications (future) | Firebase Cloud Messaging (FCM) |

---

## 10. Success Metrics (KPIs)

- % of CHARUSAT students onboarded within first semester of launch
- Average time to find a location (target: reduce by 70% vs. asking around manually)
- Event registration volume through app vs. old Google Form method
- Daily/weekly active users during event season vs. off-season
- Student satisfaction score (in-app feedback/rating)

---

## 11. Risks & Assumptions

| Risk | Mitigation |
|---|---|
| Dependency on CHARUSAT's SSO/API uptime and any access approval process | Coordinate with college IT dept early to get credentials/documentation for the confirmed API, and build a resilient auth layer around it |
| Not all in-campus points of interest (blocks, labs, departments) are pinned on Google Maps, even though the broader campus is | May need to manually plot missing locations as points of interest within the Google Maps integration as a one-time data entry task |
| Low initial event organizer adoption | Onboard 2-3 major clubs first as pilot before college-wide rollout |
| Real-time location accuracy indoors | Scope v1 as outdoor/block-level navigation only; indoor nav is a future phase |

---

## 12. Future Roadmap (Post v1.0)

- Push notifications for event reminders and new event alerts
- QR-code based event attendance/check-in
- Digital participation certificates generated in-app
- Organizer web dashboard for event analytics
- Indoor/floor-level navigation (AR-based)
- Lost & found, campus announcements module

---

## 13. Open Questions

1. ~~Does CHARUSAT provide any API/SSO access for student authentication, or will login need to be built against a manually synced student list?~~ **Confirmed:** CHARUSAT provides API/SSO access for student authentication — integrate directly against it rather than maintaining a manual student list.
2. ~~Who "owns" event creation — is it restricted to club/committee accounts, or can any student propose an event?~~ **Decided:** Events will be sourced from the college's existing governance/administration system via API (pending access approval — request submitted to faculty). For the initial demo (Sept 19, 2026), events will be seeded as dummy/mock data directly in the database since API access isn't confirmed yet. Once governance-system API access is granted, the events service will fetch/sync from it instead of manual entry — no separate in-app "create event" flow is needed for students/organizers.
3. ~~Should the campus map be built on Google Maps (needs GPS accuracy outdoors) or a custom illustrated static map (better for indoor/block-level clarity)?~~ **Decided:** Google Maps — the campus (including the hospital and complex) is already present on Google Maps, so navigation will be built on the Google Maps SDK rather than a custom illustrated map.

---

## 14. Future Vision Reference (Not Current Scope)

A prototype scaffold explored a more ambitious version of CampNav: a custom topological vector map with 2D/3D perspective toggle, a "Campus Points" gamification system, QR-code digital event passes with seat allocation, voice search, and offline 3D map caching. These ideas are **not** part of the current v1.0 build — they'd significantly increase scope beyond what's achievable for the near-term demo — but are worth revisiting for a v2.0 roadmap once the MVP (this PRD) is live. Real institute/fest names surfaced during that exploration (DEPSTAR, CSPIT, RPCP, CMPICA, I2IM, PDPIAS, MTIN, Spandan, SPOORAL) have been folded into this PRD's Executive Summary since they're accurate and useful regardless of scope.
