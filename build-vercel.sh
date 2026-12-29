# Monta a pasta estática da Vercel; as salas ficam em /api/ws
set -e
mkdir -p dist
cp "${SRC:-.}"/public/* dist/
sed -i 's#<body>#<body><script>window.ZR_WS="/api/ws";window.ZR_PIN=1</script>#' dist/index.html
grep -q ZR_WS dist/index.html
