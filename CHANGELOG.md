## [0.29.14](https://github.com/qaldak/cardkeeper/compare/v0.29.13...v0.29.14) (2027-01-01)

### Maintenance

* npm: Bump js-yaml from 4.3.2 to 4.3.3 in /app ([22ba297](https://github.com/qaldak/cardkeeper/commit/22ba297e0d2931d7a97a91f2400e55f0ad84eee0))

## [0.29.13](https://github.com/qaldak/cardkeeper/compare/v0.29.12...v0.29.13) (2026-12-31)

### Maintenance

* npm: Bump minimatch from 11.0.18 to 11.0.31 in /app ([a325d7e](https://github.com/qaldak/cardkeeper/commit/a325d7e66a882f92a41f9368e89f64081f8261b2))

## [0.29.12](https://github.com/qaldak/cardkeeper/compare/v0.29.11...v0.29.12) (2026-12-29)

### Maintenance

* npm: Bump node-forge from 1.4.5 to 1.5.0 in /app ([e5dbc51](https://github.com/qaldak/cardkeeper/commit/e5dbc5168c86076959eda982412664fbfc41575c))
* npm: Bump vue-router in /app in the runtime group ([ee7b47c](https://github.com/qaldak/cardkeeper/commit/ee7b47ceb66174d8c57f3c4141444da427f2b3c1))

### Build

* group Dependabot minor and patch updates ([2c5fb9a](https://github.com/qaldak/cardkeeper/commit/2c5fb9a17c6de5f98cb9891c9f4816ee13222281)), closes [#155](https://github.com/qaldak/cardkeeper/issues/155)

### Documentation

* record the open promzard and postcss-selector-parser vulnerabilities ([f2b7ddc](https://github.com/qaldak/cardkeeper/commit/f2b7ddcf415dbaf86330bed5683059ded849a5ae)), references [#157](https://github.com/qaldak/cardkeeper/issues/157)

## [0.29.11](https://github.com/qaldak/cardkeeper/compare/v0.29.10...v0.29.11) (2026-12-25)

### Maintenance

* npm: Bump vue-router from 5.7.5 to 5.7.6 in /app ([13711c9](https://github.com/qaldak/cardkeeper/commit/13711c90397f2fdc5e972efe9ffabd5a0c709e1c))

### Build

* npm-dev: Bump vue-tsc from 3.4.3 to 3.4.4 in /app ([b7aeaf1](https://github.com/qaldak/cardkeeper/commit/b7aeaf14cedcd51795d22d1a20efd767bac54ba1))
* release-tooling: Bump @semantic-release/github ([4b5060f](https://github.com/qaldak/cardkeeper/commit/4b5060f0fa46be7874453297d09cbd8fe7dde0ce))
* release-tooling: Bump semantic-release from 26.0.2 to 26.0.3 ([dcb2576](https://github.com/qaldak/cardkeeper/commit/dcb2576dbcb9774c752703ab2d0b8c9cf856b7f8))

## [0.29.10](https://github.com/qaldak/cardkeeper/compare/v0.29.9...v0.29.10) (2026-12-25)

### Maintenance

* ignore Prisma majors and override the vulnerable mysql2 ([46b9144](https://github.com/qaldak/cardkeeper/commit/46b9144bdaf5c155bff6a014e8cb022c4f7e4dc4)), closes [#142](https://github.com/qaldak/cardkeeper/issues/142), references [#139](https://github.com/qaldak/cardkeeper/issues/139) [#140](https://github.com/qaldak/cardkeeper/issues/140) [#143](https://github.com/qaldak/cardkeeper/issues/143)
* npm: Bump vue from 3.5.47 to 3.5.48 in /app ([07531a5](https://github.com/qaldak/cardkeeper/commit/07531a5e7261c12535a478ef271e0d1010019d64))

### Build

* npm-dev: Bump postcss-selector-parser from 7.1.6 to 7.2.1 in /app ([1b4366f](https://github.com/qaldak/cardkeeper/commit/1b4366f832cad7001cfc8183fe96f76e51cbf7f4))
* release-tooling: Bump @semantic-release/exec from 8.0.0 to 8.0.1 ([b8671d4](https://github.com/qaldak/cardkeeper/commit/b8671d4f3838b6a0fde9db8eda20caff783f5b79))

### CI

* avoid empty chaos runs from automatic labels ([ad7aabe](https://github.com/qaldak/cardkeeper/commit/ad7aabeed3e765a3affb1b8ecea95b018bf87ab9)), closes [#141](https://github.com/qaldak/cardkeeper/issues/141)

## [0.29.9](https://github.com/qaldak/cardkeeper/compare/v0.29.8...v0.29.9) (2026-12-25)

### Maintenance

* npm: Bump vue-router from 5.7.1 to 5.7.5 in /app ([bd5b65f](https://github.com/qaldak/cardkeeper/commit/bd5b65fcd28ee8bdbf78aa3fd19125a93e8f76e2))

## [0.29.8](https://github.com/qaldak/cardkeeper/compare/v0.29.7...v0.29.8) (2026-12-25)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.166 to 1.2.169 in /app ([5733785](https://github.com/qaldak/cardkeeper/commit/5733785ee605c37004580f44623fbdefb0b1c76d))

## [0.29.7](https://github.com/qaldak/cardkeeper/compare/v0.29.6...v0.29.7) (2026-12-25)

### Maintenance

* npm: Bump @nuxt/ui from 4.13.2 to 4.13.3 in /app ([97b263a](https://github.com/qaldak/cardkeeper/commit/97b263a5b8db2679a3c0ca023e140e3eb69e1547))

### Build

* npm-dev: Bump vue-tsc from 3.4.1 to 3.4.3 in /app ([5c4603e](https://github.com/qaldak/cardkeeper/commit/5c4603ef137c5aff63068b048d4042a1d2d04354))

## [0.29.6](https://github.com/qaldak/cardkeeper/compare/v0.29.5...v0.29.6) (2026-12-18)

### Bug Fixes

* close known vulnerabilities and harden the supply chain ([537d1d3](https://github.com/qaldak/cardkeeper/commit/537d1d3eec3fc1019659db14a6571fa819720966))
* give the release token only to the semantic-release step ([89cf84d](https://github.com/qaldak/cardkeeper/commit/89cf84d4b871e1fc4c71846be012fec69e051a7e))
* remove npm, npx and corepack from the runtime image ([fa08f59](https://github.com/qaldak/cardkeeper/commit/fa08f594d22d564dd2a11ce9c92b7b25d5a9d14c))

### CI

* remove the temporary release dry run ([bfd0cee](https://github.com/qaldak/cardkeeper/commit/bfd0cee6e322c2062e5348e7b100988a16117fc4))
* start the release dry run on push to the change branch ([f2085e2](https://github.com/qaldak/cardkeeper/commit/f2085e251611d4c8ed60107902dcdee8791886c1))

### Documentation

* archive limit-chaos-runs-for-dependabot and merge its specs ([#132](https://github.com/qaldak/cardkeeper/issues/132)) ([4306442](https://github.com/qaldak/cardkeeper/commit/4306442ddce26576061cbf8beaba9eaa3eba7b00))
* record first Dependabot results of the chaos skip rule ([a477f40](https://github.com/qaldak/cardkeeper/commit/a477f406462f857eb4465d041eb3bf46470041d5))
* record the challenge and decisions of close-vulnerabilities ([4e66f66](https://github.com/qaldak/cardkeeper/commit/4e66f666c03edf515cdfaec238dd341b42f80a50))
* record the CI and chaos results of close-vulnerabilities ([21845bc](https://github.com/qaldak/cardkeeper/commit/21845bc5994b47cca77d4d4c3650bf7bc4dfd8ea))
* record the release dry run of close-vulnerabilities ([f89853a](https://github.com/qaldak/cardkeeper/commit/f89853a834c0250a04a14744b7f735d217ece391))
* record the verification of close-vulnerabilities ([022c813](https://github.com/qaldak/cardkeeper/commit/022c8133712f0455ce3d7429b5ec5744fc681e60))
* specify close-vulnerabilities and confirm its test plan ([5c89cf3](https://github.com/qaldak/cardkeeper/commit/5c89cf330990e8bc84ac2dcea5b3fd1a1ffb7c7b))

## [0.29.5](https://github.com/qaldak/cardkeeper/compare/v0.29.4...v0.29.5) (2026-12-18)

### Maintenance

* npm: Bump cross-spawn from 7.0.6 to 7.1.2 in /app ([5462d0e](https://github.com/qaldak/cardkeeper/commit/5462d0e9907bd6b6752eac3de68055dbad70ff83))
* npm: Bump fast-uri from 3.1.8 to 3.1.9 in /app ([96e1fed](https://github.com/qaldak/cardkeeper/commit/96e1fedb9fa9bb442eb71e07de5c3195615824d0))
* npm: Bump node-forge from 1.4.3 to 1.4.5 in /app ([622bb40](https://github.com/qaldak/cardkeeper/commit/622bb4064bdc19ac9741e97cba0d4bb9d4246249))
* npm: Bump terser from 5.51.2 to 5.51.4 in /app ([8e22d23](https://github.com/qaldak/cardkeeper/commit/8e22d238ec8ce4e04c17cce943829a8a4b104450))

### Build

* release-tooling: Bump @semantic-release/commit-analyzer ([d4f736a](https://github.com/qaldak/cardkeeper/commit/d4f736a129cdad67bc81c51238e70edf3c2af05b))
* release-tooling: Bump @semantic-release/npm from 13.2.0 to 14.0.0 ([eaf2fb1](https://github.com/qaldak/cardkeeper/commit/eaf2fb11a597f49273cdb66f0b609fbf4cad3691))
* release-tooling: Bump cross-spawn from 7.0.6 to 7.1.2 ([b46ec87](https://github.com/qaldak/cardkeeper/commit/b46ec8707f47d28989740648531d5fef108f5063))
* release-tooling: Bump undici ([256f476](https://github.com/qaldak/cardkeeper/commit/256f476c8dc9a01ac8fd93ab823465c95a839e26))

### CI

* skip chaos runs for Dependabot tooling updates ([d3b55d7](https://github.com/qaldak/cardkeeper/commit/d3b55d765bc12086c977e116895c606bff8af6e1))

### Documentation

* record manual chaos check M-2 and close task 4.2 ([a9dd1e6](https://github.com/qaldak/cardkeeper/commit/a9dd1e64874b3445eb531c8ee5a472386eaab50e))
* record manual chaos checks M-1, M-3 and M-4 ([706cf07](https://github.com/qaldak/cardkeeper/commit/706cf07853d4c82ef64839f477dd072cfe4dbb5e))

## [0.29.4](https://github.com/qaldak/cardkeeper/compare/v0.29.3...v0.29.4) (2026-12-18)

### Maintenance

* npm: Bump @nuxt/ui from 4.13.1 to 4.13.2 in /app ([82d3341](https://github.com/qaldak/cardkeeper/commit/82d33411d1fdf31994debd0a543fe1da42c97920))

## [0.29.3](https://github.com/qaldak/cardkeeper/compare/v0.29.2...v0.29.3) (2026-12-18)

### Maintenance

* npm: Bump vue-router from 5.7.0 to 5.7.1 in /app ([74299c9](https://github.com/qaldak/cardkeeper/commit/74299c96d30ccdf00c3cbe9fd968eb512c180555))

## [0.29.2](https://github.com/qaldak/cardkeeper/compare/v0.29.1...v0.29.2) (2026-12-18)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.163 to 1.2.166 in /app ([91bd247](https://github.com/qaldak/cardkeeper/commit/91bd247b27cee243f9d3d1b28ecf308e0325bede))

## [0.29.1](https://github.com/qaldak/cardkeeper/compare/v0.29.0...v0.29.1) (2026-12-18)

### Maintenance

* npm: Bump vue from 3.5.46 to 3.5.47 in /app ([d3fb9fd](https://github.com/qaldak/cardkeeper/commit/d3fb9fde8483fa067631ff781e4beddfdb5ad709))

### Build

* add the delivery harness plugin v0.1 ([d82c123](https://github.com/qaldak/cardkeeper/commit/d82c123370749a4aee50759b9b6235fe3d7242d5))
* npm-dev: Bump eslint from 10.16.0 to 10.17.0 in /app ([d1d3bfe](https://github.com/qaldak/cardkeeper/commit/d1d3bfef2df569b5e79385448425e9c37ccae6ce))
* release-tooling: Bump @semantic-release/changelog ([e89c269](https://github.com/qaldak/cardkeeper/commit/e89c26917317b6e8a4fb59e63f3e5c6f76a40935))
* release-tooling: Bump @semantic-release/exec from 7.1.0 to 8.0.0 ([23aafe6](https://github.com/qaldak/cardkeeper/commit/23aafe6b31f84c469e695b1b88efc4d26bc04034))
* release-tooling: Bump @semantic-release/git from 11.0.1 to 12.0.0 ([2a8f7ef](https://github.com/qaldak/cardkeeper/commit/2a8f7ef5c7d5508910d331f0a376694337a5fa44))
* release-tooling: Bump @semantic-release/github ([5145841](https://github.com/qaldak/cardkeeper/commit/51458418341b0f1927ebba65ace916baf7e83a10))
* release-tooling: Bump @semantic-release/release-notes-generator ([460c71d](https://github.com/qaldak/cardkeeper/commit/460c71d8c0a4d1d1e28f0f280a59f245494f5148))

### Documentation

* archive add-chaos-tests and merge its specs ([fa1cc3b](https://github.com/qaldak/cardkeeper/commit/fa1cc3baeed84640cc767aeba6a0bf2aecbd8c16))
* renumber the delivery harness ADR to 0029 ([d899cd4](https://github.com/qaldak/cardkeeper/commit/d899cd43bb754c9217043f1d41fd68e70a0dc212)), references [#108](https://github.com/qaldak/cardkeeper/issues/108)

## [0.29.0](https://github.com/qaldak/cardkeeper/compare/v0.28.10...v0.29.0) (2026-12-18)

### Features

* add chaos tests and handle a database outage ([ffe85ae](https://github.com/qaldak/cardkeeper/commit/ffe85ae9d85c22cae9fdf70952968d17986d9539))

## [0.28.10](https://github.com/qaldak/cardkeeper/compare/v0.28.9...v0.28.10) (2026-12-17)

### Maintenance

* npm: Bump @nuxtjs/i18n from 10.7.0 to 10.8.0 in /app ([b6d9c7a](https://github.com/qaldak/cardkeeper/commit/b6d9c7a8192e365829f1cc3c44af8e3549a2c364))

## [0.28.9](https://github.com/qaldak/cardkeeper/compare/v0.28.8...v0.28.9) (2026-12-17)

### Maintenance

* npm: Bump @fontsource/ibm-plex-sans from 5.3.0 to 5.3.1 in /app ([3d9d980](https://github.com/qaldak/cardkeeper/commit/3d9d980f817aac0dd389c7e478e07a7eaa286d66))

## [0.28.8](https://github.com/qaldak/cardkeeper/compare/v0.28.7...v0.28.8) (2026-12-16)

### Maintenance

* npm: Bump vue-router from 5.6.1 to 5.7.0 in /app ([90224e7](https://github.com/qaldak/cardkeeper/commit/90224e777963ae9b838e2f4b12c61a9c215e1887))

## [0.28.7](https://github.com/qaldak/cardkeeper/compare/v0.28.6...v0.28.7) (2026-12-11)

### Performance

* shrink the runtime image by about half ([db6b5b7](https://github.com/qaldak/cardkeeper/commit/db6b5b7daa8a82724d3d7967b3b1a0d0930070d1)), closes [#96](https://github.com/qaldak/cardkeeper/issues/96)

## [0.28.6](https://github.com/qaldak/cardkeeper/compare/v0.28.5...v0.28.6) (2026-12-10)

### Maintenance

* npm: Bump @nuxt/ui from 4.13.0 to 4.13.1 in /app ([0e48062](https://github.com/qaldak/cardkeeper/commit/0e48062ee6fa580e0ad03246c04c21713147f999))

## [0.28.5](https://github.com/qaldak/cardkeeper/compare/v0.28.4...v0.28.5) (2026-12-10)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.161 to 1.2.163 in /app ([b4b24d9](https://github.com/qaldak/cardkeeper/commit/b4b24d9b3efe105d68e347cc43718e8c32135e0a))

## [0.28.4](https://github.com/qaldak/cardkeeper/compare/v0.28.3...v0.28.4) (2026-12-10)

### Maintenance

* npm: Bump nuxt from 4.7.0 to 4.7.1 in /app ([84aaab7](https://github.com/qaldak/cardkeeper/commit/84aaab7d7eacab06b5dae9d1f52877f38e757084))

## [0.28.3](https://github.com/qaldak/cardkeeper/compare/v0.28.2...v0.28.3) (2026-12-02)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.157 to 1.2.161 in /app ([e96fc03](https://github.com/qaldak/cardkeeper/commit/e96fc03b09b47d634f55d2be3018068c9a1c7828))

## [0.28.2](https://github.com/qaldak/cardkeeper/compare/v0.28.1...v0.28.2) (2026-12-02)

### Maintenance

* npm: Bump nuxt from 4.6.4 to 4.7.0 in /app ([5da96f3](https://github.com/qaldak/cardkeeper/commit/5da96f311d50fd9ed82b6bd99410f93502ff1927))

## [0.28.1](https://github.com/qaldak/cardkeeper/compare/v0.28.0...v0.28.1) (2026-12-02)

### Maintenance

* npm: Bump @nuxtjs/i18n from 10.6.0 to 10.7.0 in /app ([d55184a](https://github.com/qaldak/cardkeeper/commit/d55184acbe32790f85f9f1ae4d3322380b433219))

## [0.28.0](https://github.com/qaldak/cardkeeper/compare/v0.27.10...v0.28.0) (2026-11-25)

### Features

* preset the purchase date to today for a new card ([49a7008](https://github.com/qaldak/cardkeeper/commit/49a700865008a736c6a872008c465824c969cc44))

## [0.27.10](https://github.com/qaldak/cardkeeper/compare/v0.27.9...v0.27.10) (2026-11-23)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.154 to 1.2.157 in /app ([62bf0c5](https://github.com/qaldak/cardkeeper/commit/62bf0c5422a7b404f3fad7732ef7173454163bac))

## [0.27.9](https://github.com/qaldak/cardkeeper/compare/v0.27.8...v0.27.9) (2026-11-23)

### Maintenance

* npm: Bump @nuxt/ui from 4.12.0 to 4.13.0 in /app ([b643d4d](https://github.com/qaldak/cardkeeper/commit/b643d4d33db5d0842b304c3c4a10616a5917478b))

## [0.27.8](https://github.com/qaldak/cardkeeper/compare/v0.27.7...v0.27.8) (2026-11-18)

### Bug Fixes

* purchase date as a field with a visible placeholder and a lower limit ([f976ba0](https://github.com/qaldak/cardkeeper/commit/f976ba06a0215cc4d7ed60350d8edbe719195fae))

## [0.27.7](https://github.com/qaldak/cardkeeper/compare/v0.27.6...v0.27.7) (2026-11-18)

### Bug Fixes

* the purchase date cannot lie in the future ([70e761f](https://github.com/qaldak/cardkeeper/commit/70e761f6c496af95e586590efa7e931230e23b1d))

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.151 to 1.2.154 in /app ([31218b8](https://github.com/qaldak/cardkeeper/commit/31218b84b43f86847b6968f594a201f0d12e5136))

## [0.27.6](https://github.com/qaldak/cardkeeper/compare/v0.27.5...v0.27.6) (2026-11-18)

### Maintenance

* npm: Bump vue-router from 5.4.0 to 5.5.1 in /app ([d98c5e5](https://github.com/qaldak/cardkeeper/commit/d98c5e50cad9a54da543717310827f2af63b4f32))

## [0.27.5](https://github.com/qaldak/cardkeeper/compare/v0.27.4...v0.27.5) (2026-11-18)

### Maintenance

* npm: Bump vue from 3.5.44 to 3.5.45 in /app ([5a67211](https://github.com/qaldak/cardkeeper/commit/5a672115a37f57454f48f81774f56218253989b8))

## [0.27.4](https://github.com/qaldak/cardkeeper/compare/v0.27.3...v0.27.4) (2026-11-09)

### Maintenance

* npm: Bump tailwindcss from 4.3.3 to 4.3.5 in /app ([3f4aa28](https://github.com/qaldak/cardkeeper/commit/3f4aa28812e59aa6953e876c9f83485f898da6a5))

## [0.27.3](https://github.com/qaldak/cardkeeper/compare/v0.27.2...v0.27.3) (2026-11-09)

### Maintenance

* npm: Bump nuxt from 4.6.3 to 4.6.4 in /app ([e00f909](https://github.com/qaldak/cardkeeper/commit/e00f9098dc12a0a88243689e8ce2665ea318aba8))

## [0.27.2](https://github.com/qaldak/cardkeeper/compare/v0.27.1...v0.27.2) (2026-11-09)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.149 to 1.2.151 in /app ([82360dd](https://github.com/qaldak/cardkeeper/commit/82360dd58878d55421c37db28e1735d8e85258bc))

## [0.27.1](https://github.com/qaldak/cardkeeper/compare/v0.27.0...v0.27.1) (2026-11-08)

### Bug Fixes

* signing out resets the session and the page ([553f968](https://github.com/qaldak/cardkeeper/commit/553f968743ad4ed1160b50a3a8ca9b45d7208f76))

## [0.27.0](https://github.com/qaldak/cardkeeper/compare/v0.26.0...v0.27.0) (2026-11-07)

### Features

* leave tokens, skill cards and manual cards out of the text for an AI ([ecedf4d](https://github.com/qaldak/cardkeeper/commit/ecedf4d0078bfc9b6b224a6899e09d02fbebfb19))
* store whether a card is for the deck (column, migration, defaults, change) ([1e3b704](https://github.com/qaldak/cardkeeper/commit/1e3b704cff85fb821c99bbab57efa850a374ff72))

## [0.26.0](https://github.com/qaldak/cardkeeper/compare/v0.25.1...v0.26.0) (2026-11-07)

### Features

* change a manually entered card on the card page ([a89fcb0](https://github.com/qaldak/cardkeeper/commit/a89fcb01bdb3ba2bcc2303ca2f8d5ca83bbc3fde))
* enter Yu-Gi-Oh! cards by hand (server, entry form, ADR 0025) ([f691614](https://github.com/qaldak/cardkeeper/commit/f6916143a44490ad635e9b9b09e16ea9a5416d28))
* mark the fields that a rejected save complains about ([cdd3d62](https://github.com/qaldak/cardkeeper/commit/cdd3d62158641d0dfe7674d087c02a728c991f95))

## [0.25.1](https://github.com/qaldak/cardkeeper/compare/v0.25.0...v0.25.1) (2026-11-02)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.147 to 1.2.149 in /app ([598fba8](https://github.com/qaldak/cardkeeper/commit/598fba80e006e38e4823e3564ad82e56918bc2e7))
* npm: Bump nuxt from 4.6.2 to 4.6.3 in /app ([#59](https://github.com/qaldak/cardkeeper/issues/59)) ([aa5ab7a](https://github.com/qaldak/cardkeeper/commit/aa5ab7a08fa30e3dff16cdf54c543fb61e94b224))

## [0.25.0](https://github.com/qaldak/cardkeeper/compare/v0.24.1...v0.25.0) (2026-10-27)

### Features

* copy the selection for an AI prompt ([#57](https://github.com/qaldak/cardkeeper/issues/57)) ([4d36527](https://github.com/qaldak/cardkeeper/commit/4d3652775e4949da30c29635ec71898f0dc9ebb8))

## [0.24.1](https://github.com/qaldak/cardkeeper/compare/v0.24.0...v0.24.1) (2026-10-26)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.146 to 1.2.147 in /app ([e388bb3](https://github.com/qaldak/cardkeeper/commit/e388bb3ef6f29b87346dc82f4bfe0e9e1854b20b))

## [0.24.0](https://github.com/qaldak/cardkeeper/compare/v0.23.3...v0.24.0) (2026-10-23)

### Features

* export the selection of the overview as a CSV table ([51dfb34](https://github.com/qaldak/cardkeeper/commit/51dfb347e87e826cdffb4f39e79775a0dcb56f9e))
* show the export notes in an info popover ([9cbbe63](https://github.com/qaldak/cardkeeper/commit/9cbbe63c332731bb9cc81e345bbe0db77b6a365b))

### Bug Fixes

* CSV export dialog wording, button order and a test for the locale files ([447eeac](https://github.com/qaldak/cardkeeper/commit/447eeac3f108776ae6fa95d37406f74105e8b43d))
* the CSV download no longer opens the 404 page ([45d3580](https://github.com/qaldak/cardkeeper/commit/45d358077c596cfef89c065270316505dd239862))

## [0.23.3](https://github.com/qaldak/cardkeeper/compare/v0.23.2...v0.23.3) (2026-10-23)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.141 to 1.2.146 in /app ([6e07d26](https://github.com/qaldak/cardkeeper/commit/6e07d2667d44e6552ff2bb5cf127f79da6dbb8c3))

## [0.23.2](https://github.com/qaldak/cardkeeper/compare/v0.23.1...v0.23.2) (2026-10-23)

### Maintenance

* npm: Bump nuxt from 4.6.0 to 4.6.2 in /app ([23fd467](https://github.com/qaldak/cardkeeper/commit/23fd467cc9b2e3d48d8d881f3f746a44bd3b7618))

## [0.23.1](https://github.com/qaldak/cardkeeper/compare/v0.23.0...v0.23.1) (2026-10-23)

### Maintenance

* npm: Bump @nuxt/ui from 4.11.3 to 4.12.0 in /app ([ad8e792](https://github.com/qaldak/cardkeeper/commit/ad8e792404b799921055e41f73f8fca0bc253ad1))

## [0.23.0](https://github.com/qaldak/cardkeeper/compare/v0.22.0...v0.23.0) (2026-10-21)

### Features

* refuse cross-site writes, add security headers and a coverage script ([d08fa8c](https://github.com/qaldak/cardkeeper/commit/d08fa8c6fe86c6286dce42497f27c0fa96cefb89))

## [0.22.0](https://github.com/qaldak/cardkeeper/compare/v0.21.0...v0.22.0) (2026-10-21)

### Features

* page through the cards with the arrow keys ([9976578](https://github.com/qaldak/cardkeeper/commit/9976578a14bb460bd1684e1d679bd28070d9153c))

## [0.21.0](https://github.com/qaldak/cardkeeper/compare/v0.20.0...v0.21.0) (2026-10-21)

### Features

* page through the cards on the card page in the order of the overview ([c18785e](https://github.com/qaldak/cardkeeper/commit/c18785e71c75d30248b4ee0032d8ed820698fa60))

## [0.20.0](https://github.com/qaldak/cardkeeper/compare/v0.19.5...v0.20.0) (2026-10-20)

### Features

* own cards as default filter, keep the overview filters, taller description ([b6b547d](https://github.com/qaldak/cardkeeper/commit/b6b547dbaeb392ca442630dd6f9f52541901f5d7))

## [0.19.5](https://github.com/qaldak/cardkeeper/compare/v0.19.4...v0.19.5) (2026-10-20)

### Maintenance

* npm: Bump zod from 4.6.5 to 4.6.7 in /app ([225ec35](https://github.com/qaldak/cardkeeper/commit/225ec358a6b2105f0870ae2e40b7ac7f7e5bc0f8))

## [0.19.4](https://github.com/qaldak/cardkeeper/compare/v0.19.3...v0.19.4) (2026-10-20)

### Maintenance

* npm: Bump the prisma group in /app with 3 updates ([ae6747d](https://github.com/qaldak/cardkeeper/commit/ae6747d70adf47535143bcd78534b5b993a80079))
* npm: Bump vue from 3.5.43 to 3.5.44 in /app ([8f12e07](https://github.com/qaldak/cardkeeper/commit/8f12e07b647887de708cd40a54ffa1dc30fb8107))

## [0.19.3](https://github.com/qaldak/cardkeeper/compare/v0.19.2...v0.19.3) (2026-10-12)

### Maintenance

* npm: Bump nuxt from 4.5.2 to 4.6.0 in /app ([6cf57a0](https://github.com/qaldak/cardkeeper/commit/6cf57a04ca0303bdc39818203cb11732254de53a))

## [0.19.2](https://github.com/qaldak/cardkeeper/compare/v0.19.1...v0.19.2) (2026-10-12)

### Maintenance

* npm: Bump vue-router from 5.3.1 to 5.4.0 in /app ([f801592](https://github.com/qaldak/cardkeeper/commit/f8015921f931b8b3d78847e6289b8275e1343fda))

## [0.19.1](https://github.com/qaldak/cardkeeper/compare/v0.19.0...v0.19.1) (2026-10-12)

### Maintenance

* npm: Bump @iconify-json/lucide from 1.2.139 to 1.2.141 in /app ([7ef1807](https://github.com/qaldak/cardkeeper/commit/7ef1807e750112d8c15ac0d9a53d66c855c313f2))

## [0.19.0](https://github.com/qaldak/cardkeeper/compare/v0.18.0...v0.19.0) (2026-10-10)

### Features

* show prices in a configurable display currency (DISPLAY_CURRENCY) ([ef84737](https://github.com/qaldak/cardkeeper/commit/ef8473729f3fbed611b6decd88dceb55580c5602))

### Bug Fixes

* type the rate table of the Pokémon currency test ([518c1d4](https://github.com/qaldak/cardkeeper/commit/518c1d432718b2088a7cb5d61c675ed884369a99))

## [0.18.0](https://github.com/qaldak/cardkeeper/compare/v0.17.0...v0.18.0) (2026-10-10)

### Features

* show the running version in a start banner ([83bdfed](https://github.com/qaldak/cardkeeper/commit/83bdfed7bd41c90beb320474e9e37ceea9a46a81))

## [0.17.0](https://github.com/qaldak/cardkeeper/compare/v0.16.0...v0.17.0) (2026-10-10)

### Features

* larger tranches by default, rate limit reaches the user everywhere ([f712a04](https://github.com/qaldak/cardkeeper/commit/f712a04da0dc4da91fc6eb547ea822d5e6981b6a))
* reload the prices of the cards on a schedule ([c30b158](https://github.com/qaldak/cardkeeper/commit/c30b158daa51612186ab85df1042a93f2804fa37))

## [0.16.0](https://github.com/qaldak/cardkeeper/compare/v0.15.0...v0.16.0) (2026-10-10)

### Features

* add all cards of a Pokémon set at once ([0d9ce39](https://github.com/qaldak/cardkeeper/commit/0d9ce39147f0d03a7178556a1cb5dc969fe55257))

## [0.15.0](https://github.com/qaldak/cardkeeper/compare/v0.14.0...v0.15.0) (2026-10-10)

### Features

* add all cards of a Yu-Gi-Oh! set at once ([fdd820d](https://github.com/qaldak/cardkeeper/commit/fdd820d579f96a66551819d22cabc264b223658d))
* show only the cards that need a choice when adding a set ([d13464c](https://github.com/qaldak/cardkeeper/commit/d13464ca5fcd4d330acf2a6ecd3a8e60238c1e4f))

### Bug Fixes

* show the steps of the set wizard as a progress list, not as buttons ([13a4c35](https://github.com/qaldak/cardkeeper/commit/13a4c351038b5b61abe232d7c35b707abb188eee))

## [0.14.0](https://github.com/qaldak/cardkeeper/compare/v0.13.0...v0.14.0) (2026-10-10)

### Features

* add Yu-Gi-Oh! cards by the set code of a print ([2530f82](https://github.com/qaldak/cardkeeper/commit/2530f82ca6b7de71d0ee24145fc98c2e7a7c02fc))
* store the printed set code when the English print was found ([0fb790d](https://github.com/qaldak/cardkeeper/commit/0fb790dda4a35db7cb21cc3becfe8c87530b7904))

## [0.13.0](https://github.com/qaldak/cardkeeper/compare/v0.12.0...v0.13.0) (2026-10-10)

### Features

* show the card image in the Yu-Gi-Oh! lookup ([c67cd7d](https://github.com/qaldak/cardkeeper/commit/c67cd7d37e1f558ff2a7de10b05b3f2adbb05c8c))

## [0.12.0](https://github.com/qaldak/cardkeeper/compare/v0.11.0...v0.12.0) (2026-10-09)

### Features

* find names with ß when they are typed with ss ([1d70016](https://github.com/qaldak/cardkeeper/commit/1d7001684a61b698670de7fb257237fad629646c))
* ss/ß tolerance for every text search ([b72c03c](https://github.com/qaldak/cardkeeper/commit/b72c03c99a90bcaac61ae46b334ef7a9b2b8d887))

## [0.11.0](https://github.com/qaldak/cardkeeper/compare/v0.10.2...v0.11.0) (2026-10-09)

### Features

* add the favicon and the home screen icon ([77cd7b0](https://github.com/qaldak/cardkeeper/commit/77cd7b007f0b46fd815f5369b57616861e5fd18d))

### Bug Fixes

* remove the white frame around the icon ([851eaa3](https://github.com/qaldak/cardkeeper/commit/851eaa352ca442fa420c2f4fcf5e8ac4abf439ac))

### Maintenance

* shrink favicon.ico to the sizes browsers use ([c7cc6ac](https://github.com/qaldak/cardkeeper/commit/c7cc6acaf6369c301d94c41295e50242681f6bfb))

## [0.10.2](https://github.com/qaldak/cardkeeper/compare/v0.10.1...v0.10.2) (2026-10-08)

### Bug Fixes

* do not refuse a Yu-Gi-Oh! card or a whole search for one unexpected field ([5d229e8](https://github.com/qaldak/cardkeeper/commit/5d229e8e7f5c91cffc1f51fd7d00e84b16fc7ea2))

## [0.10.1](https://github.com/qaldak/cardkeeper/compare/v0.10.0...v0.10.1) (2026-10-08)

### Bug Fixes

* show the right card image after the database was set up again ([ec5e414](https://github.com/qaldak/cardkeeper/commit/ec5e4145dccb9ed60b8bb3e2e7db8ed06fa3743d))

## [0.10.0](https://github.com/qaldak/cardkeeper/compare/v0.9.0...v0.10.0) (2026-10-08)

### Features

* first edition prefix migration, log of unknown editions, capital set codes ([d5fd504](https://github.com/qaldak/cardkeeper/commit/d5fd504e522e08ba3cc5392daea2e515229260de))
* migrate the German first edition spelling to its key as well ([a59bd40](https://github.com/qaldak/cardkeeper/commit/a59bd40293225030f954a130df23bb832481fa2c))
* only the printed editions, Unlimited is the empty edition ([4a7dd42](https://github.com/qaldak/cardkeeper/commit/4a7dd4271094da19eaf8855f9de3c3ef38834241))
* placeholder and clearer create row for the edition dropdown ([0e80576](https://github.com/qaldak/cardkeeper/commit/0e80576abff31a1af4dd0c48280ac80f8e12abaa))
* store the preset Yu-Gi-Oh! editions as translatable keys ([6469588](https://github.com/qaldak/cardkeeper/commit/6469588177fc62277a8089466cc7c4de1cec664f))

### Bug Fixes

* no entry for the empty edition in the dropdown ([7f572aa](https://github.com/qaldak/cardkeeper/commit/7f572aad502e624a172e09486b2d3543c31e7c95))

## [0.9.0](https://github.com/qaldak/cardkeeper/compare/v0.8.2...v0.9.0) (2026-10-07)

### Features

* offer the usual Yu-Gi-Oh! editions as a quick choice ([76f6c00](https://github.com/qaldak/cardkeeper/commit/76f6c00c285b0509e67901c6320ae321dbcbbfab))

## [0.8.2](https://github.com/qaldak/cardkeeper/compare/v0.8.1...v0.8.2) (2026-10-07)

### Bug Fixes

* put the name of the app first in the page title ([b493d25](https://github.com/qaldak/cardkeeper/commit/b493d256d2f4634e6898402cc1ef5dc9fb34e823))

## [0.8.1](https://github.com/qaldak/cardkeeper/compare/v0.8.0...v0.8.1) (2026-10-07)

### Bug Fixes

* stop the page from jumping when a dropdown or dialog opens ([b1fbe54](https://github.com/qaldak/cardkeeper/commit/b1fbe54f6737b3c4a503369b0a017bc73f9db294))

## [0.8.0](https://github.com/qaldak/cardkeeper/compare/v0.7.0...v0.8.0) (2026-10-07)

### Features

* close the enlarged image with a click and make it easier to browse ([4e7d270](https://github.com/qaldak/cardkeeper/commit/4e7d2706b8e04528f6f7ec332367ab22522ed96b))

### Bug Fixes

* show the abilities and attacks of a Pokémon card as read-only ([58cb06e](https://github.com/qaldak/cardkeeper/commit/58cb06ed2a7e81988318840038568fc54fecc47a))

## [0.7.0](https://github.com/qaldak/cardkeeper/compare/v0.6.0...v0.7.0) (2026-10-07)

### Features

* show a card image enlarged on click ([ea8605c](https://github.com/qaldak/cardkeeper/commit/ea8605cbbfdf15ead4d08fa5bd414e4c193da691))

### Bug Fixes

* keep the header in place when switching pages ([82e205d](https://github.com/qaldak/cardkeeper/commit/82e205da8a245443d1a5d0deba1d25c070abffa8))

## [0.6.0](https://github.com/qaldak/cardkeeper/compare/v0.5.1...v0.6.0) (2026-10-07)

### Features

* add a dark mode ([0ae88a4](https://github.com/qaldak/cardkeeper/commit/0ae88a43b3589a3553ea9d03da00880d4c8fc491))

## [0.5.1](https://github.com/qaldak/cardkeeper/compare/v0.5.0...v0.5.1) (2026-10-07)

### Maintenance

* change the license to PolyForm Noncommercial 1.0.0 ([8032a94](https://github.com/qaldak/cardkeeper/commit/8032a9411ad1435646e0dd0e4eef552495889549))

## [0.5.0](https://github.com/qaldak/cardkeeper/compare/v0.4.5...v0.5.0) (2026-10-07)

### Features

* add logins and card ownership ([1846b99](https://github.com/qaldak/cardkeeper/commit/1846b99974972e84158283c02ee31a7d45cff3d8))

## [0.4.5](https://github.com/qaldak/cardkeeper/compare/v0.4.4...v0.4.5) (2026-10-07)

### Bug Fixes

* accept Pokémon card numbers without the slash ([a744ca0](https://github.com/qaldak/cardkeeper/commit/a744ca0dea437c4212d0e4f472b0b1c6fedd8e41))

## [0.4.4](https://github.com/qaldak/cardkeeper/compare/v0.4.3...v0.4.4) (2026-10-07)

### Bug Fixes

* preselect German in the set picker ([216bd58](https://github.com/qaldak/cardkeeper/commit/216bd583668184746f7ae10bbeecac6b6624b201))

## [0.4.3](https://github.com/qaldak/cardkeeper/compare/v0.4.2...v0.4.3) (2026-10-06)

### Bug Fixes

* drop the set symbol from the set picker ([322b884](https://github.com/qaldak/cardkeeper/commit/322b8843bf666245c3bb7ec70a2246acddbab6a4))
* show all games in the overview by default and remember the choice ([bfe042f](https://github.com/qaldak/cardkeeper/commit/bfe042f8a433272c54b513eb4a651f1e68683f09))

### Maintenance

* name the containers cardkeeper_app and cardkeeper_db ([d3fd9f1](https://github.com/qaldak/cardkeeper/commit/d3fd9f1ea3a6e1d1ee2c6d73dfca910fa07e73d9))

## [0.4.2](https://github.com/qaldak/cardkeeper/compare/v0.4.1...v0.4.2) (2026-10-06)

### Bug Fixes

* fall back to png and an empty box for missing set images ([9cd7580](https://github.com/qaldak/cardkeeper/commit/9cd7580c3c4666804d0ea5e9cb8aa708cd376b12))

## [0.4.1](https://github.com/qaldak/cardkeeper/compare/v0.4.0...v0.4.1) (2026-10-06)

### Bug Fixes

* remember the game chosen last when adding cards ([3180985](https://github.com/qaldak/cardkeeper/commit/3180985b5ec80a741e9c0b1b8d0df22f4a8c7cb6))

## [0.4.0](https://github.com/qaldak/cardkeeper/compare/v0.3.0...v0.4.0) (2026-10-06)

### Features

* find Pokémon cards by set and number, add Japanese cards ([13dc9df](https://github.com/qaldak/cardkeeper/commit/13dc9df14e592d1b4eb9c09374c8cb9d573774f7))

## [0.3.0](https://github.com/qaldak/cardkeeper/compare/v0.2.1...v0.3.0) (2026-10-06)

### Features

* add Pokémon cards via TCGdex ([2cf7ced](https://github.com/qaldak/cardkeeper/commit/2cf7cedf71e1ab4234e63fb96c348ed68525a3e9))

## [0.2.1](https://github.com/qaldak/cardkeeper/compare/v0.2.0...v0.2.1) (2026-10-05)

### Bug Fixes

* add sorting to the overview and drop the "editable" field hint ([443f9da](https://github.com/qaldak/cardkeeper/commit/443f9da1c6b35fba3eadb35326c7fc646b90d8ce))

## [0.2.0](https://github.com/qaldak/cardkeeper/compare/v0.1.1...v0.2.0) (2026-10-04)

### Features

* store German and English card texts, add filters and refresh from API ([4ded1b6](https://github.com/qaldak/cardkeeper/commit/4ded1b6e6d431d649cdfdc1daa5ba03a31ca115a))

### Bug Fixes

* keep the API error text and the cause of network failures ([26fef58](https://github.com/qaldak/cardkeeper/commit/26fef5848785e47284e19cb388d74171b601901d))

## [0.1.1](https://github.com/qaldak/cardkeeper/compare/v0.1.0...v0.1.1) (2026-10-04)

### Bug Fixes

* build image dependencies and bundle natively in multi-arch builds ([397e969](https://github.com/qaldak/cardkeeper/commit/397e96999d480086aed24fc18bb79c04baf453d9))

## [0.1.0](https://github.com/qaldak/cardkeeper/compare/v0.0.0...v0.1.0) (2026-10-04)

### Features

* add card collection app with Yu-Gi-Oh! support ([489eb00](https://github.com/qaldak/cardkeeper/commit/489eb007d4f22254ab98ba15c878ed4d6a647121))
