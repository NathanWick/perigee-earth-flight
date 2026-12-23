# Running the game on Cloudflare

nomanscraft.com runs as a Cloudflare Worker named `nomanscraft`, with a D1 database of the same name for co-op. Cloudflare builds and deploys every push to `main`. The original ChatGPT Site is separate and is not updated by this.

## First setup

1. In **Storage & databases > D1**, create a database named `nomanscraft`. In its Console, run each file in `drizzle/` in order. Copy the database ID.
2. In **Workers & Pages**, create an application from this GitHub repository, with these settings:

   | Setting | Value |
   | --- | --- |
   | Project name | `nomanscraft` |
   | Production branch | `main` |
   | Build command | `npm run install:ci && npm run build` |
   | Deploy command | `npm run deploy:cloudflare` |
   | Builds for non-production branches | Off |
   | Build variable `D1_DATABASE_ID` | The database ID |
   | Build variable `SKIP_DEPENDENCY_INSTALL` | `1` |

3. Check the game and a co-op room on the `workers.dev` address.
4. When the domain is active in Cloudflare, add `nomanscraft.com` and `www.nomanscraft.com` under the Worker's **Settings > Domains & Routes** as custom domains. Remove any old placeholder records for those two names first.

## Later changes

The name and online save tables in `drizzle/0003_players.sql` are created by the Worker on first use, so that file needs no manual step. For other files:

Cloudflare's default build token cannot edit D1. Run a new file in `drizzle/` in the D1 Console before merging code that needs it.

Browser saves belong to one web address. Use the world export and import to move worlds between addresses, including `workers.dev` and `www`.

`D1_DATABASE_ID=<id> npm run deploy:cloudflare -- --dry-run` checks the package without publishing.
