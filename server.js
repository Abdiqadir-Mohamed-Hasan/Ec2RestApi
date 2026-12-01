const express = require("express");
const path = require("path");
const fs = require("fs");
const initSqlJs = require("sql.js");

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, "students.db");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

let db;

function saveDatabase() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

async function initDatabase() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      department TEXT NOT NULL,
      gpa REAL DEFAULT 0.0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const count = queryOne("SELECT COUNT(*) AS total FROM students");
  if (count && count.total === 0) {
    db.run(
      "INSERT INTO students (name, email, department, gpa) VALUES (?, ?, ?, ?)",
      ["Abdiqadir Mohamed", "abdiqadir@university.edu", "Computer Science", 3.9]
    );
    db.run(
      "INSERT INTO students (name, email, department, gpa) VALUES (?, ?, ?, ?)",
      ["Amina Hassan", "amina@university.edu", "Software Engineering", 3.8]
    );
    db.run(
      "INSERT INTO students (name, email, department, gpa) VALUES (?, ?, ?, ?)",
      ["Omar Farah", "omar@university.edu", "Information Technology", 3.6]
    );
    saveDatabase();
  }
}

// Serve Student Management page at /students
app.get("/students", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "students.html"));
});

// API info endpoint (root "/" serves public/index.html)
app.get("/api", (req, res) => {
  res.json({
    message: "Website & Student REST API running on AWS EC2 with SQLite!",
    pages: {
      portfolio: "GET /",
      studentPortal: "GET /students"
    },
    endpoints: {
      health: "GET /health",
      listStudents: "GET /api/students",
      getStudent: "GET /api/students/:id",
      createStudent: "POST /api/students",
      updateStudent: "PUT /api/students/:id",
      deleteStudent: "DELETE /api/students/:id"
    }
  });
});

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", database: "sqlite", timestamp: new Date().toISOString() });
});

// ==================== STUDENTS CRUD (SQLite) ====================

// GET all students
app.get("/api/students", (req, res) => {
  const students = queryAll("SELECT * FROM students ORDER BY id DESC");
  res.json(students);
});

// GET single student
app.get("/api/students/:id", (req, res) => {
  const student = queryOne("SELECT * FROM students WHERE id = ?", [Number(req.params.id)]);
  if (!student) return res.status(404).json({ error: "Student not found" });
  res.json(student);
});

// POST create student
app.post("/api/students", (req, res) => {
  const { name, email, department, gpa = 0 } = req.body;
  if (!name || !email || !department) {
    return res.status(400).json({ error: "name, email, and department are required" });
  }

  db.run(
    "INSERT INTO students (name, email, department, gpa) VALUES (?, ?, ?, ?)",
    [name.trim(), email.trim(), department.trim(), Number(gpa) || 0]
  );
  const inserted = queryOne("SELECT * FROM students WHERE id = last_insert_rowid()");
  saveDatabase();
  res.status(201).json(inserted);
});

// PUT update student
app.put("/api/students/:id", (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne("SELECT * FROM students WHERE id = ?", [id]);
  if (!existing) return res.status(404).json({ error: "Student not found" });

  const name = req.body.name !== undefined ? req.body.name.trim() : existing.name;
  const email = req.body.email !== undefined ? req.body.email.trim() : existing.email;
  const department = req.body.department !== undefined ? req.body.department.trim() : existing.department;
  const gpa = req.body.gpa !== undefined ? Number(req.body.gpa) : existing.gpa;

  db.run(
    "UPDATE students SET name = ?, email = ?, department = ?, gpa = ? WHERE id = ?",
    [name, email, department, gpa, id]
  );
  saveDatabase();
  const updated = queryOne("SELECT * FROM students WHERE id = ?", [id]);
  res.json(updated);
});

// DELETE student
app.delete("/api/students/:id", (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne("SELECT * FROM students WHERE id = ?", [id]);
  if (!existing) return res.status(404).json({ error: "Student not found" });

  db.run("DELETE FROM students WHERE id = ?", [id]);
  saveDatabase();
  res.json({ deleted: existing });
});

// Start server after SQLite initializes
initDatabase()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://0.0.0.0:${PORT} (SQLite DB: ${DB_PATH})`);
    });
  })
  .catch((err) => {
    console.error("Failed to initialize SQLite database:", err);
    process.exit(1);
  });
