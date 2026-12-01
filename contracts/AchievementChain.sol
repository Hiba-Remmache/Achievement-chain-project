// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title AchievementChain
/// @notice Students earn NON-transferable reward points and certificates
///         for workshops, hackathons and club events.
///         Points have no monetary value: there is no transfer function at all.
contract AchievementChain {
    // ---------- Roles ----------
    address public admin;                       // deploys the contract, manages issuers
    mapping(address => bool) public isIssuer;   // can register students and award points
    mapping(address => bool) public isStudent;  // can receive points

    // ---------- Data ----------
    struct Achievement {
        string title;       // e.g. "Hackathon 2026 - 1st place"
        uint256 points;     // points earned
        address issuer;     // who awarded it
        uint256 date;       // block timestamp
        string category;    // Workshop, Hackathon, Volunteering or Competition
        bool revoked;       // transparent revocation; the original award is never deleted
    }

    mapping(address => string) public names;
    mapping(address => uint256) public points;           // total points of a student
    mapping(address => Achievement[]) private achievements;
    address[] private students;

    uint256 public constant MAX_POINTS = 100;  // max points per award
    uint256 public constant MAX_NAME_LENGTH = 64;
    uint256 public constant MAX_TITLE_LENGTH = 96;
    uint256 public constant MAX_CATEGORY_LENGTH = 32;

    // ---------- Events ----------
    event IssuerAdded(address indexed issuer);
    event IssuerRemoved(address indexed issuer);
    event StudentRegistered(address indexed student, string name);
    event PointsAwarded(address indexed student, address indexed issuer, string title, uint256 points);
    event AchievementRevoked(address indexed student, address indexed actor, uint256 index, string title);

    // ---------- Access control (the CONTRACT rejects unauthorised calls) ----------
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin");
        _;
    }

    modifier onlyIssuer() {
        require(isIssuer[msg.sender], "Only issuer");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    // ---------- Admin functions ----------
    function addIssuer(address who) external onlyAdmin {
        require(who != address(0), "Invalid address");
        require(who != admin, "Admin cannot be an issuer");
        require(!isStudent[who], "Student cannot be an issuer");
        require(!isIssuer[who], "Already an issuer");
        isIssuer[who] = true;
        emit IssuerAdded(who);
    }

    function removeIssuer(address who) external onlyAdmin {
        require(isIssuer[who], "Not an issuer");
        isIssuer[who] = false;
        emit IssuerRemoved(who);
    }

    // ---------- Issuer functions ----------
    function registerStudent(address student, string calldata name) external onlyIssuer {
        require(student != address(0), "Invalid address");
        require(student != admin, "Admin cannot be a student");
        require(!isIssuer[student], "Issuer cannot be a student");
        require(!isStudent[student], "Already registered");
        require(bytes(name).length > 0, "Name required");
        require(bytes(name).length <= MAX_NAME_LENGTH, "Name too long");
        isStudent[student] = true;
        names[student] = name;
        students.push(student);
        emit StudentRegistered(student, name);
    }

    function awardPoints(
        address student,
        string calldata title,
        uint256 amount,
        string calldata category
    ) external onlyIssuer {
        require(isStudent[student], "Not a registered student");
        require(amount > 0 && amount <= MAX_POINTS, "Points must be 1-100");
        require(bytes(title).length > 0, "Title required");
        require(bytes(title).length <= MAX_TITLE_LENGTH, "Title too long");
        require(bytes(category).length > 0, "Category required");
        require(bytes(category).length <= MAX_CATEGORY_LENGTH, "Category too long");

        points[student] += amount;
        achievements[student].push(
            Achievement(title, amount, msg.sender, block.timestamp, category, false)
        );
        emit PointsAwarded(student, msg.sender, title, amount);
    }

    function revokeAchievement(address student, uint256 index) external {
        require(msg.sender == admin || isIssuer[msg.sender], "Only admin or issuer");
        require(isStudent[student], "Not a registered student");
        require(index < achievements[student].length, "Invalid achievement");

        Achievement storage achievement = achievements[student][index];
        require(!achievement.revoked, "Already revoked");
        require(
            msg.sender == admin || achievement.issuer == msg.sender,
            "Issuer did not create achievement"
        );

        achievement.revoked = true;
        points[student] -= achievement.points;
        emit AchievementRevoked(student, msg.sender, index, achievement.title);
    }

    // ---------- Read functions (free, anyone can call) ----------
    function getStudents() external view returns (address[] memory) {
        return students;
    }

    function getAchievements(address student) external view returns (Achievement[] memory) {
        return achievements[student];
    }
}
