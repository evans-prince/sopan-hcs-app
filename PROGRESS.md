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

## Update 8 (26 Dec) - Earth lab modules, batch 1, and "Try it" on topic pages
- js/earthmods.js: 9 modules, each with a visual or interactive, key points, sources (Wikipedia pages, IMD, USGS) and 3 check questions (attempts recorded; "Save to question bank" adds them as starter facts with the source): Seasons and insolation (Earth-Sun simulator: date and latitude sliders, overhead Sun latitude from the declination formula, day length from the sunrise equation, noon Sun height, polar night/midnight sun), Layers of the atmosphere (tap layers), Pressure belts and planetary winds, The Indian monsoon (July vs January), El Niño and La Niña (toggle), Tides (Moon slider, spring/neap), Longitude and time (IST 82.5°E), Earthquakes and plates (live USGS 4.5+ weekly feed, plotted on a lat/long grid; fallback link), Rock cycle.
- Earth lab page: module grid; #/earth/<id> module pages with previous/next.
- Topic pages: new "Try it" card shows the Earth lab interactives for that topic right on the page (tabs if several), with a link to the full module.
- Still to do (next batches, by exam weight): cyclones and jet streams, ocean currents, landforms (fluvial, glacial, aeolian, coastal), volcanoes, Köppen climates, soils and natural vegetation of India, solar system scale; then "Try it" interactives for other subjects (polity flowcharts, economy charts on open data, history drag-to-order timelines), embedding tools only where their terms allow.
- sw.js -> sopan-v14. Update 8 files: js/earthmods.js (new), js/views/earth.js, js/views/topic.js, sw.js, PROGRESS.md, tools/earth8.mjs. Test: tools/earth8.mjs (all 9 modules render with a visual and 3 questions; simulator values; live feed with a mocked response).

## Update 9 (26 Dec) - News: headlines by day, week and month; magazines; ask the AI
- .github/workflows/news.yml (runs in Prince's GitHub account, every 6 hours and on "Run workflow"): runs tools/fetch_news.py, which reads PIB's press-release RSS feeds (English and Hindi; feed addresses from pib.gov.in/ViewRss.aspx, opened 26 Dec 2026), keeps headline, date, source and link only, tags by keyword (Haryana, economy, polity, environment, science, international, agriculture), keeps 45 days, writes data/news.json and commits it if it changed. A failing feed does not stop the others. Turn off: GitHub > Actions > Update news > Disable workflow. GitHub pauses scheduled workflows after 60 days with no repository activity.
- News page: Headlines card (Today / This week / This month, subject filter, Haryana first, opens in the in-app reader, Save to his news), per item "Explain for HCS", "Which topics?", "Make 5 questions" (clickable quiz via inlineQuiz, now exported from topic.js), and "Ask the AI" over the shown headlines. The AI is told it only has the headline. Adding topics still needs his approval.
- Magazines card: PRS Monthly Policy Review (opened 26 Dec), PIB; Yojana, Kurukshetra and Haryana Review named without links because their official pages could not be confirmed.
- Not added: PRS and Haryana government RSS feeds (no confirmed feed address).
- sw.js -> sopan-v15. Update 9 files: .github/workflows/news.yml (new), tools/fetch_news.py (new), data/news.json (new, empty), js/views/news.js, js/views/topic.js, css/app.css, sw.js, PROGRESS.md, tools/news9.mjs.

## Update 10 (26 Dec) - step-by-step key guides in Settings
- js/gemini.js: GUIDES per provider (free tier and card, numbered steps, how to limit the key) and YT_GUIDE. Settings: a beginner tip (free Gemini key + free YouTube key, Groq as a free backup), a "How to get a ... key" guide for each provider, the same guide inside the Add-a-key form for the chosen provider, and one in the YouTube card. Test buttons already sit next to each key.
- Key-page links: platform.claude.com opened (Claude Console sign-in) on 26 Dec; openrouter.ai/keys refuses automated visits, so it was not opened; the others are the providers' standard addresses on their own domains and were not re-opened. Website restriction advice is given only for Google keys (Gemini and YouTube); others get spend-limit advice.
- (Superseded by update 11: no bot commits any more.)
- sw.js -> sopan-v16. Update 10 files: js/gemini.js, js/views/settings.js, css/app.css, sw.js, PROGRESS.md.

## Update 11 (26 Dec) - news without commits (DROPPED, replaced by update 12)
- Prince does not want bot commits. Replaced .github/workflows/news.yml (removed) with .github/workflows/pages.yml: builds and publishes the site with actions/configure-pages, upload-pages-artifact and deploy-pages on push to main, every 6 hours and on demand. Each run downloads the current data/news.json from the live site (to keep history), runs tools/fetch_news.py, and publishes; nothing is committed. data/news.json is in .gitignore and no longer in the repo.
- Needs once: repo Settings > Pages > Source: GitHub Actions. The site address stays the same (it is a project site under his own domain).
- News page: reads data/news.json on princeevans.dev, the absolute https://princeevans.dev/sopan-hcs-app/data/news.json elsewhere (for Android or desktop builds; GitHub Pages serves files to other sites, which a native build should confirm, or read the PIB feed directly). If the file is missing: "No headlines yet" plus "Ask the AI for this week's HCS current affairs": Google Search with a billing Gemini key (real links only from search results), otherwise only things to look up, never stated as news.
- The "This month" view fills up over time, because each run keeps the previous headlines.
- sw.js -> sopan-v17. Update 11 files: .github/workflows/pages.yml (new), .gitignore (new), js/views/news.js, sw.js, PROGRESS.md, tools/nonews.mjs. Delete .github/workflows/news.yml and data/news.json in his copy.

## Update 12 (26 Dec) - News with no server work (replaces the news parts of updates 9 and 11)
- Prince wants no GitHub job collecting news and no commits. Removed: .github/workflows (news.yml, pages.yml), tools/fetch_news.py, data/news.json, .gitignore, tools/news9.mjs, tools/nonews.mjs. Pages source stays "Deploy from a branch". Update 11 is not used.
- News page: "Current affairs sources" board with Daily / Weekly / Monthly / Haryana tabs linking to each source's own pages (PIB, Drishti IAS daily analysis, InsightsIAS current affairs 2026, GKToday, PMF IAS, Sansad TV, InsightsIAS downloads, Vision IAS monthly magazine archive, PRS Monthly Policy Review, Chronicle India Haryana (Hindi), GKToday Haryana GK, Economic Survey of Haryana, PRS Haryana budget). Each opens in the in-app reader with an open-outside arrow and says how it was checked: in his checked tool list, opened on 26 Dec, or address found by web search on 26 Dec (not opened).
- "Ask the AI": This week's HCS current affairs (Google Search with a billing Gemini key, showing only links from the search; otherwise things to look up, never stated as news). Saved news items: explain for HCS, 5 questions (clickable), add to notes, suggest tags. Saving a pasted link to topics works as before.
- sw.js -> sopan-v18. Update 12 files: js/views/news.js, sw.js, PROGRESS.md, tools/news12.mjs.

## Update 13 (26 Dec) - Maps that teach
- Index like a book's: in Learn mode the panel lists every feature of the chosen geography and set, grouped by set and sorted A to Z, with a search box. Picking one shows only that feature (others greyed), zooms to it and opens its detail card with Previous / Next. Tapping a feature on the map does the same. "Back to all" returns to everything.
- Detail cards (js/mapteach.js, data in js/data/mapinfo.js built by tools/build_mapinfo.py from tools/mapinfo.json): 81 features so far: all 29 India rivers (source, mouth, length, states, countries, left and right tributaries, dams, cities, facts), the 9 lakes and reservoirs (type, river, dam, where, Ramsar), 13 peaks and the Khyber Pass (height, range, where, connects), 12 ports (state, coast, major or not), 13 airports (city, state, IATA code), and the Siwalik and Aravalli hills. Every card links its Wikipedia article and the date of the copy read. Fields not stated are left out. Rivers show a source-end and mouth-end marker; which end is the source comes from the facts (tools/build_mapinfo.py SRC_END), so positions are approximate.
- World sets and India regions and seas have the index and focus, but their cards say facts are not checked yet (planned).
- New practice: "Questions from the facts" (up to 15 a round): which river rises at, where it ends, which river a dam or city is on, tributary of which river, which reservoir is on which river, range and height of peaks, state of a port or airport, airport codes. Wrong answers show the correct one and the fact, zoom to the feature, and (if the box is ticked) go to flashcards with the Wikipedia source. Map-tap and name-the-marker rounds now offer "Learn about it".
- sw.js -> sopan-v19 (adds js/mapteach.js, js/data/mapinfo.js). Update 13 files: js/views/maps.js, js/mapteach.js, js/data/mapinfo.js, css/app.css, sw.js, PROGRESS.md, tools/build_mapinfo.py, tools/mapinfo.json, tools/mi_add.py, tools/maps13.mjs.
- Queued: update 14 practice-first mode for CSAT (generated questions with computed answers); update 15 Examples & quotes for Mains (verified bank by topic, person, GS paper; AI-suggested items labelled); world map facts.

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
