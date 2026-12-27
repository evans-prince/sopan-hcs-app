#!/bin/bash
# Downloads official question papers and answer keys into papers-src/ (kept out of git by .gitignore).
# Safe to run again: it skips files already there. Run: bash tools/get_papers.sh
cd "$(dirname "$0")/.." || exit 1
grep -qx 'papers-src/' .gitignore 2>/dev/null || { echo "papers-src/ is not in .gitignore, stopping"; exit 1; }
mkdir -p papers-src/upsc papers-src/upsc-keys papers-src/hpsc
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
L=https://lotusarise.com/wp-content/uploads
H=https://hpsc.gov.in/Portals/0
# UPSC Prelims, General Studies Paper I (upsc.gov.in)
get upsc/2025.pdf $U/07/QP-CSP-25-GENERAL-STUDIES-PAPER-I-26052025.pdf
get upsc/2024.pdf $U/07/general-studies-paper-i-4-1.pdf
get upsc/2023.pdf $U/07/general-studies-paper-i-6-1.pdf
get upsc/2022.pdf $U/07/general-studies-paper-i-7-1.pdf
get upsc/2021.pdf $U/07/general-studies-paper-i-9-1.pdf
get upsc/2020.pdf $U/07/general-studies-paper-i-11.pdf
get upsc/2019.pdf $U/07/general-studies-paper-i-13.pdf
get upsc/2018.pdf $U/09/QP-CSP-18-GS-I-C.pdf
get upsc/2017.pdf $U/07/general-studies-paper-i-16.pdf
get upsc/2016.pdf $U/07/general-studies-paper-i-19.pdf
# UPSC official keys, copies kept by LotusArise (upsc.gov.in now lists only the newest exams)
get upsc-keys/2025.pdf $L/2026/05/UPSC-Prelims-Official-Answer-Key-2025-GeneralStudies-I.pdf
get upsc-keys/2024.pdf $L/2025/05/UPSC-Prelims-Official-Answer-Key-2024-GeneralStudies-I.pdf
get upsc-keys/2023.pdf $L/2024/05/UPSC-Prelims-Official-Answer-Key-2023-GS-1.pdf
get upsc-keys/2022.pdf $L/2023/07/upsc-prelims-answer-key-2022-GS-1.pdf
get upsc-keys/2021.pdf $L/2022/06/Anskey-CSP-21-GS-I-300522.pdf
get upsc-keys/2020.pdf $L/2021/12/UPSC-Prelims-Official-Answer-Key-2020.pdf
for y in 2019 2018 2017 2016; do get upsc-keys/$y.pdf $L/2021/12/UPSC-Prelims-Official-Answer-Key-$y-GS-1.pdf; done
# HPSC (hpsc.gov.in): HCS papers, then final keys of the master booklets of its screening tests
while read -r f; do [ -n "$f" ] && get "hpsc/$(echo "$f" | sed 's/%20/_/g')" "$H/$f"; done <<'LIST'
GS_2022_Master%20QBooket_21_05_2023.pdf
01_Q_Paper_1_GS_Master_Copy_unlocked.pdf
Final_AnswerKey_ADA_24_07_2026.pdf
Final_AnswerKey_AP_EVS_07_04_2026.pdf
Final_AnswerKey_AP_Psychology_21_01_2026.pdf
Final_Answer_Key_PGT_English_11_12_2025.pdf
Final_Answer_Key_AP_Commerce_28_11_2025.pdf
Final_AnswerKey_Screening_TO_13_11_2025.pdf
Final_AnswerKey_ScreeningTest_09_Post_11_11_2025.pdf
FINAL_KEY_AP_SANSKRIT_05_11_2025.pdf
FINAL_ANS_KEY_HOME%20SC_05_11_2025.pdf
finlak_key_math.pdf
Master_QP_AK_AP_Hindi_23_08_2025.pdf
Revised_Final_Answer_Key_AP_History_06_08_2025.pdf
AP_Political_Sci_Revised_AnswerKey_20_07_2025.pdf
Re-Final_Answer_Key_Physics_03_07_2025.pdf
Master_QP_AK_AP_Geography_27_06_2025.pdf
Master_QP_AK_AP_English_27_06_2025.pdf
Master_QP_AK_AP_CS_15_06_2025.pdf
REVISED_ANS_KEY_eCO_26_06_25_1.pdf
final_key_chem.pdf
Master_QP_AK_Asst_Prof_PoliticalScience_03_06_2025.pdf
Master_QP_AK_Asst_Prof_History_03_06_2025.pdf
Master_QP_AK_AP_Zoology_30_05_2025.pdf
Master_QP_AK_AP_Botany_30_05_2025.pdf
KEY_QPAPER_compressed.pdf
Master_QP_AnsKey_PGT_Hindi_12_12_2024.pdf
Master_QP_AnsKey_PGT_English_12_12_2024.pdf
Master_QP_AnsKey_PGT_Economics_12_12_2024.pdf
Master_Q_B_Ans_Key_PGT_History_19_11_2024.pdf
Master_Q_P_Ans_Key_PGT_Commerce.pdf
Master_Q_P_Ans_Key_PGT_Chemistry.pdf
04_principal.pdf
03_asstt_arch.pdf
02_QPAPER_ELECTR_KEY.pdf
QPAPER_ANS_KEY_AECIVIL.pdf
Master_QP_Answer_Key_AMO_18_10_2024.pdf
Final_Answer_Key_Screening_AEE_07_06_2024.pdf
Final_Answer_Key_ADA_31_05_2024.pdf
Final_Q_P_Ans_Key_Medical_Officer_08_11_2023.pdf
Final_Q_P_Ans_Key_MO_AME_06_10_2023.pdf
Final_Q_P_A_K_History_06_10_2023.pdf
Final_Q_P_A_K_Math_06_10_2023.pdf
Final_Q_P_A_K_Commerce_06_10_2023.pdf
Master_Q_P_and_A_K_Biology_03_10_2023.pdf
Master_Q_P_and_A_K_Chemistry_03_10_2023.pdf
Master_Q_P_and_A_K_Economics_03_10_2023.pdf
Master_Q_P_and_A_K_English_03_10_2023.pdf
Master_Q_P_and_A_K_Hindi_03_10_2023.pdf
Master_Q_P_and_A_K_Physics_03_10_2023.pdf
LIST
echo; echo "Downloaded $ok, already had $have, failed $bad"; [ -n "$failed" ] && echo "Failed:$failed"; du -sh papers-src
