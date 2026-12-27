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
curl -sI https://bloodstack.dev | head -n 1
```

## Expected Output
`HTTP/2 200` once the Porkbun DNS changes propagate and Vercel issues the
certificate. Before DNS changes propagate, `vercel domains verify` reports
`invalid_configuration` with the recommended records above.

## Open In Viewer
In Neovim: `nvim docs/user/bloodstack-dev-domain-testing.md`, then press `<F8>`
to toggle the `github-preview.nvim` Chrome preview window. Press `<F9>` to stop
and restart the preview if needed.
