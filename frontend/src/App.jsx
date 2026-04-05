import { useEffect, useMemo, useState } from "react";
import Sidebar from "./components/Sidebar";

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

const hasAtLeastOneProfileLink = (profileLinks = {}) =>
  Object.values(profileLinks || {}).some((value) => String(value || "").trim());

const isValidName = (value = "") => /^[A-Za-z\s]+$/.test(String(value).trim());

const isValidEmail = (value = "") =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

const isPdfDocument = (value = "") =>
  String(value || "").toLowerCase().startsWith("data:application/pdf");

const createObjectUrlFromDataUrl = (dataUrl = "") => {
  const parts = String(dataUrl || "").split(",");
  if (parts.length < 2) return "";

  const mimeMatch = parts[0].match(/data:(.*?);base64/);
  const mimeType = mimeMatch?.[1] || "application/octet-stream";
  const binary = window.atob(parts[1]);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return window.URL.createObjectURL(new Blob([bytes], { type: mimeType }));
};

const EyeIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-5 w-5"
  >
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    className="h-5 w-5"
  >
    <path d="M3 3l18 18" />
    <path d="M10.58 10.58A2 2 0 0013.4 13.4" />
    <path d="M9.88 5.09A9.77 9.77 0 0112 5c6.5 0 10 7 10 7a13.2 13.2 0 01-4.04 4.88" />
    <path d="M6.61 6.61A13.2 13.2 0 002 12s3.5 7 10 7c1.53 0 2.98-.39 4.25-1.07" />
  </svg>
);

function App() {
  const skillOptions = [
    "JavaScript",
    "React",
    "Node.js",
    "Python",
    "Java",
    "SQL",
    "UI Design",
    "Machine Learning",
    "Docker",
    "Git"
  ];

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
  const [adminLogin, setAdminLogin] = useState({ email: "", password: "" });
  const [studentRegister, setStudentRegister] = useState({
    name: "",
    email: "",
    password: "",
    major: "",
    gpaDocumentDataUrl: "",
    projectDocumentDataUrl: "",
    selectedSkills: [],
    profileLinks: {
      linkedin: "",
      github: "",
      portfolio: "",
      behance: "",
      dribbble: "",
      x: ""
    }
  });
  const [companyRegister, setCompanyRegister] = useState({
    name: "",
    email: "",
    password: "",
    companyName: "",
    location: "",
    profileLinks: {
      linkedin: "",
      github: "",
      portfolio: "",
      behance: "",
      dribbble: "",
      x: ""
    }
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState(null);
  const [companyJobs, setCompanyJobs] = useState([]);
  const [jobRequests, setJobRequests] = useState([]);
  const [studentRequests, setStudentRequests] = useState([]);
  const [adminOverview, setAdminOverview] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [jobPostDraft, setJobPostDraft] = useState({
    title: "",
    location: "",
    type: "Internship",
    deadline: "",
    majors: "",
    skills: "",
    description: ""
  });
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [assistantResult, setAssistantResult] = useState(null);
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [assistantError, setAssistantError] = useState("");
  const [assistantPanelOpen, setAssistantPanelOpen] = useState(false);
  const [assistantConversation, setAssistantConversation] = useState([]);
  const [passwordVisibility, setPasswordVisibility] = useState({
    studentLogin: false,
    companyLogin: false,
    adminLogin: false,
    studentRegister: false,
    companyRegister: false
  });
  const [documentViewer, setDocumentViewer] = useState({
    open: false,
    src: "",
    viewSrc: "",
    title: "",
    type: "pdf"
  });
  const [isDarkMode, setIsDarkMode] = useState(
    () => localStorage.getItem("careerNavigatorTheme") === "dark"
  );

  const sidebarLinks = [
    { id: "dashboard-panel", label: "Dashboard" },
    { id: "student-profile-panel", label: "Profile" },
    ...(user?.role === "student"
      ? [{ id: "student-requests-panel", label: "My Requests" }]
      : []),
    ...(user?.role === "company"
      ? [{ id: "company-tools-panel", label: "Company Tools" }]
      : []),
    ...(user?.role === "admin"
      ? [{ id: "admin-overview-panel", label: "Admin Overview" }]
      : []),
    { id: "matches-panel", label: "Top Matches" },
    { id: "ai-matching-panel", label: "AI Flow" }
  ];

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
    document.documentElement.classList.toggle("dark", isDarkMode);
    localStorage.setItem("careerNavigatorTheme", isDarkMode ? "dark" : "light");
  }, [isDarkMode]);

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

  useEffect(() => {
    const loadRoleData = async () => {
      if (!user || !apiBase) return;

      const token = localStorage.getItem("careerNavigatorToken");
      if (!token) return;

      if (user.role === "company" || user.role === "admin") {
        const jobsResponse = await fetch(`${apiBase}/company/jobs`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (jobsResponse.ok) {
          setCompanyJobs((await jobsResponse.json()) || []);
        }

        const requestsResponse = await fetch(`${apiBase}/company/requests`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (requestsResponse.ok) {
          setJobRequests((await requestsResponse.json()) || []);
        }
      } else {
        setCompanyJobs([]);
        setJobRequests([]);
      }

      if (user.role === "student") {
        const studentRequestsResponse = await fetch(`${apiBase}/student/requests`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (studentRequestsResponse.ok) {
          setStudentRequests((await studentRequestsResponse.json()) || []);
        }
      } else {
        setStudentRequests([]);
      }

      if (user.role === "admin") {
        const overviewResponse = await fetch(`${apiBase}/admin/overview`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (overviewResponse.ok) {
          setAdminOverview((await overviewResponse.json()) || null);
        }
      } else {
        setAdminOverview(null);
      }
    };

    loadRoleData();
  }, [user, apiBase]);

  useEffect(() => {
    if (!user || user.role !== "student" || !apiBase) return;

    const token = localStorage.getItem("careerNavigatorToken");
    if (!token) return;

    const syncStudentRequests = async () => {
      const response = await fetch(`${apiBase}/student/requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        setStudentRequests((await response.json()) || []);
      }
    };

    syncStudentRequests();
    const intervalId = window.setInterval(syncStudentRequests, 8000);
    return () => window.clearInterval(intervalId);
  }, [user, apiBase]);

  const handleAuth = async (endpoint, payload, successLabel, expectedRole = null) => {
    try {
      setAuthMessage("");
      setAuthError("");
      if (!apiBase) {
        throw new Error("API not ready yet.");
      }
      const response = await fetch(`${apiBase}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          endpoint === "login" && expectedRole
            ? { ...payload, expectedRole }
            : payload
        )
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data?.error || "Request failed.");
      }
      if (!data) {
        throw new Error("Empty server response.");
      }
      if (endpoint === "login" && expectedRole && data.user.role !== expectedRole) {
        throw new Error(
          `This account is not a ${expectedRole} account. Please use the correct login form.`
        );
      }
      setAuthMessage(`${successLabel} successful for ${data.user.name}`);
      setUser(data.user);
      localStorage.setItem("careerNavigatorToken", data.token);
    } catch (err) {
      setAuthError(err.message || "Unable to authenticate.");
    }
  };

  const validateRegistration = (payload) => {
    if (!isValidName(payload.name)) {
      return "Name must contain letters only.";
    }

    if (!isValidEmail(payload.email)) {
      return "Email must be a valid email address with @.";
    }

    if (String(payload.password || "").trim().length < 8) {
      return "Password must be at least 8 characters.";
    }

    if (payload.role === "student") {
      if (
        !payload.name?.trim() ||
        !payload.email?.trim() ||
        !payload.password?.trim() ||
        !payload.major?.trim() ||
        !payload.gpaDocumentDataUrl ||
        !payload.projectDocumentDataUrl ||
        !payload.selectedSkills?.length
      ) {
        return "Students must fill all fields, upload GPA and project files, and select at least one skill.";
      }
    }

    if (payload.role === "company") {
      if (
        !payload.name?.trim() ||
        !payload.companyName?.trim() ||
        !payload.email?.trim() ||
        !payload.password?.trim() ||
        !payload.location?.trim()
      ) {
        return "Companies must fill all fields before registering.";
      }
    }

    if (!hasAtLeastOneProfileLink(payload.profileLinks)) {
      return "Add at least one profile link like LinkedIn, GitHub, or Portfolio.";
    }

    return "";
  };

  const handleLogout = () => {
    localStorage.removeItem("careerNavigatorToken");
    setUser(null);
    setAuthMessage("Logged out.");
    setCompanyJobs([]);
    setJobRequests([]);
    setStudentRequests([]);
    setAdminOverview(null);
    setAssistantPrompt("");
    setAssistantResult(null);
    setAssistantError("");
    setAssistantPanelOpen(false);
    setAssistantConversation([]);
    setDocumentViewer({ open: false, src: "", viewSrc: "", title: "", type: "pdf" });
  };

  const toggleSkillSelection = (currentSkills, skill) =>
    currentSkills.includes(skill)
      ? currentSkills.filter((item) => item !== skill)
      : [...currentSkills, skill];
  useEffect(() => {
    if (!user) return;
    setProfileDraft({
      name: user.name || "",
      major: user.major || "",
      companyName: user.companyName || "",
      location: user.location || "",
      gpaDocumentDataUrl: user.gpaDocumentDataUrl || "",
      projectDocumentDataUrl: user.projectDocumentDataUrl || "",
      selectedSkills: user.selectedSkills || [],
      profileLinks: {
        linkedin: user.profileLinks?.linkedin || "",
        github: user.profileLinks?.github || "",
        portfolio: user.profileLinks?.portfolio || "",
        behance: user.profileLinks?.behance || "",
        dribbble: user.profileLinks?.dribbble || "",
        x: user.profileLinks?.x || ""
      },
      avatarDataUrl: user.avatarDataUrl || ""
    });
  }, [user]);

  const readFileAsDataUrl = (file, onLoad) => {
    const reader = new FileReader();
    reader.onload = () => onLoad(reader.result);
    reader.readAsDataURL(file);
  };

  const openDocumentViewer = (src, title) => {
    if (!src) return;

    const pdfType = isPdfDocument(src);
    const viewSrc = pdfType ? createObjectUrlFromDataUrl(src) : src;

    setDocumentViewer({
      open: true,
      src,
      viewSrc,
      title,
      type: pdfType ? "pdf" : "image"
    });
  };

  const closeDocumentViewer = () => {
    setDocumentViewer((prev) => {
      if (prev.type === "pdf" && prev.viewSrc) {
        window.URL.revokeObjectURL(prev.viewSrc);
      }

      return { open: false, src: "", viewSrc: "", title: "", type: "pdf" };
    });
  };

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAuthError("Please upload an image file.");
      return;
    }
    readFileAsDataUrl(file, (result) => {
      setProfileDraft((prev) => ({
        ...prev,
        avatarDataUrl: result
      }));
    });
  };

  const handleStudentDocUpload = (event, field) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.includes("pdf")) {
      setAuthError("Please upload an image or PDF file.");
      return;
    }
    readFileAsDataUrl(file, (result) => {
      setStudentRegister((prev) => ({
        ...prev,
        [field]: result
      }));
    });
  };

  const handleProfileDocUpload = (event, field) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") && !file.type.includes("pdf")) {
      setAuthError("Please upload an image or PDF file.");
      return;
    }
    readFileAsDataUrl(file, (result) => {
      setProfileDraft((prev) => ({
        ...prev,
        [field]: result
      }));
    });
  };

  const saveProfile = async () => {
    if (!apiBase || !profileDraft) return;
    try {
      setAuthMessage("");
      setAuthError("");
      const token = localStorage.getItem("careerNavigatorToken");
      if (!token) {
        throw new Error("Login required.");
      }
      const response = await fetch(`${apiBase}/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(profileDraft)
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data?.error || "Unable to save profile.");
      }
      setUser(data);
      setProfileDraft({
        name: data.name || "",
        major: data.major || "",
        companyName: data.companyName || "",
        location: data.location || "",
        gpaDocumentDataUrl: data.gpaDocumentDataUrl || "",
        projectDocumentDataUrl: data.projectDocumentDataUrl || "",
        selectedSkills: data.selectedSkills || [],
        profileLinks: {
          linkedin: data.profileLinks?.linkedin || "",
          github: data.profileLinks?.github || "",
          portfolio: data.profileLinks?.portfolio || "",
          behance: data.profileLinks?.behance || "",
          dribbble: data.profileLinks?.dribbble || "",
          x: data.profileLinks?.x || ""
        },
        avatarDataUrl: data.avatarDataUrl || ""
      });
      const refreshedStudents = await fetchJson(`${apiBase}/students`);
      setStudents(refreshedStudents);
      const updatedStudent = refreshedStudents.find(
        (student) => student.name === data.name
      );
      if (updatedStudent) {
        setSelectedStudentId(updatedStudent.id);
      }
      setIsEditingProfile(false);
      setAuthMessage("Profile updated.");
    } catch (err) {
      setAuthError(err.message || "Unable to update profile.");
    }
  };

  const postCompanyJob = async () => {
    try {
      setAuthMessage("");
      setAuthError("");
      const token = localStorage.getItem("careerNavigatorToken");
      const response = await fetch(`${apiBase}/company/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...jobPostDraft,
          majors: jobPostDraft.majors
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
          skills: jobPostDraft.skills
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        })
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data?.error || "Unable to post job.");
      }
      setCompanyJobs((prev) => [data, ...prev]);
      setJobPostDraft({
        title: "",
        location: "",
        type: "Internship",
        deadline: "",
        majors: "",
        skills: "",
        description: ""
      });
      setAuthMessage("Job posted successfully.");
    } catch (err) {
      setAuthError(err.message || "Unable to post job.");
    }
  };

  const requestJobIntro = async (jobId) => {
    try {
      setAuthMessage("");
      setAuthError("");
      const token = localStorage.getItem("careerNavigatorToken");
      const response = await fetch(`${apiBase}/job-requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ jobId })
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data?.error || "Unable to send request.");
      }
      setStudentRequests((prev) => [data, ...prev]);
      setAuthMessage("Request sent to company.");
    } catch (err) {
      setAuthError(err.message || "Unable to send request.");
    }
  };

  const loadStudentAssistant = async (
    promptOverride = assistantPrompt,
    { appendConversation = true, openPanel = true } = {}
  ) => {
    try {
      setAssistantLoading(true);
      setAssistantError("");
      if (openPanel) {
        setAssistantPanelOpen(true);
      }
      const token = localStorage.getItem("careerNavigatorToken");
      if (!token) {
        throw new Error("Login required.");
      }
      const promptText = String(promptOverride || "").trim();
      const response = await fetch(`${apiBase}/student/assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ prompt: promptText })
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data?.error || "Unable to load AI assistant.");
      }
      setAssistantResult(data);
      if (appendConversation) {
        const askedPrompt =
          promptText || "Show me the best registered companies for my profile.";
        setAssistantConversation((prev) => [
          ...prev,
          {
            id: `user-${Date.now()}`,
            role: "user",
            content: askedPrompt
          },
          {
            id: `assistant-${Date.now() + 1}`,
            role: "assistant",
            content: data.answer || data.summary || "I found some company recommendations for you.",
            summary: data.summary || "",
            quickTips: data.quickTips || [],
            followUps: data.followUps || []
          }
        ]);
        setAssistantPrompt("");
      }
    } catch (err) {
      setAssistantError(
        err.message === "Invalid server response."
          ? "AI assistant is unavailable right now. Restart the backend server and try again."
          : err.message || "Unable to load AI assistant."
      );
    } finally {
      setAssistantLoading(false);
    }
  };

  const updateRequestStatus = async (requestId, status) => {
    try {
      setAuthMessage("");
      setAuthError("");
      const token = localStorage.getItem("careerNavigatorToken");
      const response = await fetch(`${apiBase}/company/requests/${requestId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data?.error || "Unable to update request.");
      }

      setJobRequests((prev) =>
        prev.map((request) => (request._id === requestId ? data : request))
      );
      setAdminOverview((prev) =>
        prev
          ? {
              ...prev,
              requests: prev.requests.map((request) =>
                request._id === requestId ? data : request
              )
            }
          : prev
      );
      setAuthMessage(
        `Request ${status === "accepted" ? "accepted" : "rejected"} successfully.`
      );
    } catch (err) {
      setAuthError(err.message || "Unable to update request.");
    }
  };

  const refreshAdminCollections = async () => {
    const token = localStorage.getItem("careerNavigatorToken");
    if (!token) {
      throw new Error("Login required.");
    }

    const [studentsData, overviewResponse] = await Promise.all([
      fetchJson(`${apiBase}/students`),
      fetch(`${apiBase}/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` }
      })
    ]);

    const overviewData = await parseJsonResponse(overviewResponse);
    if (!overviewResponse.ok) {
      throw new Error(overviewData?.error || "Unable to load admin overview.");
    }

    setStudents(studentsData || []);
    setSelectedStudentId((currentId) => {
      if (!studentsData?.length) return "";
      return studentsData.some((student) => student.id === currentId)
        ? currentId
        : studentsData[0].id;
    });
    setAdminOverview(overviewData || null);
  };

  const deleteStudentAsAdmin = async (student) => {
    if (!student?._id && !student?.id) return;

    const confirmed = window.confirm(
      `Delete ${student.name}? This will also remove the linked student account and requests.`
    );
    if (!confirmed) return;

    try {
      setAuthMessage("");
      setAuthError("");
      const token = localStorage.getItem("careerNavigatorToken");
      const response = await fetch(`${apiBase}/admin/students/${student._id || student.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data?.error || "Unable to delete student.");
      }

      await refreshAdminCollections();
      setAuthMessage(`${student.name} deleted successfully.`);
    } catch (err) {
      setAuthError(err.message || "Unable to delete student.");
    }
  };

  const deleteCompanyAsAdmin = async (company) => {
    if (!company?._id) return;

    const companyLabel = company.companyName || company.name || "this company";
    const confirmed = window.confirm(
      `Delete ${companyLabel}? This will also remove the company account, jobs, and requests.`
    );
    if (!confirmed) return;

    try {
      setAuthMessage("");
      setAuthError("");
      const token = localStorage.getItem("careerNavigatorToken");
      const response = await fetch(`${apiBase}/admin/companies/${company._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await parseJsonResponse(response);
      if (!response.ok) {
        throw new Error(data?.error || "Unable to delete company.");
      }

      await refreshAdminCollections();
      setAuthMessage(`${companyLabel} deleted successfully.`);
    } catch (err) {
      setAuthError(err.message || "Unable to delete company.");
    }
  };

  const getInitials = (name) => {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    const initials = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() || "");
    return initials.join("") || "U";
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

  useEffect(() => {
    if (!user || user.role !== "student" || !students.length) return;

    const ownStudentProfile = students.find(
      (student) => String(student.userId || "") === String(user.id || "")
    );

    if (ownStudentProfile && ownStudentProfile.id !== selectedStudentId) {
      setSelectedStudentId(ownStudentProfile.id);
    }
  }, [user, students, selectedStudentId]);

  useEffect(() => {
    if (!user || user.role !== "student" || !apiBase) {
      setAssistantResult(null);
      setAssistantError("");
      setAssistantConversation([]);
      return;
    }

    setAssistantConversation([
      {
        id: "assistant-welcome",
        role: "assistant",
        content:
          "Hi, I can help you find registered companies, explain your best matches, and suggest what to improve next."
      }
    ]);
    loadStudentAssistant("", { appendConversation: false, openPanel: false });
  }, [user, apiBase]);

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

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();

  const filteredStudents = useMemo(() => {
    if (!normalizedSearchQuery) return students;
    return students.filter((student) =>
      [
        student.name,
        student.major,
        student.location,
        ...(student.selectedSkills || []),
        ...(student.skills || [])
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearchQuery)
    );
  }, [students, normalizedSearchQuery]);

  const filteredMatches = useMemo(() => {
    const matches = matchData?.matches || [];
    if (!normalizedSearchQuery) return matches;
    return matches.filter((match) =>
      [
        match.job.title,
        match.job.company,
        match.job.location,
        match.job.type,
        match.job.deadline,
        match.job.description,
        ...(match.job.skills || []),
        ...(match.job.majors || []),
        ...(match.matchedSkills || []),
        ...(match.missingSkills || [])
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalizedSearchQuery)
    );
  }, [matchData, normalizedSearchQuery]);

  const adminUsers = adminOverview?.users || [];
  const adminStudents = adminOverview?.students || [];
  const adminCompanies = adminUsers.filter((item) => item.role === "company");
  const assistantRecommendations = assistantResult?.recommendations || [];
  const assistantHighlights = assistantRecommendations.slice(0, 2);
  const assistantQuickPrompts = [
    "Find remote companies for my profile",
    "Show companies that match my skills",
    "Which registered companies fit my major?"
  ];
  const toggleDarkMode = () => setIsDarkMode((prev) => !prev);

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDarkMode ? "dark" : ""}`}>
      <div className={`app-shell ${user ? "pt-24" : ""}`}>
        {user && (
          <header className="hero-panel">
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
              <div className="stat-card">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Active jobs
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {stats.totalJobs}
                </p>
        </div>
              <div className="stat-card">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Avg match score
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">
                  {stats.averageScore}%
          </p>
        </div>
              <div className="stat-card">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Demo dataset
                </p>
                <p className="mt-2 text-2xl font-semibold text-slate-900">Seeded</p>
              </div>
            </div>
          </header>
        )}

        {!user && (
          <section className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Login</h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  className="soft-btn text-xs"
                >
                  {isDarkMode ? "Light Mode" : "Dark Mode"}
                </button>
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                  Student + Company + Admin
                </span>
              </div>
            </div>
            {(authMessage || authError) && (
              <div className="surface-note">
                {authMessage && (
                  <p className="text-sm font-semibold text-emerald-600">
                    {authMessage}
                  </p>
                )}
                {authError && (
                  <p className="text-sm font-semibold text-rose-600">
                    {authError}
                  </p>
                )}
              </div>
            )}
            <div className="grid gap-6 lg:grid-cols-3">
            <div className="glass-card">
              <h3 className="text-base font-semibold text-slate-900">Student Login</h3>
              <p className="mt-1 text-sm text-slate-500">
                Access your personalized job matches.
              </p>
              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleAuth("login", studentLogin, "Student login", "student");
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
                    className="input-field"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Password
                  <div className="relative">
                    <input
                      type={passwordVisibility.studentLogin ? "text" : "password"}
                      placeholder="Enter your password"
                      value={studentLogin.password}
                      onChange={(event) =>
                        setStudentLogin((prev) => ({
                          ...prev,
                          password: event.target.value
                        }))
                      }
                      className="input-field pr-12"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPasswordVisibility((prev) => ({
                          ...prev,
                          studentLogin: !prev.studentLogin
                        }))
                      }
                      aria-label={passwordVisibility.studentLogin ? "Hide password" : "Show password"}
                      className="icon-btn absolute inset-y-0 right-3"
                    >
                      {passwordVisibility.studentLogin ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </label>
        <button
                  type="submit"
                  className="primary-btn w-full"
        >
                  Sign in as student
        </button>
              </form>
        </div>

            <div className="glass-card">
              <h3 className="text-base font-semibold text-slate-900">Company Login</h3>
              <p className="mt-1 text-sm text-slate-500">
                Review shortlisted candidates and internships.
              </p>
              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleAuth("login", companyLogin, "Company login", "company");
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
                    className="input-field"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Password
                  <div className="relative">
                    <input
                      type={passwordVisibility.companyLogin ? "text" : "password"}
                      placeholder="Enter your password"
                      value={companyLogin.password}
                      onChange={(event) =>
                        setCompanyLogin((prev) => ({
                          ...prev,
                          password: event.target.value
                        }))
                      }
                      className="input-field pr-12"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPasswordVisibility((prev) => ({
                          ...prev,
                          companyLogin: !prev.companyLogin
                        }))
                      }
                      aria-label={passwordVisibility.companyLogin ? "Hide password" : "Show password"}
                      className="icon-btn absolute inset-y-0 right-3"
                    >
                      {passwordVisibility.companyLogin ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </label>
                <button
                  type="submit"
                  className="dark-btn w-full"
                >
                  Sign in as company
                </button>
              </form>
            </div>

            <div className="glass-card-brand">
              <h3 className="text-base font-semibold text-slate-900">Admin Login</h3>
              <p className="mt-1 text-sm text-slate-500">
                Access student uploads, company uploads, jobs, and requests.
              </p>
              <form
                className="mt-6 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleAuth("login", adminLogin, "Admin login", "admin");
                }}
              >
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Admin email
                  <input
                    type="email"
                    placeholder="admin@abc12"
                    value={adminLogin.email}
                    onChange={(event) =>
                      setAdminLogin((prev) => ({
                        ...prev,
                        email: event.target.value
                      }))
                    }
                    className="input-field"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                  Password
                  <div className="relative">
                    <input
                      type={passwordVisibility.adminLogin ? "text" : "password"}
                      placeholder="Enter admin password"
                      value={adminLogin.password}
                      onChange={(event) =>
                        setAdminLogin((prev) => ({
                          ...prev,
                          password: event.target.value
                        }))
                      }
                      className="input-field pr-12"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPasswordVisibility((prev) => ({
                          ...prev,
                          adminLogin: !prev.adminLogin
                        }))
                      }
                      aria-label={passwordVisibility.adminLogin ? "Hide password" : "Show password"}
                      className="icon-btn absolute inset-y-0 right-3"
                    >
                      {passwordVisibility.adminLogin ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </label>
                <button
                  type="submit"
                  className="primary-btn w-full"
                >
                  Sign in as admin
                </button>
              </form>
            </div>
            </div>
          </section>
        )}

        {!user && (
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
                  <p className="text-sm font-semibold text-rose-600">
                    {authError}
                  </p>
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
                  const payload = { ...studentRegister, role: "student" };
                  const validationError = validateRegistration(payload);
                  if (validationError) {
                    setAuthMessage("");
                    setAuthError(validationError);
                    return;
                  }
                  handleAuth(
                    "register",
                    payload,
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
                  <div className="relative">
                    <input
                      type={passwordVisibility.studentRegister ? "text" : "password"}
                      placeholder="Create a password"
                      value={studentRegister.password}
                      onChange={(event) =>
                        setStudentRegister((prev) => ({
                          ...prev,
                          password: event.target.value
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 pr-12 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPasswordVisibility((prev) => ({
                          ...prev,
                          studentRegister: !prev.studentRegister
                        }))
                      }
                      aria-label={passwordVisibility.studentRegister ? "Hide password" : "Show password"}
                      className="absolute inset-y-0 right-3 text-slate-500 transition hover:text-brand-600"
                    >
                      {passwordVisibility.studentRegister ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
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
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                    GPA Document (PDF/Image)
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(event) =>
                        handleStudentDocUpload(event, "gpaDocumentDataUrl")
                      }
                      className="hidden"
                      id="student-gpa-upload"
                    />
                    <label
                      htmlFor="student-gpa-upload"
                      className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-sm font-semibold text-brand-600"
                    >
                      Upload GPA File
                    </label>
                    {studentRegister.gpaDocumentDataUrl && (
                      <span className="text-xs text-emerald-600">File selected</span>
                    )}
                  </label>
                  <label className="flex flex-col gap-2 text-sm font-semibold text-slate-600">
                    Project Document (PDF/Image)
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(event) =>
                        handleStudentDocUpload(event, "projectDocumentDataUrl")
                      }
                      className="hidden"
                      id="student-project-upload"
                    />
                    <label
                      htmlFor="student-project-upload"
                      className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-sm font-semibold text-brand-600"
                    >
                      Upload Project File
                    </label>
                    {studentRegister.projectDocumentDataUrl && (
                      <span className="text-xs text-emerald-600">File selected</span>
                    )}
                  </label>
                </div>
                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-600">
                    Select Skills
                  </p>
                  <select
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                    defaultValue=""
                    onChange={(event) => {
                      const skill = event.target.value;
                      if (!skill) return;
                      setStudentRegister((prev) => ({
                        ...prev,
                        selectedSkills: toggleSkillSelection(prev.selectedSkills, skill)
                      }));
                      event.target.value = "";
                    }}
                  >
                    <option value="">Choose a skill</option>
                    {skillOptions.map((skill) => (
                      <option key={skill} value={skill}>
                        {skill}
                      </option>
                    ))}
                  </select>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {studentRegister.selectedSkills.length > 0 ? (
                      studentRegister.selectedSkills.map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() =>
                            setStudentRegister((prev) => ({
                              ...prev,
                              selectedSkills: prev.selectedSkills.filter(
                                (item) => item !== skill
                              )
                            }))
                          }
                          className="rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"
                        >
                          {skill} x
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">
                        No skills selected yet.
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { key: "linkedin", label: "LinkedIn" },
                    { key: "github", label: "GitHub" },
                    { key: "portfolio", label: "Portfolio" },
                    { key: "behance", label: "Behance" },
                    { key: "dribbble", label: "Dribbble" },
                    { key: "x", label: "X" }
                  ].map((link) => (
                    <label
                      key={link.key}
                      className="flex flex-col gap-2 text-sm font-semibold text-slate-600"
                    >
                      {link.label}
                      <input
                        type="url"
                        placeholder={`https://${link.key}.com/username`}
                        value={studentRegister.profileLinks[link.key]}
                        onChange={(event) =>
                          setStudentRegister((prev) => ({
                            ...prev,
                            profileLinks: {
                              ...prev.profileLinks,
                              [link.key]: event.target.value
                            }
                          }))
                        }
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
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
                  const payload = { ...companyRegister, role: "company" };
                  const validationError = validateRegistration(payload);
                  if (validationError) {
                    setAuthMessage("");
                    setAuthError(validationError);
                    return;
                  }
                  handleAuth(
                    "register",
                    payload,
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
                  <div className="relative">
                    <input
                      type={passwordVisibility.companyRegister ? "text" : "password"}
                      placeholder="Create a password"
                      value={companyRegister.password}
                      onChange={(event) =>
                        setCompanyRegister((prev) => ({
                          ...prev,
                          password: event.target.value
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-12 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPasswordVisibility((prev) => ({
                          ...prev,
                          companyRegister: !prev.companyRegister
                        }))
                      }
                      aria-label={passwordVisibility.companyRegister ? "Hide password" : "Show password"}
                      className="absolute inset-y-0 right-3 text-slate-500 transition hover:text-brand-600"
                    >
                      {passwordVisibility.companyRegister ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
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
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { key: "linkedin", label: "LinkedIn" },
                    { key: "github", label: "GitHub" },
                    { key: "portfolio", label: "Portfolio" },
                    { key: "behance", label: "Behance" },
                    { key: "dribbble", label: "Dribbble" },
                    { key: "x", label: "X" }
                  ].map((link) => (
                    <label
                      key={link.key}
                      className="flex flex-col gap-2 text-sm font-semibold text-slate-600"
                    >
                      {link.label}
                      <input
                        type="url"
                        placeholder={`https://${link.key}.com/brand`}
                        value={companyRegister.profileLinks[link.key]}
                        onChange={(event) =>
                          setCompanyRegister((prev) => ({
                            ...prev,
                            profileLinks: {
                              ...prev.profileLinks,
                              [link.key]: event.target.value
                            }
                          }))
                        }
                        className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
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
        )}

        {!user && (
          <div className="surface-note text-center font-semibold">
            Login or register to access the dashboard.
          </div>
        )}

        {user && (
          <>
        <section
          id="dashboard-panel"
          className="glass-card order-2"
        >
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
                className="soft-btn text-xs"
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
              <div className="glass-subcard">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Role
                </p>
                <p className="mt-2 text-base font-semibold text-slate-900">
                  {user.role === "admin"
                    ? "Admin"
                    : user.role === "company"
                      ? "Company"
                      : "Student"}
                </p>
              </div>
              <div className="glass-subcard">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Next step
                </p>
                <p className="mt-2 text-base font-semibold text-slate-900">
                  {user.role === "admin"
                    ? "Manage the platform and update your profile links"
                    : user.role === "company"
                      ? "Post your first internship"
                      : "Complete your profile skills"}
                </p>
              </div>
              <div className="glass-subcard">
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

          {user?.role === "student" && (
            <div
              id="student-requests-panel"
              className="glass-subcard mt-6"
            >
              <h3 className="text-sm font-semibold text-slate-900">My Requests</h3>
              <div className="mt-4 space-y-3">
                {studentRequests.length ? (
                  studentRequests.map((request) => (
                    <div
                      key={request._id}
                      className="rounded-xl border border-slate-200 bg-white p-3 text-sm"
                    >
                      <p className="font-semibold text-slate-900">
                        {request.jobTitle || request.jobId}
                      </p>
                      <p className="text-slate-500">{request.companyName}</p>
                      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Decision
                      </p>
                      <p
                        className={`mt-1 text-xs font-semibold ${
                          request.status === "accepted"
                            ? "text-emerald-600"
                            : request.status === "rejected"
                              ? "text-rose-600"
                              : "text-amber-600"
                        }`}
                      >
                        {request.status}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">
                    No requests sent yet.
                  </p>
                )}
              </div>
            </div>
          )}

          {user?.role === "company" && (
            <div
              id="company-tools-panel"
              className="mt-6 grid gap-6 lg:grid-cols-2"
            >
              <div className="glass-subcard">
                <h3 className="text-sm font-semibold text-slate-900">
                  Post a Job
                </h3>
                <div className="mt-4 space-y-3">
                  <input
                    type="text"
                    placeholder="Job title"
                    value={jobPostDraft.title}
                    onChange={(event) =>
                      setJobPostDraft((prev) => ({
                        ...prev,
                        title: event.target.value
                      }))
                    }
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    value={jobPostDraft.location}
                    onChange={(event) =>
                      setJobPostDraft((prev) => ({
                        ...prev,
                        location: event.target.value
                      }))
                    }
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Type (Internship, Full-time)"
                    value={jobPostDraft.type}
                    onChange={(event) =>
                      setJobPostDraft((prev) => ({
                        ...prev,
                        type: event.target.value
                      }))
                    }
                    className="input-field"
                  />
                  <input
                    type="date"
                    value={jobPostDraft.deadline}
                    onChange={(event) =>
                      setJobPostDraft((prev) => ({
                        ...prev,
                        deadline: event.target.value
                      }))
                    }
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Majors (comma separated)"
                    value={jobPostDraft.majors}
                    onChange={(event) =>
                      setJobPostDraft((prev) => ({
                        ...prev,
                        majors: event.target.value
                      }))
                    }
                    className="input-field"
                  />
                  <input
                    type="text"
                    placeholder="Skills (comma separated)"
                    value={jobPostDraft.skills}
                    onChange={(event) =>
                      setJobPostDraft((prev) => ({
                        ...prev,
                        skills: event.target.value
                      }))
                    }
                    className="input-field"
                  />
                  <textarea
                    placeholder="Job description"
                    value={jobPostDraft.description}
                    onChange={(event) =>
                      setJobPostDraft((prev) => ({
                        ...prev,
                        description: event.target.value
                      }))
                    }
                    className="input-field"
                  />
                  <button
                    type="button"
                    onClick={postCompanyJob}
                    className="primary-btn w-full"
                  >
                    Post Job
                  </button>
                </div>
              </div>

              <div className="glass-subcard">
                <h3 className="text-sm font-semibold text-slate-900">
                  Posted Jobs
                </h3>
                <div className="mt-4 space-y-3">
                  {companyJobs.length ? (
                    companyJobs.map((job) => (
                      <div
                        key={job.id}
                        className="rounded-xl border border-slate-200 bg-white p-3 text-sm"
                      >
                        <p className="font-semibold text-slate-900">{job.title}</p>
                        <p className="text-slate-500">
                          {job.location} · {job.type}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Deadline: {job.deadline || "TBD"}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">
                      No jobs posted yet.
                    </p>
                  )}
                </div>
              </div>

              <div className="glass-subcard lg:col-span-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Student Requests
                </h3>
                <div className="mt-4 space-y-3">
                  {jobRequests.length ? (
                    jobRequests.map((request) => (
                      <div
                        key={request._id}
                        className="rounded-xl border border-slate-200 bg-white p-3 text-sm"
                      >
                        <p className="font-semibold text-slate-900">
                          {request.studentName}
                        </p>
                        <p className="text-slate-500">{request.studentEmail}</p>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-brand-600">
                          {[
                            { key: "linkedin", label: "LinkedIn" },
                            { key: "github", label: "GitHub" },
                            { key: "portfolio", label: "Portfolio" },
                            { key: "behance", label: "Behance" },
                            { key: "dribbble", label: "Dribbble" },
                            { key: "x", label: "X" }
                          ]
                            .filter((link) => request.studentProfileLinks?.[link.key])
                            .map((link) => (
                              <a
                                key={`${request._id}-${link.key}`}
                                href={request.studentProfileLinks?.[link.key]}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-full border border-brand-100 bg-brand-50 px-2 py-1 transition hover:border-brand-200 hover:bg-brand-100"
                              >
                                {link.label}
                              </a>
                            ))}
                          {!request.studentProfileLinks ||
                          Object.values(request.studentProfileLinks || {}).every((value) => !value) ? (
                            <span className="text-slate-400">No portfolio links added.</span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-slate-500">
                          Job: {request.jobTitle || request.jobId}
                        </p>
                        <p className="mt-1 text-xs font-semibold text-brand-600">
                          Status: {request.status}
                        </p>
                        {user?.role === "company" && request.status === "pending" ? (
                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => updateRequestStatus(request._id, "accepted")}
                              className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => updateRequestStatus(request._id, "rejected")}
                              className="rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
                            >
                              Reject
                            </button>
                          </div>
                        ) : null}
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">
                      No student requests yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {user?.role === "admin" && adminOverview && (
            <div
              id="admin-overview-panel"
              className="mt-6 rounded-2xl border border-slate-100 bg-slate-50 p-4"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Admin Overview
              </h3>
              <div className="mt-4 grid gap-4 lg:grid-cols-4">
                <div className="rounded-xl bg-white p-3 text-sm">
                  <p className="text-slate-500">Users</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {adminOverview.users.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 text-sm">
                  <p className="text-slate-500">Students</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {adminOverview.students.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 text-sm">
                  <p className="text-slate-500">Company Jobs</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {adminOverview.companyJobs.length}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 text-sm">
                  <p className="text-slate-500">Requests</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {adminOverview.requests.length}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl bg-white p-4">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Student Uploads
                  </h4>
                  <div className="mt-3 space-y-3">
                    {adminStudents.length ? (
                      adminStudents.map((student) => (
                        <div
                          key={student._id || student.id}
                          className="rounded-xl border border-slate-200 p-3 text-sm"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold text-slate-900">
                                {student.name}
                              </p>
                              <p className="text-slate-500">
                                {student.major} · {student.location}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteStudentAsAdmin(student)}
                              className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
                            >
                              Delete Student
                            </button>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {(student.selectedSkills?.length
                              ? student.selectedSkills
                              : student.skills || []
                            ).map((skill) => (
                              <span
                                key={`${student.id}-${skill}`}
                                className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-brand-600">
                            {student.gpaDocumentDataUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  openDocumentViewer(
                                    student.gpaDocumentDataUrl,
                                    `${student.name} GPA Document`
                                  )
                                }
                                className="rounded-full border border-brand-100 bg-brand-50 px-2 py-1 transition hover:border-brand-200 hover:bg-brand-100"
                              >
                                GPA Document
                              </button>
                            )}
                            {student.projectDocumentDataUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  openDocumentViewer(
                                    student.projectDocumentDataUrl,
                                    `${student.name} Project Document`
                                  )
                                }
                                className="rounded-full border border-brand-100 bg-brand-50 px-2 py-1 transition hover:border-brand-200 hover:bg-brand-100"
                              >
                                Project Document
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500">
                        No student uploads yet.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-white p-4">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Company Uploads
                  </h4>
                  <div className="mt-3 space-y-3">
                    {adminCompanies.length ? (
                      adminCompanies.map((company) => (
                        <div
                          key={company._id}
                          className="rounded-xl border border-slate-200 p-3 text-sm"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold text-slate-900">
                                {company.companyName || company.name}
                              </p>
                              <p className="text-slate-500">
                                {company.email} · {company.location || "Unknown"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => deleteCompanyAsAdmin(company)}
                              className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"
                            >
                              Delete Company
                            </button>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-brand-600">
                            {Object.entries(company.profileLinks || {})
                              .filter(([, value]) => value)
                              .map(([key, value]) => (
                                <a
                                  key={`${company._id}-${key}`}
                                  href={value}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-full border border-brand-100 bg-brand-50 px-2 py-1"
                                >
                                  {key}
                                </a>
                              ))}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500">
                        No company uploads yet.
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-white p-4">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Posted Company Jobs
                  </h4>
                  <div className="mt-3 space-y-3">
                    {adminOverview.companyJobs.length ? (
                      adminOverview.companyJobs.map((job) => (
                        <div
                          key={job._id || job.id}
                          className="rounded-xl border border-slate-200 p-3 text-sm"
                        >
                          <p className="font-semibold text-slate-900">
                            {job.title}
                          </p>
                          <p className="text-slate-500">
                            {job.company} · {job.location} · {job.type}
                          </p>
                          <p className="mt-1 text-slate-500">{job.description}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500">No jobs posted yet.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl bg-white p-4">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Student Requests
                  </h4>
                  <div className="mt-3 space-y-3">
                    {adminOverview.requests.length ? (
                      adminOverview.requests.map((request) => (
                        <div
                          key={request._id}
                          className="rounded-xl border border-slate-200 p-3 text-sm"
                        >
                          <p className="font-semibold text-slate-900">
                            {request.studentName}
                          </p>
                          <p className="text-slate-500">
                            {request.studentEmail} · {request.companyName}
                          </p>
                        <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-brand-600">
                          {[
                            { key: "linkedin", label: "LinkedIn" },
                            { key: "github", label: "GitHub" },
                            { key: "portfolio", label: "Portfolio" },
                            { key: "behance", label: "Behance" },
                            { key: "dribbble", label: "Dribbble" },
                            { key: "x", label: "X" }
                          ]
                            .filter((link) => request.studentProfileLinks?.[link.key])
                            .map((link) => (
                              <a
                                key={`${request._id}-${link.key}`}
                                href={request.studentProfileLinks?.[link.key]}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-full border border-brand-100 bg-brand-50 px-2 py-1"
                              >
                                {link.label}
                              </a>
                            ))}
                          {!request.studentProfileLinks ||
                          Object.values(request.studentProfileLinks || {}).every((value) => !value) ? (
                            <span className="text-slate-400">No portfolio links added.</span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-slate-500">
                          Job: {request.jobTitle || request.jobId}
                        </p>
                          <p className="mt-1 text-xs font-semibold text-brand-600">
                            Status: {request.status}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-slate-500">
                        No requests submitted yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        <main className="order-1 space-y-6">
          <Sidebar
            user={user}
            avatarSrc={isEditingProfile ? profileDraft?.avatarDataUrl : user?.avatarDataUrl}
            getInitials={getInitials}
            links={sidebarLinks}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            isDarkMode={isDarkMode}
            onToggleDarkMode={toggleDarkMode}
            onLogout={handleLogout}
          >
            <div id="profile-panel" className="glass-subcard">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-brand-100 text-base font-semibold text-brand-700">
                      {(isEditingProfile ? profileDraft?.avatarDataUrl : user.avatarDataUrl) ? (
                        <img
                          src={
                            isEditingProfile
                              ? profileDraft?.avatarDataUrl
                              : user.avatarDataUrl
                          }
                          alt="Profile"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(user.name)
                      )}
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wide text-slate-400">
                        Profile
                      </p>
                      <p className="text-sm font-semibold text-slate-900">
                        {user.name}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsEditingProfile((prev) => !prev)}
                    className="soft-btn px-3 py-1 text-xs"
                  >
                    {isEditingProfile ? "Close" : "Edit"}
                  </button>
                </div>
                {user.role === "company" && (
                  <p className="mt-3 text-xs font-semibold text-slate-400">
                    You can edit only your company profile. Student profiles are read-only.
                  </p>
                )}

                {isEditingProfile && profileDraft ? (
                  <div className="mt-4 space-y-3 text-sm text-slate-600">
                    <label className="block text-xs font-semibold text-slate-500">
                      Upload photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="hidden"
                        id="profile-photo-upload"
                      />
                      <label
                        htmlFor="profile-photo-upload"
                        className="mt-2 block cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
                      >
                        Upload Photo
                      </label>
                    </label>
                    <input
                      type="text"
                      value={profileDraft.name}
                      onChange={(event) =>
                        setProfileDraft((prev) => ({
                          ...prev,
                          name: event.target.value
                        }))
                      }
                      placeholder="Full name"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                    />
                    {user.role === "student" && (
                      <>
                        <input
                          type="text"
                          value={profileDraft.major}
                          onChange={(event) =>
                            setProfileDraft((prev) => ({
                              ...prev,
                              major: event.target.value
                            }))
                          }
                          placeholder="Major"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                        />
                        <label className="block text-xs font-semibold text-slate-500">
                          GPA Document (PDF/Image)
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(event) =>
                              handleProfileDocUpload(event, "gpaDocumentDataUrl")
                            }
                            className="hidden"
                            id="profile-gpa-upload"
                          />
                          <label
                            htmlFor="profile-gpa-upload"
                            className="mt-2 block cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
                          >
                            Upload GPA File
                          </label>
                          {profileDraft.gpaDocumentDataUrl && (
                            <span className="mt-2 block text-emerald-600">
                              GPA file selected
                            </span>
                          )}
                        </label>
                        <label className="block text-xs font-semibold text-slate-500">
                          Project Document (PDF/Image)
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(event) =>
                              handleProfileDocUpload(event, "projectDocumentDataUrl")
                            }
                            className="hidden"
                            id="profile-project-upload"
                          />
                          <label
                            htmlFor="profile-project-upload"
                            className="mt-2 block cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
                          >
                            Upload Project File
                          </label>
                          {profileDraft.projectDocumentDataUrl && (
                            <span className="mt-2 block text-emerald-600">
                              Project file selected
                            </span>
                          )}
                        </label>
                        <div>
                          <p className="mb-2 text-xs font-semibold text-slate-500">
                            Select Skills
                          </p>
                          <select
                            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                            defaultValue=""
                            onChange={(event) => {
                              const skill = event.target.value;
                              if (!skill) return;
                              setProfileDraft((prev) => ({
                                ...prev,
                                selectedSkills: toggleSkillSelection(
                                  prev.selectedSkills,
                                  skill
                                )
                              }));
                              event.target.value = "";
                            }}
                          >
                            <option value="">Choose a skill</option>
                            {skillOptions.map((skill) => (
                              <option key={skill} value={skill}>
                                {skill}
                              </option>
                            ))}
                          </select>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {profileDraft.selectedSkills.length > 0 ? (
                              profileDraft.selectedSkills.map((skill) => (
                                <button
                                  key={skill}
                                  type="button"
                                  onClick={() =>
                                    setProfileDraft((prev) => ({
                                      ...prev,
                                      selectedSkills: prev.selectedSkills.filter(
                                        (item) => item !== skill
                                      )
                                    }))
                                  }
                                  className="rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700"
                                >
                                  {skill} x
                                </button>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400">
                                No skills selected yet.
                              </span>
                            )}
                          </div>
                        </div>
                      </>
                    )}
                    {user.role === "company" && (
                      <input
                        type="text"
                        value={profileDraft.companyName}
                        onChange={(event) =>
                          setProfileDraft((prev) => ({
                            ...prev,
                            companyName: event.target.value
                          }))
                        }
                        placeholder="Company name"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                      />
                    )}
                    <input
                      type="text"
                      value={profileDraft.location}
                      onChange={(event) =>
                        setProfileDraft((prev) => ({
                          ...prev,
                          location: event.target.value
                        }))
                      }
                      placeholder="Location"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      {[
                        { key: "linkedin", label: "LinkedIn" },
                        { key: "github", label: "GitHub" },
                        { key: "portfolio", label: "Portfolio" },
                        { key: "behance", label: "Behance" },
                        { key: "dribbble", label: "Dribbble" },
                        { key: "x", label: "X" }
                      ].map((link) => (
                        <input
                          key={link.key}
                          type="url"
                          placeholder={`${link.label} URL`}
                          value={profileDraft.profileLinks[link.key]}
                          onChange={(event) =>
                            setProfileDraft((prev) => ({
                              ...prev,
                              profileLinks: {
                                ...prev.profileLinks,
                                [link.key]: event.target.value
                              }
                            }))
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                        />
                      ))}
                    </div>
                    <button
                      onClick={saveProfile}
                      className="w-full rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Save profile
                    </button>
                    {authMessage && (
                      <p className="text-xs font-semibold text-emerald-600">
                        {authMessage}
                      </p>
                    )}
                    {authError && (
                      <p className="text-xs font-semibold text-rose-600">
                        {authError}
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="mt-4 space-y-2 text-sm text-slate-600">
                      <p>{user.email}</p>
                      {user.role === "student" && (
                        <p>{user.major || "Major not set"}</p>
                      )}
                      {user.role === "company" && (
                        <p>{user.companyName || "Company not set"}</p>
                      )}
                      <p>{user.location || "Location not set"}</p>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        Portfolio Links
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-brand-600">
                        {[
                          { key: "linkedin", label: "LinkedIn" },
                          { key: "github", label: "GitHub" },
                          { key: "portfolio", label: "Portfolio" },
                          { key: "behance", label: "Behance" },
                          { key: "dribbble", label: "Dribbble" },
                          { key: "x", label: "X" }
                        ]
                          .filter((link) => user.profileLinks?.[link.key])
                          .map((link) => (
                            <a
                              key={link.key}
                              href={user.profileLinks?.[link.key]}
                              className="rounded-full border border-brand-100 bg-white px-2 py-1"
                              target="_blank"
                              rel="noreferrer"
                            >
                              {link.label}
                            </a>
                          ))}
                        {!user.profileLinks ||
                        Object.values(user.profileLinks || {}).every((value) => !value) ? (
                          <span className="text-slate-400">No links added.</span>
                        ) : null}
                      </div>
                    </div>
                    {user.role === "student" && (
                      <div className="mt-4 space-y-2 text-xs font-semibold text-brand-600">
                        {user.gpaDocumentDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              openDocumentViewer(user.gpaDocumentDataUrl, "My GPA Document")
                            }
                            className="inline-flex rounded-full border border-brand-100 bg-white px-2 py-1 transition hover:border-brand-200 hover:bg-brand-50"
                          >
                            GPA Document
                          </button>
                        )}
                        {user.projectDocumentDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              openDocumentViewer(
                                user.projectDocumentDataUrl,
                                "My Project Document"
                              )
                            }
                            className="inline-flex rounded-full border border-brand-100 bg-white px-2 py-1 transition hover:border-brand-200 hover:bg-brand-50"
                          >
                            Project Document
                          </button>
                        )}
                        {!user.gpaDocumentDataUrl && !user.projectDocumentDataUrl && (
                          <span className="text-slate-400">No documents uploaded.</span>
                        )}
                        {user.selectedSkills?.length ? (
                          <div className="flex flex-wrap gap-2 pt-2">
                            {user.selectedSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-full border border-brand-100 bg-white px-2 py-1"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">No skills selected.</span>
                        )}
                        {profileDraft && (
                          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-700">
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Update Academic Profile
                            </p>
                            <div className="space-y-3">
                              <div className="grid gap-2">
                                <input
                                  type="file"
                                  accept="image/*,.pdf"
                                  onChange={(event) =>
                                    handleProfileDocUpload(event, "gpaDocumentDataUrl")
                                  }
                                  className="hidden"
                                  id="student-sidebar-gpa-upload"
                                />
                                <label
                                  htmlFor="student-sidebar-gpa-upload"
                                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
                                >
                                  Upload GPA File
                                </label>
                                <input
                                  type="file"
                                  accept="image/*,.pdf"
                                  onChange={(event) =>
                                    handleProfileDocUpload(event, "projectDocumentDataUrl")
                                  }
                                  className="hidden"
                                  id="student-sidebar-project-upload"
                                />
                                <label
                                  htmlFor="student-sidebar-project-upload"
                                  className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-xs font-semibold text-brand-600"
                                >
                                  Upload Project File
                                </label>
                              </div>
                              <select
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
                                defaultValue=""
                                onChange={(event) => {
                                  const skill = event.target.value;
                                  if (!skill) return;
                                  setProfileDraft((prev) => ({
                                    ...prev,
                                    selectedSkills: toggleSkillSelection(
                                      prev.selectedSkills,
                                      skill
                                    )
                                  }));
                                  event.target.value = "";
                                }}
                              >
                                <option value="">Select skill</option>
                                {skillOptions.map((skill) => (
                                  <option key={skill} value={skill}>
                                    {skill}
                                  </option>
                                ))}
                              </select>
                              <div className="flex flex-wrap gap-2">
                                {profileDraft.selectedSkills?.length ? (
                                  profileDraft.selectedSkills.map((skill) => (
                                    <button
                                      key={skill}
                                      type="button"
                                      onClick={() =>
                                        setProfileDraft((prev) => ({
                                          ...prev,
                                          selectedSkills: prev.selectedSkills.filter(
                                            (item) => item !== skill
                                          )
                                        }))
                                      }
                                      className="rounded-full border border-brand-100 bg-white px-2 py-1 text-xs font-semibold text-brand-700"
                                    >
                                      {skill} x
                                    </button>
                                  ))
                                ) : (
                                  <span className="text-slate-400">
                                    No pending skill changes.
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={saveProfile}
                                className="w-full rounded-full bg-brand-600 px-3 py-2 text-xs font-semibold text-white"
                              >
                                Save Academic Changes
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
          </Sidebar>

          <section
            id="student-profile-panel"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-slate-900">
              {user?.role === "company"
                ? "Candidate Profiles"
                : user?.role === "admin"
                  ? "Admin Profile"
                  : "Student Profile"}
            </h2>
            {user?.role !== "student" ? (
              <label className="mt-4 flex flex-col gap-2 text-sm font-semibold text-slate-600">
                {user?.role === "company" ? "Select candidate" : "Select student"}
                <select
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                  value={selectedStudentId}
                  onChange={(event) => setSelectedStudentId(event.target.value)}
                >
                  {filteredStudents.length ? (
                    filteredStudents.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.name}
                      </option>
                    ))
                  ) : (
                    <option value={selectedStudentId}>
                      No student matches your search
                    </option>
                  )}
                </select>
              </label>
            ) : (
              <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">
                Logged in as student: your profile is shown automatically.
              </div>
            )}

            {matchData?.student && (
              <div className="mt-6 space-y-5">
                {user?.role === "company" && (
                  <div className="rounded-xl border border-slate-100 bg-white px-3 py-2 text-xs font-semibold text-slate-500">
                    Read-only candidate view
                  </div>
                )}
                <div>
                  <p className="text-lg font-semibold text-slate-900">
                    {matchData.student.name}
                  </p>
                  <p className="text-sm text-slate-500">
                    {matchData.student.major} · GPA{" "}
                    {matchData.student.gpa ?? "Document uploaded"}
                  </p>
                  <p className="text-sm text-slate-500">
                    {matchData.student.location}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-700">Portfolio Links</h3>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold text-brand-600">
                    {[
                      { key: "linkedin", label: "LinkedIn" },
                      { key: "github", label: "GitHub" },
                      { key: "portfolio", label: "Portfolio" },
                      { key: "behance", label: "Behance" },
                      { key: "dribbble", label: "Dribbble" },
                      { key: "x", label: "X" }
                    ]
                      .filter((link) => matchData.student.profileLinks?.[link.key])
                      .map((link) => (
                        <a
                          key={link.key}
                          href={matchData.student.profileLinks?.[link.key]}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full border border-brand-100 bg-brand-50 px-3 py-1"
                        >
                          {link.label}
                        </a>
                      ))}
                    {!matchData.student.profileLinks ||
                    Object.values(matchData.student.profileLinks || {}).every((value) => !value) ? (
                      <span className="text-slate-400">No platform links added.</span>
                    ) : null}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-700">Skills</h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(matchData.student.selectedSkills?.length
                      ? matchData.student.selectedSkills
                      : matchData.student.skills
                    ).map((skill) => (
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
                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-brand-600">
                    {matchData.student.gpaDocumentDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          openDocumentViewer(
                            matchData.student.gpaDocumentDataUrl,
                            `${matchData.student.name} GPA Document`
                          )
                        }
                        className="rounded-full border border-brand-100 bg-brand-50 px-2 py-1 transition hover:border-brand-200 hover:bg-brand-100"
                      >
                        GPA Document
                      </button>
                    )}
                    {matchData.student.projectDocumentDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          openDocumentViewer(
                            matchData.student.projectDocumentDataUrl,
                            `${matchData.student.name} Project Document`
                          )
                        }
                        className="rounded-full border border-brand-100 bg-brand-50 px-2 py-1 transition hover:border-brand-200 hover:bg-brand-100"
                      >
                        Project Document
                      </button>
                    )}
                  </div>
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
          </section>

          <section
            id="matches-panel"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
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
            {!loading && normalizedSearchQuery && filteredMatches.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No jobs match "{searchQuery}".
              </p>
            ) : null}
            <div className="mt-4 grid gap-4">
              {filteredMatches.map((match) => (
                <article
                  key={match.job.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50/60 p-5 transition"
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
                    {user?.role === "student" ? (
                      <button
                        type="button"
                        onClick={() => requestJobIntro(match.job.id)}
                        className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
                      >
                        Request intro
                      </button>
                    ) : (
                      <button className="rounded-full bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700">
                        Request intro
                      </button>
                    )}
                  </div>
                </article>
              ))}
        </div>
      </section>
        </main>

        <section
          id="ai-matching-panel"
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">
              {user?.role === "student" ? "AI Company Assistant" : "How the AI matching works"}
            </h2>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              Registered company support
            </span>
          </div>

          {user?.role === "student" && (
            <div className="mt-4 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 via-white to-slate-50 p-5 shadow-sm">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Your AI assistant now lives in the floating chat button.
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    Click the glowing helper in the bottom-right corner to ask
                    questions and open the conversation panel.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAssistantPanelOpen(true)}
                  className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                >
                  Open assistant
                </button>
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

        {user?.role === "student" && (
          <div className="fixed bottom-6 right-6 z-50 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3">
            {!assistantPanelOpen && (
              <div className="max-w-xs rounded-2xl border border-white/60 bg-white/95 px-4 py-3 text-sm text-slate-600 shadow-xl backdrop-blur">
                <p className="font-semibold text-slate-900">Ask Career AI</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Get company advice, job suggestions, and profile tips.
                </p>
              </div>
            )}

            {assistantPanelOpen && (
              <div className="w-[min(92vw,28rem)] overflow-hidden rounded-[28px] border border-slate-200 bg-white/95 shadow-2xl backdrop-blur">
                <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-brand-700 px-5 py-4 text-white">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-100">
                        Career AI
                      </p>
                      <h3 className="mt-1 text-lg font-semibold">
                        Your company assistant
                      </h3>
                      <p className="mt-1 text-xs text-slate-200">
                        Ask about matches, jobs, skills, and next steps.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAssistantPanelOpen(false)}
                      className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/20"
                    >
                      Close
                    </button>
                  </div>
                </div>

                <div className="max-h-[28rem] space-y-4 overflow-y-auto bg-gradient-to-b from-slate-50 to-white px-4 py-4">
                  {assistantConversation.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${
                        message.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm shadow-sm ${
                          message.role === "user"
                            ? "rounded-br-md bg-slate-900 text-white"
                            : "rounded-bl-md border border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        <p className="leading-6">{message.content}</p>
                        {message.role === "assistant" && message.quickTips?.length ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {message.quickTips.map((tip) => (
                              <span
                                key={`${message.id}-${tip}`}
                                className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700"
                              >
                                {tip}
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {message.role === "assistant" && message.followUps?.length ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {message.followUps.map((prompt) => (
                              <button
                                key={`${message.id}-${prompt}`}
                                type="button"
                                onClick={() => {
                                  setAssistantPrompt(prompt);
                                  loadStudentAssistant(prompt);
                                }}
                                className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
                              >
                                {prompt}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ))}

                  {assistantLoading && (
                    <div className="flex justify-start">
                      <div className="rounded-3xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
                        Thinking about your best company matches...
                      </div>
                    </div>
                  )}

                  {assistantError ? (
                    <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600">
                      {assistantError}
                    </div>
                  ) : null}

                  {assistantResult ? (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          Live insight
                        </p>
                        <p className="mt-2 text-sm leading-6 text-slate-700">
                          {assistantResult.summary}
                        </p>
                      </div>

                      <div className="grid gap-3">
                        {assistantHighlights.map((company) => (
                          <article
                            key={company.companyUserId}
                            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h4 className="text-sm font-semibold text-slate-900">
                                  {company.companyName}
                                </h4>
                                <p className="mt-1 text-xs text-slate-500">
                                  {company.location} · {company.activeJobs} active job
                                  {company.activeJobs === 1 ? "" : "s"}
                                </p>
                              </div>
                              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                                {company.score}% fit
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-2">
                              {company.matchedSkills.length ? (
                                company.matchedSkills.map((skill) => (
                                  <span
                                    key={`${company.companyUserId}-${skill}`}
                                    className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700"
                                  >
                                    {skill}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-slate-400">
                                  Build more overlapping skills for this company.
                                </span>
                              )}
                            </div>

                            {company.suggestedJobs[0] ? (
                              <div className="mt-3 rounded-2xl bg-slate-50 p-3">
                                <div className="flex items-center justify-between gap-3">
                                  <div>
                                    <p className="text-sm font-semibold text-slate-900">
                                      {company.suggestedJobs[0].title}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                      {company.suggestedJobs[0].location} · {company.suggestedJobs[0].type}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => requestJobIntro(company.suggestedJobs[0].id)}
                                    className="rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-700"
                                  >
                                    Request intro
                                  </button>
                                </div>
                              </div>
                            ) : null}
                          </article>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-slate-200 bg-white px-4 py-4">
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {assistantQuickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => {
                          setAssistantPrompt(prompt);
                          loadStudentAssistant(prompt);
                        }}
                        className="whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex items-end gap-3">
                    <textarea
                      value={assistantPrompt}
                      onChange={(event) => setAssistantPrompt(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          loadStudentAssistant(assistantPrompt);
                        }
                      }}
                      placeholder="Ask Career AI anything about companies, skills, or jobs..."
                      className="min-h-[72px] flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 focus:border-brand-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => loadStudentAssistant(assistantPrompt)}
                      className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
                    >
                      {assistantLoading ? "..." : "Send"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setAssistantPanelOpen((prev) => !prev)}
              className={`group relative flex h-16 w-16 items-center justify-center rounded-full text-sm font-semibold text-white shadow-2xl transition hover:scale-105 ${
                assistantPanelOpen
                  ? "bg-slate-900"
                  : "bg-gradient-to-br from-brand-500 via-violet-500 to-slate-900"
              }`}
            >
              <span className="absolute inset-0 rounded-full bg-white/15 opacity-0 transition group-hover:opacity-100" />
              <span className="relative z-10">AI</span>
            </button>
          </div>
        )}

        {documentViewer.open && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
            <button
              type="button"
              aria-label="Close document viewer overlay"
              className="absolute inset-0"
              onClick={closeDocumentViewer}
            />

            <div className="relative flex h-[min(90vh,52rem)] w-[min(96vw,70rem)] flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-900 px-5 py-4 text-white">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-brand-200">
                    Document Viewer
                  </p>
                  <h3 className="mt-1 text-base font-semibold">
                    {documentViewer.title || "Uploaded Document"}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={documentViewer.src}
                    download
                    className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    Download
                  </a>
                  <button
                    type="button"
                    onClick={closeDocumentViewer}
                    className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    Close
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 bg-slate-100 p-3">
                <div className="flex h-full items-center justify-center overflow-hidden rounded-2xl bg-white shadow-inner">
                  {documentViewer.type === "pdf" ? (
                    <object
                      data={documentViewer.viewSrc}
                      type="application/pdf"
                      className="h-full w-full"
                    >
                      <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
                        <p className="text-base font-semibold text-slate-900">
                          Unable to preview this PDF in the app.
                        </p>
                        <p className="text-sm text-slate-500">
                          You can still download the file using the button above.
                        </p>
                      </div>
                    </object>
                  ) : (
                    <img
                      src={documentViewer.viewSrc || documentViewer.src}
                      alt={documentViewer.title || "Uploaded document"}
                      className="max-h-full max-w-full object-contain"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
