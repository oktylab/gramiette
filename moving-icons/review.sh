# review.sh out a b : two foods side by side, twelve moments each
cd "$(dirname "$0")"; o=$1; shift; l=""; for n in "$@"; do node tools/show.mjs --close $n 0 92 12 >/dev/null; magick out/$n-close.png -resize 50% out/$n-c.png; l="$l out/$n-c.png"; done; magick $l +append out/$o.png
