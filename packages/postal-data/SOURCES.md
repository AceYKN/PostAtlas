# Sources

The keys in areas.json come from i18n-iso-countries. A non-null value is the document code from the [UPU addressing menu](https://www.upu.int/en/Postal-Solutions/Programmes-Services/Addressing-Solutions), checked on 2026-12-13. This directory does not establish service availability or operator coverage.

Tariff files contain price facts in integer minor units. Each file links to the operator's price table and conditions. Zone membership and availability are independent. The initial review combines transcription from official tables, separate sample checks and automated route replay. The review log identifies the method and reviewer. No independent human approval is recorded.

Source documents and operators' branding remain subject to their original terms. The MIT license applies to PostAtlas code.

## Directory and address layout

The primary directory is the [UPU register of designated operators](https://www.upu.int/getmedia/6ce17858-561f-44dd-9180-74445e45b21e/20260205dPRMListOfEntities_EN), position on 5 February 2026. The page and footnote references in directory.json correspond to the printed PDF. Exceptions link to their own postal, government or territorial source. Directory entries identify a postal provider or the handling of a special territory. A designation alone says nothing about current acceptance of a given product. Multiple operators and station-only or uninhabited destinations are represented separately. Denmark uses the regulator's current letter-delivery information.

Address templates in address.json are adapted from [Google libaddressinput RegionDataConstants](https://github.com/google/libaddressinput/blob/master/common/src/main/java/com/google/i18n/addressinput/common/RegionDataConstants.java), copyright 2010 Google Inc., under the [Apache License 2.0](LICENSE-libaddressinput.txt). Only formatting fields were retained and the country list was filtered on 2026-12-13. The local formatter uses a generic layout if the upstream record omits one. No address or contact data is sent to Google.

## Price and availability review

The initial snapshot is dated 13 December 2026. JP, DE and GB keep individual calculators. The other 29 origins use ordered weight brackets in tariffs.json. The service name, format, band and route in each rule identify the tariff line. Where available, rule-level source and extraSource override the corresponding book references. For TWD, amounts use cents internally and display whole dollars. ISK and JPY use whole units.

For a proposed change, record the operator's publication, applicable route, effective window and service constraints. Compare domestic and international examples in samples.json with the operator table separately. Exercise the boundaries and check the largest quoted weight. Resolve conflicting sources before restoring pricing. For the review record, use SHA-256 over UTF-8 JSON.stringify([book, samples[code]]) and over each of directory.json and availability.json parsed and serialized individually. A fingerprint only detects changes. Reconcile changes with the published tariff, repeat boundary checks, then update the record and rerun CI. This process requires no human sign-off.

Availability sources for US, GB and TW are recorded in availability.json. Japan's published service list is in JP.json. These are selected checks, not a live disruption feed for all countries. The Taiwan collection-box guidance comes from [Chunghwa Post](https://subservices.post.gov.tw/post/internet/Child/let_c_a_3.jsp).

The read-only source workflow compares document hashes twice weekly and reports changes, failed requests and approaching review dates. Dynamic HTML can change without a price change. A failed automated fetch needs inspection. The workflow cannot modify or publish a tariff.

## Royal Mail service interruptions

[Royal Mail international incident bulletin](https://www.royalmail.com/international-incident-bulletin), checked 2026-12-13. availability.json (GB) records the following nationwide export suspensions for the supported letters and postcards:

| Destination | Since | Bulletin basis |
| --- | --- | --- |
| AF Afghanistan | 2021-08-09 | Start date |
| HT Haiti | 2024-11-10 | Start date |
| IR Iran | 2026-03-01 | Start date; last updated 2026-10-06 |
| SD Sudan | 2025-01-06 | Affecting Postings, not the earlier incident date |
| SO Somalia | 1991-10 | Month only |
| SY Syria | 2012-12 | Month only |
| YE Yemen | 2015-03 | Month only |

When the day is unknown, the onset month returns no price (`unpriced`); later months report `suspended`. An optional `resumed` is the **first day open**, in the posting origin's local time. Close an interval only on official evidence of resumption.

This is a manual snapshot, not a live availability feed. It does not model regional restrictions, temporary delays or all destination-specific conditions; absence from the list is not proof of service.

## Currency

A dated [Frankfurter](https://frankfurter.dev/methodology/) reference table ships with the app. Run `npm run fx` to rebuild the offline snapshot. When conversion is selected, the browser requests the same EUR table for all routes without credentials or a referrer. It keeps a local copy and retries on reconnection. Amounts in the postal currency remain authoritative.

## Macao and Hong Kong

Macao uses the [CTT correspondence tariff](https://www.ctt.gov.mo/MacauPost/Contents/CorresPostage.aspx?lang=zh-CN), [format limits](https://www.ctt.gov.mo/MacauPost/Contents/corressizelimit.aspx) and selected destinations in the [18 September service notice](https://www.ctt.gov.mo/News/Details/MPW/11323?culture=zh-tw&pm=11323). The two transport modes have separate zones. The published surface increment for mainland China, Hong Kong and Taiwan changes above 1 kg, so the first version stops that service at 1 kg. For Hong Kong small letters, the [government circular](https://gia.info.gov.hk/general/202603/23/P2026032300246_536830_1_1774236463607.pdf) covers local service on p. 1, airmail on p. 3 and surface on p. 7.

## China Post: international reference rates, not availability

[China Post international letter-post tariff](https://www.chinapost.com.cn/cn/report/1910/11959-1.html), §§2–3, published 2019-10-29, checked 2026-12-13. This publication does not establish an effective window or which services are accepted today. `CN-reference.json` keeps both validity dates null and acceptance unverified. It contains ordinary letter and postcard tariffs in fen only. The dated reference panel is separate from priced services, filters, rankings and the release route counts. New acceptance evidence would require a separate review.

- §2, SAL: the first four groups are for letters. The postcard row following the second header is one price across that table's three groups, transcribed separately. At ISO level, Portugal has two letter rates (mainland vs Azores/Madeira); omit the ambiguous letter total but retain the common postcard price. Ascension and Tristan da Cunha do not stand for all of SH. An unlisted destination such as India or Malaysia is not priced for SAL or treated as suspended.
- §3, surface: use the ordinary international tariff and the 27 explicitly listed reductions for letters only. Exclude special or operator-less areas, domestic mail and the [separate HK/MO/TW tariff](https://www.chinapost.com.cn/cn/report/1910/11784-1.html).
- Both letter tables price the first 20 g, then every started 10 g. The 2 kg calculation ceiling is the document-letter category in the [UPU Convention Manual, June 2026, art. 17 §2.2](https://www.upu.int/UPU/media/upu/files/aboutUpu/acts/06-manualsInThreeVolumes/actInThreeVolumesConventionManual202606_En.pdf#page=100), not evidence of a specific route's acceptance limit. Do not borrow airmail zones, extras, tracking, or drop-off conditions.
- The release replay checks the SHA-256 of the serialized reference file (`chinaReferenceDigest`), scope and numeric fixtures. The reference panel is withheld after its review deadline; the scheduled monitor checks both documents and reports the deadline separately.

## Additional posting origins, 2026-12-13

- [European evidence](../../docs/tariff-evidence/europe-2026-12-13.json): PL, HU, RO, ME, HR, LI, MC, LT, MD. No international postcard inference for LI or MC.
- [Asian evidence](../../docs/tariff-evidence/asia-2026-12-13.json): BT, PK and LK. Sri Lanka surface zones are limited to the separately documented dispatch and omit known suspensions; SAL is not inferred from parcel service.
