# Sources

The keys in areas.json come from i18n-iso-countries. A non-null value is the document code from the [UPU addressing menu](https://www.upu.int/en/Postal-Solutions/Programmes-Services/Addressing-Solutions), checked on 2026-12-13. This directory does not establish service availability or operator coverage.

Tariff files contain price facts in integer minor units. Each file links to the operator's price table and conditions. Zone membership and availability are independent. The initial review combines transcription from official tables, separate sample checks and automated route replay. The review log identifies the method and reviewer. No independent human approval is recorded.

Source documents and operators' branding remain subject to their original terms. The MIT license applies to PostAtlas code.

## Directory and address layout

The primary directory is the [UPU register of designated operators](https://www.upu.int/getmedia/6ce17858-561f-44dd-9180-74445e45b21e/20260205dPRMListOfEntities_EN), position on 5 February 2026. The page and footnote references in directory.json correspond to the printed PDF. Exceptions link to their own postal, government or territorial source. Directory entries identify a postal provider or the handling of a special territory. A designation alone says nothing about current acceptance of a given product. Multiple operators and station-only or uninhabited destinations are represented separately. Denmark uses the regulator's current letter-delivery information.

Address templates in address.json are adapted from [Google libaddressinput RegionDataConstants](https://github.com/google/libaddressinput/blob/master/common/src/main/java/com/google/i18n/addressinput/common/RegionDataConstants.java), copyright 2010 Google Inc., under the [Apache License 2.0](LICENSE-libaddressinput.txt). Only formatting fields were retained and the country list was filtered on 2026-12-13. The local formatter uses a generic layout if the upstream record omits one. No address or contact data is sent to Google.

## Price and availability review

The initial snapshot is dated 13 December 2026. JP, DE and GB keep individual calculators. The other 28 origins use ordered weight brackets in tariffs.json. The service name, format, band and route in each rule identify the tariff line. Where available, rule-level source and extraSource override the corresponding book references. For TWD, amounts use cents internally and display whole dollars. ISK and JPY use whole units.

For a proposed change, record the operator's publication, applicable route, effective window and service constraints. Compare domestic and international examples in samples.json with the operator table separately. Exercise the boundaries and check the largest quoted weight. Resolve conflicting sources before restoring pricing. For the review record, use SHA-256 over UTF-8 JSON.stringify([book, samples[code]]) and over each of directory.json and availability.json parsed and serialized individually. A fingerprint only detects changes. Review changed prices manually before updating the record.

Availability sources for US, GB and TW are recorded in availability.json. Japan's published service list is in JP.json. These are selected checks, not a live disruption feed for all countries. The Taiwan collection-box guidance comes from [Chunghwa Post](https://subservices.post.gov.tw/post/internet/Child/let_c_a_3.jsp).

The read-only source workflow compares document hashes twice weekly and reports changes, failed requests and approaching review dates. Dynamic HTML can change without a price change. A failed automated fetch needs inspection. The workflow cannot modify or publish a tariff.

## Currency

A dated [Frankfurter](https://frankfurter.dev/methodology/) reference table ships with the app. Run `npm run fx` to rebuild the offline snapshot. When conversion is selected, the browser requests the same EUR table for all routes without credentials or a referrer. It keeps a local copy and retries on reconnection. Amounts in the postal currency remain authoritative.
