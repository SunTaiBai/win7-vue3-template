import { fileURLToPath } from 'node:url'
export const alias = Object.fromEntries(
  Object.entries({ '@': 'src', '#': 'types', '~': '.' }).map(([key, path]) => [
    key,
    fileURLToPath(new URL(`../${path}`, import.meta.url)),
  ]),
)
