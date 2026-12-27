# bloodstack.dev domain testing

Use the domain checker to verify DNS, HTTPS and the page body. Check both redirects after a production deployment.

Vercel hosts the DNS zone and serves `plans/prototype` from the `blood-home` project. The primary URL is https://bloodstack.dev/. The `www` and `blood.kevin-mok.com` hosts redirect there with the original path and query.

## Smoke test

Run from the repository root.

```sh
./scripts/executable_domain-check.mjs --expect-body bloodstack
curl -sSI 'https://www.bloodstack.dev/catalog.js?check=1'
curl -sSI 'https://blood.kevin-mok.com/catalog.js?check=1'
```

Expect `all checks passed` and two HTTP 308 responses pointing to `https://bloodstack.dev/catalog.js?check=1`. Vercel DNS can return A records directly for both hosts. Use `--watch` to retry checks during DNS propagation.
