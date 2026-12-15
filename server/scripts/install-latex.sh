#!/bin/sh
# Installs a small TeX Live (TinyTeX) into server/.tinytex so the server can run
# pdflatex to build Certificates of Completion. Render's Node runtime has no
# LaTeX and no apt, so this runs in the build command:
#   npm install && npm run setup:latex
# It downloads a pinned TinyTeX bundle (~50 MB) from the official
# rstudio/tinytex-releases GitHub releases and skips the work if already there.
set -e

TINYTEX_VERSION="${TINYTEX_VERSION:-2026.12}"
cd "$(dirname "$0")/.."
DEST="$PWD/.tinytex"
BIN="$DEST/.TinyTeX/bin/x86_64-linux"

if [ "$(uname -s)" != "Linux" ]; then
  echo "[latex] not Linux - skipping (install TeX Live yourself for local COC testing)"
  exit 0
fi

if [ ! -x "$BIN/pdflatex" ]; then
  echo "[latex] downloading TinyTeX v$TINYTEX_VERSION"
  rm -rf "$DEST"
  mkdir -p "$DEST"
  curl -fsSL --retry 3 \
    "https://github.com/rstudio/tinytex-releases/releases/download/v$TINYTEX_VERSION/TinyTeX-1-linux-x86_64-v$TINYTEX_VERSION.tar.xz" \
    | tar -xJ -C "$DEST"
fi

# Packages the COC template needs, beyond what TinyTeX ships with.
# tlmgr skips any that are already installed.
"$BIN/tlmgr" install pgf geometry xcolor graphics psnfss times helvetic symbol zapfding >/dev/null 2>&1 \
  || echo "[latex] tlmgr install reported a problem; trying the compile anyway"

"$BIN/pdflatex" --version | head -n 1
echo "[latex] ready: $BIN/pdflatex"
