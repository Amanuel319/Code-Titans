import { useEffect, useMemo, useState } from "react";

const parseJsonResponse = async (response) => {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error("Invalid server response.");
  }
};

const fetchJson = async (url) => {
  const response = await fetch(url);
  const data = await parseJsonResponse(response);
  if (!response.ok) {
    throw new Error(data?.error || "Request failed");
  }
  return data;
};

function App() {
  const [apiBase, setApiBase] = useState("/api");
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [matchData, setMatchData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [user, setUser] = useState(null);
  const [studentLogin, setStudentLogin] = useState({ email: "", password: "" });
  const [companyLogin, setCompanyLogin] = useState({ email: "", password: "" });
  const [studentRegister, setStudentRegister] = useState({
    name: "",
    email: "",
    password: "",
    major: ""
  });
  const [companyRegister, setCompanyRegister] = useState({
    name: "",
    email: "",
    password: "",
    companyName: "",
    location: ""
  });

  useEffect(() => {
    let isMounted = true;
    let attempt = 0;
    const maxAttempts = 12;

    const detectApi = async () => {
      if (import.meta.env.VITE_API_BASE) {
        if (isMounted) {
          setApiBase(import.meta.env.VITE_API_BASE);
        }
        return;
      }

      const candidates = [
        "/api",
        "http://localhost:5174/api",
        "http://localhost:5176/api",
        "http://localhost:5177/api"
      ];

      for (const candidate of candidates) {
        try {
          const response = await fetch(`${candidate}/health`);
          const data = await parseJsonResponse(response);
          if (response.ok && data?.status === "ok") {
            if (isMounted) {
              setApiBase(candidate);
              setError("");
            }
            return;
          }
        } catch (err) {
          // keep trying
        }
      }

      attempt += 1;
      if (attempt >= maxAttempts) {
        if (isMounted) {
          setError("Unable to reach the API. Check backend server.");
        }
        return;
      }

      setTimeout(detectApi, 1000);
    };

    detectApi();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!apiBase) return;
    const loadStudents = async () => {
      try {
        const data = await fetchJson(`${apiBase}/students`);
        setStudents(data);
        setSelectedStudentId(data[0]?.id || "");
      } catch (err) {
        setError("Unable to load students. Is the API running?");
      } finally {
        setLoading(false);
      }
    };

    loadStudents();
  }, [apiBase]);

  useEffect(() => {
    const bootstrapProfile = async () => {
      const token = localStorage.getItem("careerNavigatorToken");
      if (!token || !apiBase) return;
      try {
        const response = await fetch(`${apiBase}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) {
          localStorage.removeItem("careerNavigatorToken");
          return;
        }
        const profile = await response.json();
        setUser(profile);
      } catch (err) {
        localStorage.removeItem("careerNavigatorToken");
      }
    };

    bootstrapProfile();
  }, [apiBase]);

  const handleAuth = async (endpoint, payload, successLabel) => {
    try {
      setAuthMessage("");
      setAuthError("");
      if (!apiBase) {
        throw new Error("API not ready yet.");
      }
      const response = await fetch(`${apiBase}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data?.error || "Request failed.");
      }
      if (!data) {
        throw new Error("Empty server response.");
      }
      setAuthMessage(`${successLabel} successful for ${data.user.name}`);
      setUser(data.user);
      localStorage.setItem("careerNavigatorToken", data.token);
    } catch (err) {
      setAuthError(err.message || "Unable to authenticate.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("careerNavigatorToken");
    setUser(null);
    setAuthMessage("Logged out.");
  };

  useEffect(() => {
    if (!selectedStudentId || !apiBase) return;
    const loadMatches = async () => {
      try {
        setLoading(true);
        const data = await fetchJson(
          `${apiBase}/matches?studentId=${selectedStudentId}`
        );
        setMatchData(data);
        setError("");
      } catch (err) {
        setError("Unable to load matches.");
      } finally {
        setLoading(false);
      }
    };

    loadMatches();
  }, [selectedStudentId]);

  const stats = useMemo(() => {
    if (!matchData?.matches?.length) {
      return { averageScore: 0, totalJobs: 0 };
    }
    const totalJobs = matchData.matches.length;
    const averageScore = Math.round(
      matchData.matches.reduce((sum, item) => sum + item.score, 0) / totalJobs
    );
    return { averageScore, totalJobs };
  }, [matchData]);

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-10">
        {user && (
          <header className="rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-brand-100 p-8 shadow-lg">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-4">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-brand-600">
                  AI Career Navigator
                </p>
                <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">
                  Campus-first job matching that saves student time.
                </h1>
                <p className="max-w-2xl text-base text-slate-600">
                  This MVP uses a simple AI scoring model to recommend the best
                  internships, highlight missing skills, and explain why a match is
                  strong.
                </p>
              </div>
              <div className="flex gap-3" />
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Active jobs
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {stats.totalJobs}
                </p>
        </div>
              <div className="rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Avg match score
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {stats.averageScore}%
          </p>
        </div>
              <div className="rounded-2xl border border-white/70 bg-white/80 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Demo dataset
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">Seeded</p>
              </div>
            </div>
          </header>
        )}

        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Login</h2>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              Student + Company
            </span>
          </div>
          {(authMessage || authError) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              {authMessage && (
                <p className="text-sm font-semibold text-emerald-600">
                  {authMessage}
                </p>
              )}
              {authError && (
                <p className="text-sm font-semibold text-rose-600">{authError}</p>
              )}
            </div>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">Student Login</h3>
              <p className="mt-1 text-sm text-slate-500">
                Access your personalized job matches.
              </p>
              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleAuth("login", studentLogin, "Student login");
                }}
              >
                <p className="text-xs font-semibold text-slate-400">
                  {apiBase ? `API: ${apiBase}` : "Connecting to API..."}
                </p>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Email
                  <input
                    type="email"
                    placeholder="student@example.com"
                    value={studentLogin.email}
                    onChange={(event) =>
                      setStudentLogin((prev) => ({
                        ...prev,
                        email: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Password
                  <input
                    type="password"
                    placeholder="Enter your password"
                    value={studentLogin.password}
                    onChange={(event) =>
                      setStudentLogin((prev) => ({
                        ...prev,
                        password: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
        <button
                  type="submit"
                  className="w-full rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
                  Sign in as student
        </button>
              </form>
        </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">Company Login</h3>
              <p className="mt-1 text-sm text-slate-500">
                Review shortlisted candidates and internships.
              </p>
              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleAuth("login", companyLogin, "Company login");
                }}
              >
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Work email
                  <input
                    type="email"
                    placeholder="hr@company.com"
                    value={companyLogin.email}
                    onChange={(event) =>
                      setCompanyLogin((prev) => ({
                        ...prev,
                        email: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Password
                  <input
                    type="password"
                    placeholder="Enter your password"
                    value={companyLogin.password}
                    onChange={(event) =>
                      setCompanyLogin((prev) => ({
                        ...prev,
                        password: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  className="w-full rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  Sign in as company
                </button>
              </form>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Register</h2>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              Choose your role
            </span>
          </div>
          {(authMessage || authError) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              {authMessage && (
                <p className="text-sm font-semibold text-emerald-600">
                  {authMessage}
                </p>
              )}
              {authError && (
                <p className="text-sm font-semibold text-rose-600">{authError}</p>
              )}
            </div>
          )}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-brand-100 bg-brand-50 p-6 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">
                Student Registration
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Build your profile to get AI-ranked roles.
              </p>
              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleAuth(
                    "register",
                    { ...studentRegister, role: "student" },
                    "Student registration"
                  );
                }}
              >
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Full name
                  <input
                    type="text"
                    placeholder="Your full name"
                    value={studentRegister.name}
                    onChange={(event) =>
                      setStudentRegister((prev) => ({
                        ...prev,
                        name: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Email
                  <input
                    type="email"
                    placeholder="student@example.com"
                    value={studentRegister.email}
                    onChange={(event) =>
                      setStudentRegister((prev) => ({
                        ...prev,
                        email: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Password
                  <input
                    type="password"
                    placeholder="Create a password"
                    value={studentRegister.password}
                    onChange={(event) =>
                      setStudentRegister((prev) => ({
                        ...prev,
                        password: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Major
                  <input
                    type="text"
                    placeholder="e.g. Computer Science"
                    value={studentRegister.major}
                    onChange={(event) =>
                      setStudentRegister((prev) => ({
                        ...prev,
                        major: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  className="w-full rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
                >
                  Create student account
                </button>
              </form>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-base font-semibold text-slate-900">
                Company Registration
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Start hiring from verified campus talent.
              </p>
              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleAuth(
                    "register",
                    { ...companyRegister, role: "company" },
                    "Company registration"
                  );
                }}
              >
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Contact name
                  <input
                    type="text"
                    placeholder="Recruiter name"
                    value={companyRegister.name}
                    onChange={(event) =>
                      setCompanyRegister((prev) => ({
                        ...prev,
                        name: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Company name
                  <input
                    type="text"
                    placeholder="Company name"
                    value={companyRegister.companyName}
                    onChange={(event) =>
                      setCompanyRegister((prev) => ({
                        ...prev,
                        companyName: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Work email
                  <input
                    type="email"
                    placeholder="hr@company.com"
                    value={companyRegister.email}
                    onChange={(event) =>
                      setCompanyRegister((prev) => ({
                        ...prev,
                        email: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Password
                  <input
                    type="password"
                    placeholder="Create a password"
                    value={companyRegister.password}
                    onChange={(event) =>
                      setCompanyRegister((prev) => ({
                        ...prev,
                        password: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Location
                  <input
                    type="text"
                    placeholder="City, Country"
                    value={companyRegister.location}
                    onChange={(event) =>
                      setCompanyRegister((prev) => ({
                        ...prev,
                        location: event.target.value
                      }))
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  className="w-full rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  Create company account
                </button>
              </form>
            </div>
          </div>
        </section>

        {!user && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center text-sm font-semibold text-slate-500">
            Login or register to access the dashboard.
          </div>
        )}

        {user && (
          <>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Dashboard</h2>
              <p className="text-sm text-slate-500">
                Access protected features after login.
              </p>
            </div>
            {user ? (
              <button
                onClick={handleLogout}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800"
              >
                Logout
              </button>
            ) : (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                Login required
              </span>
            )}
          </div>

          {user ? (
            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Role
                </p>
                <p className="mt-2 text-base font-semibold text-slate-900">
                  {user.role === "company" ? "Company" : "Student"}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Next step
                </p>
                <p className="mt-2 text-base font-semibold text-slate-900">
                  {user.role === "company"
                    ? "Post your first internship"
                    : "Complete your profile skills"}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Status
                </p>
                <p className="mt-2 text-base font-semibold text-slate-900">
                  Authenticated
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500">
              Log in to unlock dashboards, profile insights, and saved matches.
            </p>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Profile</h2>
          {user ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Name
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {user.name}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Email
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {user.email}
                </p>
              </div>
              {user.role === "student" && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Major
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {user.major || "Not set"}
                  </p>
                </div>
              )}
              {user.role === "company" && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Company
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {user.companyName || "Not set"}
                  </p>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Location
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {user.location || "Not set"}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              Sign in to view your profile details.
            </p>
          )}
        </section>

        <main className="grid gap-6 lg:grid-cols-[320px,1fr]">
          <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Student Profile</h2>
            <label className="mt-4 flex flex-col gap-2 text-sm font-semibold text-slate-600">
              Select student
              <select
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                value={selectedStudentId}
                onChange={(event) => setSelectedStudentId(event.target.value)}
              >
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name}
                  </option>
                ))}
              </select>
            </label>

            {matchData?.student && (
              <div className="mt-6 space-y-5">
                <div>
                  <p className="text-lg font-semibold text-slate-900">
                    {matchData.student.name}
                  </p>
                  <p className="text-sm text-slate-500">
                    {matchData.student.major} · GPA {matchData.student.gpa}
                  </p>
                  <p className="text-sm text-slate-500">
                    {matchData.student.location}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-700">Skills</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {matchData.student.skills.map((skill) => (
                      <span
                        className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600"
                        key={skill}
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-700">Projects</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-slate-600">
                    {matchData.student.projects.map((project) => (
                      <li key={project}>{project}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {authMessage && (
              <p className="mt-6 text-sm font-semibold text-emerald-600">
                {authMessage}
              </p>
            )}
            {authError && (
              <p className="mt-6 text-sm font-semibold text-rose-600">
                {authError}
              </p>
            )}
            {loading && (
              <p className="mt-6 text-sm font-medium text-slate-400">
                Loading student data...
              </p>
            )}
            {error && (
              <p className="mt-6 text-sm font-semibold text-rose-600">{error}</p>
            )}
          </aside>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Top Matches</h2>
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                AI ranked
              </span>
            </div>
            {loading && (
              <p className="mt-4 text-sm font-medium text-slate-400">
                Loading matches...
              </p>
            )}
            {!loading && matchData?.matches?.length === 0 && (
              <p className="mt-4 text-sm text-slate-500">No matches found.</p>
            )}
            <div className="mt-4 grid gap-4">
              {matchData?.matches?.map((match) => (
                <article
                  key={match.job.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5 transition hover:border-brand-200 hover:bg-white"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {match.job.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {match.job.company} · {match.job.location} · {match.job.type}
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                      {match.score}% match
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">
                    {match.job.description}
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Matched
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {match.matchedSkills.map((skill) => (
                          <span
                            className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700"
                            key={skill}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Missing
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {match.missingSkills.map((skill) => (
                          <span
                            className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700"
                            key={skill}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
                    <span>Deadline: {match.job.deadline}</span>
                    <button className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700">
                      Request intro
                    </button>
                  </div>
                </article>
              ))}
        </div>
      </section>
        </main>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            How the AI matching works
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "Collect profiles",
                detail: "Student skills, projects, GPA, and location."
              },
              {
                title: "Score the fit",
                detail: "Skill overlap + major match + location weighting."
              },
              {
                title: "Explain results",
                detail: "Show matched skills and the next skills to learn."
              },
              {
                title: "Track outcomes",
                detail: "Applications, reminders, and success analytics."
              }
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
              >
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
