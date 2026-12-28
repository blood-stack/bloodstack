# Brightwick routing checks

The repository lookup rejected the GitHub CLI flag `--json`. No deployment changed.
The memory search for "gh-axi repo view unknown flag --json" surfaced unrelated usage alerts.
Piping that long search through head closed stdout early. Use the wrapper's documented
plain repo view and read the full search stream when filtering results.

Plain gh-axi repo view confirmed the public main branch. The first protected preview
returned 307 for /brightwick and 200 for the WASM file, but 404 for /brightwick/.
The wildcard missed the empty path. Check an explicit game root before releasing.

Memory search for "vercel rewrite trailing slash 404" found no matching route fix.
Adding an exact /brightwick/ rewrite before the wildcard fixed the empty path.
The second preview returned 307 to /brightwick/ and 200 for HTML, main.js and
brightwick.wasm with their expected types. Test both the entry URL and a child asset.

The release clone could not hard-link Git objects across filesystems. The memory
search for "git clone invalid cross-device link" identified same-filesystem index
guidance. Here the clone needs independent object copies to preserve unrelated staging.
Cloning with --no-hardlinks succeeded. The release pushed with all prior staged files preserved.
