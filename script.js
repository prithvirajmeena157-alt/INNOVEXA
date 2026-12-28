// ==========================================
// INNOVEXA JOBS
// JAVASCRIPT PART 1/5
// FIREBASE CONFIGURATION AND COMMON FUNCTIONS
// ==========================================

import { initializeApp } from
  "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  updateProfile
} from
  "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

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
  orderBy,
  serverTimestamp
} from
  "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";


// ==========================================
// 1. FIREBASE CONFIGURATION
// ==========================================

const firebaseConfig = {
  apiKey: "AIzaSyDki1O4FWA3pw40f87UmHHiC8I2f-WC3Kw",",
  authDomain: "innovexa-2039c.firebaseapp.com",
  projectId: "innovexa-2039c",
  storageBucket: "innovexa-2039c.firebasestorage.app",
  messagingSenderId: "269631914427",
  appId: "1:269631914427:web:2e37454445db7a34f6049e"
};


// ==========================================
// 2. INITIALIZE FIREBASE
// ==========================================

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);


// ==========================================
// 3. GLOBAL WEBSITE VARIABLES
// ==========================================

let currentUser = null;

let currentUserRole = null;

let currentLanguage = "en";

let editingJobId = null;


// ==========================================
// 4. HTML ELEMENT HELPER
// ==========================================

function $(id) {
  return document.getElementById(id);
}


// ==========================================
// 5. SHOW AND HIDE ELEMENTS
// ==========================================

function show(id) {
  const element = $(id);

  if (element) {
    element.hidden = false;
  }
}


function hide(id) {
  const element = $(id);

  if (element) {
    element.hidden = true;
  }
}


// ==========================================
// 6. MESSAGE HELPER
// ==========================================

function showMessage(id, message, type = "info") {

  const element = $(id);

  if (!element) return;

  element.textContent = message;

  element.className = "form-message " + type;

  element.hidden = false;
}


function clearMessage(id) {

  const element = $(id);

  if (!element) return;

  element.textContent = "";

  element.className = "form-message";

}


// ==========================================
// 7. INPUT VALUE HELPER
// ==========================================

function getValue(id) {

  const element = $(id);

  return element ? element.value.trim() : "";

}


// ==========================================
// 8. HTML SECURITY HELPER
// ==========================================

function escapeHTML(value) {

  return String(value ?? "").replace(
    /[&<>"']/g,
    character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]
  );

}


// ==========================================
// 9. ERROR MESSAGE HELPER
// ==========================================

function getFriendlyError(error) {

  const code = error?.code || "";

  const messages = {

    "auth/email-already-in-use":
      "This email is already registered.",

    "auth/invalid-email":
      "Please enter a valid email address.",

    "auth/weak-password":
      "Please use a stronger password.",

    "auth/invalid-credential":
      "Incorrect email or password.",

    "auth/user-not-found":
      "Account not found.",

    "auth/wrong-password":
      "Incorrect password.",

    "auth/too-many-requests":
      "Too many attempts. Please try again later.",

    "auth/network-request-failed":
      "Network error. Please check your internet connection.",

    "permission-denied":
      "You do not have permission to perform this action."

  };

  return messages[code] ||
    error?.message ||
    "Something went wrong. Please try again.";

}


// ==========================================
// 10. GET USER PROFILE FROM FIRESTORE
// ==========================================

async function getUserProfile(uid) {

  const userRef = doc(db, "users", uid);

  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    return null;
  }

  return snapshot.data();

}


// ==========================================
// 11. CHECK CURRENT USER ROLE
// ==========================================

async function getCurrentUserRole(uid) {

  const profile = await getUserProfile(uid);

  if (!profile || !profile.role) {
    return null;
  }

  if (
    profile.role !== "candidate" &&
    profile.role !== "admin"
  ) {
    return null;
  }

  return profile.role;

}


// ==========================================
// 12. PUBLIC PAGE DISPLAY
// ==========================================

function publicPage() {

  hide("authSection");
  hide("candidateDashboard");
  hide("adminLoginSection");
  hide("adminDashboard");

  show("home");

  show("about");
  show("careers");
  show("contact");

  hide("logoutButton");

}


// ==========================================
// 13. CHECK LOGIN STATUS
// ==========================================

function isLoggedIn() {

  return currentUser !== null;

}


// ==========================================
// 14. CHECK ADMIN STATUS
// ==========================================

function isAdmin() {

  return currentUser !== null &&
    currentUserRole === "admin";

}


// ==========================================
// 15. CHECK CANDIDATE STATUS
// ==========================================

function isCandidate() {

  return currentUser !== null &&
    currentUserRole === "candidate";

}


// ==========================================
// PART 1/5 END
// NEXT: PART 2/5
// ==========================================
  // ==========================================
// INNOVEXA JOBS
// JAVASCRIPT PART 2/5
// REGISTRATION, LOGIN AND AUTHENTICATION
// ==========================================


// ==========================================
// 1. CANDIDATE REGISTRATION
// ==========================================

async function registerCandidate(event) {

  event.preventDefault();

  const name = getValue("userName");
  const email = getValue("userEmail").toLowerCase();
  const mobile = getValue("userMobile");
  const password = $("userPassword")?.value || "";
  const experience = getValue("registerExperience");
  const salary = getValue("registerSalary");

  clearMessage("registerMessage");

  if (
    !name ||
    !email ||
    !mobile ||
    !password ||
    !experience ||
    !salary
  ) {
    showMessage(
      "registerMessage",
      "Please complete all required fields.",
      "error"
    );
    return;
  }

  if (!/^[0-9]{10}$/.test(mobile)) {
    showMessage(
      "registerMessage",
      "Enter a valid 10-digit mobile number.",
      "error"
    );
    return;
  }

  if (password.length < 8) {
    showMessage(
      "registerMessage",
      "Password must contain at least 8 characters.",
      "error"
    );
    return;
  }

  const submitButton = $("candidateRegisterSubmit");

  if (submitButton) submitButton.disabled = true;

  try {

    const credential = await createUserWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = credential.user;

    await updateProfile(user, {
      displayName: name
    });

    await setDoc(doc(db, "users", user.uid), {

      name: name,
      email: email,
      mobile: mobile,
      experience: experience,
      salary: salary,

      role: "candidate",

      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()

    });

    showMessage(
      "registerMessage",
      "Account created successfully. Welcome to INNOVEXA Jobs!",
      "success"
    );

    currentUser = user;
    currentUserRole = "candidate";

    const form = $("candidateRegisterForm");

    if (form) form.reset();

    candidatePage();

  } catch (error) {

    console.error("Registration error:", error);

    showMessage(
      "registerMessage",
      getFriendlyError(error),
      "error"
    );

  } finally {

    if (submitButton) submitButton.disabled = false;

  }

}


// ==========================================
// 2. CANDIDATE LOGIN
// ==========================================

async function loginCandidate(event) {

  event.preventDefault();

  const email = getValue("loginEmail").toLowerCase();
  const password = $("loginPassword")?.value || "";

  clearMessage("loginMessage");

  if (!email || !password) {

    showMessage(
      "loginMessage",
      "Enter your email and password.",
      "error"
    );

    return;
  }

  const submitButton = $("candidateLoginSubmit");

  if (submitButton) submitButton.disabled = true;

  try {

    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = credential.user;

    const role = await getCurrentUserRole(user.uid);

    if (role !== "candidate") {

      await signOut(auth);

      currentUser = null;
      currentUserRole = null;

      showMessage(
        "loginMessage",
        "This account is not registered as a candidate.",
        "error"
      );

      return;
    }

    currentUser = user;
    currentUserRole = role;

    const form = $("candidateLoginForm");

    if (form) form.reset();

    candidatePage();

  } catch (error) {

    console.error("Candidate login error:", error);

    showMessage(
      "loginMessage",
      getFriendlyError(error),
      "error"
    );

  } finally {

    if (submitButton) submitButton.disabled = false;

  }

}


// ==========================================
// 3. ADMIN LOGIN
// ==========================================

async function loginAdmin(event) {

  event.preventDefault();

  const email = getValue("adminEmail").toLowerCase();
  const password = $("adminPassword")?.value || "";

  clearMessage("adminLoginMessage");

  if (!email || !password) {

    showMessage(
      "adminLoginMessage",
      "Enter admin email and password.",
      "error"
    );

    return;
  }

  const submitButton = $("adminLoginSubmit");

  if (submitButton) submitButton.disabled = true;

  try {

    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const user = credential.user;

    const role = await getCurrentUserRole(user.uid);

    if (role !== "admin") {

      await signOut(auth);

      currentUser = null;
      currentUserRole = null;

      showMessage(
        "adminLoginMessage",
        "Access denied. This account is not an authorized administrator.",
        "error"
      );

      return;
    }

    currentUser = user;
    currentUserRole = role;

    const form = $("adminLoginForm");

    if (form) form.reset();

    adminPage();

  } catch (error) {

    console.error("Admin login error:", error);

    showMessage(
      "adminLoginMessage",
      getFriendlyError(error),
      "error"
    );

  } finally {

    if (submitButton) submitButton.disabled = false;

  }

}


// ==========================================
// 4. FORGOT PASSWORD
// ==========================================

async function resetPassword() {

  const email =
    getValue("loginEmail") ||
    getValue("userEmail");

  clearMessage("loginMessage");

  if (!email) {

    showMessage(
      "loginMessage",
      "Enter your registered email address first.",
      "error"
    );

    return;
  }

  try {

    await sendPasswordResetEmail(auth, email);

    showMessage(
      "loginMessage",
      "If an account exists for this email, a password reset link will be sent.",
      "success"
    );

  } catch (error) {

    console.error("Password reset error:", error);

    showMessage(
      "loginMessage",
      getFriendlyError(error),
      "error"
    );

  }

}


// ==========================================
// 5. LOGOUT
// ==========================================

async function logoutUser() {

  try {

    await signOut(auth);

    currentUser = null;
    currentUserRole = null;

    publicPage();

    showMessage(
      "loginMessage",
      "You have logged out successfully.",
      "success"
    );

  } catch (error) {

    console.error("Logout error:", error);

    alert(getFriendlyError(error));

  }

}


// ==========================================
// 6. SAFE ROLE CHECK BEFORE ACTIONS
// ==========================================

async function verifyCurrentRole(expectedRole) {

  if (!auth.currentUser) {
    return false;
  }

  try {

    const actualRole = await getCurrentUserRole(
      auth.currentUser.uid
    );

    currentUser = auth.currentUser;
    currentUserRole = actualRole;

    return actualRole === expectedRole;

  } catch (error) {

    console.error("Role verification error:", error);

    return false;

  }

}


// ==========================================
// PART 2/5 END
// NEXT: PART 3/5
// ==========================================
// ==========================================
// INNOVEXA JOBS
// JAVASCRIPT PART 3/5
// CANDIDATE DASHBOARD AND JOB FUNCTIONS
// ==========================================


// ==========================================
// 1. CANDIDATE DASHBOARD
// ==========================================

function candidatePage() {

  hide("authSection");
  hide("adminLoginSection");
  hide("adminDashboard");

  hide("about");
  hide("careers");
  hide("contact");

  show("home");
  show("candidateDashboard");
  show("logoutButton");

  if ($("candidateWelcome")) {
    $("candidateWelcome").textContent =
      "Welcome, " + (currentUser?.displayName || "Candidate");
  }

  if ($("profileEmail")) {
    $("profileEmail").value = currentUser?.email || "";
  }

  loadCandidateProfile();
  loadPublishedJobs();
  loadApplications();
  loadSavedJobs();
}


// ==========================================
// 2. LOAD CANDIDATE PROFILE
// ==========================================

async function loadCandidateProfile() {

  if (!currentUser || !isCandidate()) return;

  try {

    const profile = await getUserProfile(currentUser.uid);

    if (!profile) {
      showMessage(
        "profileMessage",
        "Candidate profile was not found.",
        "error"
      );
      return;
    }

    if ($("profileName")) {
      $("profileName").value = profile.name || "";
    }

    if ($("profileEmail")) {
      $("profileEmail").value = profile.email || currentUser.email || "";
    }

    if ($("profileMobile")) {
      $("profileMobile").value = profile.mobile || "";
    }

    if ($("profileExperience")) {
      $("profileExperience").value = profile.experience || "";
    }

    if ($("profileSalary")) {
      $("profileSalary").value = profile.salary || "";
    }

  } catch (error) {

    console.error("Profile loading error:", error);

    showMessage(
      "profileMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// 3. UPDATE CANDIDATE PROFILE
// ==========================================

async function updateCandidateProfile(event) {

  event.preventDefault();

  if (!(await verifyCurrentRole("candidate"))) {
    showMessage(
      "profileMessage",
      "Please log in with your candidate account.",
      "error"
    );
    return;
  }

  const name = getValue("profileName");
  const mobile = getValue("profileMobile");
  const experience = getValue("profileExperience");
  const salary = getValue("profileSalary");

  if (!name || !mobile || !experience || !salary) {
    showMessage(
      "profileMessage",
      "Please complete all profile fields.",
      "error"
    );
    return;
  }

  if (!/^[0-9]{10}$/.test(mobile)) {
    showMessage(
      "profileMessage",
      "Enter a valid 10-digit mobile number.",
      "error"
    );
    return;
  }

  try {

    await updateDoc(
      doc(db, "users", currentUser.uid),
      {
        name,
        mobile,
        experience,
        salary,
        updatedAt: serverTimestamp()
      }
    );

    await updateProfile(currentUser, {
      displayName: name
    });

    showMessage(
      "profileMessage",
      "Profile updated successfully.",
      "success"
    );

    if ($("candidateWelcome")) {
      $("candidateWelcome").textContent = "Welcome, " + name;
    }

  } catch (error) {

    console.error("Profile update error:", error);

    showMessage(
      "profileMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// 4. LOAD PUBLISHED JOBS
// ==========================================

async function loadPublishedJobs() {

  const list = $("candidateJobsList");

  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("candidate"))) {
    showMessage(
      "candidateJobsMessage",
      "Please log in to view available jobs.",
      "error"
    );
    return;
  }

  showMessage(
    "candidateJobsMessage",
    "Loading available jobs...",
    "info"
  );

  try {

    const jobsQuery = query(
      collection(db, "jobs"),
      where("status", "==", "published")
    );

    const snapshot = await getDocs(jobsQuery);

    list.replaceChildren();

    if (snapshot.empty) {
      showMessage(
        "candidateJobsMessage",
        "No published jobs are currently available.",
        "info"
      );
      return;
    }

    clearMessage("candidateJobsMessage");

    snapshot.forEach((jobDocument) => {

      const job = jobDocument.data();
      const jobId = jobDocument.id;

      const card = document.createElement("article");

      card.className = "job-card";

      card.innerHTML = `
        <h3>${escapeHTML(job.title)}</h3>
        <p><strong>Company:</strong> ${escapeHTML(job.company)}</p>
        <p><strong>Location:</strong> ${escapeHTML(job.location)}</p>
        <p><strong>Salary:</strong> ${escapeHTML(job.salary)}</p>
        <p>${escapeHTML(job.description)}</p>

        <div class="job-actions">
          <button type="button"
            data-action="apply"
            data-job-id="${escapeHTML(jobId)}">
            Apply Now
          </button>

          <button type="button"
            data-action="save"
            data-job-id="${escapeHTML(jobId)}">
            Save Job
          </button>
        </div>
      `;

      list.appendChild(card);

    });

  } catch (error) {

    console.error("Jobs loading error:", error);

    showMessage(
      "candidateJobsMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// 5. APPLY FOR A JOB
// ==========================================

async function applyForJob(jobId) {

  if (!(await verifyCurrentRole("candidate"))) {
    alert("Please log in as a candidate first.");
    return;
  }

  if (!jobId) return;

  try {

    const jobRef = doc(db, "jobs", jobId);
    const jobSnapshot = await getDoc(jobRef);

    if (!jobSnapshot.exists()) {
      alert("This job is no longer available.");
      return;
    }

    const job = jobSnapshot.data();

    if (job.status !== "published") {
      alert("This job is not currently available.");
      return;
    }

    const applicationId = currentUser.uid + "_" + jobId;

    const applicationRef = doc(
      db,
      "applications",
      applicationId
    );

    const existingApplication = await getDoc(applicationRef);

    if (existingApplication.exists()) {
      alert("You have already applied for this job.");
      return;
    }

    const profile = await getUserProfile(currentUser.uid);

    await setDoc(applicationRef, {

      userId: currentUser.uid,
      userName: profile?.name || currentUser.displayName || "",
      userEmail: currentUser.email || "",
      jobId,
      jobTitle: job.title || "",
      company: job.company || "",
      status: "Submitted",
      appliedAt: serverTimestamp()

    });

    alert("Your application has been submitted successfully.");

    loadApplications();

  } catch (error) {

    console.error("Job application error:", error);

    alert(getFriendlyError(error));

  }
}


// ==========================================
// 6. SAVE A JOB
// ==========================================

async function saveJob(jobId) {

  if (!(await verifyCurrentRole("candidate"))) {
    alert("Please log in as a candidate first.");
    return;
  }

  if (!jobId) return;

  try {

    const jobRef = doc(db, "jobs", jobId);
    const jobSnapshot = await getDoc(jobRef);

    if (!jobSnapshot.exists() ||
        jobSnapshot.data().status !== "published") {
      alert("This job is no longer available.");
      return;
    }

    const savedJobRef = doc(
      db,
      "users",
      currentUser.uid,
      "savedJobs",
      jobId
    );

    const existing = await getDoc(savedJobRef);

    if (existing.exists()) {
      alert("This job is already saved.");
      return;
    }

    await setDoc(savedJobRef, {
      jobId,
      savedAt: serverTimestamp()
    });

    alert("Job saved successfully.");

    loadSavedJobs();

  } catch (error) {

    console.error("Save job error:", error);

    alert(getFriendlyError(error));

  }
}


// ==========================================
// 7. REMOVE A SAVED JOB
// ==========================================

async function removeSavedJob(jobId) {

  if (!(await verifyCurrentRole("candidate"))) return;

  if (!jobId) return;

  try {

    await deleteDoc(
      doc(
        db,
        "users",
        currentUser.uid,
        "savedJobs",
        jobId
      )
    );

    alert("Saved job removed.");

    loadSavedJobs();

  } catch (error) {

    console.error("Remove saved job error:", error);

    alert(getFriendlyError(error));

  }
}


// ==========================================
// 8. LOAD SAVED JOBS
// ==========================================

async function loadSavedJobs() {

  const list = $("savedJobsList");

  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("candidate"))) return;

  showMessage(
    "savedJobsMessage",
    "Loading saved jobs...",
    "info"
  );

  try {

    const savedSnapshot = await getDocs(
      collection(db, "users", currentUser.uid, "savedJobs")
    );

    if (savedSnapshot.empty) {
      showMessage(
        "savedJobsMessage",
        "You have not saved any jobs yet.",
        "info"
      );
      return;
    }

    const jobs = [];

    for (const savedDocument of savedSnapshot.docs) {

      const jobSnapshot = await getDoc(
        doc(db, "jobs", savedDocument.id)
      );

      if (jobSnapshot.exists()) {

        const job = jobSnapshot.data();

        if (job.status === "published") {
          jobs.push({
            id: savedDocument.id,
            ...job
          });
        }

      }

    }

    list.replaceChildren();

    if (jobs.length === 0) {
      showMessage(
        "savedJobsMessage",
        "No saved jobs are currently available.",
        "info"
      );
      return;
    }

    clearMessage("savedJobsMessage");

    jobs.forEach((job) => {

      const card = document.createElement("article");

      card.className = "job-card";

      card.innerHTML = `
        <h3>${escapeHTML(job.title)}</h3>
        <p><strong>Company:</strong> ${escapeHTML(job.company)}</p>
        <p><strong>Location:</strong> ${escapeHTML(job.location)}</p>
        <p><strong>Salary:</strong> ${escapeHTML(job.salary)}</p>

        <div class="job-actions">
          <button type="button"
            data-action="apply"
            data-job-id="${escapeHTML(job.id)}">
            Apply Now
          </button>

          <button type="button"
            data-action="remove-saved"
            data-job-id="${escapeHTML(job.id)}">
            Remove Saved Job
          </button>
        </div>
      `;

      list.appendChild(card);

    });

  } catch (error) {

    console.error("Saved jobs loading error:", error);

    showMessage(
      "savedJobsMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// 9. LOAD CANDIDATE APPLICATIONS
// ==========================================

async function loadApplications() {

  const list = $("myApplicationsList");

  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("candidate"))) return;

  showMessage(
    "applicationsMessage",
    "Loading your applications...",
    "info"
  );

  try {

    const applicationsQuery = query(
      collection(db, "applications"),
      where("userId", "==", currentUser.uid)
    );

    const snapshot = await getDocs(applicationsQuery);

    if (snapshot.empty) {
      showMessage(
        "applicationsMessage",
        "You have not applied for any jobs yet.",
        "info"
      );
      return;
    }

    clearMessage("applicationsMessage");

    snapshot.forEach((applicationDocument) => {

      const application = applicationDocument.data();

      const card = document.createElement("article");

      card.className = "application-card";

      card.innerHTML = `
        <h3>${escapeHTML(application.jobTitle)}</h3>
        <p><strong>Company:</strong> ${escapeHTML(application.company || "Not specified")}</p>
        <p><strong>Status:</strong>
          <span class="application-status">
            ${escapeHTML(application.status || "Submitted")}
          </span>
        </p>
      `;

      list.appendChild(card);

    });

  } catch (error) {

    console.error("Applications loading error:", error);

    showMessage(
      "applicationsMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// PART 3/5 END
// NEXT: PART 4/5
// ==========================================
// ==========================================
// INNOVEXA JOBS
// JAVASCRIPT PART 4/5
// ADMIN DASHBOARD AND JOB MANAGEMENT
// ==========================================


// ==========================================
// 1. ADMIN DASHBOARD
// ==========================================

async function adminPage() {

  if (!(await verifyCurrentRole("admin"))) {
    publicPage();
    return;
  }

  hide("authSection");
  hide("adminLoginSection");
  hide("candidateDashboard");

  hide("about");
  hide("careers");
  hide("contact");

  show("home");
  show("adminDashboard");
  show("logoutButton");

  if ($("adminAccount")) {
    $("adminAccount").textContent =
      currentUser.email || "Administrator";
  }

  await loadAdminJobs();
  await loadAllApplications();
  await loadCandidates();
}


// ==========================================
// 2. LOAD ADMIN JOBS
// ==========================================

async function loadAdminJobs() {

  const list = $("manageJobs");

  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("admin"))) return;

  showMessage("manageJobsMessage", "Loading jobs...", "info");

  try {

    const snapshot = await getDocs(collection(db, "jobs"));

    if (snapshot.empty) {
      showMessage(
        "manageJobsMessage",
        "No jobs have been posted yet.",
        "info"
      );
      return;
    }

    clearMessage("manageJobsMessage");

    snapshot.forEach((jobDocument) => {

      const job = jobDocument.data();
      const jobId = jobDocument.id;

      const card = document.createElement("article");

      card.className = "job-card";

      card.innerHTML = `
        <h3>${escapeHTML(job.title)}</h3>
        <p><strong>Company:</strong> ${escapeHTML(job.company)}</p>
        <p><strong>Location:</strong> ${escapeHTML(job.location)}</p>
        <p><strong>Salary:</strong> ${escapeHTML(job.salary)}</p>
        <p><strong>Status:</strong> ${escapeHTML(job.status)}</p>
        <p>${escapeHTML(job.description)}</p>

        <div class="job-actions">
          <button type="button"
            data-action="edit-job"
            data-job-id="${escapeHTML(jobId)}">
            Edit
          </button>

          <button type="button"
            data-action="delete-job"
            data-job-id="${escapeHTML(jobId)}">
            Delete
          </button>
        </div>
      `;

      list.appendChild(card);

    });

  } catch (error) {

    console.error("Admin jobs loading error:", error);

    showMessage(
      "manageJobsMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// 3. CREATE OR UPDATE JOB
// ==========================================

async function createJob(event) {

  event.preventDefault();

  if (!(await verifyCurrentRole("admin"))) {
    showMessage(
      "publishMessage",
      "Administrator access required.",
      "error"
    );
    return;
  }

  const title = getValue("jobTitle");
  const company = getValue("companyName");
  const location = getValue("jobLocation");
  const salary = getValue("jobSalary");
  const description = getValue("jobDescription");
  const status = getValue("jobStatus") || "published";

  if (!title || !company || !location || !salary || !description) {
    showMessage(
      "publishMessage",
      "Please complete all job fields.",
      "error"
    );
    return;
  }

  if (!["published", "draft"].includes(status)) {
    showMessage(
      "publishMessage",
      "Invalid job status.",
      "error"
    );
    return;
  }

  const submitButton = $("publishJob");

  if (submitButton) submitButton.disabled = true;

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

    const jobId = getValue("editingJobId");

    if (jobId) {

      await updateDoc(
        doc(db, "jobs", jobId),
        jobData
      );

      showMessage(
        "publishMessage",
        "Job updated successfully.",
        "success"
      );

    } else {

      await addDoc(
        collection(db, "jobs"),
        {
          ...jobData,
          createdAt: serverTimestamp(),
          createdBy: currentUser.uid
        }
      );

      showMessage(
        "publishMessage",
        "Job published successfully.",
        "success"
      );

    }

    $("jobForm")?.reset();

    if ($("editingJobId")) {
      $("editingJobId").value = "";
    }

    editingJobId = null;

    if ($("jobFormHeading")) {
      $("jobFormHeading").textContent = "Post a New Job";
    }

    if ($("publishJob")) {
      $("publishJob").textContent = "Publish Job";
    }

    hide("cancelJobEdit");

    await loadAdminJobs();

  } catch (error) {

    console.error("Job save error:", error);

    showMessage(
      "publishMessage",
      getFriendlyError(error),
      "error"
    );

  } finally {

    if (submitButton) submitButton.disabled = false;

  }
}


// ==========================================
// 4. EDIT JOB
// ==========================================

async function editJob(jobId) {

  if (!(await verifyCurrentRole("admin"))) {
    alert("Administrator access required.");
    return;
  }

  if (!jobId) return;

  try {

    const jobRef = doc(db, "jobs", jobId);
    const snapshot = await getDoc(jobRef);

    if (!snapshot.exists()) {
      alert("Job not found.");
      return;
    }

    const job = snapshot.data();

    $("editingJobId").value = jobId;
    $("jobTitle").value = job.title || "";
    $("companyName").value = job.company || "";
    $("jobLocation").value = job.location || "";
    $("jobSalary").value = job.salary || "";
    $("jobDescription").value = job.description || "";
    $("jobStatus").value = job.status || "published";

    editingJobId = jobId;

    $("jobFormHeading").textContent = "Edit Job";
    $("publishJob").textContent = "Update Job";

    show("cancelJobEdit");

    $("jobForm").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {

    console.error("Edit job error:", error);

    alert(getFriendlyError(error));

  }
}


// ==========================================
// 5. CANCEL JOB EDIT
// ==========================================

function cancelJobEdit() {

  $("jobForm")?.reset();

  if ($("editingJobId")) {
    $("editingJobId").value = "";
  }

  editingJobId = null;

  if ($("jobFormHeading")) {
    $("jobFormHeading").textContent = "Post a New Job";
  }

  if ($("publishJob")) {
    $("publishJob").textContent = "Publish Job";
  }

  hide("cancelJobEdit");

  clearMessage("publishMessage");

}


// ==========================================
// 6. DELETE JOB
// ==========================================

async function deleteJob(jobId) {

  if (!(await verifyCurrentRole("admin"))) {
    alert("Administrator access required.");
    return;
  }

  if (!jobId) return;

  const confirmed = confirm(
    "Are you sure you want to delete this job?"
  );

  if (!confirmed) return;

  try {

    await deleteDoc(doc(db, "jobs", jobId));

    showMessage(
      "manageJobsMessage",
      "Job deleted successfully.",
      "success"
    );

    await loadAdminJobs();

  } catch (error) {

    console.error("Delete job error:", error);

    showMessage(
      "manageJobsMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// 7. LOAD ALL APPLICATIONS FOR ADMIN
// ==========================================

async function loadAllApplications() {

  const list = $("adminApplicationsList");

  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("admin"))) return;

  showMessage(
    "adminApplicationsMessage",
    "Loading applications...",
    "info"
  );

  try {

    const snapshot = await getDocs(
      collection(db, "applications")
    );

    if (snapshot.empty) {
      showMessage(
        "adminApplicationsMessage",
        "No applications received yet.",
        "info"
      );
      return;
    }

    clearMessage("adminApplicationsMessage");

    snapshot.forEach((applicationDocument) => {

      const application = applicationDocument.data();
      const applicationId = applicationDocument.id;

      const card = document.createElement("article");

      card.className = "application-card";

      const select = document.createElement("select");

      select.setAttribute("data-status-select", applicationId);

      const statuses = [
        "Submitted",
        "Under Review",
        "Shortlisted",
        "Interview Scheduled",
        "Selected",
        "Rejected"
      ];

      statuses.forEach((status) => {

        const option = document.createElement("option");

        option.value = status;
        option.textContent = status;

        if ((application.status || "Submitted") === status) {
          option.selected = true;
        }

        select.appendChild(option);

      });

      card.innerHTML = `
        <h3>${escapeHTML(application.jobTitle || "Job Application")}</h3>
        <p><strong>Candidate:</strong> ${escapeHTML(application.userName || "Candidate")}</p>
        <p><strong>Email:</strong> ${escapeHTML(application.userEmail || "")}</p>
        <p><strong>Current Status:</strong> ${escapeHTML(application.status || "Submitted")}</p>
      `;

      const updateButton = document.createElement("button");

      updateButton.type = "button";
      updateButton.textContent = "Update Status";
      updateButton.dataset.action = "update-application";
      updateButton.dataset.applicationId = applicationId;

      card.appendChild(select);
      card.appendChild(updateButton);

      list.appendChild(card);

    });

  } catch (error) {

    console.error("Admin applications error:", error);

    showMessage(
      "adminApplicationsMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// 8. UPDATE APPLICATION STATUS
// ==========================================

async function updateApplicationStatus(applicationId, status) {

  if (!(await verifyCurrentRole("admin"))) {
    alert("Administrator access required.");
    return;
  }

  const allowedStatuses = [
    "Submitted",
    "Under Review",
    "Shortlisted",
    "Interview Scheduled",
    "Selected",
    "Rejected"
  ];

  if (!allowedStatuses.includes(status)) {
    alert("Invalid application status.");
    return;
  }

  try {

    await updateDoc(
      doc(db, "applications", applicationId),
      {
        status,
        updatedAt: serverTimestamp()
      }
    );

    showMessage(
      "adminApplicationsMessage",
      "Application status updated successfully.",
      "success"
    );

    await loadAllApplications();

  } catch (error) {

    console.error("Application status update error:", error);

    showMessage(
      "adminApplicationsMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// 9. LOAD REGISTERED CANDIDATES
// ==========================================

async function loadCandidates() {

  const list = $("usersList");

  if (!list) return;

  list.replaceChildren();

  if (!(await verifyCurrentRole("admin"))) return;

  showMessage(
    "usersMessage",
    "Loading candidates...",
    "info"
  );

  try {

    const snapshot = await getDocs(
      query(
        collection(db, "users"),
        where("role", "==", "candidate")
      )
    );

    if (snapshot.empty) {
      showMessage(
        "usersMessage",
        "No registered candidates found.",
        "info"
      );
      return;
    }

    clearMessage("usersMessage");

    snapshot.forEach((userDocument) => {

      const candidate = userDocument.data();

      const card = document.createElement("article");

      card.className = "candidate-card";

      card.innerHTML = `
        <h3>${escapeHTML(candidate.name || "Candidate")}</h3>
        <p><strong>Email:</strong> ${escapeHTML(candidate.email || "")}</p>
        <p><strong>Mobile:</strong> ${escapeHTML(candidate.mobile || "")}</p>
        <p><strong>Experience:</strong> ${escapeHTML(candidate.experience || "")}</p>
        <p><strong>Expected Salary:</strong> ${escapeHTML(candidate.salary || "")}</p>
      `;

      list.appendChild(card);

    });

  } catch (error) {

    console.error("Candidates loading error:", error);

    showMessage(
      "usersMessage",
      getFriendlyError(error),
      "error"
    );

  }
}


// ==========================================
// PART 4/5 END
// NEXT: PART 5/5
// ==========================================
// ==========================================
// INNOVEXA JOBS
// JAVASCRIPT PART 5/5
// EVENT CONNECTION, LANGUAGE AND AUTH SESSION
// ==========================================


// ==========================================
// 1. SHOW CANDIDATE LOGIN
// ==========================================

function openCandidateLogin() {

  publicPage();

  hide("adminLoginSection");
  show("authSection");

  $("authSection")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

}


// ==========================================
// 2. SHOW ADMIN LOGIN
// ==========================================

function openAdminLogin() {

  publicPage();

  hide("authSection");
  show("adminLoginSection");

  $("adminLoginSection")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

}


// ==========================================
// 3. CANDIDATE DASHBOARD TABS
// ==========================================

function connectDashboardTabs() {

  document.querySelectorAll("[data-tab]").forEach(button => {

    button.addEventListener("click", () => {

      if (!isCandidate()) return;

      const targetId = button.dataset.tab;

      const allowedPanels = [
        "profilePanel",
        "candidateJobsPanel",
        "applicationsPanel",
        "savedJobsPanel"
      ];

      if (!allowedPanels.includes(targetId)) return;

      allowedPanels.forEach(id => hide(id));

      show(targetId);

      document.querySelectorAll("[data-tab]").forEach(tab => {
        tab.classList.remove("active");
      });

      button.classList.add("active");

      if (targetId === "candidateJobsPanel") {
        loadPublishedJobs();
      }

      if (targetId === "applicationsPanel") {
        loadApplications();
      }

      if (targetId === "savedJobsPanel") {
        loadSavedJobs();
      }

    });

  });

}


// ==========================================
// 4. CANDIDATE AND ADMIN JOB BUTTONS
// ==========================================

function connectJobActions() {

  document.addEventListener("click", async event => {

    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const jobId = button.dataset.jobId;

    if (action === "apply") {
      await applyForJob(jobId);
    }

    if (action === "save") {
      await saveJob(jobId);
    }

    if (action === "remove-saved") {
      await removeSavedJob(jobId);
    }

    if (action === "edit-job") {
      await editJob(jobId);
    }

    if (action === "delete-job") {
      await deleteJob(jobId);
    }

    if (action === "update-application") {

      const applicationId = button.dataset.applicationId;

      const select = document.querySelector(
        `[data-status-select="${CSS.escape(applicationId)}"]`
      );

      if (select) {
        await updateApplicationStatus(
          applicationId,
          select.value
        );
      }

    }

  });

}


// ==========================================
// 5. LANGUAGE SWITCHING
// ==========================================

function changeLanguage(language) {

  if (!["en", "hi"].includes(language)) {
    language = "en";
  }

  currentLanguage = language;

  document.documentElement.lang = language;

  document.querySelectorAll("[data-en][data-hi]").forEach(element => {

    const translation = element.getAttribute(
      language === "hi" ? "data-hi" : "data-en"
    );

    if (translation !== null) {
      element.textContent = translation;
    }

  });

  const selector = $("languageSelect");

  if (selector) {
    selector.value = language;
  }

  try {
    localStorage.setItem("innovexaLanguage", language);
  } catch (error) {
    console.warn("Language preference could not be saved.");
  }

}


// ==========================================
// 6. MOBILE MENU
// ==========================================

function connectMobileMenu() {

  const menuButton = $("menuToggle");
  const navigation = $("mainNav");

  if (!menuButton || !navigation) return;

  menuButton.addEventListener("click", () => {

    const isOpen = navigation.classList.toggle("menu-open");

    menuButton.setAttribute(
      "aria-expanded",
      String(isOpen)
    );

  });

  navigation.querySelectorAll("a").forEach(link => {

    link.addEventListener("click", () => {

      navigation.classList.remove("menu-open");

      menuButton.setAttribute("aria-expanded", "false");

    });

  });

}


// ==========================================
// 7. NAVIGATION BUTTONS
// ==========================================

function connectNavigation() {

  $("navLoginButton")?.addEventListener(
    "click",
    openCandidateLogin
  );

  $("heroLoginButton")?.addEventListener(
    "click",
    openCandidateLogin
  );

  $("careersLoginButton")?.addEventListener(
    "click",
    openCandidateLogin
  );

  $("candidateShortcut")?.addEventListener("click", () => {

    if (isCandidate()) {
      candidatePage();
    } else {
      openCandidateLogin();
    }

  });

  $("adminShortcut")?.addEventListener("click", () => {

    if (isAdmin()) {
      adminPage();
    } else {
      openAdminLogin();
    }

  });

}


// ==========================================
// 8. FORM AND BUTTON CONNECTIONS
// ==========================================

function connectWebsite() {

  $("candidateRegisterForm")?.addEventListener(
    "submit",
    registerCandidate
  );

  $("candidateLoginForm")?.addEventListener(
    "submit",
    loginCandidate
  );

  $("adminLoginForm")?.addEventListener(
    "submit",
    loginAdmin
  );

  $("profileForm")?.addEventListener(
    "submit",
    updateCandidateProfile
  );

  $("jobForm")?.addEventListener(
    "submit",
    createJob
  );

  $("forgotPasswordButton")?.addEventListener(
    "click",
    resetPassword
  );

  $("logoutButton")?.addEventListener(
    "click",
    logoutUser
  );

  $("candidateLogoutButton")?.addEventListener(
    "click",
    logoutUser
  );

  $("adminLogoutButton")?.addEventListener(
    "click",
    logoutUser
  );

  $("cancelJobEdit")?.addEventListener(
    "click",
    cancelJobEdit
  );

  $("languageSelect")?.addEventListener("change", event => {
    changeLanguage(event.target.value);
  });

  connectDashboardTabs();
  connectJobActions();
  connectNavigation();
  connectMobileMenu();

}


// ==========================================
// 9. RESTORE LOGIN SESSION
// ==========================================

onAuthStateChanged(auth, async user => {

  if (!user) {

    currentUser = null;
    currentUserRole = null;

    publicPage();

    return;

  }

  currentUser = user;

  try {

    const role = await getCurrentUserRole(user.uid);

    if (!role) {

      currentUser = null;
      currentUserRole = null;

      await signOut(auth);

      publicPage();

      showMessage(
        "loginMessage",
        "Your account does not have an authorized role.",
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

    console.error("Session restoration error:", error);

    currentUser = null;
    currentUserRole = null;

    publicPage();

    showMessage(
      "loginMessage",
      "Unable to restore your session. Please log in again.",
      "error"
    );

  }

});


// ==========================================
// 10. WEBSITE INITIALIZATION
// ==========================================

function initializeWebsite() {

  connectWebsite();

  publicPage();

  if ($("currentYear")) {
    $("currentYear").textContent =
      new Date().getFullYear();
  }

  let savedLanguage = "en";

  try {
    savedLanguage =
      localStorage.getItem("innovexaLanguage") || "en";
  } catch (error) {
    console.warn("Saved language is unavailable.");
  }

  changeLanguage(savedLanguage);

}


// ==========================================
// 11. START WEBSITE
// ==========================================

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initializeWebsite,
    { once: true }
  );

} else {

  initializeWebsite();

}


// ==========================================
// JAVASCRIPT PART 5/5 END
// ==========================================
