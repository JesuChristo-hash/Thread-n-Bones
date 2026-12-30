#!/usr/bin/env bash
set -e

# 0. Guard against stale local checkouts overwriting remote merges on origin/main
git fetch origin main
if ! git merge-base --is-ancestor origin/main HEAD; then
  echo "[!] Local branch is behind origin/main. Run 'git pull --rebase origin main' first." >&2
  exit 1
fi

# 1. Lock down custom domain
mkdir -p public
echo "www.myfriendsaretulpas.com" > public/CNAME

# 1b. Nothing goes live with a failing check. SKIP_TOB_GATE=1 is for the owner of the site only, never for an agent.
if [ "$SKIP_TOB_GATE" = "1" ]; then
  echo "[!] SKIP_TOB_GATE=1: deploying without the checks."
elif ! npm run --silent tob:gate -- --no-build || ! npx tsx scripts/check-mega-looks.ts || ! npx tsx scripts/check-fps-layout.ts; then
  echo "[!] A check failed (see above). Nothing was built or deployed." >&2
  exit 1
fi

# 2. Compile production bundle
echo "[*] Building client bundle..."
npm run build

# 3. Ship static assets to gh-pages
echo "[*] Deploying dist to gh-pages..."
cd dist
rm -rf .git
git init -q
git checkout -B gh-pages -q
git add -A
git -c gc.auto=0 commit -m "deploy: Nightly update" -q
git push -f https://github.com/JesuChristo-hash/Thread-n-Bones.git gh-pages
cd ..
chmod -R u+w dist/.git 2>/dev/null || true
rm -rf dist/.git

# 4. Sync source code to origin/main
echo "[*] Syncing source code to origin/main..."
# Source and build never share a commit. Each is made only if it has something in it, since an empty one is an error.
git reset -q
git add -A -- . ':!dist'
git diff --staged --quiet || git commit -m "chore: sync source" -q
git add -A -- dist
git diff --staged --quiet || git commit -m "chore: sync stable build" -q
git push origin main

# 5. run this command --> " ./deploy.sh "
echo "[✓] Deployment complete."