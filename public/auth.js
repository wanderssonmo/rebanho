import { auth, db, fb } from "./firebase.js";

/**
 * MODELO DE DADOS-CHAVE
 * - usuarios/{uid}: { email, role, tenantId, createdAt }
 *   role ∈ ["owner", "client_admin", "staff"]
 *   tenantId = ID do cliente (fazenda). Para o dono do sistema, tenantId = "root".
 * - clientes/{clientId}: { name, plan, status, createdAt, animalCount }
 */

const msg = document.getElementById("msg");

// 1) LOGIN
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    try {
      await fb.signInWithEmailAndPassword(auth, email, password);
      msg.textContent = "✅ Login realizado. Redirecionando…";
      // O redirecionamento acontecerá no onAuthStateChanged
    } catch (err) {
      msg.textContent = "❌ " + err.message;
    }
  });
}

// 2) CADASTRO DE CLIENTE (cria fazenda + usuário client_admin)
const signupClientForm = document.getElementById("signupClientForm");
if (signupClientForm) {
  signupClientForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const farmName = document.getElementById("signupFarmName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value.trim();

    try {
      // a) cria usuário
      const cred = await fb.createUserWithEmailAndPassword(auth, email, password);
      const uid = cred.user.uid;

      // b) cria cliente (fazenda)
      const clientRef = await fb.addDoc(fb.collection(db, "clientes"), {
        name: farmName,
        plan: "starter",
        status: "active",
        animalCount: 0,
        createdAt: fb.serverTimestamp()
      });

      // c) registra usuário com role client_admin e tenantId do cliente criado
      await fb.setDoc(fb.doc(db, "usuarios", uid), {
        email, role: "client_admin", tenantId: clientRef.id, createdAt: fb.serverTimestamp()
      });

      msg.textContent = "✅ Conta criada. Entrando…";
      // usuário já logado após signup
      window.location.href = "./app.html";
    } catch (err) {
      msg.textContent = "❌ " + err.message;
    }
  });
}

// 3) Redirecionamento pós-login com base na role
fb.onAuthStateChanged(auth, async (user) => {
  if (!user) return;
  // busca role/tenant do usuário
  const uref = fb.doc(db, "usuarios", user.uid);
  const usnap = await fb.getDoc(uref);
  if (!usnap.exists()) {
    // Primeiro dono do sistema: ajuste manual (apenas 1x)
    // 👉 Edite aqui o email do dono do sistema na sua primeira subida
    const OWNER_EMAIL = "wandersonmo10@gmail.com";
    if (user.email === OWNER_EMAIL) {
      await fb.setDoc(uref, { email: user.email, role: "owner", tenantId: "root", createdAt: fb.serverTimestamp() });
    } else {
      // usuário sem perfil: volta para login
      return;
    }
  }
  const profile = usnap.exists() ? usnap.data() : { role: "owner" };

  // Se já estamos em uma página interna, não faça nada aqui
  const path = location.pathname;
  if (path.endsWith("index.html") || path.endsWith("/")) {
    if (profile.role === "owner") window.location.href = "./admin.html";
    else window.location.href = "./app.html";
  }
});

// 4) Botão de sair (index pode não ter)
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await fb.signOut(auth);
    window.location.href = "./index.html";
  });
}
