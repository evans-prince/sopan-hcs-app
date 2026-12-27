#!/bin/bash
# HCS Mains, June 2026 (first papers in the new six-paper pattern). HPSC had not listed them on 27 Dec 2026, so these are the copies on Prepp.
# Saves into papers-src/mains (git-ignored). Run: bash tools/get_papers3.sh
cd "$(dirname "$0")/.." && mkdir -p papers-src/mains
B=https://cdn-images.prepp.in/public/image/hpsc-hcs-mains-2025; T=1796108500.pdf; ok=0; bad=0
get() { if curl -fsSL --retry 2 -A "Mozilla/5.0" -o "papers-src/mains/$1" "$2" && head -c 4 "papers-src/mains/$1" | grep -q %PDF; then echo "ok   $1"; ok=$((ok+1)); else echo "FAIL $1"; bad=$((bad+1)); fi; }
get hcs-mains-2026-english.pdf $B-english-and-english-essay-question-paper-pdf-jun-27-2026-$T
get hcs-mains-2026-hindi.pdf $B-hindi-and-hindi-essay-question-paper-pdf-jun-27-2026-$T
get hcs-mains-2026-gs1.pdf $B-gs-paper-1-question-paper-pdf-jun-28-2026-$T
get hcs-mains-2026-gs2.pdf $B-gs-paper-2-question-paper-pdf-jun-28-2026-$T
get hcs-mains-2026-gs3.pdf $B-gs-paper-3-question-paper-pdf-jun-29-2026-$T
get hcs-mains-2026-gs4.pdf $B-gs-paper-4-question-paper-pdf-jun-29-2026-$T
echo "$ok downloaded, $bad failed"
