
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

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

window.innovexaLogout = async function() {
  await signOut(auth);
  alert("Logged out successfully!");
};

console.log("INNOVEXA Firebase Connected");

