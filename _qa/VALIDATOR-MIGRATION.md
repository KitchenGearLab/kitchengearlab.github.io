# GATE V2.1 — Validator reconciliation

The canonical editorial input is now the reviewed static EN-CA and FR-CA HTML, rendered by native Jekyll. The old EN-only model templates and translation generator are archival inputs, not publishing authorities. `render-ninja.mjs` and `bilingual.py build` validate and build the complete site without rewriting editorial sources. The QA workflow tests both commands, including their check modes, against every tracked input.

Acceptance declarations are independent of the artifact: `site-contract.json` declares 36 route pairs, 19 model identities, exact commercial anchors and protected assets from commit `7284904f36dbc71ea5950c7108f0bbf705719dda`. `changes-v21.json` journals each exact, reasoned editorial replacement. A missing route, model or purchase anchor cannot lower the expected count by disappearing from observed output.

| Historical assertion or mechanism | Reconciled guarantee |
| --- | --- |
| 15 model entries, 15 hub cards, 32 public pages | Exact declared 19 models in each locale, both hub card sets, 72 routes and 36 pairs; duplicate and missing declarations fail. |
| 72 purchase anchors in English; English CTA/disclosure text required in French | Exact unchanged 168 commercial anchor records, 84 per locale; localized disclosure before purchase, Canada destination text, model/ASIN/tag/rel/new-tab/tracking validation. |
| Seven suspended Philips modules only in EN | Each baseline module and adjacent voltage/import warning is protected in both languages. Unresolved destinations remain inactive. |
| Old historical full-page hashes before bilingual/header/seasonal changes | Reconstruct immutable V2 candidate sources plus exact approved V2.1 transformations. Titles, H1s, canonicals, commercial attributes and historical assets also have independent guards. |
| CSS ceiling of 35,000 bytes already exceeded by baseline | Existing CSS byte content and baseline-derived 38,715-byte budget are protected; no global style changes. |
| English-only language, schema and general Ninja navigation assertions | Exact locale, reciprocal canonicals/hreflang/sitemap, native header switch, five categories and same-language internal links across both locales. |
| Mandatory image on every model; blanket prohibition on AI imagery | Explicit admission matrix: truthful caption, owner-confirmed rights, consistent EN/FR hero/social/schema, eager high-priority LCP and intrinsic dimensions for admitted assets. Materially incorrect BN801C image must remain absent. Historical images remain immutable. |
| Source HTML byte equality with rendered publication | Only front matter and native shared Liquid header expansion may differ. All remaining editorial content is compared; binary asset bytes remain exact. Text fingerprints normalize CRLF/LF against immutable Git blobs for cross-platform builds. |
| `.gitkeep` files expected as public assets | Their source content stays protected; hidden files must not be published. Entire artifact inventory is compared with the intended public source set; private files and originals fail closed. |
| Fixed `_site/header2` fixture and 64-page header tests | Test the supplied real `_site`/`KGL_SITE_DIR` artifact and dynamic declared pairs. Existing historical navigation destinations, source includes, shared header ownership, seasonal protections and source bodies remain tested. All 30 test methods remain. |
| 32-pair translation catalogue used to regenerate French copy | Static French source is authoritative. Preserve full-segment untranslated-text detection using the original 2,319-segment catalogue (2,185 translated and 134 explicitly preserved), including metadata and JSON-LD; additionally verify scripts, switch states and visible schema FAQs. Four newly introduced FAQ navigation labels were actually localized instead of exempted from this guard. |
| Seven SEO growth edits, fixed November dates and obsolete raw copied-header checks | Exact reviewed change journal, all 72 metadata sets, protected includes, sitemap revision dates no earlier than content revisions, all resolved internal fragments. |
| EN-only renderer overwrites hubs/sitemap; bulk translator overwrites French pages | Both compatibility entry points invoke the same real Jekyll build from canonical static localized HTML. Regeneration checks hash every tracked input and validate all generated routes after every command. |
| Previous targeted assertion required all eight new guides to have no images | The same 498 targeted checks are replayed against a fresh inventory; this assertion now admits only the three explicitly reviewed, rights-confirmed illustrations and still forbids the defective fourth image and fabricated offers/reviews. |

The shared site, commercial, publication and SEO entry points intentionally invoke one complete contract rather than divergent duplicated logic. A shared check count is not four independent test suites. Supplemental bilingual semantics, historical unit tests, HTML validation, browser/axe checks, mutation tests and Lighthouse provide different evidence.

## Baseline comparison

The archived V2 evidence predates reconciliation: the old site validator failed on the 64-page main baseline (109 failures / 9,157 checks) and the 72-page V2 candidate (118 / 10,513). The old commercial audit failed on both (140 and 184 findings). French disclosures/CTA text, old inventories and raw-header assumptions explain these families. The bilingual validator stopped at an undeclared new sitemap route; the renderer stopped at a native shared include; SEO growth reported 56 failed assertions. These logs are retained in the excluded local evidence directory; they are not relabeled as V2.1 results.

## Reproduction

Install `github-pages` version 232, which includes Jekyll 3.10.0. Run:

```sh
ruby scripts/build-publication.rb
node scripts/check-publication.mjs --site-dir _site
python3 scripts/check-bilingual.py --site-dir _site
python3 _qa/check-regeneration.py
node _qa/test-validator-mutations.mjs _site
```

Historical seasonal provenance unit tests additionally require the owner's excluded original artwork and local provenance manifests; those 30 tests are run locally against the downloaded real artifact. No original artwork, private source paths or local toolchain is uploaded by the QA workflow. Reports and QA tooling are excluded from the public Jekyll output.
