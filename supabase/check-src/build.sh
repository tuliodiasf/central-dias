#!/bin/bash
# Gera a versão hospedada do Check Dias (pasta check/ da Central), ligada ao Supabase.
set -e
cd "$(dirname "$0")"
RAIZ="$(cd ../.. && pwd)"; OUT="$RAIZ/check"
mkdir -p "$OUT"
URL=$(grep -o "const SUPABASE_URL = '[^']*'" "$RAIZ/index.html" | head -1 | cut -d"'" -f2)
KEY=$(grep -o "const SUPABASE_KEY = '[^']*'" "$RAIZ/index.html" | head -1 | cut -d"'" -f2)
[ -n "$URL" ] && [ -n "$KEY" ] || { echo "nao achei a configuracao do Supabase na Central"; exit 1; }
{
cat <<'H'
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Check Dias</title>
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#12171e">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Check Dias">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700&display=swap" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<style>
H
cat src/styles.css
cat <<'H'
</style>
</head>
<body>
<div id="app"><header class="top"><div class="brand"><div class="mark"></div><div><b>Check Dias</b><span>Pátio e checklist</span></div></div></header><main><div class="wrap stack"><div class="skel"></div><div class="skel"></div></div></main></div>
<script>
H
echo "window.CHK_SUPA = { url: '$URL', key: '$KEY', cor: '#cc0000' };"
cat src/data.js src/app1.js src/app2.js
sed '$d' src/app3.js
cat src/supa.js
tail -1 src/app3.js
cat <<'H'
</script>
</body>
</html>
H
} > "$OUT/index.html"
wc -c "$OUT/index.html"
node -e "const fs=require('fs');const h=fs.readFileSync('$OUT/index.html','utf8');const p=h.split('<script>');fs.writeFileSync('/tmp/central.js',p[p.length-1].split('</script>')[0]);" && node --check /tmp/central.js && echo SYNTAX_OK
