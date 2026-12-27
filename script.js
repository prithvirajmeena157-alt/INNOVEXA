import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  addDoc,
  getDoc,
  doc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

// FIREBASE CONNECTION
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
let isAdmin = false;

// USER REGISTRATION
window.innovexaRegister = async function(email, password) {
  try {
    await createUserWithEmailAndPassword(auth, email, password);
    alert("Account created successfully!");
  } catch (error) {
    alert(error.message);
  }
};

// USER LOGIN
window.innovexaLogin = async function(email, password) {
  try {
    await signInWithEmailAndPassword(auth, email, password);
    alert("Login successful!");
  } catch (error) {
    alert(error.message);
  }
};

// ADMIN LOGIN
window.innovexaAdminLogin = async function(email, password) {
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const user = credential.user;

    const adminRef = doc(db, "users", user.uid);
    const adminSnap = await getDoc(adminRef);

    if (!adminSnap.exists() || adminSnap.data().role !== "admin") {
      await signOut(auth);
      alert("Access denied. You are not an Admin.");
      return;
    }

    currentUser = user;
    isAdmin = true;

    const panel = document.getElementById("adminPanel");
    if (panel) panel.style.display = "block";

    loadApplications();

    alert("INNOVEXA Admin Login Successful!");

  } catch (error) {
    alert(error.message);
  }
};

// LOGOUT
window.innovexaLogout = async function() {
  try {
    await signOut(auth);
    currentUser = null;
    isAdmin = false;

    const panel = document.getElementById("adminPanel");
    if (panel) panel.style.display = "none";

    alert("Logged out successfully!");
  } catch (error) {
    alert(error.message);
  }
};

// POST NEW JOB
async function postJob() {
  if (!isAdmin) {
    alert("Only Admin can post jobs.");
    return;
  }

  const title = document.getElementById("jobTitle")?.value.trim();
  const company = document.getElementById("companyName")?.value.trim();
  const location = document.getElementById("jobLocation")?.value.trim();
  const salary = document.getElementById("jobSalary")?.value.trim();
  const description = document.getElementById("jobDescription")?.value.trim();

  if (!title || !company || !location || !salary || !description) {
    alert("Please fill all job details.");
    return;
  }

  try {
    await addDoc(collection(db, "jobs"), {
      title,
      company,
      location,
      salary,
      description,
      createdAt: serverTimestamp()
    });

    alert("Job posted successfully!");

    document.getElementById("jobTitle").value = "";
    document.getElementById("companyName").value = "";
    document.getElementById("jobLocation").value = "";
    document.getElementById("jobSalary").value = "";
    document.getElementById("jobDescription").value = "";

  } catch (error) {
    alert("Job posting failed: " + error.message);
  }
}

// SHOW JOBS ON WEBSITE
function loadJobs() {
  const jobsRef = query(
    collection(db, "jobs"),
    orderBy("createdAt", "desc")
  );

  onSnapshot(jobsRef, (snapshot) => {
    const publicJobs = document.getElementById("publicJobs");
    const jobsList = document.getElementById("jobsList");

    if (publicJobs) publicJobs.innerHTML = "";
    if (jobsList) jobsList.innerHTML = "";

    snapshot.forEach((jobDoc) => {
      const job = jobDoc.data();

      const card = document.createElement("div");
      card.style.cssText =
        "background:white;padding:18px;margin:15px 0;border-radius:10px;box-shadow:0 2px 8px #ddd;";

      const heading = document.createElement("h3");
      heading.textContent = job.title || "";

      const company = document.createElement("p");
      company.textContent = "Company: " + (job.company || "");

      const location = document.createElement("p");
      location.textContent = "Location: " + (job.location || "");

      const salary = document.createElement("p");
      salary.textContent = "Salary: " + (job.salary || "");

      const description = document.createElement("p");
      description.textContent = job.description || "";

      card.append(heading, company, location, salary, description);

      const applyButton = document.createElement("button");
      applyButton.textContent = "Apply Now";
      applyButton.addEventListener("click", () => applyForJob(jobDoc.id, job.title));
      card.appendChild(applyButton);

      if (publicJobs) {
        publicJobs.appendChild(card);
      }

      if (jobsList) {
        const adminCard = card.cloneNode(true);

        if (isAdmin) {
          const deleteButton = document.createElement("button");
          deleteButton.textContent = "Delete Job";
          deleteButton.style.marginLeft = "10px";
          deleteButton.addEventListener("click", () => deleteJob(jobDoc.id));
          adminCard.appendChild(deleteButton);
        }

        jobsList.appendChild(adminCard);
      }
    });

    if (snapshot.empty && publicJobs) {
      publicJobs.textContent = "No jobs available right now.";
    }
  }, (error) => {
    console.error("Jobs loading error:", error);
  });
}

// APPLY FOR A JOB
async function applyForJob(jobId, jobTitle) {
  if (!auth.currentUser) {
    alert("Please login first to apply for this job.");
    return;
  }

  const applicantName = prompt("Enter your full name:");
  if (!applicantName || !applicantName.trim()) return;

  const phone = prompt("Enter your mobile number:");
  if (!phone || !phone.trim()) return;

  try {
    await addDoc(collection(db, "applications"), {
      userId: auth.currentUser.uid,
      jobId,
      jobTitle: jobTitle || "",
      applicantName: applicantName.trim(),
      phone: phone.trim(),
      email: auth.currentUser.email || "",
      createdAt: serverTimestamp()
    });

    alert("Your application has been submitted successfully!");

  } catch (error) {
    alert("Application failed: " + error.message);
  }
}

// DELETE JOB
async function deleteJob(jobId) {
  if (!isAdmin) {
    alert("Admin access required.");
    return;
  }

  if (!confirm("Are you sure you want to delete this job?")) return;

  try {
    await deleteDoc(doc(db, "jobs", jobId));
    alert("Job deleted successfully!");
  } catch (error) {
    alert("Delete failed: " + error.message);
  }
}

// SHOW APPLICATIONS TO ADMIN
function loadApplications() {
  if (!isAdmin) return;

  const applicationsList = document.getElementById("applicationsList");
  if (!applicationsList) return;

  onSnapshot(collection(db, "applications"), (snapshot) => {
    applicationsList.innerHTML = "";

    snapshot.forEach((applicationDoc) => {
      const data = applicationDoc.data();

      const item = document.createElement("div");
      item.style.cssText =
        "background:white;padding:15px;margin:10px 0;border-radius:8px;";

      const details = document.createElement("p");
      details.textContent =
        "Name: " + (data.applicantName || "") +
        " | Job: " + (data.jobTitle || "") +
        " | Phone: " + (data.phone || "") +
        " | Email: " + (data.email || "");

      item.appendChild(details);
      applicationsList.appendChild(item);
    });

    if (snapshot.empty) {
      applicationsList.textContent = "No applications received yet.";
    }
  }, (error) => {
    console.error("Applications loading error:", error);
  });
}

// POST JOB BUTTON
const postJobButton = document.getElementById("postJobBtn");
if (postJobButton) {
  postJobButton.addEventListener("click", postJob);
}

// CHECK LOGIN STATUS
onAuthStateChanged(auth, async (user) => {
  currentUser = user;

  if (user) {
    try {
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);

      isAdmin = userSnap.exists() && userSnap.data().role === "admin";

      if (isAdmin) {
        const panel = document.getElementById("adminPanel");
        if (panel) panel.style.display = "block";
        loadApplications();
      }
    } catch (error) {
      console.error("User check failed:", error);
      isAdmin = false;
    }
  } else {
    isAdmin = false;
  }
});

// START WEBSITE
loadJobs();

console.log("INNOVEXA Firebase Connected Successfully!");
