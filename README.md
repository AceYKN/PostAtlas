# PostAtlas

[简体中文](README.zh-CN.md) · [Product specification](docs/spec.md) · [Sources](packages/postal-data/SOURCES.md)

Compare postage, check how to send a letter and find the local postal service. PostAtlas is a static Astro and React app. It calculates in local currency on the device.

[Open PostAtlas](https://postatlas.pages.dev/en/) · [Sample quote](https://postatlas.pages.dev/en/?from=JP&to=DE&kind=letter&w=20&unit=g)

[GitHub Pages](https://aceykn.github.io/PostAtlas/en/) is published separately and may show an earlier version.

The directory covers 249 ISO areas, including special territories. See the [domestic and international examples by origin](packages/postal-data/samples.json) and [review log](packages/postal-data/audit.json) for the rates in this repository. Products, destinations and weight bands vary by origin.

The interface is available in English, Simplified Chinese, Traditional Chinese, German and Japanese. Format, copy or print a destination address on the device. Previously loaded builds support offline quotes and a dated exchange snapshot. Selecting a reference currency enables daily exchange table updates. Route and price transitions respect reduced motion.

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
npm run release:check
```

The static build is in `apps/web/dist`. Set `BASE_PATH=/PostAtlas` for the repository subpath. CI uploads a preview build. The manual publish workflow checks the release criteria before deployment. Cloudflare Pages requires the postatlas project and account secrets. GitHub Pages requires Actions as its source. No analytics or geolocation is active by default.

## Contribute

Open a rate correction or postal area issue with an operator URL, the date and an example. For tariff changes include boundary tests and separate service availability from price. Maintain the review record with the official evidence. Do not include personal mail details.

PostAtlas code is available under the [MIT license](LICENSE). See [source notes](packages/postal-data/SOURCES.md) for third-party material.
