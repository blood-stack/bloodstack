# bloodstack.dev Domain Testing

## Workflow Usage
The `bloodstack.dev` and `www.bloodstack.dev` custom domains are attached to the
`blood-home` Vercel project with `vercel domains add`. Vercel serves the static
`plans/prototype` directory from `vercel.json`.

Porkbun DNS records (Porkbun nameservers stay in place):

- Delete the `ALIAS` record for `bloodstack.dev` -> `pixie.porkbun.com`.
- Delete the wildcard `CNAME` for `*.bloodstack.dev` -> `pixie.porkbun.com`.
- Add `A` record for `bloodstack.dev` (blank host) -> `216.198.79.1`.
- Add `A` record for `bloodstack.dev` (blank host) -> `64.29.17.1`.
- Add `CNAME` record for `www` -> `d2c09113b069e3fe.vercel-dns-017.com`.

Then re-check the domain configuration from the repo:

```sh
vercel domains verify bloodstack.dev
vercel domains verify www.bloodstack.dev
```

## Smoke Test
```sh
./scripts/executable_domain-check.mjs --expect-body bloodstack
```
Use `--plain`, `--json`, or `--dry-run` for other output or a no-network plan.
Add `--watch` to retry every `--every` seconds (default 5) until checks pass or
`--max` minutes run out (default 120), like `scripts/wait-for-domain.sh`.
The script checks apex `A`, `www` `CNAME`, HTTP, HTTPS, TLS expiry, and body.

## Expected Output
`all checks passed` with exit `0` once Porkbun DNS is right, Vercel issues the
certificate, and the site returns `200` with `bloodstack` in the body. Before
that, failed checks print `FAIL` lines (for example `HTTPS error: ECONNRESET`
while Vercel TLS is still provisioning) and exit `3`; bad flags exit `2`.

## Open In Viewer
In Neovim: `nvim docs/user/bloodstack-dev-domain-testing.md`, then press `<F8>`
to toggle the `github-preview.nvim` Chrome preview window. Press `<F9>` to stop
and restart the preview if needed.
