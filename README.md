# AchievementChain

Project 7: a local-network DApp for ENSIA club and workshop recognition.
Students receive non-transferable points and achievement records from authorised issuers.

## Run

```bash
npm install
npm test
npm run node
npm run deploy
```

Open `frontend/index.html`. Restarting the local node deletes its state, so deploy again after
`npm run node`.

## Demo roles

| Account | Role | Allowed actions |
|---|---|---|
| #0 | Admin | Add/remove issuers; revoke any award |
| #1 | Issuer | Register students; award and revoke its own awards |
| #2+ | Student/visitor | View leaderboard and achievements |

The account switcher is a teaching convenience for Hardhat's local accounts, not real authentication.
The selector shows only the admin, registered issuers and registered students. Unassigned accounts
are omitted from login and remain available only for issuer/student assignment.

## Recent improvements

- Activity categories and a public recent-event feed
- Transparent achievement revocation with automatic point subtraction
- Input length/address validation and duplicate issuer checks
- 14 automated contract tests
- Professional DM Sans/Manrope typography with local fallbacks
- Mobile-friendly dashboard

## Documentation

See [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md) for the architecture, function roles,
access control, immutability/security model, limitations, and blockchain-versus-central-database justification.
