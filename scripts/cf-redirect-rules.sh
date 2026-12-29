#!/usr/bin/env bash
#
# Idempotent applier for the pantaleone.net Cloudflare Single Redirects.
#
# Owns ONLY rules tagged "[pnet-2026]" in the http_request_dynamic_redirect
# phase. Any foreign (untagged, unknown) rule aborts the run — foreign
# rules are preserved via read-modify-write, never blind PUT... except the
# initial create: the phase entrypoint does not exist yet (verified
# 2026-10-28), so the first apply POSTs a new zone ruleset.
#
# Why this exists: legacy `/blog/post/*` URLs (old photo-blog prefix),
# `/shop/apps/*` (renamed `/shop/ai-apps/*`), removed blog posts, retired
# `/nft-art/*` URLs (-> https://www.synthetic.pics), and the retired
# imgsquash.pantaleone.net root must 301 at the EDGE. middleware.ts already
# does this, but every cache MISS re-hits origin (Fluid CPU) and 504s when
# the origin is sick (observed 2026-10: ~1.8k MISS 504s on the veo3 slug
# wave). An edge Single Redirect serves the 301 with zero origin traffic.
# middleware.ts stays as backstop (localhost, preview, CF bypass).
#
# Rule budget (Cloudflare Free = 10 Single Redirect rules per zone):
# 8 owned rules below + 2 preserved foreign rules (apex->www 308,
# /opengraph-image -> static 302) = 10/10. `/admin` -> `/login` and
# `/agent` -> `/chat` are intentionally middleware-only (low-volume paths;
# do not add edge rules without first freeing a slot).
#
# Required env (never commit values — export locally or use a secret manager):
#   CLOUDFLARE_API_TOKEN   token with Single Redirect edit on the zone
#   CLOUDFLARE_ZONE_ID     (defaults to the pantaleone.net zone)
#
# Usage:
#   ./scripts/cf-redirect-rules.sh          # apply
#   DRY_RUN=1 ./scripts/cf-redirect-rules.sh # validate expressions only
set -euo pipefail

ZONE_ID="${CLOUDFLARE_ZONE_ID:-eea4609e8997339843da337d1f1b5314}"
if [ "${DRY_RUN:-0}" != "1" ]; then
  TOKEN="${CLOUDFLARE_API_TOKEN:?CLOUDFLARE_API_TOKEN is required}"
else
  TOKEN="${CLOUDFLARE_API_TOKEN:-dry-run-no-token}"
fi
API="https://api.cloudflare.com/client/v4/zones/${ZONE_ID}"

# Exact apex+www match (fleet standard — never `contains`, which would also
# match img/imgsquash.pantaleone.net + lookalikes).
# Two rules: bare `/blog/post` (static target) + `/blog/post/*` (dynamic
# suffix preservation). Query strings preserved via preserve_query_string
# (owner-confirmed 2026-10-28).
# NOTE: regex_replace() requires Business/WAF-Advanced — substring() works
# on all plans, so the prefix rule uses substring off the known 11-char
# "/blog/post/" prefix instead.
#
# NFT-ART 2026-11-25: permanent cross-domain move `/nft-art/*` ->
# https://www.synthetic.pics (owner-confirmed). SEO: 301 (not 302/308) so
# link equity transfers and Google drops the old URLs. Single static target
# (root, not path-preserving — synthetic.pics has no matching slugs, so
# preserving would 404). GA filter: utm_source=pantaleone.net &
# utm_medium=redirect & utm_campaign=nft-art-legacy.
# CF GOTCHA (probe-verified 2026-11-25 + docs): preserve_query_string=true
# DISCARDS the target URL's own query — even when the request has no query.
# So this rule MUST use preserve=false with the UTM baked into the static
# target. Legacy `?add-to-cart=2614` is intentionally dropped (Woo noise).
BLOG_POST_BARE_EXPR='(http.host in {"www.pantaleone.net" "pantaleone.net"} and http.request.uri.path eq "/blog/post")'
BLOG_POST_PREFIX_EXPR='(http.host in {"www.pantaleone.net" "pantaleone.net"} and starts_with(http.request.uri.path, "/blog/post/"))'
NFT_ART_EXPR='(http.host in {"www.pantaleone.net" "pantaleone.net"} and (http.request.uri.path eq "/nft-art" or http.request.uri.path eq "/nft-art/" or starts_with(http.request.uri.path, "/nft-art/")))'
NFT_ART_TARGET='https://www.synthetic.pics/?utm_source=pantaleone.net&utm_medium=redirect&utm_campaign=nft-art-legacy'
SHOP_APPS_EXPR='(http.host in {"www.pantaleone.net" "pantaleone.net"} and (http.request.uri.path eq "/shop/apps" or starts_with(http.request.uri.path, "/shop/apps/")))'
REMOVED_BLOG_HOST='http.host in {"www.pantaleone.net" "pantaleone.net"}'
IMGSQUASH_ROOT_EXPR='(http.host eq "imgsquash.pantaleone.net" and http.request.uri.path eq "/")'
IMGSQUASH_ROOT_TARGET='https://imgsquash.com/'

# "/blog/post/" is 11 chars (indices 0-10); remainder starts at 11.
BLOG_POST_PREFIX_TARGET='concat("https://www.pantaleone.net/blog/", substring(http.request.uri.path, 11))'
# "/shop/apps" is 10 chars (indices 0-9); bare path yields "", prefix yields "/..." .
SHOP_APPS_TARGET='concat("https://www.pantaleone.net/shop/ai-apps", substring(http.request.uri.path, 10))'

PAYLOAD_FILE="$(mktemp)"; trap 'rm -f "${PAYLOAD_FILE}"' EXIT
export BLOG_POST_BARE_EXPR BLOG_POST_PREFIX_EXPR BLOG_POST_PREFIX_TARGET NFT_ART_EXPR NFT_ART_TARGET
export SHOP_APPS_EXPR SHOP_APPS_TARGET REMOVED_BLOG_HOST IMGSQUASH_ROOT_EXPR IMGSQUASH_ROOT_TARGET
python3 -c "
import json, os
host = os.environ['REMOVED_BLOG_HOST']
def removed_blog(ref, desc, slug, target):
    path_eq = 'http.request.uri.path eq \"/blog/' + slug + '\"'
    path_slash_eq = 'http.request.uri.path eq \"/blog/' + slug + '/\"'
    return {
        'ref': ref,
        'description': desc,
        'expression': '(' + host + ' and (' + path_eq + ' or ' + path_slash_eq + '))',
        'action': 'redirect',
        'action_parameters': {
            'from_value': {
                'target_url': {'value': target},
                'status_code': 301,
                'preserve_query_string': True,
            },
        },
        'enabled': True,
    }
print(json.dumps({'rules': [
  {
    'ref': 'pnet2026_blog_post_bare',
    'description': '[pnet-2026] blog/post bare -> /blog (edge 301, query preserved)',
    'expression': os.environ['BLOG_POST_BARE_EXPR'],
    'action': 'redirect',
    'action_parameters': {
      'from_value': {
        'target_url': {'value': 'https://www.pantaleone.net/blog'},
        'status_code': 301,
        'preserve_query_string': True,
      },
    },
    'enabled': True,
  },
  {
    'ref': 'pnet2026_blog_post_prefix',
    'description': '[pnet-2026] blog/post/* prefix -> /blog/* (edge 301, query preserved)',
    'expression': os.environ['BLOG_POST_PREFIX_EXPR'],
    'action': 'redirect',
    'action_parameters': {
      'from_value': {
        'target_url': {'expression': os.environ['BLOG_POST_PREFIX_TARGET']},
        'status_code': 301,
        'preserve_query_string': True,
      },
    },
    'enabled': True,
  },
  {
    'ref': 'pnet2026_nft_art_to_synthetic',
    'description': '[pnet-2026] nft-art/* -> synthetic.pics (edge 301, GA tagged, legacy query dropped)',
    'expression': os.environ['NFT_ART_EXPR'],
    'action': 'redirect',
    'action_parameters': {
      'from_value': {
        'target_url': {'value': os.environ['NFT_ART_TARGET']},
        'status_code': 301,
        'preserve_query_string': False,
      },
    },
    'enabled': True,
  },
  {
    'ref': 'pnet2026_shop_apps_to_ai_apps',
    'description': '[pnet-2026] shop/apps/* -> shop/ai-apps/* (edge 301, suffix + query preserved)',
    'expression': os.environ['SHOP_APPS_EXPR'],
    'action': 'redirect',
    'action_parameters': {
      'from_value': {
        'target_url': {'expression': os.environ['SHOP_APPS_TARGET']},
        'status_code': 301,
        'preserve_query_string': True,
      },
    },
    'enabled': True,
  },
  removed_blog(
    'pnet2026_blog_agency_client_acquisition',
    '[pnet-2026] removed blog/ai-agency-client-acquisition -> /services (edge 301)',
    'ai-agency-client-acquisition',
    'https://www.pantaleone.net/services',
  ),
  removed_blog(
    'pnet2026_blog_agency_pricing_models',
    '[pnet-2026] removed blog/ai-agency-pricing-models-2026 -> /services (edge 301)',
    'ai-agency-pricing-models-2026',
    'https://www.pantaleone.net/services',
  ),
  removed_blog(
    'pnet2026_blog_agent_vs_automation',
    '[pnet-2026] removed blog/ai-agent-vs-traditional-automation -> /blog/ai-agent-workflows (edge 301)',
    'ai-agent-vs-traditional-automation',
    'https://www.pantaleone.net/blog/ai-agent-workflows',
  ),
  {
    'ref': 'pnet2026_imgsquash_to_product',
    'description': '[pnet-2026] imgsquash.pantaleone.net root -> imgsquash.com (edge 301)',
    'expression': os.environ['IMGSQUASH_ROOT_EXPR'],
    'action': 'redirect',
    'action_parameters': {
      'from_value': {
        'target_url': {'value': os.environ['IMGSQUASH_ROOT_TARGET']},
        'status_code': 301,
        'preserve_query_string': True,
      },
    },
    'enabled': True,
  },
]}))" > "${PAYLOAD_FILE}"
PAYLOAD="$(cat "${PAYLOAD_FILE}")"

if [ "${DRY_RUN:-0}" = "1" ]; then
  echo "--- DRY RUN: payload that would be POST/PUT ---"
  echo "${PAYLOAD}" | python3 -m json.tool
  echo "${PAYLOAD}" | python3 -c "
import json, sys
p = json.load(sys.stdin)
rules = p['rules']
assert all(r['description'].startswith('[pnet-2026]') for r in rules), 'all rules must carry the owned prefix'
assert len(rules) == 8, f'expected 8 owned rules, payload has {len(rules)}'
assert all(r['action'] == 'redirect' for r in rules), 'single-redirect action'
assert all(r['action_parameters']['from_value']['status_code'] == 301 for r in rules), 'permanent redirect to match middleware'
blog = [r for r in rules if 'blog/post' in r['description']]
assert all(r['action_parameters']['from_value']['preserve_query_string'] is True for r in blog), 'blog rules must preserve query'
nft = [r for r in rules if 'nft-art' in r['description']]
assert len(nft) == 1, 'nft-art rule missing'
assert nft[0]['action_parameters']['from_value']['preserve_query_string'] is False, 'nft-art must use preserve=false so CF keeps the UTM (CF discards target query when preserve=true)'
assert 'utm_campaign=nft-art-legacy' in nft[0]['action_parameters']['from_value']['target_url']['value'], 'GA campaign tag missing'
assert 'synthetic.pics' in nft[0]['action_parameters']['from_value']['target_url']['value'], 'target must be synthetic.pics'
shop = [r for r in rules if r['ref'] == 'pnet2026_shop_apps_to_ai_apps']
assert len(shop) == 1 and 'substring(http.request.uri.path, 10)' in shop[0]['action_parameters']['from_value']['target_url']['expression'], 'shop/apps suffix rule missing'
assert len([r for r in rules if r['ref'].startswith('pnet2026_blog_') and r['ref'] not in ('pnet2026_blog_post_bare','pnet2026_blog_post_prefix')]) == 3, 'expected 3 removed-blog rules'
imgsquash = [r for r in rules if r['ref'] == 'pnet2026_imgsquash_to_product']
assert len(imgsquash) == 1 and 'imgsquash.com' in imgsquash[0]['action_parameters']['from_value']['target_url']['value'], 'imgsquash rule missing'
assert all('http.host in' in r['expression'] or 'http.host eq' in r['expression'] for r in rules), 'every rule must guard host'
print('dry-run ok: 8 owned rules, edge 301, shop suffix + blog query preserved, nft-art GA-tagged (preserve=false), no network touched')
"
  exit 0
fi

# Live: resolve entrypoint. Missing entrypoint (code 10003 / success:false)
# means first apply -> POST create. Existing -> merge owned + preserve
# foreign, then PUT update (PUT replaces the whole ruleset, so foreign
# rules like [migration] / [fix-404] must be re-sent or they are deleted).
ENTRYPOINT_RS="$(curl -s --max-time 30 -H "Authorization: Bearer ${TOKEN}" \
  "${API}/rulesets/phases/http_request_dynamic_redirect/entrypoint" || true)"
if echo "${ENTRYPOINT_RS}" | python3 -c "import json,sys; sys.exit(0 if json.load(sys.stdin).get('success') else 1)"; then
  RS_ID="$(echo "${ENTRYPOINT_RS}" | python3 -c "import json,sys; print(json.load(sys.stdin)['result']['id'])")"
  echo "${ENTRYPOINT_RS}" | python3 -c "
import json, sys
rules = json.load(sys.stdin)['result'].get('rules', [])
owned = [r for r in rules if r.get('description','').startswith('[pnet-2026]')]
foreign = [r for r in rules if not r.get('description','').startswith('[pnet-2026]')]
print(f'merge plan: {len(owned)} owned will be replaced, {len(foreign)} foreign preserved')
for r in foreign:
    print(f\"  preserve foreign: {r.get('description')!r}\")
"
  # Build merged payload: our 3 owned rules + existing foreign rules verbatim
  # (stripped to writable fields). Atomic PUT — 400 changes nothing.
  MERGED_FILE="$(mktemp)"; trap 'rm -f "${PAYLOAD_FILE}" "${MERGED_FILE}"' EXIT
  echo "${ENTRYPOINT_RS}" | python3 -c "
import json, sys
with open('${PAYLOAD_FILE}') as f:
    owned = json.load(f)['rules']
entry = json.load(sys.stdin)['result']
foreign = []
for r in entry.get('rules', []):
    if r.get('description','').startswith('[pnet-2026]'):
        continue
    # Re-send foreign rules with only writable keys (drop id/version/etc.
    # except ref which the API accepts for stable identity).
    keep = {k: r[k] for k in ('ref','description','expression','action','action_parameters','enabled') if k in r}
    if 'ref' not in keep and r.get('ref'):
        keep['ref'] = r['ref']
    foreign.append(keep)
print(json.dumps({'rules': owned + foreign}))
" > "${MERGED_FILE}"
  echo "--- MERGED payload (owned + foreign preserved) ---"
  python3 -m json.tool "${MERGED_FILE}" | head -120
  RESP="$(curl -s --max-time 30 -X PUT -H "Authorization: Bearer ${TOKEN}" \
    -H "Content-Type: application/json" --data @"${MERGED_FILE}" \
    "${API}/rulesets/${RS_ID}")"
else
  echo "no entrypoint ruleset — creating via POST"
  FULL_PAYLOAD="$(python3 -c "
import json
with open('${PAYLOAD_FILE}') as f:
    owned = json.load(f)['rules']
print(json.dumps({
  'name': 'Redirect rules ruleset',
  'kind': 'zone',
  'phase': 'http_request_dynamic_redirect',
  'rules': owned,
}))
")"
  RESP="$(curl -s --max-time 30 -X POST -H "Authorization: Bearer ${TOKEN}" \
    -H "Content-Type: application/json" --data "${FULL_PAYLOAD}" \
    "${API}/rulesets")"
fi

echo "${RESP}" | python3 -c "
import json, sys
d = json.load(sys.stdin)
if not d.get('success'):
    print('WRITE FAILED — no rules changed (atomic). Errors:')
    for e in d.get('errors', []):
        print(' -', e.get('code'), e.get('message'))
    sys.exit(1)
for r in d['result']['rules']:
    print('ok:', r['description'], '| action:', r['action'], '| enabled:', r['enabled'])
"
