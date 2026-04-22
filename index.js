const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const app = express();
app.use(cors());
app.use(express.json());

const SECRET_KEY = "mysecretkey";

// ================= DATABASE =================
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "Divya@2007", // your MySQL password
  database: "voting_system"
});

db.connect((err) => {
  if (err) {
    console.log("Database connection failed:", err);
  } else {
    console.log("Connected to MySQL");
  }
});

// ================= AUTH MIDDLEWARE =================
function verifyToken(req, res, next) {
  const token = req.headers.authorization;

  if (!token) {
    return res.send("Access denied");
  }

  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) return res.send("Invalid token");

    req.user = decoded;
    next();
  });
}

// ================= ROUTES =================

// Test
app.get("/", (req, res) => {
  res.send("Server working!");
});

// ================= REGISTER =================
app.post("/register", async (req, res) => {
  const { name, email, password, userId } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  const query = `
    INSERT INTO users (name, email, password, userId) 
    VALUES (?, ?, ?, ?)
  `;

  db.query(query, [name, email, hashedPassword, userId], (err) => {
    if (err) {
      console.log(err);
      return res.send("User already exists or DB error");
    }
    res.send("Registered successfully");
  });
});

// ================= LOGIN =================
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const query = "SELECT * FROM users WHERE email=?";

  db.query(query, [email], async (err, result) => {
    if (err) return res.send("DB error");

    if (result.length === 0) {
      return res.send("User not found");
    }

    const user = result[0];

    const match = await bcrypt.compare(password, user.password);

    if (!match) {
      return res.send("Wrong password");
    }

    const token = jwt.sign({ email: user.email }, SECRET_KEY);

    res.json({ token });
  });
});

// ================= GET CANDIDATES =================
app.get("/candidates", (req, res) => {
  db.query("SELECT * FROM candidates", (err, result) => {
    if (err) return res.send("Error fetching candidates");
    res.json(result);
  });
});

// ================= VOTE (PROTECTED) =================
app.post("/vote", verifyToken, (req, res) => {
  const email = req.user.email;
  const { candidateId } = req.body;

  const checkQuery = "SELECT hasVoted FROM users WHERE email=?";

  db.query(checkQuery, [email], (err, result) => {
    if (err) return res.send("DB error");

    if (result.length === 0) {
      return res.send("User not found");
    }

    if (result[0].hasVoted) {
      return res.send("You already voted!");
    }

    db.query(
      "INSERT INTO votes (user_email, candidate_id) VALUES (?, ?)",
      [email, candidateId]
    );

    db.query("UPDATE users SET hasVoted=1 WHERE email=?", [email]);

    res.send("Vote cast successfully");
  });
});

// ================= RESULTS =================
app.get("/results", (req, res) => {
  const query = `
    SELECT candidate_id, COUNT(*) as count 
    FROM votes 
    GROUP BY candidate_id
  `;

  db.query(query, (err, result) => {
    if (err) return res.send("Error fetching results");
    res.json(result);
  });
});

// ================= START SERVER =================
app.listen(5000, () => {
  console.log("Server running on port 5000");
});