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

## Hosting (decided by Prince, 26 Dec)
- Prince published it himself on GitHub Pages: https://princeevans.dev/sopan-hcs-app/ (repo evans-prince/sopan-hcs-app). He pulls changes into the repo himself; give him changed files + git commands. Do not publish anywhere.

## Changes after first test (26 Dec, 17:30 UTC)
- Weekly backup reminder: settings.lastExport recorded on export; banner "Back up now" (one tap exports) when no export for 7+ days and there is work to lose (state.js prompts(), app.js promptBar, settings.js exportAll exported).
- Gemini default model is now gemini-3.8-flash (Google's models page, updated 28 Oct 2026: 2.5 is limited to projects that used it before). Settings lists 3.8 Flash, 3.6 Flash, 3.5 Flash-Lite, 3.1 Flash-Lite, 3.1 Pro preview, 2.5 Flash (legacy) + "Use another model name". Old saved default 2.5-flash migrates automatically unless he chose it. Clear error messages when a model or key is refused (gemini.js).
- sw.js cache version bumped to sopan-v2.

## Study materials panel (26 Dec, 17:45 UTC) - DONE, not yet given to Prince
- js/data/materials.js: hand-picked per topic; 30 NCERT chapter PDFs each opened on 26 Dec to confirm book+chapter; official sources from his checked list. No specific YouTube videos (none could be checked) -> per-topic YouTube search buttons + "Save a video" (stored in data.videos, plays via youtube-nocookie inside the topic page, timer counts it). NEEDS_MATERIAL lists topics with nothing good found (shown on the page).
- topic.js: new "Study materials" card (Read / Watch, add NCERT chapter to Books). css: .mat, .vid, .yt-wrap. sw.js -> sopan-v3 (adds materials.js).
- Files changed for his repo: js/data/materials.js (new), js/views/topic.js, js/state.js, css/app.css, sw.js

## Prince's Mains syllabus + PYQ PDF - DONE (26 Dec, 18:00 UTC)
- /mnt/user-data/uploads/1586cc94-file_1_syllabus_with_pyq.pdf (94 pages; also under /mnt/project-files/uploads/hearth/a51422d5-...). Official Mains wording (HPSC notification 7 Jan 2026) + 1,296 PYQs mapped to 572 sub-topics.
- tools/parse_pyq.py (PDF text -> JSON) and tools/build_mains.py (JSON -> js/data/mains.js). Parsed exactly the file's counts: 6 papers, 19 subjects, 87 topics, 572 sub-topics, 1,296 unique questions (UPSC Mains 1337 / UPSC Prelims 148 / HCS Prelims 136 / HCS Mains 49 placements incl. repeats).
- Mains paper in js/data/syllabus.js now = 19 subject sections, 87 official topics (ids mn-<paper>-<n>), official wording shown on each topic page with file page number. Old m-* Mains topics removed.
- Topic page (Mains): Official syllabus card + sub-topic checklist (study aid; data.subDone) + Past year questions card (filters by exam and sub-topic, exact tags, "Write an answer" makes a note citing the tag; data.pyqDone). Auto mind map uses sub-topics. Study materials fall back to the foundation (prerequisite) topics' reading.
- Syllabus > Mains tab: real weightage table from the questions (per year, aggregate, avg/year, share; Mains-only or all; per paper). Plan weights Mains topics by their question counts. Progress uses it.
- Hindi text in the PDF did not extract cleanly (font encoding): 20 Hindi questions show tag + PDF page instead of text; Hindi topic titles use the English names in brackets.
- Mains topics' prerequisites link to Prelims foundation topics (app's suggestion).

## Update 3 (26 Dec, 18:20 UTC) - DONE; zip covers updates 2 + 3
- Gemini questions are now a clickable quiz: gemini.js QUIZ_SCHEMA (responseSchema) + cleanQuiz (drops malformed items, retries once); topic.js inlineQuiz (instant feedback, score, "Save to question bank" tagged "Gemini-made, unchecked"; timer context quiz:<topic>). Saves without page redraw so the quiz stays visible.
- In-app reader panel: js/reader.js openReader(url) - iframe side panel with Open outside, Start a note, and for PDFs "Save to Books" (fetch -> IndexedDB -> PDF.js; falls back to download instructions when the site blocks it). Study materials, saved sources, Gemini finds and tool chips open in it. Could NOT test which sites allow framing (build machine can't reach them); panel tells the user what a blank frame means.
- "Find study sources with Gemini": google_search grounding; shows ONLY groundingChunks URIs (Google redirect links), labelled "Suggested by Gemini, not checked"; Save -> data.userMaterials. Google pricing page (26 Dec 2026): grounding NOT available on free tier (paid: 5,000/month free then $14/1,000) -> on refusal shows the reason and Gemini search ideas (no URLs) with Google/YouTube search links. "Add a source" for his own links. Settings explains.
- Files in update zip: js/data/materials.js, js/data/mains.js, js/data/syllabus.js, js/state.js, js/gemini.js, js/reader.js, js/views/topic.js, js/views/syllabus.js, js/views/progress.js, js/views/settings.js, css/app.css, sw.js (sopan-v5), tools/parse_pyq.py, tools/build_mains.py, PROGRESS.md

## Update 4 (26 Dec, 18:35 UTC) - DONE (files changed since update 3 only)
- js/views/exam.js (new): subject quiz (quiz/subject/<sectionId>, only studied topics, instant feedback, Gemini 10-question option), score card (last quiz, accuracy, studied, trend, weakest topics); mock tests (quiz/mock): HCS Prelims 2026 (99 q) and UPSC Prelims 2026 (96 q) papers from his file with countdown + palette + mark for review, no feedback until submit, self-marking because no answer key; bank mock (graded); Gemini 25-q mock (schema). Result: score, accuracy by subject, time per question, save + add mistakes as flashcards. data.mocks, data.subjectRuns.
- PYQ browser (quiz/pyq): filter paper/exam/year/subject/not attempted; Mains -> timed answer writing (quiz/write/<i>): countdown 7/11/15/30 min, word count, save answer as note citing the tag, Gemini examiner feedback.
- quiz.js overview links + By subject list; syllabus subject rows show score-card line; progress lists mocks/subject quizzes; prompts: subject quiz after 3 done topics (weekly), mock after 12 done topics (fortnightly). sw.js -> sopan-v6.
- Earth lab deep time: rebuilt as two bars (all 4,567 Ma + zoomed last 600 Ma); labels placed in rows by a collision check so they never overlap (tested: 0 overlaps); narrow era names sit above with leader lines.
- Collapsible sidebar: toggle button at top of sidebar; on >=1024px shrinks to an icons-only rail (remembered in localStorage.sideCollapsed); on 700-1023px (rail by default) it opens labels as an overlay. Icons keep title tooltips. sw.js -> sopan-v7.
- Update 4 files: js/views/exam.js, js/views/quiz.js, js/views/syllabus.js, js/views/progress.js, js/views/earth.js, js/app.js, js/state.js, css/app.css, sw.js, PROGRESS.md

## Update 5 (26 Dec) - map quiz names hidden, several AI keys, two-decimal %, Known already, Explore view
- maps.js: learn mode keeps labelled OSM tiles; quiz mode switches to a label-free NASA Blue Marble shaded-relief layer from NASA EOSDIS GIBS (public data, no key), with fallback URL forms and a plain background if none load. Pins and tooltips only appear after each tap. CARTO no-labels now needs an API key; Esri's old tile layers are deprecated, so neither was used. GIBS URL not testable from the build machine. sw.js -> sopan-v8.
- Several AI keys (Prince asked 26 Dec): js/gemini.js is now a provider-agnostic layer (file name kept so imports did not change). settings.aiKeys = [{id,label,provider,model,tier,key}]; providers gemini, anthropic (claude-haiku-5-5 default, raw fetch with anthropic-dangerous-direct-browser-access header, effort low, JSON via schema in prompt), openai, xai, groq, openrouter (OpenAI-style /chat/completions, response_format json_object; user types the model name). Keys tried in list order; 429/5xx/529/overload/network-or-CORS failure -> next key, busy key rests 60 s (or retry-after); bad key / refused model is shown, not skipped. 'ai-fallback' event -> toast naming the key that answered. Web source search only on Gemini keys. Old geminiKey migrated into the list in state.load. Backups export aiKeys: [] and import keeps this device's keys. xAI and Groq browser (CORS) support unconfirmed: flagged in UI, Test button tells. Labels say "AI"; answers show which key answered via G.usedLabel().
- Percentages: pc(frac) and barW(frac) in ui.js; every % shows two decimals (0.42%); bars keep a 3px sliver when above zero. Map best score stored with two decimals.
- "Known already" status (Prince asked 26 Dec): st 'known'; isDone() = done or known, used for coverage, isReady (unlocks), plan, subject-quiz prompt. markKnown(ids,on) in state.js. js/known.js: picker (paper > subject > topic checkboxes, done topics locked) shown on first launch when nothing has a status (settings.knownAsked) and from Settings and the Syllabus page. Purple chip/colour; syllabus status button cycles todo > prog > done > known > todo. Light review gaps 14/45/120 days. Topic page: check-yourself prompt; if 3+ answers since marking and < 60% right, offers Move to In progress; quiz result page does the same. Progress shows Studied here / Known before / In progress per paper.
- Explore syllabus (Prince asked 26 Dec): js/views/explore.js, route #/explore/<id>, in the sidebar under Syllabus and a button on the Syllabus page. Folder tiles Paper > Subject > Topic > Sub-topic (Mains subs from mains.js), status colour stripe, mini ring with two-decimal %, "N of M sub-topics/topics left". Filters All/Left/Covered/Known, Grid/List (remembered). Browse only: changes nothing, timer context stays 'app' (not study). "Open to study" goes to the topic page. Test: tools/explore.mjs.
- Tests: all old scripts 0 errors; new tools/multi.mjs (first-launch picker, coverage/unlock/review for known, fallback across providers, Anthropic headers, bad-key shown, CORS fallback, JSON from Claude, keys not in backup, settings rows, topic nudge). sw.js -> sopan-v9 (adds js/known.js).
- Update 5 files: index unchanged; css/app.css, sw.js, PROGRESS.md, js/app.js, js/state.js, js/ui.js, js/gemini.js, js/known.js (new), js/views/explore.js (new), js/pdfview.js, js/views/{maps,settings,topic,exam,news,notes,quiz,revision,timeline,today,tools,graph,syllabus,progress}.js

## Update 6 (26 Dec) - topic preview, timeline links, visible AI sources, page deep links, YouTube videos
- js/preview.js: quick preview (status, official wording, covered %, sub-topics left, time, bank questions + accuracy, Mains PYQ count and share, materials/books/videos counts, prerequisites) with Open to study / See sub-topics. Used by the Syllabus list (Ctrl/Cmd-click still opens directly) and Explore topic tiles. Setting "Topic preview" (settings.skipPreview) and a checkbox in the panel to go straight to topics. No visual thumbnail (would mean drawing the topic map inside the panel; kept it light).
- Timeline: list under the chart, one row per event with "Study: topic" or "No syllabus topic" (all built-in events have a topic).
- Topic page: "Few checked materials" prompt at the top of Study materials when a topic has under 2 own materials or is on NEEDS_MATERIAL, with "Find study sources with AI" (or a Settings link). Note under the button: real links only with a billing Gemini key, otherwise search suggestions; the AI never writes URLs that are shown.
- Deep links: NCERT links are already single-chapter PDFs (noted on the page). Own books: per-topic pages (book.pages[topicId] = {from,to}, or parsed from the chapter note "pages 45-60"); "Open at page N" opens device PDFs in the PDF viewer at that page and online PDFs with #page=N; "set pages" on the topic page.
- js/youtube.js: optional YouTube Data API v3 key (settings.ytKey, device only, stripped from backups, kept on import). search.list (100 units, safeSearch strict, embeddable) + videos.list for lengths; results labelled "found by YouTube search, not checked", play in the in-app privacy player, Save to topic. Settings card with Save/Test/Remove and quota note (10,000 units/day, ~100 searches).
- Not done: curated video picks verified by oEmbed. I could not watch videos to judge quality, so none are listed as picks; the key search gives real videos and he saves the ones he trusts.
- sw.js -> sopan-v10 (adds js/preview.js, js/youtube.js). Test: tools/u6.mjs (14 checks, 0 errors); all earlier scripts 0 errors.
- Update 6 files: css/app.css, sw.js, PROGRESS.md, js/state.js, js/preview.js (new), js/youtube.js (new), js/views/{topic,syllabus,explore,timeline,settings}.js, tools/u6.mjs

## Update 7 (26 Dec) - 20-hour plans, trusted channels, map sets and scopes, starter library
- Daily plan time: Settings and Today go up to 20 hours (60 to 1200 minutes). buildPlan allows more topics per subject on long days (ceil(budget/240)) and, for plans of 2 h or more, adds breaks: 10 min after ~50 min of work, 30 min every fourth block, 45-min meal breaks after ~4 h, 8.5 h and 13 h of work (plans of 5 h or more). Breaks are listed in the plan, not counted as study, and the header shows "study + breaks". Test: tools/plan.mjs.
- Trusted channels: settings.trustedChannels (default list in youtube.js: NCERT OFFICIAL, NPTEL, Khan Academy, Sansad TV, Drishti IAS, StudyIQ IAS, matched by exact channel name or by channel id once known). Settings card: remove, add by link/@handle/id (resolved with channels.list when a YouTube key is saved, else kept by name), reset. Search results from trusted channels sort first with a "Trusted channel" chip.
- Curated picks: not added. Searching for official-channel videos for the polity topics returned re-uploads by unofficial channels (checked with YouTube oEmbed on 26 Dec: EduLogical, India in Malawi, Novelist Ak), and the fetch service limited further YouTube checks, so nothing met the "official channel, clearly matching title" bar.
- Maps: scope tabs Haryana / India / World / All (remembered in localStorage.mapScope) set the view and filter the sets. js/data/mapsets.js (114 KB) built by tools/build_maps.py from Natural Earth 10m GeoJSON (public domain; downloaded from the nvkelso/natural-earth-vector GitHub repo): Haryana rivers and hills (3), India rivers (29, lines), reservoirs and lakes (9), mountains/plateaus/regions (22, areas), peaks and passes (13), seas/gulfs/straits (9), ports (12), airports (13), world rivers (18), world mountains and deserts (17), world straits/channels/gulfs (14), world capitals (43), plus the existing Haryana cities (21). Not in Natural Earth, so not asked (noted on screen): Ghaggar, Markanda, Sahibi; Chilika, Wular, Loktak, Sambhar; Himalayan passes (Zoji La etc.); national parks and tiger reserves (Wikidata was not reachable from the build machine). Modes: Tap where it is (distance to the point, the river line or inside the area; 25/75/300/150 km by scope), Name this marker (4 options of the same kind). Misses can go to flashcards (setting). Best score per scope/set/mode. Boundary warning kept. Test: tools/maps.mjs (Leaflet stand-in; checks distances, e.g. Jaisalmer is inside the Thar area).
- Books: Starter library (js/data/library.js): NCERT books grouped from the checked chapters in materials.js, each chapter linked to its topics, read in the in-app reader, "Add to my books" (link, with topics); free official publications (Economic Survey of Haryana, PRS Haryana budget, ConstitutionofIndia.net); "Recommended to buy" (Laxmikanth, Spectrum, Leong, Ramesh Singh) with no links. Hide all, remove items, bring back. No book files bundled. Test: tools/lib.mjs.
- sw.js -> sopan-v13. Update 7 files: css/app.css, sw.js, PROGRESS.md, js/state.js, js/youtube.js, js/data/mapsets.js (new), js/data/library.js (new), js/views/{today,settings,topic,maps,books}.js, tools/{plan,u6,maps,lib}.mjs, tools/build_maps.py
- Next (update 8): expand Earth lab module by module, in order of exam weight, updating this file after each module.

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
- His AI keys (Gemini free from aistudio.google.com/apikey, or others), entered in Settings > AI assistant.
