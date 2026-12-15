# KitchenGearLab bilingual publication — V2.1

The canonical editorial inputs are the static EN-CA and FR-CA HTML files. The explicit route map contains 36 pairs (72 pages), including 19 Ninja guides per language and two hubs. `_data/bilingual-pages.json` drives historical maintenance helpers; `_qa/site-contract.json` independently declares the reviewed release inventory.

Edit both localized HTML sources deliberately. Keep canonical, reciprocal hreflang, sitemap, model identity and commercial attributes consistent. The native `_includes/header.html` generates the language switch and shared navigation. There is no client-side translator or automatic language redirect.

`python scripts/bilingual.py build` and `node scripts/render-ninja.mjs` now validate the complete bilingual sources and invoke real Jekyll. They never regenerate French editorial copy from the archived translation catalogue or overwrite a hub/sitemap with the former 15-model English registry. Both accept `--check` for source-only validation. The old translation extraction helpers remain available for reference; the former bulk publishing implementation has no CLI publishing path.

```sh
ruby scripts/build-publication.rb
node scripts/check-publication.mjs --site-dir _site
python3 scripts/check-bilingual.py --site-dir _site
python3 _qa/check-regeneration.py
```

Install GitHub Pages 232 dependencies, including Jekyll 3.10.0. `check-bilingual.py` validates exact locale switches, same-language navigation, schema visibility, executable-script parity, commercial integrity and EN/FR images. It retains full-segment detection of untranslated English from the original reviewed catalogue, including metadata and JSON-LD. This check found and prompted correction of four new French FAQ navigation labels.

The historical 30 unit tests use `_site` by default, or `KGL_SITE_DIR` for a downloaded actual artifact. Seasonal provenance tests also need the excluded owner-supplied originals. The isolated QA workflow proves that both historical generator commands, including check modes, leave every tracked input unchanged and preserve all 72 output routes.

See [the validator migration](../_qa/VALIDATOR-MIGRATION.md) for obsolete assertions, baseline failures and preserved guarantees. `_qa`, `_reports`, scripts, editorial inputs and originals remain excluded by the unchanged real Jekyll configuration. Generic QA artifact uploads do not deploy Pages.
