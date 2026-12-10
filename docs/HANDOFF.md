# Handoff log

Newest first. One short entry per push. The live deploy is checked after each push, so each entry
records the previous push's deploy result.

## 2026-12-10: UTME countdown

- Built: a UTME countdown at the top of the JAMB home: days to 15 March 2027, milestones still ahead,
  a weekly mock tip, "Set my exam day" and "Add to calendar". Commit 35cb20b (src/lib/utme.js).
- Tests: npm test (147) and the full npm run e2e passed. Deploy: checked after this push.
- Unsure: reports give 15 or 17 January for registration closing and 25 or 27 March for the UTME end.
  The card uses 15 January and 27 March. Confirm on jamb.gov.ng and edit UTME in src/lib/utme.js.
- Owner: delete the two old remote branches (every branch except main); send a public contact
  email for the privacy page.
- Next: sign-in to sync (needs a Supabase project URL and anon key), or revision sets from mock mistakes.
