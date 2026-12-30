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

## Delivery rules (from Prince, permanent)
- Name each zip by update number and date: downloads/sopan-update-N-YYYY-MM-DD.zip. Never name it "sopan-full-latest".
- Each update zip is a full snapshot of the app (everything except PROMPTS.md, __pycache__, .github and data/news.json), so one file brings him fully up to date. Give one set of commands: unzip -o that file in ~/projects/sopan-hcs-app, then git add, commit, push.
- Never add anything that runs on or writes to his GitHub (no workflows, scheduled jobs or bot commits). If an idea needs that, ask him first.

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

## Update 14 (26 Dec) - Practice-first topics (CSAT)
- Each topic with a drill has a study mode: "Learn first" or "Practice first" (S.data.studyMode). Practice first is the default for every CSAT topic (comprehension, interpersonal, logical reasoning, decision making, mental ability, numeracy, data interpretation) and Prelims GMA "Reasoning and mental ability"; he can switch per topic on the topic page or the drill page. Opening a practice-first topic (syllabus, explore, preview) goes straight to #/drill/<topic>.
- js/csatgen.js: 16 question generators with answers computed in code (percentages, ratio, averages, profit and loss, time-speed-distance, time and work, simple and compound interest, LCM/HCF, data interpretation tables, number series, clocks, calendars (computed with real dates), ages, direction sense, ranking, coding-decoding). Wrong options are common mistakes or nearby values. Each has a hint, worked solution and a method card. Test: 6,400 generated questions, 4 different options each with the answer present, and independent re-computation of clocks, work and ranking: 0 failures (tools/gen14.mjs).
- AI-made types with his keys, labelled "AI-made question" with the key used and a warning: reading comprehension (passage + 3 questions), decision making, statement reasoning. Without a key the drill says so and links to Settings.
- js/views/drill.js: timer per question, Hint, "I'm stuck: show the method", worked solution after each answer, method card shown after a wrong answer (or on request), stats per type (done, % right, average time; S.data.drill and drillLog), suggested next type (least tried under 3, else lowest accuracy or furthest over target time). Time on the drill counts as study time for the topic.
- His past-paper file has HCS and UPSC Prelims GS 2026 papers but no CSAT paper, so no real CSAT questions are included; the drill page says so.
- sw.js -> sopan-v20. Update 14 files: js/csatgen.js, js/views/drill.js, js/views/topic.js, js/preview.js, js/app.js, css/app.css, sw.js, PROGRESS.md, tools/gen14.mjs, tools/drill14.mjs.

## Update 15 (26 Dec) - Examples & quotes for Mains
- New sidebar page "Examples & quotes" (#/examples, js/views/examples.js, data js/data/examples.js). Search across everything by topic or phrase ("earthquake", "disaster from earthquake"); tabs Examples, Quotes (filter by person and by paper: GS I-IV, Essay; themes are searchable), My examples & quotes.
- Starter bank, checked 26 Dec: 14 examples (Bhuj 2001, Sendai Framework, DM Act 2005, Cyclone Phailin, Paris Agreement, Beti Bachao Beti Padhao launched at Panipat, RTI Act, Lokpal Act, Nolan principles, NEP 2020, PM-JAY, Jal Jeevan Mission, Swachh Bharat, Sultanpur National Park Ramsar site), each with points, "use it for", the syllabus topics it fits and its Wikipedia source with the copy date. 26 quotes (Gandhi 9, Ambedkar 3, Nehru 1, Vivekananda 5, Tagore 1, Kalam 4, Mandela 3), each with exact words, who, where from, a status (Sourced = Wikiquote gives the original speech/book/journal and date; "Source: a later book" = Wikiquote cites a later book; Tagore's Gitanjali 35 from the 1912 public-domain text, first line checked against Project Gutenberg). Attributed or disputed quotes are left out. Patel, Aurobindo, Nehru (beyond Tryst with Destiny) and Tagore's other works could not be opened on Wikiquote from the build machine, so they are not in the bank yet.
- "Ask the AI for more" with his keys: examples and quotes for the search, labelled "AI-suggested, check before using", with a warning that AI misattributes quotes; never marked checked. With a Gemini key it uses Google Search and lists the pages used.
- Save any item (bank, AI or his own) to My examples & quotes (S.data.myExq), tag Mains topics, remove. Topic pages show an "Examples & quotes" card (saved items on the topic and checked bank items that fit). Answer writing has "Insert example or quote", which puts the item at the cursor with who said it and where.
- sw.js -> sopan-v21. Ships as a full snapshot zip (see Delivery rules).

## Update 16 (26 Dec) - Human geography in Maps, The Hindu in News
- Maps has a "Physical geography / Human geography" switch (localStorage.mapTheme). Human sets load only when chosen (js/data/human.js, 217 KB, built by tools/build_human.py from tools/human_raw.json plus Natural Earth 10m admin-1, 50m admin-0 and 10m populated places):
  - Haryana: districts (22 of 23 as points at the headquarters; Nuh left off because its position could not be checked): headquarters, year formed, area, 2011 population, density worked out. Questions: headquarters, year formed, which had the larger population.
  - India: states shaded by Census 2011 figures with a legend and a "Colours show" selector: density, sex ratio, literacy, urban share, population. Notes on Telangana, Ladakh, undivided Andhra Pradesh and J&K literacy, merged DNH and DD, and Haryana's two literacy figures (75.6% table, 76.64% article).
  - India: 52 million-plus urban agglomerations (Census 2011), circles sized by population, with rank and state.
  - India: railway zones (18 of 19 at their headquarters; Konkan Railway left off), code, HQ, year.
  - World: countries shaded by Natural Earth's population and GDP estimates (2019) and income group.
  - Same index, facts card (with sources and copy dates) and "Questions from the facts" (comparisons such as "highest sex ratio in 2011", plus each place's facts); tap and name practice work too.
- Not yet: crops, minerals, industries, power plants, expressways and freight corridors, world trade routes (need checked point and line data).
- News: The Hindu added to the Daily tab as a link to its main site only (its section pages could not be opened from the build machine, so none are linked); notes that many articles need a subscription and it may open only outside the app.
- No GitHub jobs, workflows or bot commits (his rule). sw.js -> sopan-v22.

## Update 17 (26 Dec) - Flashcards by subject, free official books only
- Notes and cards > Flashcards is now a browser by Paper > Subject > Topic (js/cardtree.js) with card counts and due-today numbers at every level, "Review N due" and "Practise all" for a subject or a topic (#/revision/<id> and #/revision/<id>/all). Every card already carries the topic it was made on (topic page, AI cards, quiz mistakes, mock results, map misses, book pages), so it files itself. Cards with no topic, or a topic that no longer exists, show under "Unfiled" with a topic picker to file each one.
- Revision accepts a subject or topic; "Practise all" includes cards not yet due but leaves their schedule unchanged. Topic pages link "Revise this topic" and "Practise all".
- Books: the "Recommended to buy" list of paid books is removed (TO_BUY deleted). Free official books added, each page opened on 26 Dec: Economic Survey of India 2025-26 (indiabudget.gov.in), NIOS Secondary course material (Social Science, Indian Culture and Heritage, Economics, Science and Technology; ZIP downloads), IGNOU eGyanKosh collections for Public Administration, Political Science, Sociology, Economics and History, plus IGNOU BPAC-134 (state and district administration) and BPAE-141 (RTI). IGNOU material is free to read on IGNOU's site but IGNOU keeps the copyright. Not added: NIOS Senior Secondary (page could not be opened), Publications Division (site refused), Gandhi Heritage Portal (free access not stated), old NCERT editions (no official host found).
- Difficulty levels (js/levels.js): Basic, Moderate, Exam level, Tough. Each topic (and each CSAT drill topic) has an adaptive level in S.data.levels: starts at Moderate, up after 3 right in a row, down after 2 wrong in a row; he can pin a level ("Difficulty" picker on the topic's AI card and on the drill page). Starter questions show as Basic, real past-paper questions as Exam level; questions he writes have no level.
- AI questions (topic "Make questions", AI subject quiz, AI mock) now get the level's instructions (Exam level: statement-based "how many are correct", match-the-pairs, assertion-reason, close distractors and traps; Tough: 3-4 statements, combined sub-topics, subtle traps) plus 2-3 real 2026 Prelims questions on the same subject from his file as style references; each question carries a level, shown as a chip.
- CSAT: harder multi-step makers for 16 types (successive percentage changes, base-changing percentages, loss-to-gain, successive discounts, trains crossing, boats, work with someone leaving, CI 3 years, CI-SI reverse, teacher's age, replacement averages, mixtures, two-row data tables and shares, interleaved and multiply-add series, clock hands coinciding, remainders LCM/HCF, age sums with past ratio, calendars across years, alternating codes). Exam level uses them 75% of the time, Tough always. Test: 9,600 questions over 4 levels, 0 bad, independent re-computation of ranking, clock, work, mixture and age: 0 failures (tools/gen17.mjs).
- Progress: "Accuracy by difficulty" from quiz answers and CSAT drills.
- sw.js -> sopan-v24. Zip: downloads/sopan-update-17-2026-12-26.zip (full snapshot).
- Next (his decisions, 26 Dec): A) more questions without writing a bank: link the Mains PYQs to every topic they fit, import real past Prelims papers from official sources, per-topic "Practice on the web" links to free quiz pages (links only), and a prominent AI "Make 10/20 questions" button; B) mistake notebook; C) exam countdown with Prelims and Mains phases. No builder-written question bank (too costly for his budget).

## Update 18 (26 Dec) - More questions per topic, mistake notebook, exam phases
- Topic page Practice card (js/views/topic.js): AI "Make 10" and "Make 20 questions" buttons (prompt asks for that many, at the topic's level); "Past Prelims questions (N)" opens #/quiz/topicpyq/<id>, a timed run of the real HCS and UPSC Prelims 2026 questions linked to the topic (no answer keys, he self-marks); "Mains past questions on this (N)" lists the linked Mains PYQs with "Write answer"; "Practice on the web" lists free GKToday quiz pages for the subject (links only, opened in the reader; js/data/webquiz.js).
- Linking (linkedPYQ in topic.js): a hand-written map P2M from each Prelims topic to the Mains topics and sub-topics it feeds (from the two syllabi), plus the existing prerequisite links. Result over 62 Prelims topics: 50 have Mains PYQs (43 with 5 or more, median 9), 46 have Prelims PYQs (312 links). With no Mains PYQs: cur-har, geo-har, har-his, har-eco, har-ppl (his file has no HCS Mains questions on Haryana topics), gma-1 and the CSAT topics (CSAT uses the unlimited generators). Fewer than 5 MCQs (past Prelims + starter) on 30 topics; the AI 10/20 buttons and web links fill that gap.
- Mistake notebook (js/mistakes.js, js/views/mistakes.js, nav "Mistake notebook", #/mistakes): every wrong answer from starter quizzes, AI quizzes (topic page and AI mocks), subject quizzes, mocks, past papers, CSAT drills, map practice (tap, name and facts rounds) and flashcards marked Forgot. Same question twice counts as "wrong N times". Filter by subject, topic and source; note why each was wrong; "Retry N now" round (MCQ or show-answer self-check); fixed after N right in a row (1-4, default 2); Fixed tab; remove. Stored in S.data.mistakes (cap 2000), so it is in backups.
- Exam phases (state.js phase(), phaseInfo()): Settings has a Mains date and "Plan focus" now defaults to "Follow my exam dates" (or always Prelims / always Mains). Prelims mode until the Prelims date, then Mains mode. Prelims mode: GS I and CSAT weighted, daily CSAT drill; last 60 days add a timed mock or past paper every day. Mains mode: Mains weighted, one timed Mains answer a day (a past GS question, from topics he has started if there are 10+), essay every Sunday and every day in the last 30 days. With 5+ open mistakes the plan adds a retry block. Today shows a mode card with countdowns to both exams.
- His uploaded HCS Prelims GS I papers (26 Dec): 2026 HPSC master set is the same paper as the 99 HCS Prelims 2026 questions already in the app (5 distinctive questions checked), so 0 new. 2022 is a phone-scan with a poor text layer and pen marks; a second, layout-aware try (letter-spacing collapsed, option labels re-read and the lost label inferred, a word check against the app's own vocabulary) split it into 103 pieces, recovered all four options for 9 and got 6 near-usable but still needing hand fixes, so none added (17 pages; reading the page images would be the reliable route) (the pen ticks look like a candidate's marks, not a printed key). 2023 and 2024 are images with no text and there is no OCR tool on the build machine, so none added. Official HPSC answer keys could not be reached (hpsc.gov.in blocked from the build machine). Cheap route for later: an in-app "paste a past paper" importer, fed by iPad Live Text copy from the scans.
- sw.js -> sopan-v25. Tests: tools/a18.mjs, tools/m18.mjs plus all earlier tests, errors 0. Zip: downloads/sopan-update-18-2026-12-26.zip (full snapshot).

## Update 19 (26 Dec) - Facts brought up to date
- Haryana districts: 23, in 6 divisions. Hansi was carved out of Hisar (Hansi and Narnaund sub-divisions) and notified on 22 Dec 2025 (The News Mill/ANI report of 22 Dec 2025; Wikipedia "Hansi district" and "List of districts of Haryana", checked 26 Dec 2026). No 24th district notified (haryana.com, mid-2026; Gohana and others only proposed). Maps > Human > Haryana: districts now shows all 23 (Nuh added at 28.12 N, 77.02 E from Wikipedia "Nuh (city)"), each with its division, a "which division" question, Hansi's tehsils and an estimated population note. No free boundary file has Hansi, so districts stay as points (said in the set's note). Cities set: Hansi added. Starter question on Rakhigarhi: answer changed from Hisar to Hansi, with a note that older books say Hisar.
- Bugs found in the audit and fixed: four million-plus cities were drawn in the wrong place (Thrissur, Malappuram and Kannur in Goa; Aurangabad in Bihar). Hand-checked positions now win over Natural Earth name matches, and the build stops if a city falls outside its state (tools/build_human.py). Konkan Railway added to railway zones (CBD Belapur, Navi Mumbai), noted as a separate corporation.
- Renamed places shown with the new name: Aurangabad (now Chhatrapati Sambhajinagar, approved 23 Feb 2023), Allahabad (now Prayagraj, 2018).
- Schemes: PM-JAY now notes the September 2024 extension to everyone 70+; Jal Jeevan Mission notes JJM 2.0 (approved 22 Mar 2026, target 2028). Economic Survey 2025-26 marked as the newest until the 2026-27 Survey (before the Union Budget). InsightsIAS "current affairs 2026" link notes that a 2027 page will replace it in January.
- Checked and left as they were: AI default models (Gemini gemini-3.8-flash is listed as stable on Google's models page; Claude claude-haiku-5-5 is current); office-holders (the app names none outside past-paper text); amendment counts (only fixed historical facts like the 42nd and 73rd); Census 2011 figures (still the latest published census, labelled 2011); other dated scheme and disaster figures already carry their dates. Not changed: past-paper questions (they are historical), and the wording of his syllabus file (one sub-topic still says "Target to end LWE by March 2026", a date that has passed).
- sw.js -> sopan-v26. Tests: tools/h19.mjs plus all earlier tests, errors 0. Zip: downloads/sopan-update-19-2026-12-26.zip (full snapshot, includes update 18).

## Findings, 27 Dec 2026 (no app code changed yet) - why past papers show no right answer
- Cause: js/views/exam.js paperQuestions() and topicPyq() set answer: null for all 99 HCS 2026 and 96 UPSC 2026 questions. runner() already shows "Correct" / "Answer: X" when answer is filled, so the fix is key data (matched by question text, not number), plus an optional instant-feedback mode for past papers.
- Official keys exist but are MASTER-set keys. Key fits the scan: HCS 2026 (his PDF is the Master Set) and HCS 11 Feb 2024 (his PDF is set 0). Key does NOT fit: 24 July 2022 (his PDF is set C; Q1 answer is B, master key says D) and 21 May 2023 (his PDF is set B; Q8 answer is C, master key says D). Never apply the master key by question number to those two; get the master booklets or match by text.
- Pen marks on the 2022 and 2023 scans are a candidate's (2022 Q7 has Thiamine ticked, which is wrong). Do not use them as answers.
- Copies seen: 2024 master key (cdn-images.prepp.in PDF), 2022 master key (same host), 2023 master key (edurev.in). HCS 2026 final key: listed on prepp.in, PDF not opened. UPSC 2026 key: provisional, set-wise, 1 GS question reported dropped; not opened. hpsc.gov.in not reachable with the fetch tool.
- 2024 pages are clean and readable as images (bilingual); 2023 readable; 2022 readable as images.

## Update 20 (27 Dec 2026) - Past papers with answers, new map sets, slider fix (NOT committed yet)
- 396 past Prelims questions, 392 with an answer, 4 dropped by the commission. HCS 2026 (100), HCS 11 Feb 2024 (100, new), HCS 24 July 2022 (100, new), UPSC 2026 (96). Data: js/data/papers.js (KEYINFO, KEYS for the 2026 questions in mains.js, PAPERS for new ones). One shape for all screens: js/pastpapers.js.
- Keys: HCS 2026 = HPSC final key of 2 May 2026 and HCS 2024 = HPSC final key of 27 Feb 2024, both read on hpsc.gov.in in the app browser (it opens there, not from the build machine). HCS 2022 = The Exam Pillar's "official key", whose numbering matches his set C booklet; marked "not compared with an HPSC file". Q32 of 2022 has a doubt note. UPSC 2026 = provisional key, Series A, from copies on two coaching sites; marked "may have changed".
- 2024 text: OCR of the page images, then proofread; match-the-list questions typed from the images. 2022: typed from the page images.
- Screens: topic "Past Prelims questions" asks "Show the answer after each question" or timed; mocks for all four papers with negative marking (HCS -0.25, UPSC -0.66); blanks are not counted as mistakes; past-question browser shows options and answer and has "Practise 25 with answers"; subject quizzes now include past questions; "Explain with AI" on each. If a question ever has no key, "Answer with AI" fills it (S.data.aiAnswers), always labelled unchecked; AI never replaces a key.
- Maps: js/data/world.js (built by tools/build_world.py): oceans, seas, 25 lakes, currents (hand-drawn), trenches, volcanoes, waterfalls and canals, islands, grasslands, plateaus and basins, India natural lakes; human: world industrial centres, India steel plants, India's eight industrial regions. All with facts, source and date, index, practice and fact questions.
- Earth lab sliders (Seasons, Tides, Longitude, Deep time) only took taps because the slider was redrawn mid-drag; now they stay in place, and the Seasons and Tides pictures can be dragged too.
- Books: NIOS History (315) added; note on adding his own notes as PDFs (on the device only). No R.S. Sharma or other copyrighted copies (his rule).
- sw.js -> sopan-v27. Tests: tools/q20.mjs, tools/w20.mjs, all others pass (multi.mjs shows one jsdom "navigation" message that was there before).
- LEFT: HCS 21 May 2023 paper. The official master booklet that the key fits is at hpsc.gov.in/Portals/0/GS_2022_Master%20QBooket_21_05_2023.pdf (48 page images; his PDF is set B and does not fit the key by number). Key letters are on edurev.in/p/328646. HPSC also has CSAT papers for 2021-2023 exams and a CSAT key for 2023 and 2025. Older UPSC papers (2018-2025) are on upsc.gov.in/archived-exam-documents/question-papers as large scans.

## Update 24 (27 Dec 2026) - Topic quizzes use past questions, weightage works itself out (pushed, 5c1abfa)
- Update 23 was pushed as 94399b7.
- Fault found (Claude's): the past questions had topic tags, but topic quizzes only read the 22 starter questions. Now quizPool(id) in state.js = his bank + past questions; sets of 10, unseen first, then wrong ones; "Next set" button; list grouped by subject with counts. Mixed, weak-area, Today's plan and subject quizzes use the same pool.
- 285 questions had only a Mains topic; each now also has a Prelims topic (js/data/pretopic.js, tagged by Claude, field `pre`).
- Weightage: autoPapers() in js/pastpapers.js counts 14 real papers by subject and topic; Syllabus shows HCS / UPSC / All with average questions and marks, and topics under each subject. The plan uses HCS subject shares x topic share (HCS papers count 4 times a UPSC paper inside a subject). A paper he adds for the same year replaces the app's count. Demo numbers removed. CSAT and Mains papers are not counted yet.
- Only 3 HCS papers so far (2022, 2024, 2026), so small differences are chance. Adding May 2023 will help.
- sw.js -> sopan-v31. Test: tools/q24.mjs (0 failed), all earlier tests pass.
- Item 5 done: "Explanations in one go" (js/aiexplain.js batchCard, on Quiz and Mistakes): his own key, 5 questions per request, wrong answers first or a subject he picks, Stop button, saved on the device (up to 2,000), always "unchecked", warns when the AI doubts the key, never changes a key. Tested with a fake AI reply only, not a real key. Saved explanations now open by themselves after answering.
- Sources found for items 1 to 7 (27 Dec 2026), waiting for Prince to run `bash tools/get_papers2.sh` (about 85 files into papers-src/, git-ignored):
  - HSSC (hssc.gov.in > Public Notice, 675 "answer key" notices): about 60 of the files (2017 to 2021, technical and clerical posts) look like whole papers with answers, judging by 14 to 35 pages. Not opened yet. Newer keys (2022 on) are letters only and need booklets HSSC does not list.
  - Haryana: Economic Survey 2025-26, Statistical Abstract 2024-25 (13 Mar 2026), State Gazetteer Vol I (2004: history, people, places) and Vol II (2005: farming, forests, irrigation), Rohtak Gazetteer 2025, all government PDFs.
  - HCS Mains GS 2017, 2021, 2023; HPSC lists no 2022 GS paper. CSAT 2026 (with key) and Feb 2024.
  - CDS/NDA/CAPF: UPSC took down its older keys. Official key only for NDA (I) 2026; provisional CDS (II) 2026 key and a CDS (I) 2026 key as copies on Prepp (status to check). Older papers have no official key online, so they are not planned.
- After the download: HSSC importer (take only GK, Haryana, science, reasoning questions; skip trade questions), Haryana notes, Mains questions, NDA/CDS, May 2023 paper, then batch AI explanations and monthly current affairs.

## Update 25 (27 Dec 2026) - HSSC questions, Haryana notes, HCS May 2023 paper, HCS Mains GS (pushed, 7ea4c0d)
- tools/get_papers2.sh run by Prince: 88 files, papers-src/ is 750 MB, git-ignored.
- HSSC: js/data/hssc.js, 619 questions from 39 papers (2017 to 2020), read by code from the PDF text; the answer is the option HSSC highlighted in yellow. English and Hindi copies compared: 610 same, 0 different, 9 with no Hindi copy. Left out by hand: trade questions, wrong keys, expired "who is the current..." facts, repeats. They feed topic quizzes only, not mocks or weightage. Haryana topics went from 27 to about 340 questions.
- Not used yet: about 20 more HSSC files in another layout (JE civil, tehsil welfare, sanitary inspector, field inspector, staff nurse, MPHW, shift attendant, art and craft), a scanned Sub Inspector 2021 paper; the two Dec 2021 files are answer letters only.
- Haryana notes: js/data/harnotes.js, 79 short facts on the four Haryana topics (geo-har, har-his, har-eco, har-ppl), each with a PDF page link. Sources: Economic Survey 2025-26 and State Gazetteer Vol. I (2004). Numbers were checked by code against the cited page.
- HCS Prelims 21 May 2023: 100 questions typed from the page images of HPSC's master booklet, provisional key (letters from EduRev). Match-the-list options re-read at larger size; five wrong distractors and one swapped pair fixed. Q93 has a doubt note. The app now has 4 HCS papers and 15 in all.
- HCS Mains GS 2017, 2021, 2023: 49 questions typed from HPSC's PDFs (js/data/hcsmains.js, added at the end of MAINS_Q so old numbers stay the same). Left out: 3 chart or table sums and the 2017 short notes.
- sw.js -> sopan-v32. Tests: tools/h25.mjs, all others pass.
- LEFT from items 1 to 7: NDA (I) 2026 and CDS 2026 (scans, need OCR; CDS (I) key status to check); monthly current affairs from PIB and Haryana releases; more Haryana facts from the Statistical Abstract, Gazetteer Vol. I ch. V (places) and Rohtak Gazetteer 2025; CSAT 2026 paper with key (has a text layer).

## Update 26 (27 Dec 2026) - Choose when you will write Prelims (pushed, bf63f28)
- Prince's request: users aim at different years, so ask and plan for it. js/target.js: within 6 months, about 1 year, about 2 years, 3 years or more, exact date, not decided. Asked in the first-launch window ("Set up your plan"), and changeable on Today and in Settings.
- settings.target = {key, date, set} is the user's own rough target; settings.prelimsDate stays for a real, announced date and wins over it.
- STAGES in state.js: base (over 365 days), build (181 to 365), practice (61 to 180), final (60 or fewer). They set the paper weights, how often CSAT comes, one Mains answer on Saturdays (base, build) and a full mock on Sundays (practice). The dependency order is unchanged.
- Today shows new topics a week needed to finish 60 days before the exam, and warns when the daily time is too short. No hour totals, because the app's topic times (about 2 hours each) are only a first reading.
- A rough target that has passed asks for a new one; only an exact date moves the plan to Mains.
- Fixed: "always Prelims" was the default, so the plan never moved to Mains after the exam. Everyone on it is moved to "follow my target" once.
- sw.js -> sopan-v33. Test: tools/t26.mjs; all others pass. Seen in Chromium at iPad and phone size.

## Update 27 (27 Dec 2026) - Monthly current affairs, plan that fits the day, weightage by paper (pushed, e75cb61)
- Item 7: js/data/current.js, 79 short dated facts, 30 Sep to 25 Dec 2026 (most from Nov and Dec). 77 link to a PIB release; 2 Haryana ones (8 Dec Cabinet, 25 Dec campaign) link to news agencies, because prharyana.gov.in shows no releases that can be read. Numbers were checked by code against the release text. View: js/views/curnews.js: "What happened, month by month" on News (month and India/World/Haryana/Schemes), "In the news" on the topic pages. Each fact: flashcard, save, ask the AI (asking also keeps it in Saved news).
- It is a snapshot. To add a month: ask Claude to append rows to CUR and move CUR_ASOF. No scheduled jobs. PIB opens in the app browser (allrelease.aspx, month by form), not from the shells.
- Law changed: the Constitution (107th Amendment) Act, 2026 is in force since 12 Dec 2026 (women's seats, 50% more seats through delimitation). UPSC 2024 Q81 has a note. When the delimitation order comes, check all seat numbers in the app.
- Study plan (Prince's report): breaks were added on top of the chosen time (20 h became 25.5 h). Now the chosen time includes breaks; above 16 h a line says how much is left for sleep. The daily goal (attendance P star) and the pace check use the study part only. Also fixed: a 1 hour plan lost its new topic on CSAT drill days.
- Syllabus, "What the exam asks" (Prince's request): pick exam (HCS, UPSC, all) and paper (GS Paper I, CSAT, All Mains, English, Hindi, GS I to IV), topics open under each subject. New: HCS CSAT 2026, 100 questions sorted by Claude from HPSC's master set (counts only in csatPapers(), questions not in the app): numeracy 43, mental ability 31, comprehension 12, logical 10, data 4. The plan now uses this for CSAT topics. HCS Mains has only 80 questions, none on ethics. UPSC CSAT and HCS CSAT 2024 (scan) are not counted.
- sw.js -> sopan-v34. Test: tools/c27.mjs; all others pass (s21 selector updated). Seen in Chromium at iPad and phone size, not on a real iPad.
- LEFT: item 6 (NDA (I) 2026, CDS 2026 scans).

## Update 28 (27 Dec 2026) - Mains mock test, model answers, official notices (pushed, 06db548)
- Was there already: timed answer writing for one Mains question with AI feedback (quiz/write/<i>), saved to Notes.
- Mains mock (js/views/mainsmock.js, quiz/mainsmock): GS I to IV; full (20 questions, 100 marks, 3 h), half, quick (2 questions, 18 min). Layout copied from the real HCS GS Paper I of June 2026 (ten of 4 marks/150 words, ten of 6 marks/250 words; read from an OCR copy on Prepp; the other papers' layout is not confirmed). Real past questions, HCS first, unseen first. Write in the app or tick "on paper". Draft is saved as he types; the clock stops when he leaves. Afterwards: his own mark, AI mark (estimate, capped at the maximum), model answer. Data: S.data.mainsDraft, mainsMocks, mainsSeen, modelAns.
- No English or Hindi mock: English passages are shortened in the app and there is no Hindi text.
- Model answers (js/mainsai.js): written by his own AI key when he asks, always labelled "not official, not checked", kept on the device. UPSC publishes none for Mains and none was found from HPSC. Asks him to write first. AI marking and model answers were tested with a fake AI reply only, not a real key.
- Official notices (js/data/official.js, js/views/official.js, #/official; also linked from Syllabus): 19 links to hpsc.gov.in and csharyana.gov.in read on 27 Dec 2026: syllabus of 7 Jan 2026, scheme of 29 Dec 2025, Advt. 22/2026 and correction, keys, results, and HPSC's own notice pages. Prelims and Mains rules in short, read from those PDFs. Snapshot: does not update by itself.
- Syllabus notes for CSAT and Mains marks now cite the official papers, not coaching sites.
- sw.js -> sopan-v35. Test: tools/m28.mjs; all others pass. Seen in Chromium at iPad and phone size, not on a real iPad.
- NEXT: HCS Mains June 2026, six papers, the first in the new pattern (includes the first HCS ethics paper). HPSC had not listed them on 27 Dec 2026; copies are on Prepp. Prince runs `bash tools/get_papers3.sh`, then OCR, proofread, add to MAINS_Q (at the end), mocks and weightage. After that HCS CSAT 2024 (scan), then item 6 (NDA, CDS 2026).

## Update 29 (27 Dec 2026) - The real HCS Mains papers of June 2026 (pushed, 4a3c2c2)
- js/data/hcsmains26.js: 97 questions from all six papers, typed by Claude from the page images (copies on Prepp, downloaded with tools/get_papers3.sh; HPSC had not listed them on 27 Dec 2026). Each paper adds up to 100 marks. Added at the end of MAINS_Q, so old numbers stay the same. Topics by Claude.
- Not copied: the English and Hindi passages, the translation text and the prose and verse of Hindi Q5. Those questions link to the page and have no AI marking (the AI cannot see the passage).
- Real layout: GS I to III = 10 x 4 marks (150 words) + 10 x 6 marks (250 words). GS IV = 10 x 4, 5 x 6, 3 case studies x 10. The update 28 mock had GS IV wrong; fixed. English = precis 20, comprehension 20, essay 30 (600 words), six grammar and vocabulary questions of 5. Hindi = five of 10, four of 5, essay 30.
- Mains mock: "Start the real paper" for all six papers, with real marks; mixed mocks leave the 2026 questions out. Weightage and topic pages include them.
- Haryana questions in 2026: 10 marks in each of GS I, II and III (Q7 and Q16; Q10 and Q20; Q10 and Q16), none in GS IV by name.
- sw.js -> sopan-v36. Test: tools/m29.mjs; all others pass. Seen in Chromium at iPad and phone size, not on a real iPad.
- NEXT: HCS CSAT 2024 (scan, papers-src/mains/csat-2024.pdf), then item 6 (NDA (I) 2026 and CDS 2026). Swap the Prepp links for HPSC's when HPSC lists the papers.

## Update 30 (27 Dec 2026): real HCS CSAT 2024 paper

**Pushed, 95541bd.**

- **Why:** CSAT below 33% means the GS paper does not count. The app had only one CSAT paper (2026, counts only) and no real CSAT questions, only generated drills.
- **Added:** all 100 questions of HCS CSAT (Paper II), 11 Feb 2024, typed from HPSC's scan, in `js/data/csat24.js`. Answers match HPSC's final key of 27 Feb 2024 (Paper 2, set 0) for all 100.
- **Where:** a 100-question, 2-hour mock on the mock page (+1/-0.25, says if you clear 33%); the CSAT topic quizzes; a "Real CSAT questions" button in the CSAT drills; the CSAT weightage table (now 2 papers).
- **Weightage 2024 / 2026:** mental ability 45/31, numeracy 26/43, logical 21/10, comprehension 8/12, data interpretation 0/4, decision making 0/0, interpersonal 0/0. Topics sorted by Claude, not HPSC.
- **Doubts, marked by HPSC's key with a note:** Q62 (P's gender never given), Q65 (working gives C, key says A).
- **Figures:** 8 questions show the figure cut from the booklet (`img/csat24`). **Passage:** Q41-45 link to page 13 of HPSC's PDF, not copied, so they need internet. No AI explanation on these 13, because the AI cannot see the figure or passage.
- **Mistake notebook:** questions that share one long text are now kept as separate mistakes; figures and passage links are kept too.
- `sw.js` is v37. Test: `tools/k30.mjs`; `tools/c27.mjs` updated for 2 papers. Seen in Chromium at iPad size; phone width checked for overflow only. Not tested on a real iPad.
- **Next idea:** the real HCS CSAT 2026 questions (counts only so far), then NDA(I) 2026 and CDS 2026 (scans, need OCR).

## Update 31 (27 Dec 2026): Maps corrected, India's boundary, information beside the map

**Pushed, f219e2a.**

- **He reported:** India map not right, Aravalli doubtful, human geography + India shows a wrong map; wants India's view on disputed parts; wants map and information visible together.
- **Boundary:** J&K and Ladakh were cut at the Line of Control. Now the full Indian claim is used everywhere (states, government map, India/Pakistan/China on the world map), from Natural Earth's India version. A dark line marks it on every map. Not a Survey of India file.
- **India opens on a plain map** (outline, state lines, names when zoomed in). The street map (OpenStreetMap, which draws disputed borders differently) is a tick box, off by default for India. World and Haryana still use the street map, with the dark line on top.
- **Shapes redrawn** (Natural Earth's were short or misplaced): Aravalli, Himalayas, Karakoram, Siwalik, Kashmir Valley, Western and Eastern Ghats, Vindhya, Satpura, Khasi, Naga, Chota Nagpur; Sundarbans trimmed. Drawn by Claude as approximate bands along known towns and peaks; `tools/build_india.py` stops if a check town falls on the wrong side.
- **Aravalli card:** dated note on the Supreme Court case (as of 8 Dec 2026; next hearing 12 Jan 2027, so update after that). Also in current affairs.
- **Added:** ports Paradip, Kamarajar, Mormugao; airports Navi Mumbai and Noida (Jewar); fact cards for Western Ghats and Vindhya. "Major ports" set renamed "ports", because three in it are not major.
- **Bug fixed:** "Show me" and tapping crashed on state and country maps.
- **Layout:** map and information side by side on iPad and Mac, each with its own scroll; on the phone the map stays above the information.
- **Mistake notebook** now shows the doubt note on a question (new mistakes only).
- **Still thin:** many regions (Himalayas, Deccan, Thar and others) have no fact card yet. State figures are Census 2011. Haryana districts are points, not shapes.
- `sw.js` v38. Rebuild order: build_maps.py, build_human.py, build_mapinfo.py, build_india.py (needs shapely). Test: `tools/k31.mjs`; `c27.mjs` now expects 3 news-agency links. Seen in Chromium at iPad and phone sizes, not on a real iPad; street map tiles could not load on the build machine.

## Update 32 (27 Dec 2026): fact cards for all India map features

**Pushed, ecc9920.**

- **Added 27 cards:** 18 land regions (Himalayas, Karakoram, Satpura, Eastern Ghats, Khasi, Naga, Deccan, Chota Nagpur, Thar, Ganga Plain, Sundarbans, Malabar, Coromandel, Kathiawar, Kashmir Valley, Andaman, Nicobar, Lakshadweep) and 9 seas, gulfs and straits. Every feature in the India and Haryana map sets now has facts and a source.
- **Sources:** NCERT Class 11 "India: Physical Environment" chapter 2 first, Wikipedia for what NCERT leaves out; each card shows the link and copy date. Read through a page summary, not line by line in the PDF.
- **Doubts said on the cards:** Eastern Ghats highest peak (books disagree, so not asked in the quiz); NCERT's 453 sq km for Minicoy cannot be right (whole territory is 32 sq km, Census 2011).
- **Quiz:** new "Highest point of the ...?" and "What does the strait connect?" questions, made from the cards.
- **Fixed:** ranges said "Flows through (India)" for their states; now "States".
- **Still without cards (world):** w-rivers 18, w-relief 17, w-straits 12, w-capitals 43.
- `sw.js` v39. Data script: `tools/india_cards32.py`, then `build_mapinfo.py`. Test: `tools/k32.mjs`. Seen in Chromium at iPad landscape size, not on a real iPad.

## Purpose, as told by Prince on 27 Dec 2026

- He is **not** preparing for HCS himself. The app is for **other people** to use.
- **Money is not a goal** (his later message, same day): the app stays free; an optional UPI donation is all. No ads, no paid features, no pop-ups asking for money.
- So: choose work by what a new user needs, not by his own scores or study plan.

## Update 33 (27 Dec 2026): ready for other people

**Pushed, 5ffede1 (28 Dec 2026).** Still to do by Prince: the Rs 1 donation test and one test mistake report.

- **About and help page** (`#/about`, in the menu): not an official app, it can be wrong, privacy, sources, optional donation.
- **Report a mistake** button on topic quizzes, mock questions and results, and map cards. Opens the user's own email app with the question id filled in; the app sends nothing itself.
- **Optional donation box** on the About page only: QR code made in the app (vendor/qrcode.mjs, qrcode-generator 2.0.4, MIT), UPI ID, "Open my UPI app", "Copy UPI ID".
- **`js/config.js` holds the email, UPI ID and name. Filled in on 28 Dec 2026 with the details Prince gave.** The UPI ID is his public one for all his projects (made in Paytm); do not swap in a personal one. If a value is emptied, the report and donation parts stay hidden. A UPI ID with a phone number fails the k33 test on purpose.
- **First steps card** on Today for a new user.
- **Personal wording removed** ("your file", "as you decided", "your checked list") because strangers now read it. Code comments may still mention him.
- Rules checked: GitHub Pages may not host an online business; donation buttons were allowed in GitHub's product terms (2021 copy read; the current text was not confirmed). OpenStreetMap tiles are not meant for commercial or heavy use. HPSC's rule on reusing its papers was not found.
- `sw.js` v40. Test: `tools/k33.mjs`. Seen in Chromium at iPad and phone sizes with a test UPI ID; not on a real iPad, and no real payment or email tried.
- **Next:** 5 to 10 real aspirants try it; then the HCS CSAT 2026 questions.

## Decision, 28 Dec 2026: HCS only

- Prince decided **not** to add a UPSC mode or other states. Do not propose it again unless he raises it.
- The UPSC past questions already in the app stay, as extra practice for the topics HCS shares.
- First HCS tester: his younger brother, who is preparing for HCS. His friends are doing UPSC, so they are not the target users.

## Update 34 (29 Dec 2026): reset fixed, project report

**Pushed, ff94f24.**

- **Bug:** "Reset done" was shown before the change was saved (0.4 s delay), so closing or reloading at once brought the old data back. Reset and undo now save first.
- **Misleading choice:** "everything" cleared only the ticked rows. It is now called "All time", and the window says only ticked rows are cleared. If nothing in the chosen time would change, it says so.
- **New: "Start over completely"** (Settings > Reset study data): clears all progress plus name, exam dates and daily time, then opens the first-launch window. Notes, flashcards, books, saved news, theme and AI keys stay. Can be undone until the next reset. Today's study time starts counting again at once, because the timer is running.
- **`docs/sopan-project-report.pdf`:** public project report. The matching private file is kept out of the repo.
- `sw.js` v41. Test: `tools/k34.mjs`. `tools/k30.mjs` now looks for the exact "Save result" button. Checked in Chromium with real storage: reset, reload, undo, start over. Not on a real iPad.

## Update 35 (30 Dec 2026): release on every device, optional sign-in, map bug

**Pushed, fbc788e.**

- **He asked:** release for Mac, iPad, Android, iPhone and Windows with free tools only, and free sign-in on Cloudflare. This changes the earlier "no server, no sync" decision: sign-in is optional and the app still works fully without it.
- **Serious bug fixed:** the start-up script in index.html made a global `L` (the saved look), which hid the map library's `L`. Maps failed from a user's second visit on. The script now keeps its variables to itself, and maps.js checks for the real library, forgets a failed load and tries once more.
- **Release:** "Get the app" page (#/install) with steps per device and an install button in Chrome and Edge. Manifest has id, description, screenshots, shortcuts and a safe-area icon. `docs/release-guide.md` covers the free Microsoft Store route. Not done because they cost money: Apple App Store, Google Play. No APK: Google is rolling out developer checks for APKs in 2027.
- **Sign-in and sync, OFF until `SYNC.url` in js/config.js is filled:** Google sign-in, Cloudflare Worker + D1 in `server/`, setup steps in `server/README.md`. One saved copy per user. AI keys and files never leave the device. If two devices both changed, the user chooses, and the other copy is kept. Delete-account button. Limit of 500 users so the free database does not fill.
- `privacy.html` added (Google and Microsoft ask for one).
- **Tested:** server in Cloudflare's own runtime with a fake Google (`server/test.mjs`, 21 checks); two simulated devices end to end in Chromium (16 checks); `tools/k35.mjs`. **Not tested:** real Google, a real Cloudflare deployment, sign-in inside the installed iPhone or iPad app.
- `sw.js` v42.

## Update 36 (30 Dec 2026): downloadable Windows and Mac apps

**Pushed, 075dce0. Release v1.0.0 is published; Prince opened the Mac app and it works.** Windows not tried on a real PC. Android APK dropped by Prince: Android users install from Chrome.

**Sign-in setup:** `bash server/setup.sh` (added after the push) does the Cloudflare steps, asks for Google's Client ID and secret, and fills in `SYNC.url`. Rehearsed with stand-ins only.

- **He asked:** people should download and install it from GitHub like a proper app, and sign in with Google so progress is saved. AI keys stay on the device.
- **Desktop app** (`desktop/`, Electron 45.8.3): a locked-down window around the live site, so a normal push also updates the app. No access to the computer from the page. Google sign-in opens the normal browser (Google does not allow it inside app windows) and returns through `sopan://`.
- **Files:** Windows installer (no admin rights needed), Mac Apple chip zip, Mac Intel zip, in `papers-src/release/` (git-ignored). Publish steps: `docs/release-guide.md`; notes and checksums: `docs/release-notes-1.0.0.md`.
- **Not paid for a certificate**, so Windows and macOS warn the first time. The install page explains what to click.
- **"Get the app"** now has download buttons (`DOWNLOADS` in js/config.js). They fail until release v1.0.0 is published.
- **Android APK:** not built here (Google's build tools are blocked in the workspace). Steps with PWABuilder are in the release guide; then set `android: true`.
- **iPhone, iPad:** no free download is possible; Home Screen only.
- **Server:** sign-in can now return to the desktop app. Still not deployed; `SYNC.url` is empty.
- **Tested:** desktop app on Linux (loads, keeps outside pages out, sign-in link arrives, maps work); server 22 checks. **Not tested:** the installers on a real Windows PC or Mac.
- `sw.js` v43.

## Google sign-in switched on (30 Dec 2026)

- **Pushed, 8214e57.** Prince ran `server/setup.sh`: database and server are live at `https://sopan-sync.princeevans.workers.dev`, secrets are only in Cloudflare, the Google app is "In production", and `SYNC.url` is set. The sign-in button shows on the live site.
- **Not tested yet:** a real Google sign-in, and the same progress appearing on a second device. Prince will try later.
- **Domain:** `princeevans.dev` is on a free student plan. Prince will move Sopan to a new address when it runs out. **Move before it expires**, or the site, the desktop apps and sign-in stop. To change: `APP_ORIGIN` and `APP_URL` in `server/wrangler.toml` (then deploy), the address in `desktop/` (then rebuild the installers and make a new release), and the Google Branding page. Progress kept only on a device does not follow to a new address; signed-in progress does.

- **`docs/sopan-project-report.pdf` updated** to cover updates 1 to 36, sign-in and the desktop apps. The matching private file stays out of the repo.

## Next steps, in order
1. Review CSS by eye once it can be opened in a browser (needs hosting or Prince opening it).
2. Ask Prince where to host. Then check on iPad/Mac/phone and fix layout issues.
3. (Old note) Serve the folder (python3 -m http.server) and test in headless Chromium with playwright (installed globally under node-tools) at iPad landscape 1180x820, iPad portrait 820x1180, Mac 1440x900, phone 390x844. Fix every console error. Click through every screen.
4. Ask Prince where to host it (options: GitHub Pages, Netlify or Cloudflare Pages, or a zip he serves locally). Publish nothing without his yes.

## Sample vs real data
- Paper and subject headings: from secondary summaries (Drishti IAS, LotusArise, The IAS Hub); the official HPSC notification could not be opened from the build machine. Topic breakdown and prerequisites are the app's suggestion (tagged "app").
- Weightage: counted automatically from the real papers in the app (update 24).
- 22 starter questions and all timeline dates: well-known facts written by the builder, each linked to a Wikipedia page; tagged "Starter fact".
- Map coordinates approximate. OpenStreetMap boundaries may not match India's official boundary (warning shown).

## What Prince must supply for real data
- HPSC past papers (to count questions per subject) and the official syllabus PDF to check the headings.
- His AI keys (Gemini free from aistudio.google.com/apikey, or others), entered in Settings > AI assistant.
