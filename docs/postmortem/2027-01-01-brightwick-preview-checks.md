# Brightwick preview checks

Both catalog widths and the WebGL fallback passed. The broader Node run passed 42 of 49 checks. All seven failures came from `plans/prototype-checks/fps-tuning.test.mjs`, which expects Bullet to return a render scale and a level.

The incident lookup for `bloodstack fps-tuning render scale` was unavailable because the index had unrelated validation errors. The earlier Beat site report describes how to isolate existing failures with a Git archive.

Running `node --test plans/prototype-checks/fps-tuning.test.mjs` on an archive of the original revision `5691a80` reproduced the same seven failures. Bullet changed its controller in `1a2f708` to return a numeric level. Its caller also uses that level, while the tests still expect the earlier object and buffer sizing. The preview change leaves both untouched. Reconcile the tuning contract in a separate Bullet change. All 15 inventory and Blink checks passed.
