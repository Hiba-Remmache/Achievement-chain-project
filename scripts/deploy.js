// Deploys the contract on the local node, creates demo users,
// and writes frontend/config.js so the web page knows the contract address.
const fs = require("fs");
const { ethers, artifacts } = require("hardhat");

async function main() {
  const [admin, issuer, serine, sirine, ibtihal] = await ethers.getSigners();

  const contract = await ethers.deployContract("AchievementChain");
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  console.log("Contract deployed at", address);

  // Demo data so the UI is not empty
  await contract.addIssuer(issuer.address);
  const c = contract.connect(issuer);
  await c.registerStudent(serine.address, "Serine");
  await c.registerStudent(sirine.address, "Sirine");
  await c.registerStudent(ibtihal.address, "Ibtihal");
  await c.awardPoints(serine.address, "Blockchain Workshop", 30, "Workshop");
  await c.awardPoints(serine.address, "Hackathon 2026 - 1st place", 80, "Hackathon");
  await c.awardPoints(sirine.address, "Blockchain Workshop", 30, "Workshop");
  await c.awardPoints(ibtihal.address, "Club Volunteer", 40, "Volunteering");

  // Save address + ABI for the front-end (plain JS file, works by double-click)
  const abi = (await artifacts.readArtifact("AchievementChain")).abi;
  fs.writeFileSync(
    "frontend/config.js",
    "const CONFIG = " + JSON.stringify({ address, abi }, null, 2) + ";\n"
  );
  console.log("frontend/config.js written");
}

main().catch((e) => { console.error(e); process.exit(1); });
