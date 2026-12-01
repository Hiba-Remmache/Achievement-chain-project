const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AchievementChain", function () {
  let contract, admin, issuer, student, stranger;

  // Runs before every test: deploy a fresh contract
  beforeEach(async function () {
    [admin, issuer, student, stranger] = await ethers.getSigners();
    contract = await ethers.deployContract("AchievementChain");
    await contract.addIssuer(issuer.address);
    await contract.connect(issuer).registerStudent(student.address, "Serine");
  });

  it("deployer is the admin", async function () {
    expect(await contract.admin()).to.equal(admin.address);
  });

  it("admin can add and remove an issuer", async function () {
    await contract.addIssuer(stranger.address);
    expect(await contract.isIssuer(stranger.address)).to.equal(true);
    await contract.removeIssuer(stranger.address);
    expect(await contract.isIssuer(stranger.address)).to.equal(false);
  });

  it("only admin can add issuers", async function () {
    await expect(contract.connect(stranger).addIssuer(stranger.address))
      .to.be.revertedWith("Only admin");
  });

  it("only issuers can register students", async function () {
    await expect(contract.connect(stranger).registerStudent(stranger.address, "Hacker"))
      .to.be.revertedWith("Only issuer");
  });

  it("cannot register the same student twice", async function () {
    await expect(contract.connect(issuer).registerStudent(student.address, "Again"))
      .to.be.revertedWith("Already registered");
  });

  it("the admin cannot be registered as a student", async function () {
    await expect(contract.connect(issuer).registerStudent(admin.address, "Admin"))
      .to.be.revertedWith("Admin cannot be a student");
  });

  it("the admin cannot become an issuer", async function () {
    await expect(contract.addIssuer(admin.address))
      .to.be.revertedWith("Admin cannot be an issuer");
  });

  it("an issuer cannot become a student", async function () {
    await expect(contract.connect(issuer).registerStudent(issuer.address, "Issuer"))
      .to.be.revertedWith("Issuer cannot be a student");
  });

  it("issuer can award points and they are stored", async function () {
    await contract.connect(issuer).awardPoints(student.address, "Workshop", 20, "Workshop");
    await contract.connect(issuer).awardPoints(student.address, "Hackathon", 50, "Hackathon");

    expect(await contract.points(student.address)).to.equal(70);
    const list = await contract.getAchievements(student.address);
    expect(list.length).to.equal(2);
    expect(list[1].title).to.equal("Hackathon");
    expect(list[1].issuer).to.equal(issuer.address);
  });

  it("emits an event when points are awarded", async function () {
    await expect(contract.connect(issuer).awardPoints(student.address, "Workshop", 20, "Workshop"))
      .to.emit(contract, "PointsAwarded")
      .withArgs(student.address, issuer.address, "Workshop", 20);
  });

  it("a student cannot give points to themselves", async function () {
    await expect(contract.connect(student).awardPoints(student.address, "Cheat", 100, "Competition"))
      .to.be.revertedWith("Only issuer");
  });

  it("a removed issuer loses the right to award points", async function () {
    await contract.removeIssuer(issuer.address);
    await expect(contract.connect(issuer).awardPoints(student.address, "Late", 10, "Workshop"))
      .to.be.revertedWith("Only issuer");
  });

  it("rejects points for unregistered addresses", async function () {
    await expect(contract.connect(issuer).awardPoints(stranger.address, "Workshop", 10, "Workshop"))
      .to.be.revertedWith("Not a registered student");
  });

  it("rejects 0 points and more than 100 points", async function () {
    await expect(contract.connect(issuer).awardPoints(student.address, "X", 0, "Workshop"))
      .to.be.revertedWith("Points must be 1-100");
    await expect(contract.connect(issuer).awardPoints(student.address, "X", 101, "Workshop"))
      .to.be.revertedWith("Points must be 1-100");
  });

  it("issuer can revoke its own award and points are removed", async function () {
    await contract.connect(issuer).awardPoints(student.address, "Workshop", 20, "Workshop");
    await contract.connect(issuer).revokeAchievement(student.address, 0);

    expect(await contract.points(student.address)).to.equal(0);
    const [achievement] = await contract.getAchievements(student.address);
    expect(achievement.revoked).to.equal(true);
  });

  it("a different issuer cannot revoke someone else's award", async function () {
    await contract.addIssuer(stranger.address);
    await contract.connect(issuer).awardPoints(student.address, "Workshop", 20, "Workshop");
    await expect(contract.connect(stranger).revokeAchievement(student.address, 0))
      .to.be.revertedWith("Issuer did not create achievement");
  });

  it("points are non-transferable: the contract has no transfer function", async function () {
    expect(contract.transfer).to.equal(undefined);
    expect(contract.transferFrom).to.equal(undefined);
  });
});
