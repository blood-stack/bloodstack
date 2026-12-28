# Bloodstack pushes did not trigger Vercel

The Blink release needed a direct production deployment. The blood-home project
reported a null Git link after Vercel rejected blood-stack/bloodstack-site.
The “vercel git connect” lookup found no stored fix. ext-vercel-authentication
does not fit because the CLI can deploy. Check GitHub App access and verify a
production build against the pushed main commit.

GitHub listed zero installations for blood-stack. Chrome required GitHub sign-in.
The latest READY deployment was sourced from the CLI with no GitHub commit SHA.
An initial dry run also exposed that the API can omit the link field entirely.

The repair command treats an omitted or null link as disconnected. Its tests
cover connection, dry run and refusal to replace another project link.
The live dry run reported disconnected. Installation by a signed-in GitHub
administrator is pending. Grant only bloodstack-site access, then run
`scripts/executable_vercel-git` and verify the next push as in the smoke tests.
