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
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@abc12";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";
const ADMIN_NAME = process.env.ADMIN_NAME || "Platform Admin";

app.use(cors());
app.use(express.json({ limit: "8mb" }));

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
    company: "Company A",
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
    company: "Company B",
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
    company: "Company C",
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
    company: "Company D",
    location: "Remote",
    type: "Part-time",
    deadline: "2026-05-01",
    majors: ["Computer Science", "Software Engineering"],
    skills: ["Python", "Machine Learning", "Data Analysis", "Git"],
    description: "Assist with ML experiments and dataset preparation."
  }
];

const demoCompanySeeds = [
  {
    name: "Company A Recruiter",
    email: "companya@abc12",
    companyName: "Company A",
    location: "Bahir Dar"
  },
  {
    name: "Company B Recruiter",
    email: "companyb@abc12",
    companyName: "Company B",
    location: "Bahir Dar"
  },
  {
    name: "Company C Recruiter",
    email: "companyc@abc12",
    companyName: "Company C",
    location: "Addis Ababa"
  },
  {
    name: "Company D Recruiter",
    email: "companyd@abc12",
    companyName: "Company D",
    location: "Remote"
  }
];

const StudentSchema = new mongoose.Schema(
  {
    userId: { type: String },
    id: { type: String, required: true },
    name: { type: String, required: true },
    major: { type: String, required: true },
    gpa: { type: Number },
    location: { type: String },
    skills: [{ type: String }],
    interests: [{ type: String }],
    projects: [{ type: String }],
    gpaDocumentDataUrl: { type: String },
    projectDocumentDataUrl: { type: String },
    selectedSkills: [{ type: String }],
    profileLinks: {
      linkedin: { type: String },
      github: { type: String },
      portfolio: { type: String },
      behance: { type: String },
      dribbble: { type: String },
      x: { type: String }
    }
  },
  { timestamps: true }
);

const JobSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    company: { type: String, required: true },
    companyUserId: { type: String },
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

const JobRequestSchema = new mongoose.Schema(
  {
    jobId: { type: String, required: true },
    jobTitle: { type: String, required: true },
    companyUserId: { type: String, required: true },
    studentUserId: { type: String, required: true },
    studentName: { type: String, required: true },
    studentEmail: { type: String, required: true },
    companyName: { type: String, required: true },
    message: { type: String, default: "" },
    status: { type: String, default: "pending" }
  },
  { timestamps: true }
);

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["student", "company", "admin"], required: true },
    major: { type: String },
    companyName: { type: String },
    location: { type: String },
    avatarDataUrl: { type: String },
    gpaDocumentDataUrl: { type: String },
    projectDocumentDataUrl: { type: String },
    selectedSkills: [{ type: String }],
    profileLinks: {
      linkedin: { type: String },
      github: { type: String },
      portfolio: { type: String },
      behance: { type: String },
      dribbble: { type: String },
      x: { type: String }
    }
  },
  { timestamps: true }
);

const User = mongoose.model("User", UserSchema);
const JobRequest = mongoose.model("JobRequest", JobRequestSchema);

const normalize = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const uniqueSkills = (skills) =>
  Array.from(new Set((skills || []).map(normalize).filter(Boolean)));

const hasAtLeastOneProfileLink = (profileLinks = {}) =>
  Object.values(profileLinks || {}).some((value) => String(value || "").trim());

const isValidName = (value = "") => /^[A-Za-z\s]+$/.test(String(value).trim());

const isValidEmail = (value = "") =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

const buildProfileLinks = (profileLinks = {}) => ({
  linkedin: profileLinks.linkedin || "",
  github: profileLinks.github || "",
  portfolio: profileLinks.portfolio || "",
  behance: profileLinks.behance || "",
  dribbble: profileLinks.dribbble || "",
  x: profileLinks.x || ""
});

const hydrateStudentProfileLinks = async (student) => {
  if (!student) return student;

  const currentProfileLinks = buildProfileLinks(student.profileLinks || {});
  if (hasAtLeastOneProfileLink(currentProfileLinks) || !student.userId) {
    return { ...student, profileLinks: currentProfileLinks };
  }

  const linkedUser = await User.findById(student.userId).select("profileLinks").lean();
  return {
    ...student,
    profileLinks: buildProfileLinks(linkedUser?.profileLinks || {})
  };
};

const hydrateRequestStudentLinks = async (request) => {
  if (!request) return request;

  const linkedStudent = await User.findById(request.studentUserId)
    .select("profileLinks")
    .lean();

  return {
    ...request,
    studentProfileLinks: buildProfileLinks(linkedStudent?.profileLinks || {})
  };
};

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

const buildPromptKeywords = (prompt = "") =>
  Array.from(
    new Set(
      String(prompt || "")
        .split(/[^a-zA-Z0-9+#.]+/)
        .map(normalize)
        .filter((keyword) => keyword.length > 1)
    )
  );

const buildAssistantRecommendation = (studentUser, company, companyJobs, prompt = "") => {
  const companyName = company.companyName || company.name || "Company";
  const studentSkills = uniqueSkills(studentUser.selectedSkills || []);
  const promptKeywords = buildPromptKeywords(prompt);
  const companySkills = Array.from(
    new Set(companyJobs.flatMap((job) => job.skills || []).filter(Boolean))
  );
  const matchedSkills = companySkills.filter((skill) =>
    studentSkills.includes(normalize(skill))
  );
  const missingSkills = companySkills
    .filter((skill) => !studentSkills.includes(normalize(skill)))
    .slice(0, 4);

  const searchableText = [
    companyName,
    company.location,
    ...companyJobs.flatMap((job) => [
      job.title,
      job.location,
      job.type,
      job.description,
      ...(job.skills || []),
      ...(job.majors || [])
    ])
  ]
    .join(" ")
    .toLowerCase();

  const promptMatches = promptKeywords.filter((keyword) =>
    searchableText.includes(keyword)
  );
  const majorMatches = companyJobs.filter((job) =>
    (job.majors || []).some(
      (major) => normalize(major) === normalize(studentUser.major)
    )
  );
  const locationMatches = companyJobs.filter((job) => {
    const jobLocation = normalize(job.location);
    const studentLocation = normalize(studentUser.location);
    return (
      jobLocation === "remote" ||
      (studentLocation && jobLocation.includes(studentLocation)) ||
      normalize(company.location).includes(studentLocation)
    );
  });

  const score = Math.min(
    99,
    12 +
      companyJobs.length * 14 +
      matchedSkills.length * 12 +
      majorMatches.length * 10 +
      (locationMatches.length ? 8 : 0) +
      promptMatches.length * 6 +
      (hasAtLeastOneProfileLink(company.profileLinks) ? 4 : 0)
  );

  const suggestedJobs = companyJobs
    .map((job) => {
      const jobMatchedSkills = (job.skills || []).filter((skill) =>
        studentSkills.includes(normalize(skill))
      );
      const jobPromptHits = promptKeywords.filter((keyword) =>
        [
          job.title,
          job.location,
          job.type,
          job.description,
          ...(job.skills || []),
          ...(job.majors || [])
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword)
      );

      const jobScore =
        jobMatchedSkills.length * 12 +
        jobPromptHits.length * 5 +
        ((job.majors || []).some(
          (major) => normalize(major) === normalize(studentUser.major)
        )
          ? 10
          : 0) +
        (normalize(job.location) === "remote" ||
        normalize(job.location).includes(normalize(studentUser.location))
          ? 6
          : 0);

      return {
        id: job.id,
        title: job.title,
        type: job.type,
        location: job.location,
        matchedSkills: jobMatchedSkills.slice(0, 3),
        score: jobScore
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const reasons = [];
  if (matchedSkills.length) {
    reasons.push(`Your profile already matches ${matchedSkills.slice(0, 3).join(", ")}.`);
  }
  if (companyJobs.length) {
    reasons.push(
      `${companyName} currently has ${companyJobs.length} registered job${
        companyJobs.length === 1 ? "" : "s"
      }.`
    );
  } else {
    reasons.push(`${companyName} is registered, but has not posted a job yet.`);
  }
  if (majorMatches.length) {
    reasons.push("Some open roles align with your major.");
  }
  if (locationMatches.length) {
    reasons.push("Location preference looks favorable for you.");
  }
  if (promptMatches.length) {
    reasons.push(`Your request matches ${promptMatches.slice(0, 3).join(", ")}.`);
  }
  if (!reasons.length) {
    reasons.push("This company is registered on the platform and ready to discover.");
  }

  return {
    companyUserId: String(company._id),
    companyName,
    location: company.location || "Unknown",
    profileLinks: buildProfileLinks(company.profileLinks || {}),
    activeJobs: companyJobs.length,
    matchedSkills: matchedSkills.slice(0, 4),
    missingSkills,
    suggestedJobs,
    reason: reasons[0],
    reasons,
    score
  };
};

const inferAssistantIntent = (prompt = "") => {
  const text = normalize(prompt);

  return {
    asksRemote:
      text.includes("remote") ||
      text.includes("online") ||
      text.includes("work from home"),
    asksSkills:
      text.includes("skill") ||
      text.includes("stack") ||
      text.includes("technology") ||
      text.includes("tech"),
    asksMajor:
      text.includes("major") ||
      text.includes("department") ||
      text.includes("field"),
    asksLinks:
      text.includes("link") ||
      text.includes("github") ||
      text.includes("linkedin") ||
      text.includes("portfolio") ||
      text.includes("behance") ||
      text.includes("dribbble"),
    asksImprove:
      text.includes("improve") ||
      text.includes("better") ||
      text.includes("increase") ||
      text.includes("missing") ||
      text.includes("learn"),
    asksJobs:
      text.includes("job") ||
      text.includes("opening") ||
      text.includes("role") ||
      text.includes("position") ||
      text.includes("vacancy"),
    asksLocation:
      text.includes("location") ||
      text.includes("city") ||
      text.includes("where"),
    asksBest:
      text.includes("best") ||
      text.includes("top") ||
      text.includes("recommend") ||
      text.includes("match") ||
      text.includes("fit") ||
      text.includes("suit")
  };
};

const buildAssistantAnswer = (studentUser, prompt, recommendations, quickTips) => {
  if (!recommendations.length) {
    return "I could not find any registered companies yet. Ask again after companies register or post jobs.";
  }

  const intent = inferAssistantIntent(prompt);
  const topCompany = recommendations[0];
  const remoteCompanies = recommendations.filter(
    (company) =>
      normalize(company.location) === "remote" ||
      company.suggestedJobs.some((job) => normalize(job.location) === "remote")
  );
  const companiesWithLinks = recommendations.filter((company) =>
    hasAtLeastOneProfileLink(company.profileLinks)
  );
  const companiesWithJobs = recommendations.filter((company) => company.activeJobs > 0);

  const sentences = [];

  if (!String(prompt || "").trim()) {
    sentences.push(
      `Based on your current profile, ${topCompany.companyName} is your strongest company match right now.`
    );
    if (recommendations[1]) {
      sentences.push(
        `You should also look at ${recommendations[1].companyName} as another registered option.`
      );
    }
  } else {
    sentences.push(`I understood your question as: "${String(prompt).trim()}".`);
  }

  if (intent.asksRemote) {
    if (remoteCompanies.length) {
      sentences.push(
        `For remote-friendly options, I recommend ${remoteCompanies
          .slice(0, 3)
          .map((company) => company.companyName)
          .join(", ")}.`
      );
    } else {
      sentences.push("I do not see a strong remote company match right now from registered companies.");
    }
  }

  if (intent.asksLinks) {
    if (companiesWithLinks.length) {
      sentences.push(
        `Companies with visible public links include ${companiesWithLinks
          .slice(0, 3)
          .map((company) => company.companyName)
          .join(", ")}.`
      );
    } else {
      sentences.push("Most registered companies have not added portfolio or social links yet.");
    }
  }

  if (intent.asksJobs) {
    if (companiesWithJobs.length) {
      const bestJobCompany = companiesWithJobs[0];
      const topJob = bestJobCompany.suggestedJobs[0];
      if (topJob) {
        sentences.push(
          `${bestJobCompany.companyName} has a good job for you: ${topJob.title} in ${topJob.location}.`
        );
      } else {
        sentences.push(
          `Companies like ${companiesWithJobs
            .slice(0, 3)
            .map((company) => company.companyName)
            .join(", ")} currently have posted jobs.`
        );
      }
    } else {
      sentences.push("The registered companies are visible, but most have not posted jobs yet.");
    }
  }

  if (intent.asksSkills) {
    if (topCompany.matchedSkills.length) {
      sentences.push(
        `${topCompany.companyName} matches your current skills in ${topCompany.matchedSkills.join(", ")}.`
      );
    } else {
      sentences.push(
        `${topCompany.companyName} is still a useful lead, but your skill overlap is not strong yet.`
      );
    }
  }

  if (intent.asksMajor) {
    sentences.push(
      `Your major is ${studentUser.major || "not set"}, and ${topCompany.companyName} is currently the best aligned company from the registered list.`
    );
  }

  if (intent.asksLocation) {
    sentences.push(
      `${topCompany.companyName} is located in ${topCompany.location || "an unspecified location"}.`
    );
  }

  if (intent.asksImprove) {
    if (quickTips.length) {
      sentences.push(quickTips.join(" "));
    } else {
      sentences.push("Keep your skills, documents, and portfolio links updated to improve your matches.");
    }
  }

  if (
    !intent.asksRemote &&
    !intent.asksLinks &&
    !intent.asksJobs &&
    !intent.asksSkills &&
    !intent.asksMajor &&
    !intent.asksLocation &&
    !intent.asksImprove
  ) {
    sentences.push(
      `My top recommendation is ${topCompany.companyName} because ${topCompany.reason.toLowerCase()}`
    );
    if (topCompany.suggestedJobs[0]) {
      sentences.push(
        `The best job from that company for you is ${topCompany.suggestedJobs[0].title}.`
      );
    }
  }

  return sentences.join(" ");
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

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    res.status(403).json({ error: "Forbidden." });
    return;
  }
  next();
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
      location,
      profileLinks = {},
      gpaDocumentDataUrl,
      projectDocumentDataUrl,
      selectedSkills = []
    } = req.body || {};

    if (!name || !email || !password || !role) {
      res.status(400).json({ error: "Name, email, password, and role are required." });
      return;
    }

    if (!isValidName(name)) {
      res.status(400).json({ error: "Name must contain letters only." });
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({ error: "Email must be a valid email address with @." });
      return;
    }

    if (String(password).trim().length < 8) {
      res.status(400).json({ error: "Password must be at least 8 characters." });
      return;
    }

    if (!["student", "company"].includes(role)) {
      res.status(400).json({ error: "Invalid role." });
      return;
    }

    if (!hasAtLeastOneProfileLink(profileLinks)) {
      res.status(400).json({
        error: "Add at least one profile link like LinkedIn, GitHub, or Portfolio."
      });
      return;
    }

    if (role === "student") {
      if (!major || !gpaDocumentDataUrl || !projectDocumentDataUrl || !selectedSkills.length) {
        res.status(400).json({
          error:
            "Students must fill all fields, upload GPA and project files, choose at least one skill, and add one profile link."
        });
        return;
      }
    }

    if (role === "company") {
      if (!companyName || !location) {
        res.status(400).json({
          error:
            "Companies must fill all fields and add at least one profile link."
        });
        return;
      }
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
      location: location || "",
      profileLinks: buildProfileLinks(profileLinks),
      gpaDocumentDataUrl: role === "student" ? gpaDocumentDataUrl || "" : undefined,
      projectDocumentDataUrl:
        role === "student" ? projectDocumentDataUrl || "" : undefined,
      selectedSkills: role === "student" ? selectedSkills : undefined
    });

    if (role === "student" && major) {
      const existingStudent = await Student.findOne({ name, major }).lean();
      if (!existingStudent) {
        await Student.create({
          userId: String(user._id),
          id: `stu-${Date.now()}`,
          name,
          major,
          gpa: null,
          location: location || "Unknown",
          skills: selectedSkills,
          interests: [],
          projects: projectDocumentDataUrl ? ["Project document uploaded"] : [],
          gpaDocumentDataUrl: gpaDocumentDataUrl || "",
          projectDocumentDataUrl: projectDocumentDataUrl || "",
          selectedSkills,
          profileLinks: buildProfileLinks(profileLinks)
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
    const { email, password, expectedRole } = req.body || {};
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required." });
      return;
    }
    if (expectedRole && !["student", "company", "admin"].includes(expectedRole)) {
      res.status(400).json({ error: "Invalid login role." });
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
    if (expectedRole && user.role !== expectedRole) {
      res.status(403).json({
        error: `This account is not a ${expectedRole} account. Please use the correct login form.`
      });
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
      location: user.location,
      profileLinks: user.profileLinks || {},
      avatarDataUrl: user.avatarDataUrl || "",
      gpaDocumentDataUrl: user.gpaDocumentDataUrl || "",
      projectDocumentDataUrl: user.projectDocumentDataUrl || "",
      selectedSkills: user.selectedSkills || []
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to load profile." });
  }
});

app.put("/api/auth/profile", authenticate, async (req, res) => {
  try {
    const {
      name,
      major,
      companyName,
      location,
      profileLinks = {},
      avatarDataUrl,
      gpaDocumentDataUrl,
      projectDocumentDataUrl,
      selectedSkills = []
    } = req.body || {};

    const update = {
      name,
      major,
      companyName,
      location,
      profileLinks: buildProfileLinks(profileLinks)
    };

    if (typeof avatarDataUrl === "string") {
      update.avatarDataUrl = avatarDataUrl;
    }
    if (typeof gpaDocumentDataUrl === "string") {
      update.gpaDocumentDataUrl = gpaDocumentDataUrl;
    }
    if (typeof projectDocumentDataUrl === "string") {
      update.projectDocumentDataUrl = projectDocumentDataUrl;
    }
    update.selectedSkills = selectedSkills;

    const user = await User.findByIdAndUpdate(req.user.userId, update, {
      new: true
    }).lean();

    if (!user) {
      res.status(404).json({ error: "User not found." });
      return;
    }

    if (user.role === "student") {
      await Student.findOneAndUpdate(
        { userId: String(req.user.userId) },
        {
          $set: {
            userId: String(req.user.userId),
            name: user.name,
            major: user.major || "Undeclared",
            location: user.location || "Unknown",
            skills: user.selectedSkills || [],
            gpaDocumentDataUrl: user.gpaDocumentDataUrl || "",
            projectDocumentDataUrl: user.projectDocumentDataUrl || "",
            selectedSkills: user.selectedSkills || [],
            profileLinks: user.profileLinks || {},
            projects: user.projectDocumentDataUrl
              ? ["Project document uploaded"]
              : []
          },
          $setOnInsert: {
            id: `stu-${Date.now()}`,
            gpa: null,
            interests: []
          }
        },
        { upsert: true, new: true }
      );
    }

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      major: user.major,
      companyName: user.companyName,
      location: user.location,
      profileLinks: buildProfileLinks(user.profileLinks || {}),
      avatarDataUrl: user.avatarDataUrl || "",
      gpaDocumentDataUrl: user.gpaDocumentDataUrl || "",
      projectDocumentDataUrl: user.projectDocumentDataUrl || "",
      selectedSkills: user.selectedSkills || []
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to update profile." });
  }
});

app.get("/api/students", async (req, res) => {
  try {
    const students = await Student.find().sort({ name: 1 }).lean();
    const hydratedStudents = await Promise.all(students.map(hydrateStudentProfileLinks));
    res.json(hydratedStudents);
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

    student = await hydrateStudentProfileLinks(student);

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
      projects = [],
      profileLinks = {}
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
      projects,
      profileLinks: {
        linkedin: profileLinks.linkedin || "",
        github: profileLinks.github || "",
        portfolio: profileLinks.portfolio || "",
        behance: profileLinks.behance || "",
        dribbble: profileLinks.dribbble || "",
        x: profileLinks.x || ""
      }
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

app.post("/api/company/jobs", authenticate, requireRole("company", "admin"), async (req, res) => {
  try {
    const {
      title,
      location,
      type,
      deadline,
      majors = [],
      skills = [],
      description
    } = req.body || {};

    if (!title) {
      res.status(400).json({ error: "Title is required." });
      return;
    }

    const companyUser = await User.findById(req.user.userId).lean();
    if (!companyUser) {
      res.status(404).json({ error: "Company not found." });
      return;
    }

    const newJob = await Job.create({
      id: `job-${Date.now()}`,
      title,
      company: companyUser.companyName || companyUser.name,
      companyUserId: String(companyUser._id),
      location: location || companyUser.location || "Remote",
      type: type || "Internship",
      deadline: deadline || "TBD",
      majors,
      skills,
      description: description || ""
    });

    res.status(201).json(newJob.toObject());
  } catch (error) {
    res.status(500).json({ error: "Unable to create company job." });
  }
});

app.get("/api/company/jobs", authenticate, requireRole("company", "admin"), async (req, res) => {
  try {
    const filter =
      req.user.role === "admin" ? {} : { companyUserId: String(req.user.userId) };
    const jobs = await Job.find(filter).sort({ createdAt: -1 }).lean();
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ error: "Unable to load company jobs." });
  }
});

app.post("/api/job-requests", authenticate, requireRole("student"), async (req, res) => {
  try {
    const { jobId, message = "" } = req.body || {};
    if (!jobId) {
      res.status(400).json({ error: "Job ID is required." });
      return;
    }

    const job = await Job.findOne({ id: jobId }).lean();
    if (!job) {
      res.status(404).json({ error: "Job not found." });
      return;
    }

    let companyUserId = job.companyUserId || "";
    if (!companyUserId) {
      const companyOwner = await User.findOne({
        role: "company",
        $or: [{ companyName: job.company }, { name: job.company }]
      }).lean();
      companyUserId = companyOwner ? String(companyOwner._id) : "";
    }

    if (!companyUserId) {
      res.status(400).json({ error: "This job is not linked to a company account yet." });
      return;
    }

    const studentUser = await User.findById(req.user.userId).lean();
    if (!studentUser) {
      res.status(404).json({ error: "Student not found." });
      return;
    }

    const existingRequest = await JobRequest.findOne({
      jobId,
      studentUserId: String(studentUser._id)
    }).lean();
    if (existingRequest) {
      res.status(409).json({ error: "You already requested this job." });
      return;
    }

    const request = await JobRequest.create({
      jobId,
      jobTitle: job.title,
      companyUserId,
      studentUserId: String(studentUser._id),
      studentName: studentUser.name,
      studentEmail: studentUser.email,
      companyName: job.company,
      message,
      status: "pending"
    });

    res.status(201).json(request.toObject());
  } catch (error) {
    console.error("Unable to create request:", error);
    res.status(500).json({ error: "Unable to create request." });
  }
});

app.get("/api/company/requests", authenticate, requireRole("company", "admin"), async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { companyUserId: String(req.user.userId) };
    const requests = await JobRequest.find(filter).sort({ createdAt: -1 }).lean();
    const hydratedRequests = await Promise.all(requests.map(hydrateRequestStudentLinks));
    res.json(hydratedRequests);
  } catch (error) {
    res.status(500).json({ error: "Unable to load requests." });
  }
});

app.get("/api/student/requests", authenticate, requireRole("student"), async (req, res) => {
  try {
    const requests = await JobRequest.find({
      studentUserId: String(req.user.userId)
    })
      .sort({ createdAt: -1 })
      .lean();
    const hydratedRequests = await Promise.all(requests.map(hydrateRequestStudentLinks));
    res.json(hydratedRequests);
  } catch (error) {
    res.status(500).json({ error: "Unable to load student requests." });
  }
});

app.post("/api/student/assistant", authenticate, requireRole("student"), async (req, res) => {
  try {
    const { prompt = "" } = req.body || {};
    const studentUser = await User.findById(req.user.userId).lean();
    if (!studentUser) {
      res.status(404).json({ error: "Student not found." });
      return;
    }

    const [companies, jobs] = await Promise.all([
      User.find({ role: "company" }).sort({ createdAt: -1 }).lean(),
      Job.find().lean()
    ]);

    const recommendations = companies
      .map((company) => {
        const companyJobs = jobs.filter(
          (job) =>
            String(job.companyUserId || "") === String(company._id) ||
            normalize(job.company) === normalize(company.companyName || company.name)
        );

        return buildAssistantRecommendation(studentUser, company, companyJobs, prompt);
      })
      .sort(
        (a, b) =>
          b.score - a.score ||
          b.activeJobs - a.activeJobs ||
          a.companyName.localeCompare(b.companyName)
      )
      .slice(0, 6);

    const quickTips = Array.from(
      new Set(recommendations.flatMap((company) => company.missingSkills))
    )
      .slice(0, 3)
      .map((skill) => `Add ${skill} to improve more company matches.`);

    res.json({
      prompt,
      registeredCompanies: companies.length,
      summary: recommendations.length
        ? `I found ${companies.length} registered companies. Top options for you are ${recommendations
            .slice(0, 3)
            .map((company) => company.companyName)
            .join(", ")}.`
        : "No registered companies are available yet.",
      quickTips: quickTips.length
        ? quickTips
        : ["Keep your skills and portfolio links updated to improve recommendations."],
      answer: buildAssistantAnswer(
        studentUser,
        prompt,
        recommendations,
        quickTips.length
          ? quickTips
          : ["Keep your skills, documents, and links updated to improve recommendations."]
      ),
      followUps: [
        "Which company matches my skills best?",
        "Show me companies with posted jobs.",
        "How can I improve my chances?"
      ],
      recommendations
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to load AI assistant." });
  }
});

app.patch(
  "/api/company/requests/:requestId",
  authenticate,
  requireRole("company", "admin"),
  async (req, res) => {
    try {
      const { requestId } = req.params;
      const { status } = req.body || {};

      if (!["accepted", "rejected"].includes(status)) {
        res.status(400).json({ error: "Status must be accepted or rejected." });
        return;
      }

      const filter =
        req.user.role === "admin"
          ? { _id: requestId }
          : { _id: requestId, companyUserId: String(req.user.userId) };

      const request = await JobRequest.findOne(filter);
      if (!request) {
        res.status(404).json({ error: "Request not found." });
        return;
      }

      request.status = status;
      await request.save();

      res.json(request.toObject());
    } catch (error) {
      res.status(500).json({ error: "Unable to update request." });
    }
  }
);

app.get("/api/admin/overview", authenticate, requireRole("admin"), async (req, res) => {
  try {
    const [users, students, companyJobs, requests] = await Promise.all([
      User.find().sort({ createdAt: -1 }).lean(),
      Student.find().sort({ createdAt: -1 }).lean(),
      Job.find().sort({ createdAt: -1 }).lean(),
      JobRequest.find().sort({ createdAt: -1 }).lean()
    ]);

    const hydratedStudents = await Promise.all(students.map(hydrateStudentProfileLinks));
    const hydratedRequests = await Promise.all(requests.map(hydrateRequestStudentLinks));

    res.json({ users, students: hydratedStudents, companyJobs, requests: hydratedRequests });
  } catch (error) {
    res.status(500).json({ error: "Unable to load admin overview." });
  }
});

app.delete("/api/admin/students/:studentId", authenticate, requireRole("admin"), async (req, res) => {
  try {
    const { studentId } = req.params;
    const studentFilter = mongoose.Types.ObjectId.isValid(String(studentId || ""))
      ? { $or: [{ _id: studentId }, { id: studentId }] }
      : { id: studentId };

    const student = await Student.findOne(studentFilter).lean();
    if (!student) {
      res.status(404).json({ error: "Student not found." });
      return;
    }

    const linkedUserId = String(student.userId || "");
    const cleanupTasks = [Student.deleteOne({ _id: student._id })];

    if (linkedUserId) {
      cleanupTasks.push(User.deleteOne({ _id: linkedUserId, role: "student" }));
      cleanupTasks.push(JobRequest.deleteMany({ studentUserId: linkedUserId }));
    }

    await Promise.all(cleanupTasks);

    res.json({
      success: true,
      deletedStudentId: String(student._id),
      deletedUserId: linkedUserId
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to delete student." });
  }
});

app.delete("/api/admin/companies/:companyId", authenticate, requireRole("admin"), async (req, res) => {
  try {
    const { companyId } = req.params;
    const company = await User.findOne({ _id: companyId, role: "company" }).lean();

    if (!company) {
      res.status(404).json({ error: "Company not found." });
      return;
    }

    const companyUserId = String(company._id);
    const companyNames = Array.from(
      new Set(
        [company.companyName, company.name]
          .map((value) => String(value || "").trim())
          .filter(Boolean)
      )
    );
    const jobFilter = companyNames.length
      ? {
          $or: [{ companyUserId }, { company: { $in: companyNames } }]
        }
      : { companyUserId };

    const companyJobs = await Job.find(jobFilter).select("id").lean();
    const jobIds = companyJobs.map((job) => job.id).filter(Boolean);
    const requestFilters = [{ companyUserId }];

    if (companyNames.length) {
      requestFilters.push({ companyName: { $in: companyNames } });
    }
    if (jobIds.length) {
      requestFilters.push({ jobId: { $in: jobIds } });
    }

    await Promise.all([
      User.deleteOne({ _id: companyUserId, role: "company" }),
      Job.deleteMany(jobFilter),
      JobRequest.deleteMany({ $or: requestFilters })
    ]);

    res.json({
      success: true,
      deletedCompanyId: companyUserId,
      deletedJobs: companyJobs.length
    });
  } catch (error) {
    res.status(500).json({ error: "Unable to delete company." });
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
  const adminUser = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() }).lean();

  // Remove previously seeded demo records while keeping real registered users intact.
  await Promise.all([
    Student.deleteMany({ id: { $in: studentSeed.map((student) => student.id) } }),
    User.deleteMany({
      role: "company",
      email: { $in: demoCompanySeeds.map((company) => company.email) }
    }),
    Job.deleteMany({ id: { $in: jobSeed.map((job) => job.id) } }),
    JobRequest.deleteMany({
      companyName: { $in: demoCompanySeeds.map((company) => company.companyName) }
    })
  ]);

  if (!adminUser) {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL.toLowerCase(),
      passwordHash,
      role: "admin",
      location: "System"
    });
  }
};

let databaseReadyPromise = null;

const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!databaseReadyPromise) {
    databaseReadyPromise = (async () => {
      if (mongoose.connection.readyState === 0) {
        await mongoose.connect(MONGO_URI);
      }
      await seedDatabase();
    })().catch((error) => {
      databaseReadyPromise = null;
      throw error;
    });
  }

  await databaseReadyPromise;
};

const startServer = async () => {
  try {
    await connectDatabase();
    app.listen(PORT, () => {
      console.log(`Career Navigator API running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  connectDatabase,
  startServer
};
