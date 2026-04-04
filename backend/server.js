const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const configPath = path.join(__dirname, "config.json");
let fileConfig = {};
if (fs.existsSync(configPath)) {
  try {
    fileConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
  } catch (error) {
    console.warn("Unable to read config.json, falling back to defaults.");
  }
}

const app = express();
const PORT = process.env.PORT || fileConfig.port || 5174;
const MONGO_URI =
  process.env.MONGO_URI ||
  fileConfig.mongoUri ||
  "mongodb://127.0.0.1:27017/career_navigator";
const JWT_SECRET = process.env.JWT_SECRET || "career_navigator_dev_secret";

app.use(cors());
app.use(express.json());

const studentSeed = [
  {
    id: "stu-001",
    name: "Mebrat H.",
    major: "Software Engineering",
    gpa: 3.6,
    location: "Bahir Dar",
    skills: ["JavaScript", "React", "Node.js", "SQL", "Git", "UI Design"],
    interests: ["Frontend", "Product Design"],
    projects: ["Campus Event App", "Library Booking System"]
  },
  {
    id: "stu-002",
    name: "Dawit K.",
    major: "Computer Science",
    gpa: 3.4,
    location: "Bahir Dar",
    skills: ["Python", "Data Analysis", "Machine Learning", "Pandas", "SQL"],
    interests: ["Data Science", "AI"],
    projects: ["Student Dropout Predictor", "Cafeteria Forecast"]
  },
  {
    id: "stu-003",
    name: "Rahel T.",
    major: "Information Systems",
    gpa: 3.2,
    location: "Bahir Dar",
    skills: ["Java", "Spring", "REST APIs", "PostgreSQL", "Docker"],
    interests: ["Backend", "Cloud"],
    projects: ["Clinic Queue Manager", "Inventory Tracker"]
  }
];

const jobSeed = [
  {
    id: "job-101",
    title: "Frontend Intern",
    company: "BlueWave Tech",
    location: "Bahir Dar",
    type: "Internship",
    deadline: "2026-04-20",
    majors: ["Software Engineering", "Computer Science"],
    skills: ["JavaScript", "React", "HTML", "CSS", "Git"],
    description:
      "Build responsive UI components and collaborate with designers."
  },
  {
    id: "job-102",
    title: "Data Analyst Intern",
    company: "Nile Insights",
    location: "Bahir Dar",
    type: "Internship",
    deadline: "2026-04-25",
    majors: ["Computer Science", "Statistics"],
    skills: ["Python", "SQL", "Pandas", "Data Visualization"],
    description: "Analyze student service data and build dashboards."
  },
  {
    id: "job-103",
    title: "Backend Intern",
    company: "EthioCloud",
    location: "Addis Ababa",
    type: "Internship",
    deadline: "2026-04-22",
    majors: ["Information Systems", "Software Engineering"],
    skills: ["Java", "REST APIs", "PostgreSQL", "Docker"],
    description: "Build API services and maintain deployment pipelines."
  },
  {
    id: "job-104",
    title: "AI Research Assistant",
    company: "Campus Lab",
    location: "Remote",
    type: "Part-time",
    deadline: "2026-05-01",
    majors: ["Computer Science", "Software Engineering"],
    skills: ["Python", "Machine Learning", "Data Analysis", "Git"],
    description: "Assist with ML experiments and dataset preparation."
  }
];

const StudentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    major: { type: String, required: true },
    gpa: { type: Number },
    location: { type: String },
    skills: [{ type: String }],
    interests: [{ type: String }],
    projects: [{ type: String }]
  },
  { timestamps: true }
);

const JobSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    company: { type: String, required: true },
    location: { type: String },
    type: { type: String },
    deadline: { type: String },
    majors: [{ type: String }],
    skills: [{ type: String }],
    description: { type: String }
  },
  { timestamps: true }
);

const Student = mongoose.model("Student", StudentSchema);
const Job = mongoose.model("Job", JobSchema);

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["student", "company"], required: true },
    major: { type: String },
    companyName: { type: String },
    location: { type: String }
  },
  { timestamps: true }
);

const User = mongoose.model("User", UserSchema);

const normalize = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const uniqueSkills = (skills) =>
  Array.from(new Set((skills || []).map(normalize).filter(Boolean)));

const calculateMatch = (student, job) => {
  const studentSkills = uniqueSkills(student.skills);
  const jobSkills = uniqueSkills(job.skills);
  const matchedSkills = jobSkills.filter((skill) =>
    studentSkills.includes(skill)
  );
  const missingSkills = jobSkills.filter(
    (skill) => !studentSkills.includes(skill)
  );

  const overlapScore =
    jobSkills.length === 0 ? 0 : matchedSkills.length / jobSkills.length;
  const majorScore = (job.majors || []).some(
    (major) => normalize(major) === normalize(student.major)
  )
    ? 1
    : 0;
  const locationScore =
    normalize(job.location).includes(normalize(student.location)) ||
    normalize(job.location) === "remote"
      ? 1
      : 0;

  const score = Math.round(overlapScore * 70 + majorScore * 20 + locationScore * 10);

  return {
    job,
    score,
    matchedSkills,
    missingSkills
  };
};

app.get("/api/health", (req, res) => {
  const state = mongoose.connection.readyState;
  const status = state === 1 ? "connected" : "disconnected";
  res.json({ status: "ok", db: status });
});

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.replace("Bearer ", "")
    : null;

  if (!token) {
    res.status(401).json({ error: "Unauthorized." });
    return;
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (error) {
    res.status(401).json({ error: "Invalid token." });
  }
};

app.post("/api/auth/register", async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      major,
      companyName,
      location
    } = req.body || {};

    if (!name || !email || !password || !role) {
      res.status(400).json({ error: "Name, email, password, and role are required." });
      return;
    }

    if (!["student", "company"].includes(role)) {
      res.status(400).json({ error: "Invalid role." });
      return;
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() }).lean();
    if (existingUser) {
      res.status(409).json({ error: "Email already registered." });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
      major: role === "student" ? major || "" : undefined,
      companyName: role === "company" ? companyName || "" : undefined,
      location: location || ""
    });

    if (role === "student" && major) {
      const existingStudent = await Student.findOne({ name, major }).lean();
      if (!existingStudent) {
        await Student.create({
          id: `stu-${Date.now()}`,
          name,
          major,
          gpa: null,
          location: location || "Unknown",
          skills: [],
          interests: [],
          projects: []
        });
      }
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to register." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res.status(401).json({ error: "Invalid credentials." });
      return;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      res.status(401).json({ error: "Invalid credentials." });
      return;
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to login." });
  }
});

app.get("/api/auth/me", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).lean();
    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      major: user.major,
      companyName: user.companyName,
      location: user.location
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to load profile." });
  }
});

app.get("/api/students", async (req, res) => {
  try {
    const students = await Student.find().sort({ name: 1 }).lean();
    res.json(students);
  } catch (error) {
    res.status(500).json({ error: "Unable to load students." });
  }
});

app.get("/api/jobs", async (req, res) => {
  try {
    const jobs = await Job.find().sort({ deadline: 1 }).lean();
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ error: "Unable to load jobs." });
  }
});

app.get("/api/matches", async (req, res) => {
  try {
    const { studentId } = req.query;
    let student = null;

    if (studentId) {
      student = await Student.findOne({ id: studentId }).lean();
    }

    if (!student) {
      student = await Student.findOne().lean();
    }

    if (!student) {
      res.status(404).json({ error: "Student not found." });
      return;
    }

    const jobs = await Job.find().lean();
    const matches = jobs
      .map((job) => calculateMatch(student, job))
      .sort((a, b) => b.score - a.score);

    res.json({
      student,
      matches
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to load matches." });
  }
});

app.post("/api/students", async (req, res) => {
  try {
    const {
      name,
      major,
      gpa,
      location,
      skills = [],
      interests = [],
      projects = []
    } = req.body || {};

    if (!name || !major) {
      res.status(400).json({ error: "Name and major are required." });
      return;
    }

    const newStudent = await Student.create({
      id: `stu-${Date.now()}`,
      name,
      major,
      gpa: Number(gpa) || null,
      location: location || "Unknown",
      skills,
      interests,
      projects
    });

    res.status(201).json(newStudent.toObject());
  } catch (error) {
    res.status(500).json({ error: "Unable to create student." });
  }
});

app.post("/api/jobs", async (req, res) => {
  try {
    const {
      title,
      company,
      location,
      type,
      deadline,
      majors = [],
      skills = [],
      description
    } = req.body || {};

    if (!title || !company) {
      res.status(400).json({ error: "Title and company are required." });
      return;
    }

    const newJob = await Job.create({
      id: `job-${Date.now()}`,
      title,
      company,
      location: location || "Remote",
      type: type || "Internship",
      deadline: deadline || "TBD",
      majors,
      skills,
      description: description || ""
    });

    res.status(201).json(newJob.toObject());
  } catch (error) {
    res.status(500).json({ error: "Unable to create job." });
  }
});

const clientBuildPath = path.join(__dirname, "..", "frontend", "dist");
if (fs.existsSync(clientBuildPath)) {
  app.use(express.static(clientBuildPath));
  app.get(/^\/(?!api).*/, (req, res) => {
    res.sendFile(path.join(clientBuildPath, "index.html"));
  });
}

const seedDatabase = async () => {
  const studentCount = await Student.countDocuments();
  const jobCount = await Job.countDocuments();

  if (studentCount === 0) {
    await Student.insertMany(studentSeed);
  }
  if (jobCount === 0) {
    await Job.insertMany(jobSeed);
  }
};

const startServer = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`Career Navigator API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
