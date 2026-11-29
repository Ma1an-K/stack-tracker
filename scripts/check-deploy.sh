#!/usr/bin/env bash
# Shows Vercel's production deployments for a commit (default: origin/main).
# Vercel's GitHub hook sometimes drops a push; with --trigger, start the deploy from Git yourself.
# Needs the Vercel CLI signed in with access to the ormada-reals-projects team (`vercel whoami`).
#
#   scripts/check-deploy.sh [--trigger] [commit]
set -euo pipefail

TEAM=team_QOngswRJJicnKP9R6ovY2ru8
PROJECT=poker-app
REPO_ID=1210034318

trigger=false
if [[ "${1:-}" == "--trigger" ]]; then trigger=true; shift; fi
sha=$(git rev-parse "${1:-origin/main}")

found=$(vercel api "/v6/deployments?projectId=$PROJECT&teamId=$TEAM&target=production&sha=$sha&limit=5" |
  node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const d of JSON.parse(s).deployments)console.log(new Date(d.created).toISOString(),d.state,d.url)})')

if [[ -n "$found" ]]; then
  echo "Production deployments of ${sha:0:7}:"
  echo "$found"
  exit 0
fi

echo "No production deployment of ${sha:0:7}."
if ! $trigger; then
  echo "Re-run with --trigger to deploy it from Git (this deploys to production)."
  exit 1
fi

body=$(mktemp)
printf '{"name":"%s","target":"production","gitSource":{"type":"github","repoId":%s,"ref":"main","sha":"%s"}}' "$PROJECT" "$REPO_ID" "$sha" > "$body"
vercel api "/v13/deployments?teamId=$TEAM" --method POST --input "$body" |
  node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const d=JSON.parse(s);console.log("Started",d.id,d.readyState??d.status,d.url)})'
rm -f "$body"
