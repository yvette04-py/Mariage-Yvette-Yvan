/* ===== Mariage Yvette & Conjoint — Logique partagée =====
   Stockage: localStorage (démo autonome, sans serveur).
   Toutes les pages du site (invitation.html, index.html) partagent
   la même clé, donc si elles sont ouvertes dans le MÊME navigateur,
   les données restent cohérentes. Pour que les réponses des invités
   arrivent automatiquement à Yvette depuis N'IMPORTE QUEL appareil,
   il faudra brancher un vrai backend (étape suivante possible). */

const STORAGE_KEY = "mariageYvetteData";

function uid() { return Date.now() + Math.floor(Math.random() * 1000); }

function defaultData() {
  return {
    couple: {
      names: "Yvette & Conjoint",
      theme: "Élégant et soft",
      colors: ["Vert sauge", "Champagne", "Blanc"],
      dateMakenene: "",
      dateDouala: "",
      welcomeMessage: "Nous avons la joie de vous convier à célébrer notre union, entourés de ceux qui comptent le plus pour nous.",
      themeColors: { sauge: "#9CAF88", champagne: "#E9D8B4", blanc: "#FFFFFF" }
    },
    faireParts: [],
    guests: [
      { id: 1, name: "Marie Ngo Bilong", side: "Yvette", invitedTo: "both", phone: "699 00 00 00", people: 2, rsvp: "oui", message: "Cousine, allergie arachide", tableId: null },
      { id: 2, name: "Paul Eto'o Fils", side: "Conjoint", invitedTo: "douala", phone: "677 00 00 00", people: 1, rsvp: "attente", message: "", tableId: null }
    ],
    tables: [
      { id: 1, name: "Table 1", seats: 8 },
      { id: 2, name: "Table 2", seats: 8 },
      { id: 3, name: "Table 3", seats: 10 }
    ],
    gifts: [
      { id: 1, name: "Contribution lune de miel", target: 500000, collected: 0 },
      { id: 2, name: "Kit électroménager cuisine", target: 150000, collected: 0 },
      { id: 3, name: "Linge de maison (draps, serviettes)", target: 80000, collected: 0 },
      { id: 4, name: "Vaisselle & art de la table", target: 100000, collected: 0 },
      { id: 5, name: "Décoration maison", target: 120000, collected: 0 }
    ],
    momo: { mtn: "6XX XXX XXX", orange: "6XX XXX XXX", holder: "Yvette M." }
  };
}

function loadData() {
  let data;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) { data = defaultData(); saveData(data); return data; }
    data = JSON.parse(raw);
  } catch (e) {
    data = defaultData(); saveData(data); return data;
  }
  // Rétro-compatibilité : complète les champs ajoutés après la première sauvegarde.
  const def = defaultData();
  if (!data.couple.themeColors) data.couple.themeColors = def.couple.themeColors;
  if (!data.faireParts) data.faireParts = [];
  return data;
}

/* ---------- Thème / palette de couleurs ---------- */
function applyTheme(data) {
  const tc = (data.couple && data.couple.themeColors) || {};
  const root = document.documentElement.style;
  if (tc.sauge) root.setProperty("--sauge", tc.sauge);
  if (tc.champagne) root.setProperty("--champagne", tc.champagne);
  if (tc.blanc) root.setProperty("--blanc", tc.blanc);
}

/* ---------- Compression image (pour stockage local raisonnable) ---------- */
function fileToCompressedDataURL(file, maxDim, quality) {
  maxDim = maxDim || 1000;
  quality = quality || 0.8;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = new Image();
      img.onload = function () {
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round(h * maxDim / w); w = maxDim; }
          else { w = Math.round(w * maxDim / h); h = maxDim; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ---------- Faire-part ---------- */
const CEREMONY_OPTIONS = [
  { value: "traditionnel", label: "Traditionnel (Makenene)" },
  { value: "civil", label: "Civil (Douala)" },
  { value: "religieux", label: "Religieux (Douala)" }
];

function ceremonyTagsLabel(arr) {
  if (!arr || !arr.length) return "—";
  return arr.map(v => {
    const opt = CEREMONY_OPTIONS.find(o => o.value === v);
    return opt ? opt.label : v;
  }).join(", ");
}

function guestMatchesCeremonies(guestInvitedTo, fpCeremonies) {
  if (guestInvitedTo === "both") return true;
  if (guestInvitedTo === "makenene") return fpCeremonies.indexOf("traditionnel") !== -1;
  if (guestInvitedTo === "douala") return fpCeremonies.indexOf("civil") !== -1 || fpCeremonies.indexOf("religieux") !== -1;
  return false;
}

function waLink(phone, message) {
  const digits = (phone || "").replace(/[^0-9]/g, "");
  return "https://wa.me/" + digits + "?text=" + encodeURIComponent(message || "");
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function fmtFCFA(n) {
  return Number(n || 0).toLocaleString("fr-FR") + " FCFA";
}

function toast(msg) {
  let t = document.getElementById("app-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "app-toast";
    t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- Countdown ---------- */
function startCountdown(elId, targetDateStr) {
  const el = document.getElementById(elId);
  if (!el) return;
  if (!targetDateStr) {
    el.innerHTML = '<p style="color:var(--text-light);font-size:0.9rem;">Date à venir — restez connectés !</p>';
    return;
  }
  function render() {
    const now = new Date();
    const target = new Date(targetDateStr);
    let diff = Math.max(0, target - now);
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    el.innerHTML = `
      <div class="countdown">
        <div class="box"><div class="num">${d}</div><div class="lbl">Jours</div></div>
        <div class="box"><div class="num">${h}</div><div class="lbl">Heures</div></div>
        <div class="box"><div class="num">${m}</div><div class="lbl">Min</div></div>
        <div class="box"><div class="num">${s}</div><div class="lbl">Sec</div></div>
      </div>`;
  }
  render();
  setInterval(render, 1000);
}

/* ---------- Guest helpers ---------- */
function guestStats(data) {
  const g = data.guests;
  const totalPeopleConfirmed = g.filter(x => x.rsvp === "oui").reduce((a, b) => a + Number(b.people || 1), 0);
  return {
    total: g.length,
    oui: g.filter(x => x.rsvp === "oui").length,
    attente: g.filter(x => x.rsvp === "attente").length,
    non: g.filter(x => x.rsvp === "non").length,
    totalPeopleConfirmed
  };
}

function giftStats(data) {
  const target = data.gifts.reduce((a, b) => a + Number(b.target || 0), 0);
  const collected = data.gifts.reduce((a, b) => a + Number(b.collected || 0), 0);
  return { target, collected, pct: target ? Math.round((collected / target) * 100) : 0 };
}

function rsvpLabel(v) {
  return v === "oui" ? "Confirmé" : v === "non" ? "Décliné" : "En attente";
}

function invitedToLabel(v) {
  if (v === "makenene") return "Traditionnel (Makenene)";
  if (v === "douala") return "Civil / Religieux (Douala)";
  return "Les deux cérémonies";
}
