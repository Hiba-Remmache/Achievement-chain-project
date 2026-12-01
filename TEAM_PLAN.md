# Team Plan – AchievementChain (Project 7)

Team: **Hiba (leader)**, **Serine**, **Sirine**, **Ibtihal**

## 1. The project in 60 seconds

**Use case we chose:** ENSIA student clubs and workshops. A teacher/club leader (the *issuer*) gives points to
students for activities. Everyone can see the leaderboard and every achievement, and nobody – not even the
issuer – can secretly change a past record.

**Three roles** (the contract enforces them, not the web page):
- **Admin** – adds/removes issuers.
- **Issuer** – registers students, awards points (1–100).
- **Student** – receives points; sees them.

**Three layers:**
```
 Browser (frontend/)  ──ethers.js──►  Local blockchain (npm run node)  ◄── Smart contract (contracts/)
   index.html, style.css, app.js                                              tested by test/
```

**Requirement check**

| Requirement from the lab sheet | Where we satisfy it |
|---|---|
| Solidity, ≥2 roles, contract rejects unauthorised calls | `onlyAdmin` / `onlyIssuer` modifiers + tests |
| Web front-end with ethers.js | `frontend/` |
| Local network only | Hardhat local node |
| Automated tests | `test/AchievementChain.test.js` (14 tests) |
| Points non-transferable, no money | no transfer function; test proves it |
| Short report + "why blockchain?" section | Section 4 below is the outline |
| Own use case + extensions | ENSIA clubs; levels, leaderboard, issuer revocation, 1–100 cap |

## 2. Who does what

Each person owns **one area**, has a clear deliverable, and one part of the report. Everyone must be able to
explain the whole project in 1 minute (see Section 5).

### Hiba – Team leader & integration
- **Owns:** `scripts/deploy.js`, `README.md`, project setup, final demo, merging everyone's work.
- **Tasks:** set up the shared folder/Git repo; check that `npm install → npm test → npm run node → npm run deploy → open page` works on a *fresh* machine; run the weekly check-in; prepare the live demo script; assemble the final report.
- **Report:** introduction, use case, "why blockchain vs a centralized database", conclusion, limitations.
- **Done when:** the whole project runs from a clean download, and the report is complete and proofread.

### Serine – Smart contract
- **Owns:** `contracts/AchievementChain.sol`.
- **Tasks:** understand every line (roles, `require`, mappings, struct, events); add the team's chosen extension(s) (Section 3); keep the code short and commented.
- **Report:** architecture of the contract (data, functions, roles table).
- **Done when:** the contract compiles, Sirine's tests pass, and she can explain each function without notes.

### Sirine – Tests & security
- **Owns:** `test/AchievementChain.test.js`.
- **Tasks:** understand each of the 14 tests; add a test for every new feature Serine adds; write "attack" tests (stranger calls admin function, student gives points to self, removed issuer); try to break the contract and note findings.
- **Report:** security considerations (access control, input checks, what a malicious user could try) and how the tests prove them.
- **Done when:** `npm test` is green, every `require` in the contract has at least one test that triggers it.

### Ibtihal – Front-end
- **Owns:** `frontend/index.html`, `style.css`, `app.js`.
- **Tasks:** understand the 5 sections of `app.js` (setup, helpers, load data, draw, actions); customise the look (logo, colours, school name); add the chosen UI extension (Section 3); take the screenshots for the report; test with each role.
- **Report:** user guide with screenshots + front-end ↔ blockchain explanation (how a button becomes a transaction).
- **Done when:** every role sees the right screen, errors from the contract are displayed, and the page works on Chrome and Firefox.

> Load balance: the contract is small, so Serine also owns the extension design and helps Sirine with test
> ideas; Hiba carries integration and the report assembly. If someone finishes early, they review a teammate's part.

## 3. Our own extensions (required by the lab sheet)

Already in the project: **levels** (Bronze→Platinum computed from points), **leaderboard**, **1–100 points cap**,
**issuer removal**, **per-student achievement history with the issuer's name**.

Pick **1 or 2** more and write them in the report as "our extensions":

| Idea | Who | Difficulty |
|---|---|---|
| `revokeAchievement` – admin cancels a mistaken award (points go down, event is logged) | Serine + Sirine (tests) | Easy |
| Activity categories (Workshop / Hackathon / Volunteering) with an icon in the UI | Serine + Ibtihal | Easy |
| Printable certificate page for an achievement (with a hash of its data) | Ibtihal | Medium |
| Event log page reading `PointsAwarded` events | Ibtihal | Medium |

## 4. Report outline (≈6–8 pages)

1. Introduction & use case – *Hiba*
2. Architecture (diagram of the 3 layers, contract data/functions) – *Serine*
3. Front-end & user guide with screenshots – *Ibtihal*
4. Security considerations & tests – *Sirine*
5. **Why blockchain is better than a central database here** – *Hiba* (use the lab sheet's argument: a central rewards database lets its operator quietly change balances; here the rules are fixed in the contract and every award is a public, permanent event. Be honest about the cost: the admin is still trusted to choose issuers.)
6. Limitations – *Hiba + Sirine* (local network only; the admin is a single trusted party; accounts are not linked to real identities; revocation is visible and role-controlled)
7. Our extensions – *everyone, 2–3 lines each*

## 5. How you evaluate each member (and yourself)

Grade each person out of **20** with the same grid. Do it in a 15-minute meeting, not alone.

| Criterion | Pts | What to check |
|---|---|---|
| Deliverable works | 8 | Their files run, no errors, matches "Done when" above |
| Understanding | 6 | Ask 3 questions (below); can they answer without reading? |
| Report section | 3 | Written, clear, correct, delivered on time |
| Teamwork | 3 | Attends meetings, helps others, commits regularly |

**Understanding questions**

- *Everyone:* What is a transaction vs a read call? Why can't a student give themselves points even if they edit the web page? Why can't points be sold?
- *Serine:* What does `require` do? What is `msg.sender`? Why is `awardPoints` `external` and `getStudents` `view`?
- *Sirine:* What does `beforeEach` do? How does `revertedWith` prove access control? What is NOT tested?
- *Ibtihal:* What is the difference between `read` and `contract` in `app.js`? Why `await tx.wait()`? Why the `esc()` function?
- *Hiba:* How do the front-end and the contract find each other? (`config.js` written by `deploy.js`.)

## 6. Suggested timeline

| Step | What | Who |
|---|---|---|
| Day 1 | Everyone installs, runs the project, reads this plan; assign extensions | All |
| Week 1 | Each person reads and explains their file to the team (10 min each) | All |
| Week 2 | Build extensions + their tests + their UI | Serine, Sirine, Ibtihal |
| Week 3 | Integration, screenshots, report sections | Hiba, all |
| Last days | Full rehearsal of the demo, proofreading, delivery | All |

**Git tip:** one repo, each person only edits their own files → almost no merge conflicts.

## 7. Demo script (5 min)

1. Show the contract (admin / issuer / student rules) – *Serine*
2. `npm test` all green – *Sirine*
3. Log in as admin, add an issuer → as issuer, register a student, award points → as student, see them – *Ibtihal*
4. Try an illegal action (500 points, or a student awarding) and show the contract error – *Sirine*
5. Why blockchain here – *Hiba*
