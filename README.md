# PostAtlas

[简体中文](README.zh-CN.md) · [Product specification](docs/spec.md) · [Sources](packages/postal-data/SOURCES.md)

Compare postage, check how to send a letter and find the local postal service. PostAtlas is a static Astro and React app. It calculates in local currency on the device.

**Development preview.** This first build supports selected domestic and international letter and postcard rates from Japan, Germany and the United Kingdom. It includes a weight estimator, official tracking links, a destination address directory, and five interface languages. Rates are pending review. Size limits shown in details assume an eligible format. Destination coverage varies by service.

Publication requires a complete reviewed postal directory and 30 reviewed pricing origins. The directory of region names and address formats does not count as reviewed service coverage.

## Run locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

## Verify

```sh
npm run check
npm run lint
npm test
npm run build
npx playwright install chromium
CI=1 npm run e2e
node scripts/release.mjs --report
```

The static build is in `apps/web/dist`. Set `BASE_PATH=/PostAtlas` for the repository subpath. CI uploads a preview build. The manual publish workflow checks the release criteria before deployment. Cloudflare Pages requires the postatlas project and account secrets. GitHub Pages requires Actions as its source. No analytics or geolocation is active in this preview.

## Contribute

Open a rate correction or postal area issue with an operator URL, the date and an example. For tariff changes include boundary tests and separate service availability from price. Maintain the review record with the official evidence. Do not include personal mail details.

PostAtlas code is available under the [MIT license](LICENSE). See [source notes](packages/postal-data/SOURCES.md) for third-party material.
