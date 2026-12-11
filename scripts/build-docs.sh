#!/usr/bin/env bash
# Build the bilingual user-guide PDFs from docs/*.html.
#
# Preferred renderer: WeasyPrint (accurate CSS paged media, RTL shaping).
# Fallback: LibreOffice Writer/Web (works, but ignores some page breaks).
#
# Requirements:
#   - Python 3 + WeasyPrint  (pip install weasyprint)
#   - OR LibreOffice (soffice)
#   - The Cairo / Noto Naskh Arabic / Inter fonts. The build machine can use
#     the files in public/fonts (install the TTFs from Google Fonts into
#     ~/.local/share/fonts) or the packaged PDFs can simply be kept in the
#     repository.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

mkdir -p docs public/docs

# Pick a Python that can import WeasyPrint. WEASYPRINT_PYTHON wins; then a
# project virtualenv; then the system python3. LibreOffice is the fallback.
PYTHON_BIN=""
for candidate in "${WEASYPRINT_PYTHON:-}" "$ROOT/.venv/bin/python" "$ROOT/venv/bin/python" python3; do
  if [[ -n "$candidate" ]] && "$candidate" -c "import weasyprint" >/dev/null 2>&1; then
    PYTHON_BIN="$candidate"
    break
  fi
done

render_pdf() {
  local html="$1"
  local pdf="$2"
  local tmp
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' RETURN
  if [[ -n "$PYTHON_BIN" ]]; then
    "$PYTHON_BIN" -m weasyprint "$html" "$tmp/out.pdf"
  elif command -v soffice >/dev/null 2>&1 || command -v libreoffice >/dev/null 2>&1; then
    local office
    office="$(command -v soffice || command -v libreoffice)"
    # A private profile avoids clashing with a running LibreOffice instance.
    "$office" -env:UserInstallation="file://$tmp/profile" --headless \
      --convert-to pdf --outdir "$tmp" "$html" >/dev/null 2>&1
    mv "$tmp/$(basename "${html%.html}").pdf" "$tmp/out.pdf"
  else
    echo "error: install WeasyPrint (pip install weasyprint) or LibreOffice" >&2
    exit 1
  fi
  [[ -f "$tmp/out.pdf" ]] || { echo "error: renderer produced no PDF for $html" >&2; exit 1; }
  mv "$tmp/out.pdf" "$pdf"
}

echo "→ English guide"
render_pdf docs/user-guide-en.html public/docs/AIWatch-User-Guide-EN.pdf

echo "→ Arabic guide"
render_pdf docs/user-guide-ar.html public/docs/AIWatch-User-Guide-AR.pdf

echo "✓ PDFs written to public/docs/ (the single copy used by the app, the .deb and releases)"
ls -lh public/docs/AIWatch-User-Guide-EN.pdf public/docs/AIWatch-User-Guide-AR.pdf
