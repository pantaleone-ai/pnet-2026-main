# Publish packet — syn-fb-2026-12-28-the-cluster-has-veins-abstract-landscape-cellular-forms-6481393 (Issue #588)

App: `synthetic-pics` / Platform: `facebook` / Type: `facebook-post` / Pillar: `product`

## Copy audit (advisory, non-blocking; enforced at publish/auto-approve)
pass (engine on): clean

## Copy (paste to facebook)
Hook: New in the gallery: The Cluster Has Veins in translucent-spherical-forms.
Body: Glossy pink spheres overlap and recede, their spiraling lines suggesting circulation.
CTA: Explore the gallery
Framework: Angle Test (angle-test) — Seed hook -> rotated angle (pain/desire/proof/identity/contrarian)
Hashtags: none (facebook stays clean)

## Destination + UTM
Full URL:
`https://www.synthetic.pics/image/2026-12-28-the-cluster-has-veins-abstract-landscape-cellular-forms-6481393?utm_source=facebook&utm_medium=organic_social&utm_campaign=SYN_FB_DISCOVERY_ARTBUYERS_US_202612&utm_content=SYN_CLUSTER_FB_V1`

Breakdown (verified against `lib/growth/utm.ts` + `lib/social-growth/social-utm.ts`):
- `utm_source=facebook` (platform)
- `utm_medium=organic_social` (social convention)
- `utm_campaign=SYN_FB_DISCOVERY_ARTBUYERS_US_202612` — 6 segments: APP_PLATFORM_OBJECTIVE_AUDIENCE_GEO_YYYYMM
- `utm_content=SYN_CLUSTER_FB_V1` — 4 segments: APP_CONCEPT_FORMAT_VARIANT
- Base domain matches registry: `https://www.synthetic.pics` (`config/social-growth/product-matrix.ts`)

## Tracking block (taxonomy v1, enforced by social-audit layer 8)
- `campaign_id=SYN_FB_DISCOVERY_ARTBUYERS_US_202612` (must equal utm_campaign)
- `content_id=syn-fb-2026-12-28-the-cluster-has-veins-abstract-landscape-cellular-forms-6481393` / creative `SYN_CLUSTER_FB_V1` (must equal utm_content)
- `platform_group` per `platformGroupFor(facebook)`, `funnel_stage` per `funnelStageFor(product)`, `taxonomy_version=v1`
- GA4 join: `utm_campaign` → campaign_id, `utm_content` → content_id (custom dimensions, see docs/TAXONOMY.md §6)

## Advertising angles (advisory, opt-in --angles; primary copy unchanged)
angles not requested (run with --angles)

## Paid variant (advisory, opt-in --paid; organic path unchanged)
paid variant not requested (run with --paid)

## Creative spec (gallery-only)
- Format: facebook-post — Glossy pink spheres overlap and recede, their spiraling lines suggesting circulation.
- Source asset: Gallery artwork: 2026-12-28-the-cluster-has-veins-abstract-landscape-cellular-forms-6481393 (real asset only, no generated imagery)
- Platform format: Single visual plus short useful caption, link post
- CTA style: Learn more / Shop the product
- Creative: single visual + short caption, link post to Destination URL
- Media note: Single 1200x630 visual + short caption, photo post

## Manual publish steps (owner)
1. Build creative from the source asset above (gallery artwork / recipe / product page only).
2. Post natively to facebook with copy above + destination link.
3. Screenshot published post + save post URL.
4. Report back: reach / saves / clicks (no fabricated stats).

## Evidence for close
- Hook: present (see Copy)
- CTA: Explore the gallery
- Destination + UTM: verified above
- Creative: facebook-post spec + source asset noted
- Platform screenshot note: to be added after auto/manual post (see steps above)

## Builder warnings
- facebook needs a per-post visual: build 1200x630 public/fb/syn-fb-2026-12-28-the-cluster-has-veins-abstract-landscape-cellular-forms-6481393-588/1.jpg from the source artwork (or stamp **Images:**), then re-run
