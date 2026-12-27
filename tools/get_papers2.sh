#!/bin/bash
# Second batch: HSSC papers with answers, HCS Mains and CSAT, NDA/CDS 2026, Haryana Economic Survey, Statistical Abstract and State Gazetteer.
# Safe to run again: it skips files already there. Run: bash tools/get_papers2.sh
cd "$(dirname "$0")/.." || exit 1
grep -qx 'papers-src/' .gitignore 2>/dev/null || { echo "papers-src/ is not in .gitignore, stopping"; exit 1; }
mkdir -p papers-src/hssc papers-src/mains papers-src/defence papers-src/haryana papers-src/gazetteer
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'
ok=0; have=0; bad=0; failed=''
get() { # folder/name url
  f="papers-src/$1"
  if [ -s "$f" ]; then have=$((have+1)); return; fi
  echo "getting $1"
  if curl -fsSL --retry 2 --connect-timeout 20 -m 600 -A "$UA" -o "$f.part" "$2" && [ "$(head -c 4 "$f.part")" = "%PDF" ]; then mv "$f.part" "$f"; ok=$((ok+1))
  else rm -f "$f.part"; bad=$((bad+1)); failed="$failed $1"; fi
  sleep 1
}
U=https://www.upsc.gov.in/uploads/2026
H=https://hpsc.gov.in/Portals/0
P=https://cdn-images.prepp.in/public/image
E=https://cdnbbsr.s3waas.gov.in/s32b0f658cbffd284984fb11d90254081f/uploads/2026
G=https://revenueharyana.gov.in/Gazetteers/Gazetteers-of-Haryana
# Haryana government books
get haryana/economic-survey-2025-26.pdf $E/04/2026041756492302.pdf
get haryana/statistical-abstract-2024-25.pdf $E/03/sa.pdf
for c in I II III V VI; do get gazetteer/state-1-chapter-$c.pdf "$G/Haryana%20State%20Gazetteer%20Volume%20I/HARYANA%20SG-%20I%20%E2%80%93%20Chapter%20$c.pdf"; done
while IFS='|' read -r n t; do get "gazetteer/state-2-$n.pdf" "$G/Haryana%20State%20Gazetteer%20Volume%20II/Haryana%20SG%20%E2%80%93%20II%20%E2%80%93%20Chapter%20$t.pdf"; done <<'LIST'
agriculture-history|I(History%20Of%20Agriculture)
agricultural-development|III%20(Agricultural%20Development)
forestry|VII%20(Forestry)
wildlife|VIII%20(Wildlife%20and%20Ecology)
irrigation|XI%20(Irrigation)
LIST
get gazetteer/rohtak-2025.pdf "$G/Rohtak%20District%20Gazetteer%202025.pdf"
# HCS Mains compulsory papers and CSAT (hpsc.gov.in; no 2022 General Studies paper is listed there)
get mains/2023-gs.pdf $H/QPAPER_HCS_MAINS_2023/01_GEN_STUDIES_2023_MAINS_2023.pdf
get mains/2023-english.pdf $H/QPAPER_HCS_MAINS_2023/03_ENG_ENG_ESSAY_2023_MAINS_2023.pdf
get mains/2023-hindi.pdf $H/QPAPER_HCS_MAINS_2023/02_HINDI_HINDI_ESSAY_2023_MAINS_2023.pdf
get mains/2021-gs.pdf $H/QPAPER_HCS_MAINS_2021/01_GS%202021.pdf
get mains/2017-gs.pdf $H/QPAPER_HCS_MAINS_2017/02_GS_COMP.pdf
get mains/2017-english.pdf $H/QPAPER_HCS_MAINS_2017/01_ENGLISH_COMP.pdf
get mains/2017-hindi.pdf $H/QPAPER_HCS_MAINS_2017/03_HINDI_COMP.pdf
get mains/csat-2026-with-key.pdf $H/Master_QP_AnsKey_HCS_CSAT_Paper2_02_05_2026.pdf
get mains/csat-2024.pdf $H/HCS_Pre_CSAT1_2023.pdf
# NDA and CDS 2026: UPSC papers; the CDS keys are copies kept by Prepp
get defence/nda-1-2026.pdf $U/07/QP-NDA-NA-I-26-GENERAL-ABILITY-TEST-130426.pdf
get defence/nda-1-2026-key.pdf $U/12/AnsKey-NDANAExam-I-2026-GeneralAbilityTest-021226-1.pdf
get defence/cds-2-2026.pdf $U/09/QP-CDSE-II-26-GENERAL-KNOWLEDGE-140926.pdf
get defence/cds-2-2026-key.pdf $P/ProvAnsKey_GK_CDSE_II_26_160926_3b1bc06c82b4bf97d75fb1021cd0aaea.pdf
get defence/cds-1-2026.pdf $U/07/QP-CDS-I-26-GENERAL-KNOWLEDGE-130426.pdf
get defence/cds-1-2026-key.pdf $P/cds-1-2026-general-knowledge-answer-key-pdf-1776408507.pdf
# HSSC (hssc.gov.in > Public Notice): files that hold the whole paper with its answers
while read -r i n; do [ -n "$i" ] && get "hssc/$n.pdf" "https://hssc.gov.in/file/$i-4c0a-11f0-a79d-0a499e779f6d/publicNotice"; done <<'LIST'
ee383577 2019-plumber
ee382e79 2019-machinist
ee382ec8 2019-millwright-mechanical
ee38346c 2019-sheet-metal
ee3834b8 2019-technical-assistant
ee383098 2019-tool-die
ee38359b 2019-carpenter
ee382eef 2019-diesel
ee38310b 2019-millwright-electrical
ee382f18 2019-workshop-calc-1
ee382f3f 2019-workshop-calc-2
ee382ea0 2019-motor-vehicle
ee383024 2019-refrigeration
ee38304c 2019-apprenticeship-1
ee383073 2019-apprenticeship-2
ee3835c1 2019-computer-hardware
ee383443 2019-wireman
ee3830e4 2019-computer-operator
ee383491 2019-machinist-grinder
ee382f65 2019-drawing-1
ee382f8b 2019-drawing-2
ee3835e7 2019-librarian
ee3830be 2019-electrician
ee3895b3 2020-lineman-1
ee3895da 2020-lineman-2
ee3895fe 2020-lineman-3
ee3a0aad 2021-sub-inspector
ee3a68bc 2021-dec-11
ee3a6868 2021-dec-25
ee38f14d art-craft-teacher-1121
ee38f128 art-craft-teacher-0121
ee353bc6 staff-nurse
ee353917 industrial-extension-morning
ee353c15 shift-attendant-morning
ee353bf1 shift-attendant-evening
ee353c3a tracer-afternoon
ee353c5f tracer-morning
ee3592bf mphw-female
ee35937b 2017-auditor-evening
ee359356 2017-auditor-morning
ee3593c4 field-inspector-noon
ee3593a1 field-inspector-evening
ee3593e8 field-inspector-morning
ee35906a agriculture-inspector-afternoon
ee3590d3 agriculture-inspector-evening
ee359114 agriculture-inspector-morning
ee359da7 tehsil-welfare-morning
ee359d56 tehsil-welfare-afternoon
ee359d7c tehsil-welfare-evening
ee3594c5 accountant-morning
ee3594a0 accountant-evening
ee35f10e sanitary-inspector-afternoon
ee35f1bd asst-sanitary-morning
ee35f186 asst-sanitary-afternoon
ee359e16 je-civil-morning
ee359df1 je-civil-afternoon
ee359dcc je-horticulture-evening
ee376e61 je-electrical-morning
ee376e09 je-electrical-afternoon
ee376e39 je-electrical-evening
LIST
echo "downloaded $ok, already had $have, failed $bad:$failed"
du -sh papers-src
