# Project index order

The 18-project index reads down each column at 900–1920 px. The sidebar starts above 1920 px. Six rows assume 18 entries. Recheck the row count when the catalog changes.

- [x] Reproduce row-first placement at 900 px with the catalog check.
- [x] Set column flow and verify 01–06, 07–12 and 13–18 in Chrome at 1913 px and the grid boundaries.
- [x] Run `node plans/prototype-checks/catalog.mjs`, `node plans/prototype-checks/sidebar.mjs` and `node --test plans/prototype-checks/*.test.mjs`. All passed, including 20 Node tests.
- [ ] Verify the deployed CSS against the pushed revision.
