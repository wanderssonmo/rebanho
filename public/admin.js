import { auth, db, fb } from "./firebase.js";

// Garante que só "owner" acesse esta página
fb.onAuthStateChanged(auth, async (user) => {
  if (!user) return location.href = "./index.html";
  const usnap = await fb.getDoc(fb.doc(db, "usuarios", user.uid));
  if (!usnap.exists() || usnap.data().role !== "owner") {
    return location.href = "./index.html";
  }
});

const createClientForm = document.getElementById("createClientForm");
const linkUserForm = document.getElementById("linkUserForm");
const clientsTableBody = document.querySelector("#clientsTable tbody");
const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", () => fb.signOut(auth).then(()=>location.href="./index.html"));

// Criar cliente manualmente
createClientForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("clientName").value.trim();
  const plan = document.getElementById("plan").value;
  const status = document.getElementById("status").value;

  await fb.addDoc(fb.collection(db, "clientes"), {
    name, plan, status, animalCount: 0, createdAt: fb.serverTimestamp()
  });

  createClientForm.reset();
});

// Vincular usuário existente a cliente e função
linkUserForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const uid = document.getElementById("linkUid").value.trim();
  const tenantId = document.getElementById("linkClientId").value.trim();
  const role = document.getElementById("linkRole").value;

  await fb.setDoc(fb.doc(db, "usuarios", uid), {
    tenantId, role, updatedAt: fb.serverTimestamp()
  }, { merge: true });

  linkUserForm.reset();
});

// Listar clientes
const q = fb.query(fb.collection(db, "clientes"), fb.orderBy("createdAt", "desc"));
fb.onSnapshot(q, (snap) => {
  clientsTableBody.innerHTML = "";
  snap.forEach((doc) => {
    const c = doc.data();
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${doc.id}</td>
      <td>${c.name ?? "-"}</td>
      <td>${c.plan ?? "-"}</td>
      <td>${c.status ?? "-"}</td>
      <td>${c.animalCount ?? 0}</td>
    `;
    clientsTableBody.appendChild(tr);
  });
});
