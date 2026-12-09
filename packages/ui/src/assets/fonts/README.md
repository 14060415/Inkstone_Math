# Bundled renderer fonts

These WOFF2 files are self-hosted `@inkstone/ui` assets. The active `@font-face`
declarations live in [`../../theme/styles/base.css`](../../theme/styles/base.css); the application
does not need a network request or an OS-level font installation to use them.

## Sources

All files were obtained from Fontsource 5.3.0 packages backed by the Google
Fonts sources. The downloaded package archives were checked against their npm
registry `dist.shasum` values before the files were extracted.

| Family         | Fontsource package                          | Included coverage                                   |
| -------------- | ------------------------------------------- | --------------------------------------------------- |
| Inter          | `@fontsource-variable/inter@5.3.0`          | Latin, normal, weight 100–900                       |
| Noto Sans SC   | `@fontsource/noto-sans-sc@5.3.0`            | Simplified Chinese, normal, weights 400/500/600/700 |
| JetBrains Mono | `@fontsource-variable/jetbrains-mono@5.3.0` | Latin, normal, weight 100–800                       |
| Noto Serif SC  | `@fontsource/noto-serif-sc@5.3.0`           | Simplified Chinese, normal, weights 400/500/600/700 |

## Licenses

Each family is distributed under the SIL Open Font License 1.1. The original
license and attribution text is preserved in [`licenses/`](licenses/).

## Integrity

The committed font files have these SHA-256 digests:

```text
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  inter-latin-wght-normal.woff2
18be452724bfdc236c074ca94a249a7f41a86752c7d04ab258ce9ed5651f6a7e  jetbrains-mono-latin-wght-normal.woff2
95e3633b6a98f764ba3adfb54504a0cd4799328c009adf9081d6c1850f9c4c78  noto-sans-sc-chinese-simplified-400-normal.woff2
885f52ca6a25fddde7641eaf9cf6d6fd9e8f1a454f99f77f0f1be1be0c6470a5  noto-sans-sc-chinese-simplified-500-normal.woff2
578fb41a3dc2817b703611ad94b5c27dac96a3907c9d6b843c513217b562e1a2  noto-sans-sc-chinese-simplified-600-normal.woff2
e1df51edc00bce27b58044e829fb8ec6accc8a5daece475413de90d52818845c  noto-sans-sc-chinese-simplified-700-normal.woff2
7dd5aea2df4644e916c2eb558bc8ed6ad6d8925c2c8e251fe68f7206da211696  noto-serif-sc-chinese-simplified-400-normal.woff2
9d33cebe088055160f26452f32e80c7dfce67c160310fdbd8a1b16e547e0811e  noto-serif-sc-chinese-simplified-500-normal.woff2
510f6000da6f04a1ef48b0e6339c540c603c371f1b415829ff58ad98499717f0  noto-serif-sc-chinese-simplified-600-normal.woff2
7535a804cc83aa0e8f40fdb1170556ad54ea3260e087a368f3ad6ab4bc86ca4f  noto-serif-sc-chinese-simplified-700-normal.woff2
```
