# Restore production builds from main

- [x] Verify provider access, project identity and latest deployment source.
- [x] Add a repeatable link command that refuses to replace another repository.
- [x] Check the live connection and production SHA after a push.

Keep the working production deployment. Do not create tokens, widen access or
replace the production branch. A direct CLI release cannot prove Git delivery.
Live dry run confirmed no link. Two tests passed. GitHub App installation requires browser sign-in.

The Vercel App is installed. The project now reports blood-stack/bloodstack-site on main, and the repair command reports connected. Push 3ec52a4 triggered a READY production build. The Blink HTML matched Git and the external preview returned Example Domain.
