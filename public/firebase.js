// IMPORTANTE: Substitua a config abaixo pelos dados do seu app (Firebase console > Configurações do projeto > Seus apps > Web)
import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signOut, signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import {
  getFirestore, doc, getDoc, setDoc, addDoc, updateDoc,
  collection, query, where, orderBy, onSnapshot, getDocs, deleteDoc, serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import {
  getStorage, ref, uploadBytes, getDownloadURL, deleteObject
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-storage.js";

export const firebaseConfig = {
  apiKey: "AIzaSyCaRJXFHzWo1LtEd9CuATtPdBqvmeVTACo",
  authDomain: "rebanho-bovino-v1.firebaseapp.com",
  projectId: "rebanho-bovino-v1",
  storageBucket: "rebanho-bovino-v1.firebasestorage.app",
  messagingSenderId: "375594666350",
  appId: "1:375594666350:web:cc451b696b0c579e9c597f"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Helpers utilitários disponíveis em outros módulos
export const fb = {
  onAuthStateChanged, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  doc, getDoc, setDoc, addDoc, updateDoc, collection, query, where, orderBy, onSnapshot, getDocs, deleteDoc, serverTimestamp,
  ref, uploadBytes, getDownloadURL, deleteObject
};
