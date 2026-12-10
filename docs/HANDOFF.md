# Handoff log

Newest first. One short entry per push. The live deploy is checked after each push, so each entry
records the previous push's deploy result.

## 2026-12-10: Streak badges and share cards

- Built: six streak badges (3, 7, 14, 30, 60 and 100 days), kept once earned. A toast announces a
  new badge; Progress shows them all with days left; each earned badge shares as a picture.
  Code: src/lib/badges.js, src/components/StreakBadges.jsx. Commit 442e1a2.
- Tests: npm test (156) and the full npm run e2e (472) passed.
- Previous push (revision sets): live bundle matched dist; GitHub CI passed. Workers Builds still
  runs twice per push (one success, one instant failure): owner to remove the duplicate in Cloudflare.
- Next: sign-in to sync (needs a Supabase project URL and anon key), then class codes.

## 2026-12-10: Revision sets from mock mistakes

- Built: questions missed or left blank in a mock go to revision sets (/learn/revise), one per
  subject plus all mixed. Two right answers in a row clears a question. Linked from mock results,
  the JAMB home plan and Practice. Mock and practice sets now save before showing results. Commit 5636991.
- Tests: npm test (152) and the full npm run e2e (471) passed.
- Previous push (lesson save fix): live bundle matched dist; GitHub CI passed. Workers Builds still
  runs twice per push (one success, one instant failure): owner to remove the duplicate in Cloudflare.
- Next: sign-in to sync (needs a Supabase project URL and anon key), or streak badges and share cards.

## 2026-12-10: Lessons and practice tests save before showing results

- Fixed: a finished lesson or practice test now saves before "Lesson complete!" shows. Leaving at
  once could lose it, which made two course checks fail on GitHub CI since 22 November. Commit f601197.
- Tests: npm test (147) and the full npm run e2e (470) passed. GitHub CI confirms after this push.
- Previous push (UTME countdown): live bundle matched dist. Workers Builds showed an instant
  "failure" though the new code was live; check the Cloudflare dashboard if it repeats.
- Next: watch that CI goes green, then sign-in to sync or revision sets from mock mistakes.

## 2026-12-10: UTME countdown

- Built: a UTME countdown at the top of the JAMB home: days to 15 March 2027, milestones still ahead,
  a weekly mock tip, "Set my exam day" and "Add to calendar". Commit 35cb20b (src/lib/utme.js).
- Tests: npm test (147) and the full npm run e2e passed. Deploy: checked after this push.
- Unsure: reports give 15 or 17 January for registration closing and 25 or 27 March for the UTME end.
  The card uses 15 January and 27 March. Confirm on jamb.gov.ng and edit UTME in src/lib/utme.js.
- Owner: delete the two old remote branches (every branch except main); send a public contact
  email for the privacy page.
- Next: sign-in to sync (needs a Supabase project URL and anon key), or revision sets from mock mistakes.
