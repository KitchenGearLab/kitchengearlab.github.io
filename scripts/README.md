# Ninja bilingual maintenance — V2.1

Canonical inputs are the reviewed static English and French HTML. There are 19 Ninja model guides per locale, two hubs, and 72 public HTML routes. The old EN-only `_data/ninja-products.json` and `_templates` collection remain archived provenance; publishing commands no longer consume them or overwrite bilingual editorial pages.

See [VALIDATOR-MIGRATION.md](../_qa/VALIDATOR-MIGRATION.md) and [BILINGUAL.md](BILINGUAL.md) for the acceptance declarations, exact change journal, legacy assertion reconciliation and generation checks.

```sh
ruby scripts/build-publication.rb
node scripts/check-publication.mjs --site-dir _site
node scripts/check-site.mjs --site-dir _site
node scripts/audit-commercial.mjs --site-dir _site
node scripts/check-seo-growth.mjs --site-dir _site
python3 scripts/check-bilingual.py --site-dir _site
python3 _qa/check-regeneration.py
node _qa/test-validator-mutations.mjs _site
```

The build requires Jekyll 3.10.0; the isolated QA workflow installs GitHub Pages 232. It uses the actual `_config.yml`, native Liquid, production mode, safe mode, and a bounded `_site` destination. Build provenance records Ruby/Jekyll/Liquid versions and every output checksum outside the public artifact. This is not a LiquidJS preview.

Commercial acceptance protects the exact 168 Amazon.ca anchors (84 per language), their ASIN/tag/rel/tracking attributes, localized disclosures, existing import/voltage warnings and paused purchase modules. The audit makes no Amazon clicks or live price/stock assertions.

Historical artwork and global CSS/JS are protected. Three new owner-authorized AI editorial illustrations are admitted with localized captions, responsive WebP heroes and padded social derivatives. The BN801C master remains blocked for materially inconsistent pitcher graduations; neither language uses it. Original artwork, private reference copies, tools and reports stay outside the Jekyll artifact.

Browser tests block external analytics and purchase requests. Synthetic GA4 events verify instrumentation locally, not receipt in the production GA4 property. Lighthouse is a local lab measurement against downloaded real Jekyll artifacts; it does not certify field CWV or INP. No maintenance command merges, deploys or requests indexing.
