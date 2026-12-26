
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
  getFirestore,
  doc,
  getDoc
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

window.innovexaRegister = async function(email, password) {
  try {
    await createUserWithEmailAndPassword(auth, email, password);
    alert("INNOVEXA account created successfully!");
  } catch (error) {
    alert(error.message);
  }
};

window.innovexaLogin = async function(email, password) {
  try {
    await signInWithEmailAndPassword(auth, email, password);
    alert("Login successful!");
  } catch (error) {
    alert(error.message);
  }
};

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

document.getElementById("adminPanel").style.display = "block";
    alert("INNOVEXA Admin Login Successful!");
  } catch (error) {
    alert(error.message);
  }
};

window.innovexaLogout = async function() {
  await signOut(auth);
  alert("Logged out successfully!");
};

console.log("INNOVEXA Firebase Connected");
