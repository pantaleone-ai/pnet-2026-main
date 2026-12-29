# Publish packet — syn-pin-2026-12-28-the-cluster-has-veins-abstract-landscape-cellular-forms-6481393 (Issue #589)

App: `synthetic-pics` / Platform: `pinterest` / Type: `pin` / Pillar: `portfolio`

## Copy audit (advisory, non-blocking; enforced at publish/auto-approve)
pass (engine on): clean

## Copy (paste to pinterest)
Hook: New in the gallery: The Cluster Has Veins in translucent-spherical-forms.
Body: Glossy pink spheres overlap and recede, their spiraling lines suggesting circulation.
CTA: Explore the gallery
Framework: Before to After (before-after) — Before state -> change made -> after state
Hashtags: none (facebook stays clean)

## Destination + UTM
Full URL:
`https://www.synthetic.pics/image/2026-12-28-the-cluster-has-veins-abstract-landscape-cellular-forms-6481393?utm_source=pinterest&utm_medium=organic_social&utm_campaign=SYN_PIN_DISCOVERY_ARTBUYERS_US_202612&utm_content=SYN_CLUSTER_PIN_V1`

Breakdown (verified against `lib/growth/utm.ts` + `lib/social-growth/social-utm.ts`):
- `utm_source=pinterest` (platform)
- `utm_medium=organic_social` (social convention)
- `utm_campaign=SYN_PIN_DISCOVERY_ARTBUYERS_US_202612` — 6 segments: APP_PLATFORM_OBJECTIVE_AUDIENCE_GEO_YYYYMM
- `utm_content=SYN_CLUSTER_PIN_V1` — 4 segments: APP_CONCEPT_FORMAT_VARIANT
- Base domain matches registry: `https://www.synthetic.pics` (`config/social-growth/product-matrix.ts`)

## Tracking block (taxonomy v1, enforced by social-audit layer 8)
- `campaign_id=SYN_PIN_DISCOVERY_ARTBUYERS_US_202612` (must equal utm_campaign)
- `content_id=syn-pin-2026-12-28-the-cluster-has-veins-abstract-landscape-cellular-forms-6481393` / creative `SYN_CLUSTER_PIN_V1` (must equal utm_content)
- `platform_group` per `platformGroupFor(pinterest)`, `funnel_stage` per `funnelStageFor(portfolio)`, `taxonomy_version=v1`
- GA4 join: `utm_campaign` → campaign_id, `utm_content` → content_id (custom dimensions, see docs/TAXONOMY.md §6)

## Advertising angles (advisory, opt-in --angles; primary copy unchanged)
angles not requested (run with --angles)

## Paid variant (advisory, opt-in --paid; organic path unchanged)
paid variant not requested (run with --paid)

## Creative spec (gallery-only)
- Format: pin — Glossy pink spheres overlap and recede, their spiraling lines suggesting circulation.
- Source asset: Gallery artwork: 2026-12-28-the-cluster-has-veins-abstract-landscape-cellular-forms-6481393 (real asset only, no generated imagery)
- Platform format: Evergreen pin, 1000x1500, keyword title + description, deep link
- CTA style: Explore / Shop / Read the recipe
- Creative: 1000x1500 pin, artwork hero plus detail crop (gallery artwork only)
- Publish endpoint (when credentialed): POST https://api.pinterest.com/v5/pins
- Media note: Single 1000x1500 pin card from gallery artwork (portrait JPEG, native pin)

## Manual publish steps (owner)
1. Build creative from the source asset above (gallery artwork / recipe / product page only).
2. Post natively to pinterest with copy above + destination link.
3. Screenshot published post + save post URL.
4. Report back: reach / saves / clicks (no fabricated stats).

## Evidence for close
- Hook: present (see Copy)
- CTA: Explore the gallery
- Destination + UTM: verified above
- Creative: pin spec + source asset noted
- Platform screenshot note: to be added after auto/manual post (see steps above)
