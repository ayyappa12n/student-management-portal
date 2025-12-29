const express = require("express");
const session = require("express-session");
const db = require("./db");
const multer = require("multer");
const path = require("path");
const cors = require("cors");


const app = express();

app.use(express.json());

app.use(session({
  secret: "studentportal",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax"
  }
}));

app.use(cors({
  origin: "http://127.0.0.1:5500",
  credentials: true
}));

app.get("/", (req, res) => {
  res.send("Student Portal Backend Running");
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  const sql = "SELECT * FROM users WHERE username = ? AND password = ?";
  db.query(sql, [username, password], (err, result) => {
    if (err) {
      return res.status(500).send("Database error");
    }

    if (result.length === 0) {
      return res.status(401).send("Invalid username or password");
    }

    // store user in session
    req.session.user = {
      id: result[0].id,
      role: result[0].role
    };

    res.send({
      message: "Login successful",
      role: result[0].role
    });
  });
});

function checkAdmin(req, res, next) {
  if (req.session.user && req.session.user.role === "ADMIN") {
    next(); // allow request
  } else {
    res.status(403).send("Admin access only");
  }
}
function checkStudent(req, res, next) {
  if (req.session.user && req.session.user.role === "STUDENT") {
    next();
  } else {
    res.status(403).send("Student access only");
  }
}
app.post("/admin/add-student", checkAdmin, (req, res) => {
  const { username, password, name, email, course } = req.body;

  // 1️⃣ create login for student
  const userSql =
    "INSERT INTO users (username, password, role) VALUES (?, ?, 'STUDENT')";

  db.query(userSql, [username, password], (err, userResult) => {
    if (err) return res.status(500).send("Error creating student login");

    const userId = userResult.insertId;

    // 2️⃣ create student profile
    const studentSql =
      "INSERT INTO students (user_id, name, email, course) VALUES (?, ?, ?, ?)";

    db.query(
      studentSql,
      [userId, name, email, course],
      (err2) => {
        if (err2) return res.status(500).send("Error creating student profile");

        res.send("Student added successfully");
      }
    );
  });
});
app.get("/student/profile", checkStudent, (req, res) => {
  const userId = req.session.user.id; // logged-in student

  const sql = "SELECT * FROM students WHERE user_id = ?";
  db.query(sql, [userId], (err, result) => {
    if (err) return res.status(500).send("Database error");

    if (result.length === 0) {
      return res.status(404).send("Student profile not found");
    }

    res.send(result[0]);
  });
});
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({ storage: storage });
app.post(
  "/admin/upload-document",
  checkAdmin,
  upload.single("document"),
  (req, res) => {

    const { studentId } = req.body;

    if (!req.file) {
      return res.status(400).send("No file uploaded");
    }

    const fileName = req.file.originalname;
    const filePath = req.file.path;

    const sql =
      "INSERT INTO documents (student_id, file_name, file_path, uploaded_by) VALUES (?, ?, ?, 'ADMIN')";

    db.query(sql, [studentId, fileName, filePath], (err) => {
      if (err) return res.status(500).send("Database error");

      res.send("Document uploaded successfully");
    });
  }
);
app.get("/student/documents", checkStudent, (req, res) => {
  const userId = req.session.user.id;

  const sql = `
    SELECT d.doc_id, d.file_name, d.file_path
    FROM documents d
    JOIN students s ON d.student_id = s.student_id
    WHERE s.user_id = ?
  `;

  db.query(sql, [userId], (err, results) => {
    if (err) return res.status(500).send("Database error");

    res.send(results);
  });
});
app.get("/student/download/:docId", checkStudent, (req, res) => {
  const docId = req.params.docId;
  const userId = req.session.user.id;

  const sql = `
    SELECT d.file_path
    FROM documents d
    JOIN students s ON d.student_id = s.student_id
    WHERE d.doc_id = ? AND s.user_id = ?
  `;

  db.query(sql, [docId, userId], (err, result) => {
    if (err) return res.status(500).send("Database error");

    if (result.length === 0) {
      return res.status(403).send("Access denied");
    }

    const filePath = path.resolve(result[0].file_path);
    res.download(filePath);
  });
});






