# AchievementChain - Technical Documentation

## 1. Project and use case

AchievementChain is a Project 7 DApp for ENSIA clubs and workshops. An administrator authorises
club leaders or teachers as issuers. Issuers register student addresses and award 1-100 non-transferable
points for activities. The dashboard shows a leaderboard, levels, achievements, and chain events.
Points have no monetary value and run only on Hardhat's local network.

## 2. Components

| Component | Role |
|---|---|
| `contracts/AchievementChain.sol` | Stores roles, students, points and achievements; enforces all rules |
| `test/AchievementChain.test.js` | Tests authorisation, registration, awards, revocation and non-transferability |
| `scripts/deploy.js` | Deploys the contract, creates demo data, and writes the address/ABI to `frontend/config.js` |
| `frontend/index.html` | Dashboard structure and role-specific controls |
| `frontend/app.js` | Reads chain state with ethers.js and sends signed transactions |
| `frontend/style.css` | Responsive professional interface |
| `hardhat.config.js` | Connects to the local JSON-RPC node |
| `artifacts/` | Compiled contract bytecode and ABI |

## 3. Contract structure

The contract has three logical roles:

- `admin`: the deployment address; can add/remove issuers and revoke any award.
- `isIssuer`: addresses approved to register students and award achievements.
- `isStudent`: addresses enrolled in the system.

`students` is the ordered address list. `names` and `points` are public mappings. Each student's
achievements are stored in a private array of `Achievement` structs:

```text
title, points, issuer, timestamp, category, revoked
```

Revocation is transparent and append-aware: the original achievement remains on-chain, but `revoked`
becomes `true` and its points are subtracted from the student's total. It is not silently deleted.

## 4. Functions

| Function | Who | Effect |
|---|---|---|
| `addIssuer(address)` | Admin | Authorises an issuer; rejects admin/student/issuer/zero address |
| `removeIssuer(address)` | Admin | Revokes issuer status; rejects unknown issuers |
| `registerStudent(address,name)` | Issuer | Registers a student; rejects admin, issuers and duplicates |
| `awardPoints(address,title,amount,category)` | Issuer | Adds points and an immutable achievement record |
| `revokeAchievement(address,index)` | Awarding issuer or admin | Marks an award revoked and subtracts its points |
| `getStudents()` | Public | Lists registered addresses |
| `getAchievements(address)` | Public | Lists a student's achievement history |

The public contract constants cap names at 64 characters, titles at 96 characters, categories at
32 characters, and one award at 100 points. Solidity 0.8.24 arithmetic also reverts on overflow.

## 5. Why the UI is not the security boundary

The UI hides panels according to `admin`, `isIssuer`, and `isStudent`, but every state-changing
contract function has independent checks. A user who calls Solidity directly, uses another wallet,
or edits the JavaScript still receives the contract's `require` revert.

The app shows role and account controls from local Hardhat accounts. This switcher demonstrates
access control but is not production authentication. Real deployment would require real identities
and wallet/private-key management.

The account selector contains only the deployer, registered issuers and registered students.
Unassigned Hardhat accounts remain available only in issuer/student assignment controls.

The Hardhat private keys are public demo keys. Account switching is therefore **not** login security:
there is no password, signature challenge, session, or identity verification in this demo. The real
contract security is that every state change checks `msg.sender`; a local account can act as a role
only if the contract has assigned that role to it.

## 6. How transactions resist modification

1. A front-end action creates an Ethereum transaction and asks the selected signer to sign it.
2. The `msg.sender` is the recovered signer address; it cannot be supplied by edited UI fields.
3. A valid transaction is ordered, executed by the local EVM, and the resulting state changes are
   recorded in a block.
4. Blocks reference previous blocks; a changed past block would change later hashes and invalidate
   the chain. Each participant's node verifies blocks and state transitions.
5. Transactions and emit outputs (`StudentRegistered`, `PointsAwarded`, `AchievementRevoked`)
   remain auditable. Revocation does not erase the original award.

In this course network, "immutable" means the chain's normal consensus prevents normal
applications from editing confirmed state. It does not mean nobody will ever possess sufficient
administrative or network control. Revocation is intentionally authorised and visible.

## 7. Security and limitations

- **Authorisation:** contract modifiers and function checks are the main protection.
- **Input validation:** zero addresses, lengths, ranges, duplicates and issuer ownership are checked.
- **No transfer:** there is no ERC-20 or transfer/transferFrom function, and tests enforce this.
- **Local only:** Hardhat state is disposable and not public consensus infrastructure.
- **Trusted admin:** the admin can authorise issuers and revoke records.
- **Issuer trust:** a malicious authorised issuer can create legitimate-looking awards, so issuers
  should represent accountable school or club roles.
- **Identity:** demo accounts are not linked to real ENSIA identities.
- **Timestamp:** `block.timestamp` is ledger time, not an authoritative external clock.
- **No privacy:** names, addresses and awards are visible to every local-chain participant.
- **Front-end supply:** `config.js` identifies the contract and ABI; users should verify deployment.

## 8. Why blockchain is useful here

A central rewards database lets its operator alter balances or erase awards. AchievementChain
anchors rules and award records in a shared, independently auditable state. Every award has an
issuer and timestamp, and revocation is recorded rather than hidden.

This is better than a simple central database for integrity and independent verification. It is
not automatically better for privacy, real identity, easy editing or long-term cost. For this
small course use case, a blockchain mainly demonstrates tamper-evidence and role separation.

## 9. Own extensions

- Activity categories: Workshop, Hackathon, Competition and Volunteering.
- Recent chain activity: public award/revoke events with block numbers.
- Transparent revocation: an authorised issuer or admin can revoke, while the original record remains.
- Student levels and leaderboard: derived from on-chain totals, not separately stored by the contract.
