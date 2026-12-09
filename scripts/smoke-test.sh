#!/usr/bin/env bash
# End-to-end checks against a running instance: sign-up, tenant isolation,
# API keys, AI route protection, search and input limits.
#
# Usage:  scripts/smoke-test.sh [base-url]
# The instance must be fresh (no users) and started with ALLOW_REGISTRATION=true
# and AUTH_SECURE_COOKIES=false. Never point this at an instance holding real data.
set -u
B="${1:-http://localhost:3847}"
O="Origin: $B"
J="Content-Type: application/json"
T="$(mktemp -d)"
FAILED=0

json() { python3 -c "import sys,json;d=json.load(sys.stdin);print(eval(sys.argv[1]))" "$1" 2>/dev/null; }
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
check() { # description, expected, actual
  if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1 (expected $2, got $3)"; FAILED=1; fi
}
csrf() { curl -s "$B/api/auth/csrf" | json "d['csrfToken']"; }

check "health endpoint" 200 "$(code "$B/api/health")"
check "registration open on a fresh instance" True "$(curl -s "$B/api/auth/csrf" | json "d['registrationOpen']")"

for u in a b; do
  curl -s -o /dev/null -c "$T/$u.jar" -H "$O" -H "$J" \
    -d "{\"email\":\"$u@smoke.test\",\"password\":\"smoke-password-$u\",\"csrfToken\":\"$(csrf)\"}" "$B/api/auth/register"
done
WA=$(curl -s -b "$T/a.jar" "$B/api/workspace" | json "d['id']")
WB=$(curl -s -b "$T/b.jar" "$B/api/workspace" | json "d['id']")
[ -n "$WA" ] && [ -n "$WB" ] && [ "$WA" != "$WB" ] && echo "ok    each user gets their own workspace" || { echo "FAIL  workspaces"; FAILED=1; }

DOC='{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"The zanzibar connection pool was resized."}]}]}'
PA=$(curl -s -b "$T/a.jar" -H "$O" -H "$J" -d "{\"workspaceId\":\"$WA\",\"title\":\"ALPHA-SECRET\",\"content\":$DOC}" "$B/api/pages" | json "d['page']['id']")
TB=$(curl -s -b "$T/b.jar" -H "$O" -H "$J" -d "{\"workspaceId\":\"$WB\",\"name\":\"btag\"}" "$B/api/tags" | json "d['tag']['id']")
KB=$(curl -s -b "$T/b.jar" -H "$O" -H "$J" -d '{"name":"full"}' "$B/api/api-keys" | json "d['key']")
KR=$(curl -s -b "$T/b.jar" -H "$O" -H "$J" -d '{"name":"ro","access":"read"}' "$B/api/api-keys" | json "d['key']")

echo "--- tenant isolation"
check "owner reads own page" 200 "$(code -b "$T/a.jar" "$B/api/pages/$PA")"
check "other user cannot read the page" 404 "$(code -b "$T/b.jar" "$B/api/pages/$PA")"
check "other user cannot open the page view" 404 "$(code -b "$T/b.jar" "$B/page/$PA")"
check "page title absent from other user's sidebar" 0 "$(curl -s -L -b "$T/b.jar" "$B/workspace" | grep -c ALPHA-SECRET)"
check "other user cannot list its tags" 404 "$(code -b "$T/b.jar" "$B/api/pages/$PA/tags")"
check "other user cannot tag it" 404 "$(code -b "$T/b.jar" -H "$O" -H "$J" -d "{\"tagId\":\"$TB\"}" "$B/api/pages/$PA/tags")"
check "owner cannot attach another workspace's tag" 404 "$(code -b "$T/a.jar" -H "$O" -H "$J" -d "{\"tagId\":\"$TB\"}" "$B/api/pages/$PA/tags")"
check "other user cannot subscribe to it" 404 "$(code -m 3 -b "$T/b.jar" "$B/api/pages/$PA/subscribe")"
check "other user cannot export it" 404 "$(code -b "$T/b.jar" "$B/api/pages/$PA/export?format=markdown")"
check "other user cannot share it" 404 "$(code -b "$T/b.jar" -H "$O" -H "$J" -d '{}' "$B/api/pages/$PA/share")"
check "other user cannot read its versions" 404 "$(code -b "$T/b.jar" "$B/api/pages/$PA/versions")"
check "other user's search does not find it" 0 "$(curl -s -b "$T/b.jar" "$B/api/search?q=zanzibar" | json "len(d['results'])")"
check "API key cannot read it" 404 "$(code -H "Authorization: Bearer $KB" "$B/api/v1/pages/$PA")"
check "API key cannot delete it" 404 "$(code -X DELETE -H "Authorization: Bearer $KB" "$B/api/v1/pages/$PA?permanent=true")"
check "API key cannot create in another workspace" 404 "$(code -H "Authorization: Bearer $KB" -H "$J" -d "{\"workspace_id\":\"$WA\",\"title\":\"x\"}" "$B/api/v1/pages")"
check "page survives all of the above" 200 "$(code -b "$T/a.jar" "$B/api/pages/$PA")"

echo "--- search"
check "owner finds the page by body text" 1 "$(curl -s -b "$T/a.jar" "$B/api/search?q=zanzibar+pool" | json "len(d['results'])")"
check "result carries a snippet" True "$(curl -s -b "$T/a.jar" "$B/api/search?q=zanzibar" | json "'zanzibar' in d['results'][0]['snippet']")"
check "block names are not searchable" 0 "$(curl -s -b "$T/a.jar" "$B/api/search?q=paragraph" | json "len(d['results'])")"
check "search needs a session" 401 "$(code "$B/api/search?q=zanzibar")"

echo "--- API keys"
check "read-only key can list" 200 "$(code -H "Authorization: Bearer $KR" "$B/api/v1/pages")"
check "read-only key cannot create" 403 "$(code -H "Authorization: Bearer $KR" -H "$J" -d "{\"workspace_id\":\"$WB\",\"title\":\"x\"}" "$B/api/v1/pages")"
check "full key can create in its own workspace" 201 "$(code -H "Authorization: Bearer $KB" -H "$J" -d "{\"workspace_id\":\"$WB\",\"title\":\"x\"}" "$B/api/v1/pages")"
check "missing key is refused" 401 "$(code "$B/api/v1/pages")"

echo "--- AI routes"
check "signed-out AI request" 401 "$(code -H "$O" -H "$J" -d '{"messages":[{"role":"user","content":"hi"}],"settings":{"provider":"ollama"}}' "$B/api/ai/chat")"
check "internal address refused as AI endpoint" 400 "$(code -b "$T/a.jar" -H "$O" -H "$J" -d '{"messages":[{"role":"user","content":"hi"}],"settings":{"provider":"anthropic","apiKey":"k","endpoint":"http://169.254.169.254"}}' "$B/api/ai/chat")"
curl -s -o /dev/null -X PUT -b "$T/a.jar" -H "$O" -H "$J" -d '{"provider":"anthropic","apiKey":"sk-ant-smoke-test-value"}' "$B/api/ai/key"
check "saved AI key is never returned" 0 "$(curl -s -b "$T/a.jar" "$B/api/ai/key" | grep -c 'smoke-test-value')"

echo "--- request checks"
check "cross-site write refused" 403 "$(code -b "$T/a.jar" -H 'Origin: https://evil.example' -H "$J" -d '{}' "$B/api/pages")"
check "write without an Origin refused" 403 "$(code -b "$T/a.jar" -H "$J" -d '{}' "$B/api/pages")"
check "non-document content refused" 400 "$(code -X PATCH -b "$T/a.jar" -H "$O" -H "$J" -d '{"content":"<script>"}' "$B/api/pages/$PA")"
check "overlong title refused" 400 "$(code -X PATCH -b "$T/a.jar" -H "$O" -H "$J" -d "{\"title\":\"$(printf 'x%.0s' $(seq 1 400))\"}" "$B/api/pages/$PA")"
check "malformed JSON body refused" 400 "$(code -X PATCH -b "$T/a.jar" -H "$O" -H "$J" -d '{not json' "$B/api/pages/$PA")"
check "debug endpoint is gone" 404 "$(code -b "$T/a.jar" "$B/api/debug")"
check "templates need a session" 401 "$(code "$B/api/templates")"
check "framing denied" 1 "$(curl -sI "$B/login" | grep -ci 'x-frame-options: DENY')"

echo "--- accounts"
UB=$(curl -s -b "$T/a.jar" "$B/api/admin/users" | json "[u['id'] for u in d['users'] if u['email']=='b@smoke.test'][0]")
check "first user is admin, second is not" "200 403" "$(code -b "$T/a.jar" "$B/api/admin/users") $(code -b "$T/b.jar" "$B/api/admin/users")"
check "admin deactivates the second user" 200 "$(code -X PUT -b "$T/a.jar" -H "$O" -H "$J" -d '{"isActive":false}' "$B/api/admin/users/$UB")"
check "deactivated session stops working" 401 "$(code -b "$T/b.jar" "$B/api/workspace")"
check "deactivated user's API key stops working" 401 "$(code -H "Authorization: Bearer $KB" "$B/api/v1/pages")"
check "deactivated user cannot sign in" 401 "$(code -H "$O" -H "$J" -d "{\"email\":\"b@smoke.test\",\"password\":\"smoke-password-b\",\"csrfToken\":\"$(csrf)\"}" "$B/api/auth/login")"

rm -rf "$T"
if [ "$FAILED" = 0 ]; then echo "All checks passed."; else echo "Some checks FAILED."; fi
exit "$FAILED"
