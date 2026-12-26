# Sopan HCS study app: build progress

Last updated: 2026-12-26 16:40 UTC. All code lives in /mnt/project-files/hcs-app/ (this folder). Edit files here directly.

## Decisions (from Prince, 26 Dec 2026)
- Web app (PWA), layout tuned iPad first, then Mac, then phone. No Home Screen widgets ("widgets leave them").
- Timer is automatic: runs while the app is open on screen; counts app time and time per topic / quiz / revision / book / visual tool. Stop and reset only when he taps. Auto-pauses after N idle minutes (Settings).
- In-app prompts ("Revise now", "Take the quiz now") + system notifications where the platform allows + a downloadable daily calendar reminder (.ics).
- Teach visually: topic map on every topic, Gemini mind maps and timelines, checked timelines, Earth lab, map practice, charts.
- Books library (own PDFs read in-app with PDF.js; links to online books). Notes cite book and page.
- One notes hub (every "Add to notes" + uploaded files: PDFs, photos), each linkable to syllabus topics.
- One primary syllabus navigator: Paper > Subject > Topic. "Syllabus" button on every screen (drawer), breadcrumbs, global search.
- Gemini: his own key, stored on device only. Gemini never changes the dependency order; it only suggests (news -> new topics) and he approves. Free-tier privacy warning in Settings.
- Every topic, question and date cites its source. Free tools only. Left out: #44 (unsafe), paid #4 #7 #72 #73, #76, #20, #80-85.
- Ask Prince before using ANY connector (even to read), including publishing an artifact. Hosting location is his choice (not decided yet).
- Storage: IndexedDB on device; no sync. Backup export/import moves data between iPad and Mac.

## Done (code written; every screen renders in a simulated browser test with no errors)
- js/app.js: shell, router, sidebar + phone bottom bar, syllabus drawer, search, prompt banners, timer pill
- js/db.js (IndexedDB), js/state.js (syllabus index, topological order, plan, weights, revision schedule, prompts, search)
- js/data/syllabus.js (tree + sources), js/data/tools.js (87 tools from his PDF), js/data/content.js (starter questions, timelines, Earth layers, geologic time, Haryana map places)
- js/timer.js (automatic), js/srs.js (SM-2), js/gemini.js, js/notify.js, js/pdfview.js (PDF reader), js/ui.js (helpers, mind map, timeline, charts, icons)
- js/views/: today, syllabus (+ weightage table, add past paper), graph, topic, timer, revision, quiz, notes, books, progress, timeline, earth, maps, news, tools, settings
- vendor/leaflet 1.9.4, vendor/pdfjs (pdfjs-dist 4.10.38 legacy build)

- index.html, manifest.webmanifest, sw.js, icons/, css/app.css (iPad-first; breakpoints 1024 and 700)
- Live re-render of Today/Syllabus/Graph on changes; plan weighting by paper focus (Settings > Plan focus)
- Tests: /home/user/test/smoke.mjs and inter.mjs (jsdom + fake-indexeddb; may be gone in a new session). Real browsers cannot be downloaded in this build environment, so layout has NOT been checked visually.

## Next steps, in order
1. Review CSS by eye once it can be opened in a browser (needs hosting or Prince opening it).
2. Ask Prince where to host. Then check on iPad/Mac/phone and fix layout issues.
3. (Old note) Serve the folder (python3 -m http.server) and test in headless Chromium with playwright (installed globally under node-tools) at iPad landscape 1180x820, iPad portrait 820x1180, Mac 1440x900, phone 390x844. Fix every console error. Click through every screen.
4. Ask Prince where to host it (options: GitHub Pages, Netlify or Cloudflare Pages, or a zip he serves locally). Publish nothing without his yes.

## Sample vs real data
- Paper and subject headings: from secondary summaries (Drishti IAS, LotusArise, The IAS Hub); the official HPSC notification could not be opened from the build machine. Topic breakdown and prerequisites are the app's suggestion (tagged "app").
- Weightage: EMPTY until he adds real past papers (hpsc.gov.in). Optional made-up "demo" numbers only via a Settings button, tagged demo.
- 22 starter questions and all timeline dates: well-known facts written by the builder, each linked to a Wikipedia page; tagged "Starter fact".
- Map coordinates approximate. OpenStreetMap boundaries may not match India's official boundary (warning shown).

## What Prince must supply for real data
- HPSC past papers (to count questions per subject) and the official syllabus PDF to check the headings.
- His Gemini API key (aistudio.google.com/apikey), entered in Settings.
