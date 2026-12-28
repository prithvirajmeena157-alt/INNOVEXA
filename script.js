// ==========================================
// INNOVEXA JOBS - SCRIPT.JS
// PART 1/4 - FIREBASE SETUP
// ==========================================

import { initializeApp } from
"https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged
} from
"https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp
} from
"https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

// FIREBASE CONFIGURATION

const firebaseConfig = {
  apiKey: "AIzaSyDki1O4FWA3pw40f87UmHHi8C2I2f-WC3Kw",
  authDomain: "innovexa-2039c.firebaseapp.com",
  projectId: "innovexa-2039c",
  storageBucket: "innovexa-2039c.firebasestorage.app",
  messagingSenderId: "269631914427",
  appId: "1:269631914427:web:2e37454445db7a34f6049e"
};

// INITIALIZE FIREBASE

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// GLOBAL VARIABLES

let currentUser = null;
let currentRole = null;
let currentLanguage = "en";

// SHORTCUT FUNCTION

const $ = (id) => document.getElementById(id);

// SHOW ELEMENT

function show(id) {
  const element = $(id);
  if (element) {
    element.classList.remove("hidden");
  }
}

// HIDE ELEMENT

function hide(id) {
  const element = $(id);
  if (element) {
    element.classList.add("hidden");
  }
}

// SHOW MESSAGE

function showMessage(id, message, type = "error") {
  const element = $(id);

  if (!element) {
    alert(message);
    return;
  }

  element.textContent = message;
  element.className = "message " + type;
  element.classList.remove("hidden");
}

// CLEAR MESSAGE

function clearMessage(id) {
  const element = $(id);

  if (element) {
    element.textContent = "";
    element.classList.add("hidden");
  }
}

// GET INPUT VALUE

function getValue(id) {
  return $(id)?.value?.trim() || "";
}

// SAFE HTML TEXT

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]
  );
}
// ==========================================
// PART 2/4 - AUTHENTICATION
// ==========================================

// PUBLIC PAGE

function publicPage() {
  currentUser = null;
  currentRole = null;

  show("authSection");
  show("navLoginButton");

  hide("candidateDashboard");
  hide("adminDashboard");
  hide("adminLoginSection");
  hide("logoutButton");

  if ($("mainNav")) {
    $("mainNav").classList.remove("active");
  }
}

// CANDIDATE DASHBOARD

function candidatePage() {
  show("candidateDashboard");
  hide("authSection");
  hide("adminDashboard");
  hide("adminLoginSection");

  show("logoutButton");
  hide("navLoginButton");

  loadCandidateProfile();
  loadPublishedJobs();
  loadApplications();
  loadSavedJobs();
}

// ADMIN DASHBOARD

function adminPage() {
  show("adminDashboard");
  hide("authSection");
  hide("candidateDashboard");
  hide("adminLoginSection");

  show("logoutButton");
  hide("navLoginButton");

  loadAdminJobs();
  loadAllApplications();
  loadCandidates();
}

// CANDIDATE REGISTRATION

async function registerCandidate(event) {
  event?.preventDefault();

  const name = getValue("registerName");
  const email = getValue("registerEmail");
  const password = getValue("registerPassword");

  if (!name || !email || !password) {
    showMessage(
      "registerMessage",
      "Please fill all required fields."
    );
    return;
  }

  if (password.length < 6) {
    showMessage(
      "registerMessage",
      "Password must be at least 6 characters."
    );
    return;
  }

  try {
    const result = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    await setDoc(
      doc(db, "users", result.user.uid),
      {
        name: name,
        email: email,
        role: "candidate",
        createdAt: serverTimestamp()
      }
    );

    currentUser = result.user;
    currentRole = "candidate";

    candidatePage();

  } catch (error) {
    showMessage(
      "registerMessage",
      error.message
    );
  }
}

// CANDIDATE LOGIN

async function loginCandidate(event) {
  event?.preventDefault();

  const email = getValue("loginEmail");
  const password = getValue("loginPassword");

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const profile = await getDoc(
      doc(db, "users", result.user.uid)
    );

    if (!profile.exists() ||
        profile.data().role !== "candidate") {
      await signOut(auth);

      showMessage(
        "loginMessage",
        "Candidate account not found."
      );
      return;
    }

    currentUser = result.user;
    currentRole = "candidate";

    candidatePage();

  } catch (error) {
    showMessage(
      "loginMessage",
      error.message
    );
  }
}

// ADMIN LOGIN

async function loginAdmin(event) {
  event?.preventDefault();

  const email = getValue("adminEmail");
  const password = getValue("adminPassword");

  try {
    const result = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const profile = await getDoc(
      doc(db, "users", result.user.uid)
    );

    if (!profile.exists() ||
        profile.data().role !== "admin") {
      await signOut(auth);

      showMessage(
        "adminMessage",
        "Admin access denied."
      );
      return;
    }

    currentUser = result.user;
    currentRole = "admin";

    adminPage();

  } catch (error) {
    showMessage(
      "adminMessage",
      error.message
    );
  }
}

// PASSWORD RESET

async function resetPassword() {
  const email = getValue("loginEmail");

  if (!email) {
    showMessage(
      "loginMessage",
      "Enter your email address first."
    );
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);

    showMessage(
      "loginMessage",
      "Password reset email sent.",
      "success"
    );

  } catch (error) {
    showMessage(
      "loginMessage",
      error.message
    );
  }
}

// LOGOUT

async function logoutUser() {
  await signOut(auth);
  publicPage();
}
// ==========================================
// PART 3/4 - CANDIDATE FEATURES
// ==========================================

// LOAD CANDIDATE PROFILE

async function loadCandidateProfile() {
  if (!currentUser) return;

  try {
    const profile = await getDoc(
      doc(db, "users", currentUser.uid)
    );

    if (!profile.exists()) return;

    const data = profile.data();

    if ($("profileName")) {
      $("profileName").value = data.name || "";
    }

    if ($("profileEmail")) {
      $("profileEmail").value = data.email || "";
    }

    if ($("profilePhone")) {
      $("profilePhone").value = data.phone || "";
    }

    if ($("profileCity")) {
      $("profileCity").value = data.city || "";
    }

  } catch (error) {
    console.error("Profile error:", error);
  }
}

// UPDATE CANDIDATE PROFILE

async function updateCandidateProfile(event) {
  event?.preventDefault();

  if (!currentUser || currentRole !== "candidate") return;

  try {
    await updateDoc(
      doc(db, "users", currentUser.uid),
      {
        name: getValue("profileName"),
        phone: getValue("profilePhone"),
        city: getValue("profileCity")
      }
    );

    showMessage(
      "profileMessage",
      "Profile updated successfully.",
      "success"
    );

  } catch (error) {
    showMessage("profileMessage", error.message);
  }
}

// LOAD PUBLISHED JOBS

async function loadPublishedJobs() {
  if (!currentUser || currentRole !== "candidate") return;

  const container = $("jobsList");
  if (!container) return;

  container.innerHTML = "Loading jobs...";

  try {
    const jobsQuery = query(
      collection(db, "jobs"),
      where("status", "==", "published")
    );

    const snapshot = await getDocs(jobsQuery);

    container.innerHTML = "";

    if (snapshot.empty) {
      container.textContent = "No jobs available right now.";
      return;
    }

    snapshot.forEach((jobDoc) => {
      const job = jobDoc.data();

      const card = document.createElement("div");
      card.className = "job-card";

      card.innerHTML = `
        <h3>${escapeHTML(job.title)}</h3>
        <p>${escapeHTML(job.company)}</p>
        <p>${escapeHTML(job.location)}</p>
        <p>${escapeHTML(job.salary)}</p>
        <p>${escapeHTML(job.description)}</p>
        <button type="button"
          onclick="applyForJob('${jobDoc.id}')">
          Apply Now
        </button>
        <button type="button"
          class="secondary-button"
          onclick="saveJob('${jobDoc.id}')">
          Save Job
        </button>
      `;

      container.appendChild(card);
    });

  } catch (error) {
    container.textContent = "Unable to load jobs: " + error.message;
  }
}

// APPLY FOR A JOB

async function applyForJob(jobId) {
  if (!currentUser || currentRole !== "candidate") return;

  try {
    const jobRef = doc(db, "jobs", jobId);
    const jobSnapshot = await getDoc(jobRef);

    if (!jobSnapshot.exists() ||
        jobSnapshot.data().status !== "published") {
      alert("This job is no longer available.");
      return;
    }

    const applicationId = currentUser.uid + "_" + jobId;
    const applicationRef = doc(
      db, "applications", applicationId
    );

    const existing = await getDoc(applicationRef);

    if (existing.exists()) {
      alert("You have already applied for this job.");
      return;
    }

    await setDoc(applicationRef, {
      userId: currentUser.uid,
      jobId: jobId,
      jobTitle: jobSnapshot.data().title || "",
      status: "Submitted",
      appliedAt: serverTimestamp()
    });

    alert("Application submitted successfully!");
    loadApplications();

  } catch (error) {
    alert("Application failed: " + error.message);
  }
}

// SAVE A JOB

async function saveJob(jobId) {
  if (!currentUser || currentRole !== "candidate") return;

  try {
    await setDoc(
      doc(db, "users", currentUser.uid, "savedJobs", jobId),
      {
        jobId: jobId,
        savedAt: serverTimestamp()
      }
    );

    alert("Job saved successfully!");
    loadSavedJobs();

  } catch (error) {
    alert("Unable to save job: " + error.message);
  }
}

// LOAD SAVED JOBS

async function loadSavedJobs() {
  if (!currentUser || currentRole !== "candidate") return;

  const container = $("savedJobsList");
  if (!container) return;

  try {
    const snapshot = await getDocs(
      collection(db, "users", currentUser.uid, "savedJobs")
    );

    container.innerHTML = "";

    if (snapshot.empty) {
      container.textContent = "No saved jobs yet.";
      return;
    }

    for (const savedDoc of snapshot.docs) {
      const jobSnapshot = await getDoc(
        doc(db, "jobs", savedDoc.id)
      );

      if (!jobSnapshot.exists()) continue;

      const job = jobSnapshot.data();

      if (job.status !== "published") continue;

      const item = document.createElement("div");
      item.className = "job-card";

      item.innerHTML = `
        <h3>${escapeHTML(job.title)}</h3>
        <p>${escapeHTML(job.company)}</p>
        <p>${escapeHTML(job.location)}</p>
        <button type="button"
          onclick="removeSavedJob('${savedDoc.id}')">
          Remove
        </button>
      `;

      container.appendChild(item);
    }

  } catch (error) {
    container.textContent = "Unable to load saved jobs.";
  }
}

// REMOVE SAVED JOB

async function removeSavedJob(jobId) {
  if (!currentUser || currentRole !== "candidate") return;

  try {
    await deleteDoc(
      doc(db, "users", currentUser.uid, "savedJobs", jobId)
    );

    loadSavedJobs();

  } catch (error) {
    alert(error.message);
  }
}

// LOAD MY APPLICATIONS

async function loadApplications() {
  if (!currentUser || currentRole !== "candidate") return;

  const container = $("myApplicationsList");
  if (!container) return;

  try {
    const applicationsQuery = query(
      collection(db, "applications"),
      where("userId", "==", currentUser.uid)
    );

    const snapshot = await getDocs(applicationsQuery);

    container.innerHTML = "";

    if (snapshot.empty) {
      container.textContent = "You have not applied for any jobs yet.";
      return;
    }

    snapshot.forEach((applicationDoc) => {
      const application = applicationDoc.data();

      const item = document.createElement("div");
      item.className = "job-card";

      item.innerHTML = `
        <h3>${escapeHTML(application.jobTitle)}</h3>
        <p>Status: ${escapeHTML(application.status)}</p>
      `;

      container.appendChild(item);
    });

  } catch (error) {
    container.textContent = "Unable to load applications.";
  }
}
// ==========================================
// PART 4/4 - ADMIN, LANGUAGE AND STARTUP
// ==========================================

// LOAD ALL JOBS FOR ADMIN

async function loadAdminJobs() {
  if (currentRole !== "admin") return;

  const container = $("adminJobsList");
  if (!container) return;

  try {
    const snapshot = await getDocs(collection(db, "jobs"));
    container.innerHTML = "";

    if (snapshot.empty) {
      container.textContent = "No jobs posted yet.";
      return;
    }

    snapshot.forEach((jobDoc) => {
      const job = jobDoc.data();
      const item = document.createElement("div");
      item.className = "job-card";

      item.innerHTML = `
        <h3>${escapeHTML(job.title)}</h3>
        <p>${escapeHTML(job.company)}</p>
        <p>${escapeHTML(job.location)}</p>
        <p>Status: ${escapeHTML(job.status)}</p>
        <button type="button"
          onclick="editJob('${jobDoc.id}')">Edit</button>
        <button type="button"
          class="danger-button"
          onclick="deleteJob('${jobDoc.id}')">Delete</button>
      `;

      container.appendChild(item);
    });

  } catch (error) {
    container.textContent = error.message;
  }
}

// POST NEW JOB

async function createJob(event) {
  event?.preventDefault();

  if (currentRole !== "admin") return;

  const title = getValue("jobTitle");
  const company = getValue("jobCompany");
  const location = getValue("jobLocation");
  const salary = getValue("jobSalary");
  const description = getValue("jobDescription");
  const status = getValue("jobStatus") || "published";

  if (!title || !company || !location || !description) {
    showMessage("jobMessage", "Please fill all required fields.");
    return;
  }

  try {
    await addDoc(collection(db, "jobs"), {
      title,
      company,
      location,
      salary,
      description,
      status,
      createdAt: serverTimestamp(),
      createdBy: currentUser.uid
    });

    showMessage("jobMessage", "Job posted successfully.", "success");

    $("jobForm")?.reset();
    loadAdminJobs();

  } catch (error) {
    showMessage("jobMessage", error.message);
  }
}

// EDIT JOB

async function editJob(jobId) {
  if (currentRole !== "admin") return;

  try {
    const reference = doc(db, "jobs", jobId);
    const snapshot = await getDoc(reference);

    if (!snapshot.exists()) return;

    const job = snapshot.data();

    const title = prompt("Job title:", job.title || "");
    if (title === null) return;

    const company = prompt("Company:", job.company || "");
    if (company === null) return;

    const location = prompt("Location:", job.location || "");
    if (location === null) return;

    const salary = prompt("Salary:", job.salary || "");
    if (salary === null) return;

    const description = prompt("Description:", job.description || "");
    if (description === null) return;

    await updateDoc(reference, {
      title,
      company,
      location,
      salary,
      description,
      updatedAt: serverTimestamp()
    });

    loadAdminJobs();

  } catch (error) {
    alert(error.message);
  }
}

// DELETE JOB

async function deleteJob(jobId) {
  if (currentRole !== "admin") return;

  if (!confirm("Are you sure you want to delete this job?")) {
    return;
  }

  try {
    await deleteDoc(doc(db, "jobs", jobId));
    loadAdminJobs();

  } catch (error) {
    alert(error.message);
  }
}

// LOAD ALL APPLICATIONS FOR ADMIN

async function loadAllApplications() {
  if (currentRole !== "admin") return;

  const container = $("adminApplicationsList");
  if (!container) return;

  try {
    const snapshot = await getDocs(collection(db, "applications"));
    container.innerHTML = "";

    if (snapshot.empty) {
      container.textContent = "No applications received yet.";
      return;
    }

    snapshot.forEach((applicationDoc) => {
      const application = applicationDoc.data();
      const item = document.createElement("div");
      item.className = "job-card";

      item.innerHTML = `
        <h3>${escapeHTML(application.jobTitle)}</h3>
        <p>Candidate ID: ${escapeHTML(application.userId)}</p>
        <p>Status: ${escapeHTML(application.status)}</p>
        <select id="status-${applicationDoc.id}">
          <option value="Submitted">Submitted</option>
          <option value="Under Review">Under Review</option>
          <option value="Shortlisted">Shortlisted</option>
          <option value="Rejected">Rejected</option>
          <option value="Selected">Selected</option>
        </select>
        <button type="button"
          onclick="updateApplicationStatus('${applicationDoc.id}')">
          Update Status
        </button>
      `;

      container.appendChild(item);

      const select = $("status-" + applicationDoc.id);
      if (select) select.value = application.status || "Submitted";
    });

  } catch (error) {
    container.textContent = error.message;
  }
}

// UPDATE APPLICATION STATUS

async function updateApplicationStatus(applicationId) {
  if (currentRole !== "admin") return;

  const select = $("status-" + applicationId);
  if (!select) return;

  try {
    await updateDoc(
      doc(db, "applications", applicationId),
      {
        status: select.value,
        updatedAt: serverTimestamp()
      }
    );

    alert("Application status updated.");
  } catch (error) {
    alert(error.message);
  }
}

// LOAD CANDIDATES

async function loadCandidates() {
  if (currentRole !== "admin") return;

  const container = $("candidatesList");
  if (!container) return;

  try {
    const snapshot = await getDocs(collection(db, "users"));
    container.innerHTML = "";

    snapshot.forEach((userDoc) => {
      const user = userDoc.data();

      if (user.role !== "candidate") return;

      const item = document.createElement("div");
      item.className = "job-card";

      item.innerHTML = `
        <h3>${escapeHTML(user.name)}</h3>
        <p>${escapeHTML(user.email)}</p>
        <p>${escapeHTML(user.phone || "")}</p>
        <p>${escapeHTML(user.city || "")}</p>
      `;

      container.appendChild(item);
    });

  } catch (error) {
    container.textContent = error.message;
  }
}

// HINDI / ENGLISH LANGUAGE

function changeLanguage(language) {
  currentLanguage = language;

  document.documentElement.lang = language;

  document.querySelectorAll("[data-en][data-hi]").forEach((element) => {
    element.textContent =
      language === "hi"
        ? element.dataset.hi
        : element.dataset.en;
  });

  const selector = $("languageSelector");
  if (selector) selector.value = language;
}

// CONNECT BUTTONS AND FORMS

function connectWebsite() {
  $("registerForm")?.addEventListener("submit", registerCandidate);
  $("loginForm")?.addEventListener("submit", loginCandidate);
  $("adminLoginForm")?.addEventListener("submit", loginAdmin);
  $("profileForm")?.addEventListener("submit", updateCandidateProfile);
  $("jobForm")?.addEventListener("submit", createJob);

  $("logoutButton")?.addEventListener("click", logoutUser);

  $("resetPasswordButton")?.addEventListener("click", resetPassword);

  $("languageSelector")?.addEventListener("change", (event) => {
    changeLanguage(event.target.value);
  });
}

// CHECK LOGIN STATE

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    publicPage();
    return;
  }

  try {
    const profile = await getDoc(doc(db, "users", user.uid));

    if (!profile.exists()) {
      await signOut(auth);
      publicPage();
      return;
    }

    const role = profile.data().role;

    currentUser = user;
    currentRole = role;

    if (role === "admin") {
      adminPage();
    } else if (role === "candidate") {
      candidatePage();
    } else {
      await signOut(auth);
      publicPage();
    }

  } catch (error) {
    console.error("Login check failed:", error);
    publicPage();
  }
});

// START WEBSITE

document.addEventListener("DOMContentLoaded", () => {
  connectWebsite();

  const year = $("currentYear");
  if (year) year.textContent = new Date().getFullYear();

  publicPage();
});

// MAKE FUNCTIONS AVAILABLE TO HTML BUTTONS

Object.assign(window, {
  registerCandidate,
  loginCandidate,
  loginAdmin,
  logoutUser,
  resetPassword,
  updateCandidateProfile,
  applyForJob,
  saveJob,
  removeSavedJob,
  createJob,
  editJob,
  deleteJob,
  updateApplicationStatus,
  changeLanguage
});
