# Sources

The keys in areas.json come from i18n-iso-countries. A non-null value is the document code from the [UPU addressing menu](https://www.upu.int/en/Postal-Solutions/Programmes-Services/Addressing-Solutions), checked on 2026-12-13. This directory does not establish service availability or operator coverage.

Tariff files contain price facts in integer minor units. Each file links to the operator's price table and conditions. Zone membership and availability are independent. The initial review combines transcription from official tables, separate sample checks and automated route replay. The review log identifies the method and reviewer. No independent human approval is recorded.

Source documents and operators' branding remain subject to their original terms. The MIT license applies to PostAtlas code.

## Directory and address layout

The primary directory is the [UPU register of designated operators](https://www.upu.int/getmedia/6ce17858-561f-44dd-9180-74445e45b21e/20260205dPRMListOfEntities_EN), position on 5 February 2026. The page and footnote references in directory.json correspond to the printed PDF. Exceptions link to their own postal, government or territorial source. Directory entries identify a postal provider or the handling of a special territory. A designation alone says nothing about current acceptance of a given product. Multiple operators and station-only or uninhabited destinations are represented separately. Denmark uses the regulator's current letter-delivery information.

Address templates in address.json are adapted from [Google libaddressinput RegionDataConstants](https://github.com/google/libaddressinput/blob/master/common/src/main/java/com/google/i18n/addressinput/common/RegionDataConstants.java), copyright 2010 Google Inc., under the [Apache License 2.0](LICENSE-libaddressinput.txt). Only formatting fields were retained and the country list was filtered on 2026-12-13. The local formatter uses a generic layout if the upstream record omits one. No address or contact data is sent to Google.

## Price and availability review

The initial snapshot is dated 13 December 2026. JP, DE and GB keep individual calculators. The remaining origins use ordered weight brackets in tariffs.json. The service name, format, band and route in each rule identify the tariff line. Where available, rule-level source and extraSource override the corresponding book references. For TWD, amounts use cents internally and display whole dollars. ISK and JPY use whole units.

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

## Czech Post: Cuba

[Česká pošta international service bulletin](https://www.ceskaposta.cz/en/sluzby/zasilky-zahranici/dulezite-informace), Cuba row, outbound only. All mail acceptance was suspended from **1 July 2026**. The bulletin does not give a reopening date. The **31 December 2026** review cutoff is not a resumption date: without a new review, withhold the price and current status.

Checked 13 December 2026 (Taipei) against two public index captures of the same operator page, dated relatively as “yesterday” and “3 weeks ago”. Both retain the Cuba row without a resumption. Exact crawl times were not supplied; direct retrieval returned a human-verification challenge. The [Czech Embassy’s 16 July notice](https://mzv.gov.cz/havana/cz/viza_a_konzularni_informace/nefunkcni_postovni_spojeni_mezi_ceskem_a.html) distinguishes a direct dispatch disruption on 17 June and **Cuba’s outbound** stop to Europe on 10 July. Neither date sets the Czech acceptance cutoff.

## Currency

A dated [Frankfurter](https://frankfurter.dev/methodology/) reference table ships with the app. Run `npm run fx` to rebuild the offline snapshot. When conversion is selected, the browser requests the same EUR table for all routes without credentials or a referrer. It keeps a local copy and retries on reconnection. Amounts in the postal currency remain authoritative.

## Macao and Hong Kong

Macao uses the [CTT correspondence tariff](https://www.ctt.gov.mo/MacauPost/Contents/CorresPostage.aspx?lang=zh-CN), [format limits](https://www.ctt.gov.mo/MacauPost/Contents/corressizelimit.aspx) and selected destinations in the [18 September service notice](https://www.ctt.gov.mo/News/Details/MPW/11323?culture=zh-tw&pm=11323). The two transport modes have separate zones. The published surface increment for mainland China, Hong Kong and Taiwan changes above 1 kg, so the first version stops that service at 1 kg. For Hong Kong small letters, the [government circular](https://gia.info.gov.hk/general/202603/23/P2026032300246_536830_1_1774236463607.pdf) covers local service on p. 1, airmail on p. 3 and surface on p. 7.

## Singapore: hold on heavier outbound paper letters

Checked 2026-12-13. SingPost's [Delivery Rates & Mailing Guidelines V202601, p. 3](https://www.singpost.com/dam/files/documents/2026-01/Delivery_Rates_and_Mailing_Guidelines_V202601_for_website.pdf#page=3), **Basic Mail → Letters/Printed Papers**, lists a 2 kg ceiling and an optional S$3.60 registration fee. Footnote 5 limits registration to non-commercial paper documents from 1 January 2026. It does not date the entire tariff.

- The [Airmail product page, Weight & dimensions](https://www.singpost.com/sending-overseas/airmail) distinguishes Basic Mail (500 g) from Basic Package (2 kg). The [overseas FAQ, International Mail Services](https://www.singpost.com/support/sending-an-item/sending-overseas) instead says 2 kg for ordinary airmail and 500 g for overseas registration.
- The [Registered Service product page](https://www.singpost.com/sending-overseas/registered-service) says up to 2 kg for paper items of no commercial value where the destination accepts that service. It does not resolve the FAQ discrepancy.

Keep both outbound letter services through **500 g inclusive** on already mapped routes. Above that common range, withhold prices (`unpriced`), not a service suspension or an assertion that the counter refuses mail. Do not use the separate small-packet table for a letter. Recheck both limits before expanding coverage. Per-piece postcards and domestic rates are unchanged.

At 500 g, in Singapore cents: MY 145 + 4 × 110 = 585, CN 95 + 48 × 25 = 1,295, US 155 + 48 × 35 = 1,835. Adding 360 gives 945, 1,655 and 2,195 respectively. The boundary replay in `tests/coverage.test.ts` covers all three zones, including 500.01 g, 501 g and 2 kg.

## China Post domestic printed matter and outbound goods

Checked 2026-12-13. [China Post domestic rates, 2026-05-22](https://www.chinapost.com.cn/cn/report/2605/7535-1.html), [table image](https://www.chinapost.com.cn/res/cn/a_report/2069/327965154067192.png), agree with rows 3 and 6 of the [State Post Bureau table](https://www.spb.gov.cn/gjyzj/c200092/201612/da9c512599244df1a273b2174d420f4a.shtml) on the first 100 g (80/120 fen, local/non-local), each started additional 100 g (20/40 fen), and one optional 300 fen registration fee. Use the latter table’s note 1 for the local boundary. Do not reuse older first-band amounts from 2005: [2015 pricing reform](https://fgw.hunan.gov.cn/xxgk_70899/zcfg/gjjfg/201506/t20150602_2070625.html) moved printed matter to operator pricing.

Only CN → CN is priced. The [Postal Law](https://www.spb.gov.cn/gjyzj/c100009/c100012/201504/a19db232da254cfe9f9f79701f278abd.shtml), articles 15 and 25, sets the 5 kg scope for universal-service printed matter and requires inspection for items other than letters. The calculator stops there rather than treating this scope as a ban on heavier mail. Present items for inspection before sealing. No assumption of letter or postcard rates, postbox eligibility, or guaranteed tracking.

`CN-guide.json` also indexes the operator's outbound quote form, ordinary small packets (online channel only), parcels, EMS, commercial express and its notice ending international registration for goods on 2026-01-01. These links do not establish rates or route availability, do not apply to domestic registration, and are not counted as priced services.

## China Post international reference rates

[China Post international letter-post tariff](https://www.chinapost.com.cn/cn/report/1910/11959-1.html), §§1–3, published 2019-10-29, checked 2026-12-13. This publication does not establish an effective window or which services are accepted today. `CN-reference.json` keeps both validity dates null and acceptance unverified. It contains ordinary letter and postcard tariffs in fen only. The dated reference panel is separate from priced services, filters, rankings and the release route counts. New acceptance evidence would require a separate review.

- §1, air: 120 additional destinations have reference prices only. The ten named neighboring destinations take precedence over the broader groups. [UN M49 regions](https://unstats.un.org/unsd/methodology/m49/) guide assignments for other Asian, European, American, African and Pacific destinations. Christmas Island and the Cocos Islands are outside the Pacific island mapping. The tests check for overlaps with regular airmail quotes.
- §2, SAL: the first four groups are for letters. The postcard row following the second header is one price across that table's three groups, transcribed separately. At ISO level, Portugal has two letter rates (mainland vs Azores/Madeira); omit the ambiguous letter total but retain the common postcard price. Ascension and Tristan da Cunha do not stand for all of SH. An unlisted destination such as India or Malaysia is not priced for SAL or treated as suspended.
- §3, surface: use the ordinary international tariff and the 27 explicitly listed reductions for letters only. Exclude special or operator-less areas, domestic mail and the [separate HK/MO/TW tariff](https://www.chinapost.com.cn/cn/report/1910/11784-1.html).
- Both letter tables price the first 20 g, then every started 10 g. The 2 kg calculation ceiling is the document-letter category in the [UPU Convention Manual, June 2026, art. 17 §2.2](https://www.upu.int/UPU/media/upu/files/aboutUpu/acts/06-manualsInThreeVolumes/actInThreeVolumesConventionManual202606_En.pdf#page=100), not evidence of a specific route's acceptance limit. Do not borrow airmail zones, extras, tracking, or drop-off conditions.
- The release replay checks the SHA-256 of the serialized reference file (`chinaReferenceDigest`), scope and numeric fixtures. The reference panel is withheld after its review deadline; the scheduled monitor checks both documents and reports the deadline separately.

## Regional China Post letters

[Hong Kong, Macao and Taiwan](https://www.chinapost.com.cn/cn/report/1910/11784-1.html) use seven basic weight brackets through 2 kg. For air letters add 50 fen per started 10 g from the first gram. Postcards use a flat supplement. Registered air letters include 1,600 fen for registration.

## Standard postcards

The following sources were checked on 13 December 2026. The prices apply to ordinary postcard formats within the indicated tariff class.

- Switzerland — [Swiss Post magazine, May 2026, p. 36](https://www.post.ch/-/media/portal-opp/k/dokumente/prio/prio-01-2026.pdf?hash=174B8FC7C41BC8EFD3015C3B0A98B216&sc_lang=de&vs=1#page=36) lists domestic A-Post and both international postcard prices.
- Norway — [Posten's instructions for postcards](https://www.posten.no/en/sending/sending-abroad/letters-abroad) and the [stamped small format](https://www.posten.no/priser/utskriftsvennlige-prislister-2026/Priser-post-betalt-med-frimerker_01022026.pdf).
- Sweden — [PostNord's letter definition](https://www.postnord.se/siteassets/pdf/villkor/pav-och-pakn/pav_2026_1.pdf#page=1) includes postcards. Use the [first weight step](https://www.postnord.se/privat/priser-och-villkor/portotabeller/portotabell-brev) for stamped mail.
- Slovakia — unwrapped postcards qualify as ordinary [domestic](https://www.posta.sk/posielanie/list) and [international](https://www.posta.sk/posielanie/list-do-zahranicia) letters. The Czech Republic has its own rate.
- Slovenia — the domestic and international tariff PDFs linked in the SI record have explicit Dopisnica rows on page 1, stamps B and D respectively.

## Poland

[Poczta Polska's universal service tariff](https://www.poczta-polska.pl/wp-content/uploads/2024/05/cennik_uslug_powszechnych_w_obrocie_krajowym_i_zagranicznym_022025.pdf), effective 1 March 2025, covers domestic S economy and priority (pp. 2, 4), international priority letters through 2 kg and postcards up to 50 g (pp. 6–7). For both ordinary and registered letters the third step ends at 350 g (pp. 6–8). The route table on pp. 12–18 assigns zones, combining A1–A5 into A for letters.

The expanded ordinary letter lists include 192 destinations matched against the ordinary-letter column of the [19 November 2026 service list](https://www.poczta-polska.pl/wp-content/uploads/2026/08/lista-krajow-do-ktorych-swiadczone-sa-uslugi-poczty-polskiej_2026-11-19_argentyna_wznowienie.pdf). Only correspondence is covered. The earlier United Arab Emirates entry and existing registered services retain their separate tariff evidence. Missing or ambiguous routes and suspensions remain unpriced.

## Additional posting origins, 2026-12-13

- [European evidence](../../docs/tariff-evidence/europe-2026-12-13.json): PL, HU, RO, ME, HR, LI, MC, LT, MD. No international postcard inference for LI or MC.
- [Asian evidence](../../docs/tariff-evidence/asia-2026-12-13.json): BT, PK and LK. Sri Lanka surface zones are limited to the separately documented dispatch and omit known suspensions; SAL is not inferred from parcel service.

## Additional operator tariffs · batch 2

- [European source and exception notes](../../docs/tariff-evidence/europe-extra-2026-12-13.json): RS, AL, SM, DK, CY, LV, BA, FO and IM; country coverage does not count FO or IM as states.
- [Asian source and exception notes](../../docs/tariff-evidence/asia-extra-2026-12-13.json): IN, MY and PH. MY postcard prices use a separately published catalogue without a stated transport. PH national intra-province and inter-air are shown separately.

## Additional operator tariffs · batch 3

- [Official tables](../../docs/tariff-evidence/eurasia-2026-12-13.json): AZ, MK and KZ; AZ postcard dimensions and KZ 10 g postcard limit verified in the corresponding tables.
- [Official tables](../../docs/tariff-evidence/caribbean-2026-12-13.json): JM, GY and GI. GI counts only as a postal area.
- [Official tables](../../docs/tariff-evidence/asia-3-2026-12-13.json): KR, TH, BN and NP.
- [Official tables](../../docs/tariff-evidence/brazil-2026-12-13.json): BR. Omit ambiguous postal regions and unverified international add-ons.

## Additional operator tariffs · batch 4

- [Operator schedules and limitations](../../docs/tariff-evidence/asia-caribbean-4-2026-12-13.json): BD, BH and DO. BH excludes the conflicting higher Zone D bracket; DO separates Ciudad and Interior.

## Additional operator tariffs · batch 5

- [HayPost tariff matrices and ARLIS statute](../../docs/tariff-evidence/armenia-2026-12-13.json): AM. Zones and exceptions are individually mapped; dashed service cells are unpriced.
- [Qatar Post, Oman Post and Saudi SPL](../../docs/tariff-evidence/gcc-2026-12-13.json): QA, OM and SA. International estimates cover checked corridors and letter sizes only; unresolved services and destinations remain unpriced.

## Additional operator tariffs · batch 6

- [Official MaltaPost rates and routing evidence](../../docs/tariff-evidence/malta-2026-12-13.json): MT. Registered letter up to 1 kg internationally, standard letter up to 2 kg; postcard is the separately priced foreign product, not a domestic or registered letter proxy.

## Additional operator tariffs · batch 7

- [Bahamas Order, Regulations and operator rate book](../../docs/tariff-evidence/bahamas-2026-12-13.json): BS. Water/surface and airmail letter rates follow published ounce bands; foreign airmail registration is an add-on. Nine named foreign destinations verified against both official sources. Excluded or unclear routes are not automatically considered suspended.

## Additional operator tariffs · batch 8

- [ELTA bilingual tariff schedules, destination notices and consumer charter](../../docs/tariff-evidence/greece-2026-12-13.json): GR. Domestic and foreign small letters only; the foreign postcard slot is separately priced and eligible for a mailbox, unlike Economy letters.
- [Correos 2026 schedules and official destination zones](../../docs/tariff-evidence/spain-zones-2026-12-13.json): ES. Five specifically listed destinations move to Zone 2 for ordinary small letters and postcards only.

## Additional operator tariffs · batch 9

- [Correos Andorra 2026 price schedule](../../docs/tariff-evidence/andorra-2026-12-13.json): Andorra-origin Correos only, not La Poste. Domestic and international letter tariffs and standard postcard prices; foreign registered document-letter totals are not merchandise rates. Unresolved zone overlaps are withheld.

## Additional operator tariffs · batch 10

- [Correo Uruguayo pay-at-counter prices and destination table](../../docs/tariff-evidence/uruguay-2026-12-13.json): 2026-11-01 rates with the 2026-12-09 acceptance snapshot. International price includes fuel; registration quotes are totals. United States: registered documents only in this dataset.

## Additional operator tariffs · batch 13

- [Official postal tariffs and scope checks](../../docs/tariff-evidence/americas-limited-2026-12-13.json): GT, BB and AR. Guatemala shows registered international totals for 40 verified tariff directions; conflicting or unresolved bands are unpriced. Barbados shows indicative ordinary airmail for 139 named destinations and the verified domestic products. Argentina shows published consumer rates for domestic letters and five explicitly identified neighboring countries. A published price does not confirm current acceptance.

## Additional operator tariffs · batch 14

- [DINACOPA and Mauritius Post tariff evidence](../../docs/tariff-evidence/paraguay-mauritius-2026-12-13.json): Paraguay domestic ordinary letters and posted cards, plus document-letter prices at up to 20 g in 12 named directions. Mauritius domestic letters and cards, plus air products in 11 named directions. Unverified destination services and Paraguay heavier international bands are not quoted.

## Additional operator tariffs · batch 15

- [Correos de México and Posta Kenya tariff evidence](../../docs/tariff-evidence/mexico-kenya-2026-12-13.json): Mexico domestic consumer rates and airmail for non-commercial documents and standard cards to the United States. Kenya domestic consumer rates plus published ordinary air and surface letters and standard cards to Australia. Additional services and destinations not independently identified remain unpriced.

## Additional operator tariffs · batch 16

- [La Poste Sénégal letter tables and observed calculator results](../../docs/tariff-evidence/senegal-2026-12-13.json): domestic and 186 named international standard and registered letter tariff directions, for whole gram inputs up to 500 g. Uncertain destinations, card rates and unverified weights are unpriced, not treated as refused.

## Additional operator tariffs · batch 17

- [Correios de Cabo Verde current tariff table and destination inventory](../../docs/tariff-evidence/cabo-verde-2026-12-13.json): standard domestic and international letter service only, with 200 named overseas tariff directions and a stated 2 kg limit. The tariff table is not a confirmation of present acceptance.

## Additional operator tariffs · batch 18

- [South African Post Office tariff book and official Government Gazette](../../docs/tariff-evidence/south-africa-2026-12-13.json): standard small letters in a self-supplied DL envelope and standard postcards only. The four checked neighboring surface corridors and 172 named airmail tariff directions are distinct. Larger formats, international registration, uncertain routes and actual acceptance are not inferred.

## Additional operator tariffs · batch 19

- [NIPOST tariff tables and calculator checks](../../docs/tariff-evidence/nigeria-2026-12-13.json): domestic counter delivery at 1–20 whole grams and ordinary and registered document letters at 20–40 whole grams to AL, AU, BR, BS, CA, CN, GH and QA. International prices include 7.5% VAT once. Domestic home delivery and conflicting heavier bands are excluded. The quotation window is not a service limit.

## Additional operator tariffs · Uganda

- [Posta Uganda tariff and UCC retail approval](../../docs/tariff-evidence/uganda-2026-12-13.json): first 20 g of an ordinary domestic letter and 176 named overseas tariff directions in four letter zones. The schedule took effect on 15 October 2022, not on the review date. Heavier letters, postcards and extra services remain unpriced. The schedule does not establish current acceptance.

## La Poste du Bénin · 2026-12-13

- [Official document grids, current product minima and border list](../../docs/tariff-evidence/benin-2026-12-13.json): ordinary and registered letters through 20 g domestically and to Burkina Faso, Niger, Nigeria and Togo. The operator's 2023 and 2024 itemized tables agree with the live product page on the two starting prices and both surcharges. See the evidence for conflicting summaries and the old zone page. Heavier letters and other destinations remain unpriced, not suspended.

## NamPost · 2026-12-17

- [NamPost 2026/27 tariffs, SADC membership and geographic assignments](../../docs/tariff-evidence/namibia-2026-12-17.json): standard domestic DL maxi letters through 50 g, selected airmail letters through 10 g and international postcards. Madagascar is in B, not A. The per-10-g row does not establish how to round additional grams. The extra services and EMS schedules are separate.

- **KM / La Poste Comores:** [official rates](https://www.postecomores.com/tarifs), effective 2026-06-19, taxes included. Ordinary letters only, domestic plus the five named destinations. No inferred zones, transport type, postcard format limits, upper-band supplements or live acceptance.

- [Czechia and Slovenia, 1 January 2027](../../docs/tariff-evidence/cz-si-2027-01-01.json): confirmed retail document letters, and Slovenian postcards. The two editions take over at posting-origin midnight. Narrow coverage cutoffs are not operator weight limits; commercial discounts and additional services are not included.

## Greenland · Tusass · 2026-12-28

- [Two operator schedules, format limits, rates and date evidence](../../docs/tariff-evidence/greenland-2026-12-28.json). Domestic document letters A/B and outbound A to Denmark, China and the US. DKK, no VAT. Quoted on the Nuuk calendar. From 2027, international document letters are capped at 1 kg; the higher generic row is not treated as a document rate. This is a postal area, not another UN member.
