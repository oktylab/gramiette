cd "$(dirname "$0")"; rm -f foods/*.svg; n=0
while read -r k c; do [ -f "../icon-research/noto/lottie/$c.json" ] && { n=$((n+1)); echo -n "$n "; node tools/convert.mjs $k $c; }; done < codes.txt
node tools/soup.mjs; node tools/theme.mjs
sed -i 's/; opacity: 0.7;/; opacity: var(--food-glass);/' foods/wine.svg
sed -i 's/^\.soup {/.food.soup { overflow: visible;/' foods/soup.svg
sed -i 's|^  /\* The main colours|  /* How dense glass is. */\n  --food-glass: 0.95;\n\n  /* The main colours|' foods/theme.css
