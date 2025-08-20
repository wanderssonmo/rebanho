import { auth, db, storage, fb } from "./firebase.js";

let CURRENT_USER = null;
let TENANT_ID = null;
let ROLE = null;

// Protege a página e carrega tenant
fb.onAuthStateChanged(auth, async (user) => {
  if (!user) return location.href = "./index.html";
  CURRENT_USER = user;
  const usnap = await fb.getDoc(fb.doc(db, "usuarios", user.uid));
  if (!usnap.exists()) return location.href = "./index.html";
  const u = usnap.data();
  TENANT_ID = u.tenantId;
  ROLE = u.role;

  if (!TENANT_ID || TENANT_ID === "root") return location.href = "./admin.html";

  bindAnimals();
  bindMoves();
});

// ---- Animais (CRUD básico) ----
const animalForm = document.getElementById("animalForm");
const animalsTableBody = document.querySelector("#animalsTable tbody");

animalForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const brinco = document.getElementById("brinco").value.trim();
  const raca = document.getElementById("raca").value.trim();
  const sexo = document.getElementById("sexo").value;
  const nascimento = document.getElementById("nascimento").value;
  const pesoInicial = parseFloat(document.getElementById("pesoInicial").value || "0");
  const file = document.getElementById("foto").files[0];

  let photoURL = "";
  if (file) {
    const path = `tenants/${TENANT_ID}/animals/${brinco}-${Date.now()}.jpg`;
    const sref = fb.ref(storage, path);
    await fb.uploadBytes(sref, file);
    photoURL = await fb.getDownloadURL(sref);
  }

  await fb.addDoc(fb.collection(db, "animais"), {
    tenantId: TENANT_ID,
    brinco, raca, sexo, nascimento,
    pesoInicial,
    photoURL,
    createdAt: fb.serverTimestamp()
  });

  // atualiza contador da fazenda (simples)
  const cRef = fb.doc(db, "clientes", TENANT_ID);
  const cSnap = await fb.getDoc(cRef);
  if (cSnap.exists()) {
    const count = (cSnap.data().animalCount || 0) + 1;
    await fb.updateDoc(cRef, { animalCount: count });
  }

  animalForm.reset();
});

function bindAnimals(){
  const q = fb.query(
    fb.collection(db, "animais"),
    fb.where("tenantId", "==", TENANT_ID),
    fb.orderBy("createdAt", "desc")
  );
  fb.onSnapshot(q, (snap) => {
    animalsTableBody.innerHTML = "";
    snap.forEach((doc) => {
      const a = doc.data();
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${a.brinco}</td>
        <td>${a.raca}</td>
        <td>${a.sexo}</td>
        <td>${a.nascimento ?? "-"}</td>
        <td>${a.pesoInicial ?? "-"}</td>
        <td>${a.photoURL ? `<img src="${a.photoURL}" alt="" style="height:48px;border-radius:6px">` : "-"}</td>
        <td>
          <button data-del="${doc.id}">Excluir</button>
        </td>
      `;
      animalsTableBody.appendChild(tr);
    });

    // Bind excluir
    document.querySelectorAll("button[data-del]").forEach(btn=>{
      btn.onclick = async () => {
        const id = btn.getAttribute("data-del");
        await fb.deleteDoc(fb.doc(db, "animais", id));
      };
    });
  });
}

// ---- Movimentações (estoque) ----
const moveForm = document.getElementById("moveForm");
const movesTableBody = document.querySelector("#movesTable tbody");

moveForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const tipo = document.getElementById("movTipo").value;
  const brinco = document.getElementById("movBrinco").value.trim();
  const data = document.getElementById("movData").value;
  const valor = parseFloat(document.getElementById("movValor").value || "0");
  const obs = document.getElementById("movObs").value.trim();

  await fb.addDoc(fb.collection(db, "movimentacoes"), {
    tenantId: TENANT_ID, tipo, brinco, data, valor, obs, createdAt: fb.serverTimestamp()
  });

  // Regras simples de estoque:
  // - compra/nascimento incrementam animalCount (se tiver brinco novo ou nascimento sem brinco definido)
  // - venda/morte decrementam (se brinco existir)
  const cRef = fb.doc(db, "clientes", TENANT_ID);
  const cSnap = await fb.getDoc(cRef);
  if (cSnap.exists()) {
    let count = (cSnap.data().animalCount || 0);
    if (tipo === "compra" || tipo === "nascimento") count++;
    if (tipo === "venda" || tipo === "morte") count = Math.max(0, count - 1);
    await fb.updateDoc(cRef, { animalCount: count });
  }

  moveForm.reset();
});

function bindMoves(){
  const q = fb.query(
    fb.collection(db, "movimentacoes"),
    fb.where("tenantId", "==", TENANT_ID),
    fb.orderBy("createdAt", "desc")
  );
  fb.onSnapshot(q, (snap) => {
    movesTableBody.innerHTML = "";
    snap.forEach((doc) => {
      const m = doc.data();
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${m.data ?? "-"}</td>
        <td>${m.tipo}</td>
        <td>${m.brinco ?? "-"}</td>
        <td>${m.valor ? `R$ ${m.valor.toFixed(2)}` : "-"}</td>
        <td>${m.obs ?? "-"}</td>
      `;
      movesTableBody.appendChild(tr);
    });
  });
}

// Sair
document.getElementById("logoutBtn").addEventListener("click", () => {
  fb.signOut(auth).then(()=>location.href="./index.html");
});
