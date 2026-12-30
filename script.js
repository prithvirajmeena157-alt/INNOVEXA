import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDki1O4FWA3pw40f87UmHHiC8I2f-WC3Kw",
  authDomain: "innovexa-2039c.firebaseapp.com",
  projectId: "innovexa-2039c",
  storageBucket: "innovexa-2039c.firebasestorage.app",
  messagingSenderId: "269631914427",
  appId: "1:269631914427:web:2e37454445db7a34f6049e"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let currentUser = null;
let currentUserRole = null;
let suppressAuthObserver = false;
let registeringCandidate = false;
let authObserverStarted = false;

const $ = id => document.getElementById(id);
const value = id => $(id)?.value?.trim() || "";

const show = id => {
  if ($(id)) $(id).hidden = false;
};

const hide = id => {
  if ($(id)) $(id).hidden = true;
};

const message = (id, text, type = "info") => {
  const el = $(id);
  if (el) {
    el.textContent = text;
    el.className = `form-message ${type}`;
    el.hidden = !text;
  }
};

const clearMessage = id => message(id, "");

const safe = v =>
  String(v ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[c]));

function friendlyError(error) {
  const code = error?.code || "";

  const messages = {
    "auth/email-already-in-use": "This email is already registered.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Please use a stronger password.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/user-not-found": "Account not found.",
    "auth/wrong-password": "Incorrect password.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network error. Check your internet connection.",
    "permission-denied": "Firestore permission denied. Check your Firebase Rules."
  };

  return messages[code] ||
    error?.message ||
    "Something went wrong. Please try again.";
}

async function getProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

async function getRole(uid) {
  const profile = await getProfile(uid);

  return ["candidate", "admin"].includes(profile?.role)
    ? profile.role
    : null;
}

function publicPage() {
  [
    "authSection",
    "adminLoginSection",
    "candidateDashboard",
    "adminDashboard"
  ].forEach(hide);

  ["home", "about", "careers", "contact"].forEach(show);

  hide("logoutButton");
}

function isCandidate() {
  return !!currentUser && currentUserRole === "candidate";
}

function isAdmin() {
  return !!currentUser && currentUserRole === "admin";
}

function resetCandidateTabs() {
  [
    "profilePanel",
    "candidateJobsPanel",
    "applicationsPanel",
    "savedJobsPanel"
  ].forEach(hide);

  show("profilePanel");

  document.querySelectorAll("[data-tab]").forEach((b, i) => {
    b.classList.toggle("active", i === 0);
  });
}

function candidatePage() {
  if (!isCandidate()) return publicPage();

  [
    "authSection",
    "adminLoginSection",
    "adminDashboard",
    "about",
    "careers",
    "contact"
  ].forEach(hide);

  hide("home");
show("candidateDashboard");
show("logoutButton");

  if ($("candidateWelcome")) {
    $("candidateWelcome").textContent =
      `Welcome, ${currentUser.displayName || "Candidate"}`;
  }

  if ($("profileEmail")) {
    $("profileEmail").value = currentUser.email || "";
  }

  resetCandidateTabs();
  loadCandidateProfile();
}

async function adminPage() {
  if (!isAdmin()) return publicPage();

  [
    "authSection",
    "adminLoginSection",
    "candidateDashboard",
    "about",
    "careers",
    "contact"
  ].forEach(hide);

  hide("home");
  show("adminDashboard");
  show("logoutButton");

  if ($("adminAccount")) {
    $("adminAccount").textContent =
      currentUser.email || "Administrator";
  }

  await Promise.all([
    loadAdminJobs(),
    loadAllApplications(),
    loadCandidates()
  ]);
}

async function loadCandidateProfile() {
  if (!isCandidate()) return;

  try {
    const p = await getProfile(currentUser.uid);

    if (!p) {
      return message(
        "profileMessage",
        "Candidate profile not found. Please contact support.",
        "error"
      );
    }

    $("profileName").value = p.name || currentUser.displayName || "";
    $("profileEmail").value = p.email || currentUser.email || "";
    $("profileMobile").value = p.mobile || "";
    $("profileExperience").value = p.experience || "";
    $("profileSalary").value = p.salary || "";

  } catch (e) {
    message("profileMessage", friendlyError(e), "error");
  }
}
// ==========================================
// CANDIDATE REGISTRATION
// ==========================================

async function registerCandidate(event) {
  event.preventDefault();

  const name = value("userName");
  const email = value("userEmail").toLowerCase();
  const mobile = value("userMobile");
  const password = $("userPassword")?.value || "";
  const experience = value("registerExperience");
  const salary = value("registerSalary");

  clearMessage("registerMessage");

  if (!name || !email || !mobile || !password || !experience || !salary) {
    return message("registerMessage", "Please complete all fields.", "error");
  }

  if (!/^[0-9]{10}$/.test(mobile)) {
    return message("registerMessage", "Enter a valid 10-digit mobile number.", "error");
  }

  if (password.length < 8) {
    return message("registerMessage", "Password must contain at least 8 characters.", "error");
  }

  const button = $("candidateRegisterSubmit");
  if (button) button.disabled = true;

  registeringCandidate = true;
  suppressAuthObserver = true;

  try {
    const credential = await createUserWithEmailAndPassword(
      auth, email, password
    );

    const user = credential.user;

    await updateProfile(user, { displayName: name });

    await setDoc(doc(db, "users", user.uid), {
      name,
      email,
      mobile,
      experience,
      salary,
      role: "candidate",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    currentUser = user;
    currentUserRole = "candidate";

    $("candidateRegisterForm")?.reset();

    candidatePage();

    message(
      "registerMessage",
      "Account created successfully!",
      "success"
    );

  } catch (error) {
    console.error(error);
    message("registerMessage", friendlyError(error), "error");

    if (auth.currentUser) {
      await signOut(auth);
    }

    currentUser = null;
    currentUserRole = null;

  } finally {
    registeringCandidate = false;
    suppressAuthObserver = false;
    if (button) button.disabled = false;
  }
}


// ==========================================
// CANDIDATE LOGIN
// ==========================================

async function loginCandidate(event) {
  event.preventDefault();

  const email = value("loginEmail").toLowerCase();
  const password = $("loginPassword")?.value || "";

  clearMessage("loginMessage");

  if (!email || !password) {
    return message("loginMessage", "Enter email and password.", "error");
  }

  const button = $("candidateLoginSubmit");
  if (button) button.disabled = true;

  suppressAuthObserver = true;

  try {
    const credential = await signInWithEmailAndPassword(
      auth, email, password
    );

    const user = credential.user;
    const role = await getRole(user.uid);

    if (role !== "candidate") {
      await signOut(auth);
      currentUser = null;
      currentUserRole = null;

      return message(
        "loginMessage",
        "This account is not registered as a candidate.",
        "error"
      );
    }

    currentUser = user;
    currentUserRole = role;

    $("candidateLoginForm")?.reset();
    candidatePage();

  } catch (error) {
    console.error(error);
    message("loginMessage", friendlyError(error), "error");

  } finally {
    suppressAuthObserver = false;
    if (button) button.disabled = false;
  }
}


// ==========================================
// ADMIN LOGIN
// ==========================================

async function loginAdmin(event) {
  event.preventDefault();

  const email = value("adminEmail").toLowerCase();
  const password = $("adminPassword")?.value || "";

  clearMessage("adminLoginMessage");

  if (!email || !password) {
    return message("adminLoginMessage", "Enter admin email and password.", "error");
  }

  const button = $("adminLoginSubmit");
  if (button) button.disabled = true;

  suppressAuthObserver = true;

  try {
    const credential = await signInWithEmailAndPassword(
      auth, email, password
    );

    const user = credential.user;
    const role = await getRole(user.uid);

    if (role !== "admin") {
      await signOut(auth);
      currentUser = null;
      currentUserRole = null;

      return message(
        "adminLoginMessage",
        "Access denied. This account is not an administrator.",
        "error"
      );
    }

    currentUser = user;
    currentUserRole = role;

    $("adminLoginForm")?.reset();
    await adminPage();

  } catch (error) {
    console.error(error);
    message("adminLoginMessage", friendlyError(error), "error");

  } finally {
    suppressAuthObserver = false;
    if (button) button.disabled = false;
  }
}


// ==========================================
// FORGOT PASSWORD
// ==========================================

async function resetPassword() {
  const email = value("loginEmail") || value("userEmail");

  if (!email) {
    return message(
      "loginMessage",
      "Enter your registered email address first.",
      "error"
    );
  }

  try {
    await sendPasswordResetEmail(auth, email);

    message(
      "loginMessage",
      "If an account exists, a password reset link will be sent.",
      "success"
    );

  } catch (error) {
    message("loginMessage", friendlyError(error), "error");
  }
}


// ==========================================
// LOGOUT
// ==========================================

async function logoutUser() {
  try {
    await signOut(auth);

    currentUser = null;
    currentUserRole = null;

    publicPage();

    message("loginMessage", "Logged out successfully.", "success");

  } catch (error) {
    alert(friendlyError(error));
  }
}


// ==========================================
// VERIFY ROLE
// ==========================================

async function verifyCurrentRole(expectedRole) {
  if (!auth.currentUser) return false;

  try {
    const role = await getRole(auth.currentUser.uid);

    if (role !== expectedRole) return false;

    currentUser = auth.currentUser;
    currentUserRole = role;

    return true;

  } catch (error) {
    console.error(error);
    return false;
  }
}


// ==========================================
// UPDATE CANDIDATE PROFILE
// ==========================================

async function updateCandidateProfile(event) {
  event.preventDefault();

  if (!(await verifyCurrentRole("candidate"))) {
    return message("profileMessage", "Candidate login required.", "error");
  }

  const name = value("profileName");
  const mobile = value("profileMobile");
  const experience = value("profileExperience");
  const salary = value("profileSalary");

  if (!name || !mobile || !experience || !salary) {
    return message("profileMessage", "Complete all profile fields.", "error");
  }

  if (!/^[0-9]{10}$/.test(mobile)) {
    return message("profileMessage", "Enter a valid 10-digit mobile number.", "error");
  }

  try {
    await updateDoc(doc(db, "users", currentUser.uid), {
      name,
      mobile,
      experience,
      salary,
      updatedAt: serverTimestamp()
    });

    await updateProfile(currentUser, { displayName: name });

    if ($("candidateWelcome")) {
      $("candidateWelcome").textContent = "Welcome, " + name;
    }

    message("profileMessage", "Profile updated successfully.", "success");

  } catch (error) {
    message("profileMessage", friendlyError(error), "error");
  }
}


// ==========================================
// LOAD PUBLISHED JOBS
// ==========================================

async function loadPublishedJobs() {
  const list = $("candidateJobsList");
  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("candidate"))) {
    return message("candidateJobsMessage", "Candidate login required.", "error");
  }

  message("candidateJobsMessage", "Loading jobs...", "info");

  try {
    const snapshot = await getDocs(
      query(collection(db, "jobs"), where("status", "==", "published"))
    );

    if (snapshot.empty) {
      return message("candidateJobsMessage", "No published jobs available.", "info");
    }

    clearMessage("candidateJobsMessage");

    snapshot.forEach(docSnap => {
      const job = docSnap.data();
      const id = docSnap.id;

      const card = document.createElement("article");
      card.className = "job-card";

      card.innerHTML = `
        <h3>${safe(job.title)}</h3>
        <p><strong>Company:</strong> ${safe(job.company)}</p>
        <p><strong>Location:</strong> ${safe(job.location)}</p>
        <p><strong>Salary:</strong> ${safe(job.salary)}</p>
        <p>${safe(job.description)}</p>
        <div class="job-actions">
          <button type="button" data-action="apply" data-job-id="${safe(id)}">Apply Now</button>
          <button type="button" data-action="save" data-job-id="${safe(id)}">Save Job</button>
        </div>
      `;

      list.appendChild(card);
    });

  } catch (error) {
    message("candidateJobsMessage", friendlyError(error), "error");
  }
}


// ==========================================
// APPLY FOR JOB
// ==========================================

async function applyForJob(jobId) {
  if (!(await verifyCurrentRole("candidate"))) {
    return alert("Please log in as a candidate.");
  }

  if (!jobId) return;

  try {
    const jobRef = doc(db, "jobs", jobId);
    const jobSnap = await getDoc(jobRef);

    if (!jobSnap.exists() || jobSnap.data().status !== "published") {
      return alert("This job is no longer available.");
    }

    const applicationId = currentUser.uid + "_" + jobId;
    const applicationRef = doc(db, "applications", applicationId);

    if ((await getDoc(applicationRef)).exists()) {
      return alert("You have already applied for this job.");
    }

    const job = jobSnap.data();
    const profile = await getProfile(currentUser.uid);

    await setDoc(applicationRef, {
      userId: currentUser.uid,
      userName: profile?.name || currentUser.displayName || "",
      userEmail: currentUser.email || "",
      userMobile: profile?.mobile || "",
      userExperience: profile?.experience || "",
      userSalary: profile?.salary || "",
      jobId,
      jobTitle: job.title || "",
      company: job.company || "",
      status: "Submitted",
      appliedAt: serverTimestamp()
    });

    alert("Application submitted successfully.");
    await loadApplications();

  } catch (error) {
    alert(friendlyError(error));
  }
}


// ==========================================
// SAVE JOB
// ==========================================

async function saveJob(jobId) {
  if (!(await verifyCurrentRole("candidate")) || !jobId) return;

  try {
    const jobSnap = await getDoc(doc(db, "jobs", jobId));

    if (!jobSnap.exists() || jobSnap.data().status !== "published") {
      return alert("This job is no longer available.");
    }

    await setDoc(
      doc(db, "users", currentUser.uid, "savedJobs", jobId),
      {
        jobId,
        savedAt: serverTimestamp()
      }
    );

    alert("Job saved successfully!");
    await loadSavedJobs();

  } catch (error) {
    alert(friendlyError(error));
  }
}

// ==========================================
// REMOVE SAVED JOB
// ==========================================

async function removeSavedJob(jobId) {
  if (!(await verifyCurrentRole("candidate")) || !jobId) return;

  try {
    await deleteDoc(
      doc(db, "users", currentUser.uid, "savedJobs", jobId)
    );

    alert("Saved job removed.");
    await loadSavedJobs();

  } catch (error) {
    alert(friendlyError(error));
  }
}


// ==========================================
// LOAD SAVED JOBS
// ==========================================

async function loadSavedJobs() {
  const list = $("savedJobsList");
  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("candidate"))) return;

  message("savedJobsMessage", "Loading saved jobs...", "info");

  try {
    const saved = await getDocs(
      collection(db, "users", currentUser.uid, "savedJobs")
    );

    if (saved.empty) {
      return message("savedJobsMessage", "You have not saved any jobs yet.", "info");
    }

    let count = 0;

    for (const savedDoc of saved.docs) {
      const jobSnap = await getDoc(doc(db, "jobs", savedDoc.id));

      if (!jobSnap.exists() || jobSnap.data().status !== "published") continue;

      const job = jobSnap.data();
      const card = document.createElement("article");

      card.className = "job-card";
      card.innerHTML = `
        <h3>${safe(job.title)}</h3>
        <p><strong>Company:</strong> ${safe(job.company)}</p>
        <p><strong>Location:</strong> ${safe(job.location)}</p>
        <p><strong>Salary:</strong> ${safe(job.salary)}</p>
        <div class="job-actions">
          <button type="button" data-action="apply" data-job-id="${safe(savedDoc.id)}">Apply Now</button>
          <button type="button" data-action="remove-saved" data-job-id="${safe(savedDoc.id)}">Remove Saved Job</button>
        </div>
      `;

      list.appendChild(card);
      count++;
    }

    if (!count) {
      message("savedJobsMessage", "No saved jobs are currently available.", "info");
    } else {
      clearMessage("savedJobsMessage");
    }

  } catch (error) {
    message("savedJobsMessage", friendlyError(error), "error");
  }
}


// ==========================================
// LOAD CANDIDATE APPLICATIONS
// ==========================================

async function loadApplications() {
  const list = $("myApplicationsList");
  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("candidate"))) return;

  message("applicationsMessage", "Loading applications...", "info");

  try {
    const snapshot = await getDocs(
      query(
        collection(db, "applications"),
        where("userId", "==", currentUser.uid)
      )
    );

    if (snapshot.empty) {
      return message("applicationsMessage", "You have not applied for any jobs yet.", "info");
    }

    clearMessage("applicationsMessage");

    snapshot.forEach(docSnap => {
      const app = docSnap.data();
      const card = document.createElement("article");

      card.className = "application-card";
      card.innerHTML = `
        <h3>${safe(app.jobTitle || "Job Application")}</h3>
        <p><strong>Company:</strong> ${safe(app.company || "")}</p>
        <p><strong>Status:</strong> ${safe(app.status || "Submitted")}</p>
      `;

      list.appendChild(card);
    });

  } catch (error) {
    message("applicationsMessage", friendlyError(error), "error");
  }
}
// ==========================================
// ADMIN: LOAD JOBS
// ==========================================

async function loadAdminJobs() {
  const list = $("manageJobs");
  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("admin"))) {
    return message("manageJobsMessage", "Admin login required.", "error");
  }

  message("manageJobsMessage", "Loading jobs...", "info");

  try {
    const snapshot = await getDocs(collection(db, "jobs"));

    if (snapshot.empty) {
      return message("manageJobsMessage", "No jobs found.", "info");
    }

    clearMessage("manageJobsMessage");

    snapshot.forEach(docSnap => {
      const job = docSnap.data();
      const card = document.createElement("article");

      card.className = "job-card";
      card.innerHTML = `
        <h3>${safe(job.title)}</h3>
        <p><strong>Company:</strong> ${safe(job.company)}</p>
        <p><strong>Location:</strong> ${safe(job.location)}</p>
        <p><strong>Salary:</strong> ${safe(job.salary)}</p>
        <p><strong>Status:</strong> ${safe(job.status)}</p>
        <div class="job-actions">
          <button type="button" data-action="edit-job"
            data-job-id="${safe(docSnap.id)}">Edit</button>
          <button type="button" data-action="delete-job"
            data-job-id="${safe(docSnap.id)}">Delete</button>
        </div>
      `;

      list.appendChild(card);
    });

  } catch (error) {
    message("manageJobsMessage", friendlyError(error), "error");
  }
}


// ==========================================
// ADMIN: CREATE / UPDATE JOB
// ==========================================
async function saveAdminJob(event) {
  event.preventDefault();

  if (!(await verifyCurrentRole("admin"))) {
    return message("publishMessage", "Admin login required.", "error");
  }

  const title = value("jobTitle");
  const company = value("companyName");
  const location = value("jobLocation");
  const salary = value("jobSalary");
  const description = value("jobDescription");
  const status = value("jobStatus") || "published";
  const editingId = value("editingJobId");

  if (!title || !company || !location || !salary || !description) {
    return message("publishMessage", "Complete all job fields.", "error");
  }

  if (!["published", "draft"].includes(status)) {
    return message("publishMessage", "Invalid job status.", "error");
  }

  const button = $("publishJob");
  if (button) button.disabled = true;

  try {
    const jobData = {
      title,
      company,
      location,
      salary,
      description,
      status,
      updatedAt: serverTimestamp()
    };

    if (editingId) {
      await updateDoc(doc(db, "jobs", editingId), jobData);
      message("publishMessage", "Job updated successfully.", "success");
    } else {
      await addDoc(collection(db, "jobs"), {
        ...jobData,
        createdAt: serverTimestamp(),
        createdBy: currentUser.uid
      });

      message("publishMessage", "Job posted successfully.", "success");
    }

    $("jobForm")?.reset();

    if ($("editingJobId")) {
      $("editingJobId").value = "";
    }

    if ($("jobFormHeading")) {
      $("jobFormHeading").textContent = "Post a Job";
    }

    await loadAdminJobs();

  } catch (error) {
    message("publishMessage", friendlyError(error), "error");

  } finally {
    if (button) button.disabled = false;
  }
}


// ==========================================
// ADMIN: EDIT JOB
// ==========================================

async function editJob(jobId) {
  if (!(await verifyCurrentRole("admin")) || !jobId) return;

  try {
    const snap = await getDoc(doc(db, "jobs", jobId));

    if (!snap.exists()) {
      return message("publishMessage", "Job not found.", "error");
    }

    const job = snap.data();

    $("editingJobId").value = jobId;
    $("jobTitle").value = job.title || "";
    $("companyName").value = job.company || "";
    $("jobLocation").value = job.location || "";
    $("jobSalary").value = job.salary || "";
    $("jobDescription").value = job.description || "";
    $("jobStatus").value = job.status || "published";

    if ($("jobFormHeading")) {
      $("jobFormHeading").textContent = "Edit Job";
    }

    $("jobForm")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    message("publishMessage", friendlyError(error), "error");
  }
}


// ==========================================
// ADMIN: DELETE JOB
// ==========================================

async function deleteJob(jobId) {
  if (!(await verifyCurrentRole("admin")) || !jobId) return;

  if (!confirm("Are you sure you want to delete this job?")) return;

  try {
    await deleteDoc(doc(db, "jobs", jobId));

    message("manageJobsMessage", "Job deleted successfully.", "success");
    await loadAdminJobs();

  } catch (error) {
    message("manageJobsMessage", friendlyError(error), "error");
  }
}


// ==========================================
// ADMIN: LOAD ALL APPLICATIONS
// ==========================================
async function loadAllApplications() {
  const list = $("adminApplicationsList");
  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("admin"))) {
    return message("adminApplicationsMessage", "Admin login required.", "error");
  }

  message("adminApplicationsMessage", "Loading applications...", "info");

  try {
    const snapshot = await getDocs(collection(db, "applications"));

    let filterBox = $("adminApplicationFilterBox");

    if (snapshot.empty) {
      if (filterBox) filterBox.hidden = true;
      return message("adminApplicationsMessage", "No applications received.", "info");
    }

    if (!filterBox) {
      filterBox = document.createElement("div");
      filterBox.id = "adminApplicationFilterBox";

      const label = document.createElement("label");
      label.htmlFor = "adminApplicationDateFilter";
      label.textContent = "Filter Applications by Date:";

      const dateFilter = document.createElement("input");
      dateFilter.type = "date";
      dateFilter.id = "adminApplicationDateFilter";

      const clearButton = document.createElement("button");
      clearButton.type = "button";
      clearButton.id = "clearApplicationDateFilter";
      clearButton.textContent = "Clear Date Filter";

      filterBox.append(label, dateFilter, clearButton);

      if (!list.parentNode) {
        throw new Error("Applications list container not found.");
      }

      list.parentNode.insertBefore(filterBox, list);
    }

    const dateFilter = $("adminApplicationDateFilter");
    const clearButton = $("clearApplicationDateFilter");

    if (!dateFilter || !clearButton) {
      throw new Error("Application date filter controls not found.");
    }

    filterBox.hidden = false;

    const applications = snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      data: docSnap.data()
    }));

    function renderApplications() {
      const selectedDate = dateFilter.value;
      list.replaceChildren();

      const filtered = applications.filter(item => {
        if (!selectedDate) return true;

        const timestamp = item.data.appliedAt;
        if (typeof timestamp?.toDate !== "function") return false;

        const date = timestamp.toDate();

        if (Number.isNaN(date.getTime())) return false;

        const localDate = [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, "0"),
          String(date.getDate()).padStart(2, "0")
        ].join("-");

        return localDate === selectedDate;
      });

      if (!filtered.length) {
        return message(
          "adminApplicationsMessage",
          "No applications found for this date.",
          "info"
        );
      }

      clearMessage("adminApplicationsMessage");

      filtered.forEach(item => {
        const app = item.data;

        const appliedDate = typeof app.appliedAt?.toDate === "function"
          ? app.appliedAt.toDate().toLocaleString("en-IN")
          : "Not available";

        const card = document.createElement("article");
        card.className = "application-card";

        card.innerHTML = `
          <h3>${safe(app.jobTitle || "Job Application")}</h3>
          <p><strong>Candidate:</strong> ${safe(app.userName || "Not available")}</p>
          <p><strong>Email:</strong> ${safe(app.userEmail || "Not available")}</p>
          <p><strong>Mobile:</strong> ${safe(app.userMobile || "Not available")}</p>
          <p><strong>Experience:</strong> ${safe(app.userExperience || "Not available")}</p>
          <p><strong>Expected Salary:</strong> ${safe(app.userSalary || "Not available")}</p>
          <p><strong>Company:</strong> ${safe(app.company || "Not available")}</p>
          <p><strong>Application Date:</strong> ${safe(appliedDate)}</p>
          <p><strong>Status:</strong> ${safe(app.status || "Submitted")}</p>
          <label>
            Update Status
            <select data-status-select="${safe(item.id)}">
              <option value="Submitted">Submitted</option>
              <option value="Under Review">Under Review</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Rejected">Rejected</option>
              <option value="Selected">Selected</option>
            </select>
          </label>
          <button type="button"
            data-action="update-application"
            data-application-id="${safe(item.id)}">
            Update Status
          </button>
        `;

        list.appendChild(card);

        const select = card.querySelector("[data-status-select]");
        if (select) select.value = app.status || "Submitted";
      });
    }

    dateFilter.onchange = renderApplications;

    clearButton.onclick = () => {
      dateFilter.value = "";
      renderApplications();
    };

    renderApplications();

  } catch (error) {
    message("adminApplicationsMessage", friendlyError(error), "error");
  }
}



// ==========================================
// ADMIN: UPDATE APPLICATION STATUS
// ==========================================

async function updateApplicationStatus(applicationId, status) {
  if (!(await verifyCurrentRole("admin"))) return;

  const allowed = [
    "Submitted",
    "Under Review",
    "Shortlisted",
    "Rejected",
    "Selected"
  ];

  if (!applicationId || !allowed.includes(status)) {
    return message("adminApplicationsMessage", "Invalid application status.", "error");
  }

  try {
    await updateDoc(doc(db, "applications", applicationId), {
      status,
      updatedAt: serverTimestamp()
    });

    message("adminApplicationsMessage", "Application status updated.", "success");
    await loadAllApplications();

  } catch (error) {
    message("adminApplicationsMessage", friendlyError(error), "error");
  }
}


// ==========================================
// ADMIN: LOAD REGISTERED CANDIDATES
// ==========================================

async function loadCandidates() {
  const list = $("usersList");
  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("admin"))) {
    return message("usersMessage", "Admin login required.", "error");
  }

  message("usersMessage", "Loading candidates...", "info");

  try {
    const snapshot = await getDocs(
      query(collection(db, "users"), where("role", "==", "candidate"))
    );

    if (snapshot.empty) {
      return message("usersMessage", "No registered candidates found.", "info");
    }

    clearMessage("usersMessage");

    snapshot.forEach(docSnap => {
      const user = docSnap.data();
      const card = document.createElement("article");

      card.className = "candidate-card";
      card.innerHTML = `
        <h3>${safe(user.name || "Candidate")}</h3>
        <p><strong>Email:</strong> ${safe(user.email)}</p>
        <p><strong>Mobile:</strong> ${safe(user.mobile)}</p>
        <p><strong>Experience:</strong> ${safe(user.experience)}</p>
        <p><strong>Expected Salary:</strong> ${safe(user.salary)}</p>
      `;

      list.appendChild(card);
    });

  } catch (error) {
    message("usersMessage", friendlyError(error), "error");
  }
}


// ==========================================
// OPEN LOGIN SECTIONS
// ==========================================

function openCandidateLogin() {
  [
    "home",
    "about",
    "careers",
    "contact",
    "adminLoginSection",
    "candidateDashboard",
    "adminDashboard"
  ].forEach(hide);

  show("authSection");
  clearMessage("loginMessage");
  clearMessage("registerMessage");
}

function openAdminLogin() {
  [
    "home",
    "about",
    "careers",
    "contact",
    "authSection",
    "candidateDashboard",
    "adminDashboard"
  ].forEach(hide);

  show("adminLoginSection");
  clearMessage("adminLoginMessage");
}


// ==========================================
// CANDIDATE DASHBOARD TABS
// ==========================================
function connectDashboardTabs() {
  document.querySelectorAll("[data-tab]").forEach(button => {
    button.addEventListener("click", async () => {
      if (!(await verifyCurrentRole("candidate"))) {
        return publicPage();
      }

      const tab = button.dataset.tab;

      const panels = [
        "profilePanel",
        "candidateJobsPanel",
        "applicationsPanel",
        "savedJobsPanel"
      ];

      panels.forEach(hide);

      if (!panels.includes(tab)) return;

      show(tab);

      document.querySelectorAll("[data-tab]").forEach(item => {
        item.classList.toggle("active", item === button);
      });

      if (tab === "candidateJobsPanel") await loadPublishedJobs();
      if (tab === "applicationsPanel") await loadApplications();
      if (tab === "savedJobsPanel") await loadSavedJobs();
      if (tab === "profilePanel") await loadCandidateProfile();
    });
  });
}


// ==========================================
// WEBSITE NAVIGATION
// ==========================================

function connectWebsiteNavigation() {
  $("navLoginButton")?.addEventListener("click", openCandidateLogin);
$("navAdminButton")?.addEventListener("click", openAdminLogin);
$("candidateShortcut")?.addEventListener("click", openCandidateLogin);
$("adminShortcut")?.addEventListener("click", openAdminLogin);
$("heroLoginButton")?.addEventListener("click", openCandidateLogin);
$("careersLoginButton")?.addEventListener("click", openCandidateLogin);
  $("logoutButton")?.addEventListener("click", logoutUser);
  $("candidateLogoutButton")?.addEventListener("click", logoutUser);
  $("adminLogoutButton")?.addEventListener("click", logoutUser);

  $("showAdminLogin")?.addEventListener("click", openAdminLogin);
  $("showCandidateLogin")?.addEventListener("click", openCandidateLogin);

  $("backToHome")?.addEventListener("click", () => {
    publicPage();
  });

  $("menuToggle")?.addEventListener("click", () => {
  $("mainNav")?.classList.toggle("menu-open");
});

  document.querySelectorAll("[data-page]").forEach(link => {
    link.addEventListener("click", () => {
      const page = link.dataset.page;

      if (["home", "about", "careers", "contact"].includes(page)) {
        if (currentUserRole) return;
        ["home", "about", "careers", "contact"].forEach(hide);
        show(page);
      }

      $("mainNav")?.classList.remove("active");
    });
  });
}


// ==========================================
// FORM EVENT CONNECTIONS
// ==========================================

function connectForms() {
  $("candidateRegisterForm")?.addEventListener("submit", registerCandidate);
  $("candidateLoginForm")?.addEventListener("submit", loginCandidate);
  $("adminLoginForm")?.addEventListener("submit", loginAdmin);
  $("profileForm")?.addEventListener("submit", updateCandidateProfile);
  $("jobForm")?.addEventListener("submit", saveAdminJob);

  $("forgotPasswordButton")?.addEventListener("click", resetPassword);
  $("cancelJobEdit")?.addEventListener("click", () => {
    $("jobForm")?.reset();

    if ($("editingJobId")) {
      $("editingJobId").value = "";
    }

    if ($("jobFormHeading")) {
      $("jobFormHeading").textContent = "Post a Job";
    }

    clearMessage("publishMessage");
  });
}


// ==========================================
// AUTHENTICATION STATE
// ==========================================

function connectAuthentication() {
  if (authObserverStarted) return;

  authObserverStarted = true;

  onAuthStateChanged(auth, async user => {
    if (suppressAuthObserver) return;

    if (!user) {
      currentUser = null;
      currentUserRole = null;
      publicPage();
      return;
    }

    currentUser = user;

    try {
      const role = await getRole(user.uid);

      if (!role) {
        currentUser = null;
        currentUserRole = null;

        await signOut(auth);

        publicPage();

        message(
          "loginMessage",
          "Your account role was not found. Please contact support.",
          "error"
        );

        return;
      }

      currentUserRole = role;

      if (role === "admin") {
        await adminPage();
      } else {
        candidatePage();
      }

    } catch (error) {
      console.error(error);
      currentUser = null;
      currentUserRole = null;
      publicPage();

      message("loginMessage", friendlyError(error), "error");
    }
  });
}


// ==========================================
// LANGUAGE SWITCHING
// ==========================================

function connectLanguageSwitch() {
  $("languageSelect")?.addEventListener("change", event => {
    const language = event.target.value;

    document.documentElement.lang = language;

    document.querySelectorAll("[data-en][data-hi]").forEach(element => {
      element.textContent =
        language === "hi"
          ? element.dataset.hi
          : element.dataset.en;
    });
  });
}


// ==========================================
// INITIALIZE WEBSITE
// ==========================================
function connectJobActions() {
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;

    if (action === "apply") {
      applyForJob(button.dataset.jobId);
    }
if (action === "save") {
  saveJob(button.dataset.jobId);
}

if (action === "remove-saved") {
  removeSavedJob(button.dataset.jobId);
}
    if (action === "edit-job") {
      editJob(button.dataset.jobId);
    }

    if (action === "delete-job") {
      deleteJob(button.dataset.jobId);
    }

    if (action === "update-application") {
      const card = button.closest(".application-card");
      const select = card?.querySelector("[data-status-select]");

      if (!select) return;

      updateApplicationStatus(
        button.dataset.applicationId,
        select.value
      );
    }
  });
}

function initializeWebsite() {
  connectForms();
  connectDashboardTabs();

connectJobActions();

  connectWebsiteNavigation();
  connectLanguageSwitch();

  publicPage();

  connectAuthentication();
}

initializeWebsite();

