// Stops the image build when the Prisma CLI of the migration tooling and @prisma/client of the app differ
// (spec development-release → Migration tooling from its own lockfile; decisions D-17, D-27 of close-vulnerabilities).
// Usage: node check-version.mjs <app/migrate/package-lock.json> <app/package.json>
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

/** Compares `prisma` of the migration lockfile with `@prisma/client` of the app's package.json. */
export function checkVersions(lock, pkg) {
  const cli = lock?.packages?.['node_modules/prisma']?.version
  const client = pkg?.dependencies?.['@prisma/client']
  if (!cli) return { ok: false, message: 'prisma is missing in the lockfile of the migration tooling (app/migrate/package-lock.json).' }
  if (!client) return { ok: false, message: '@prisma/client is missing in the dependencies of app/package.json.' }
  if (cli !== client) {
    return {
      ok: false,
      message: `The Prisma CLI ${cli} of app/migrate/package-lock.json differs from @prisma/client ${client} of app/package.json. Update both to the same version.`,
    }
  }
  return { ok: true, version: cli }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [lockPath, pkgPath] = process.argv.slice(2)
  if (!lockPath || !pkgPath) {
    console.error('usage: node check-version.mjs <package-lock.json of the migration tooling> <package.json of the app>')
    process.exit(2)
  }
  const result = checkVersions(JSON.parse(readFileSync(lockPath, 'utf8')), JSON.parse(readFileSync(pkgPath, 'utf8')))
  if (!result.ok) {
    console.error(`Error: ${result.message}`)
    process.exit(1)
  }
  console.log(`Prisma CLI and @prisma/client: ${result.version}`)
}
