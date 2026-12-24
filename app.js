import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  updateProfile,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  addDoc,
  getDocs,
  query,
  where,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_API_KEY,
  authDomain: "christmas-abffb.firebaseapp.com",
  projectId: "christmas-abffb",
  storageBucket: "christmas-abffb.firebasestorage.app",
  messagingSenderId: "1013219654223",
  appId: "1:1013219654223:web:1bfdc92dd3d5f77bf3483a",
  measurementId: "G-2GY6LSC43P",
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

const $ = (id) => document.getElementById(id);
const authView = $("auth-view");
const appView = $("app-view");
const authForm = $("auth-form");
let isRegister = false;
let currentUser = null;
let toastTimer;

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function setMessage(id, message, isError = false) {
  const el = $(id);
  el.textContent = message;
  el.classList.toggle("error", isError);
}
function friendlyError(error) {
  const messages = {
    "auth/email-already-in-use":
      "That email already has an account. Try signing in.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password":
      "Choose a stronger password with at least 6 characters.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/user-not-found": "No account found. Create an account first.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/too-many-requests": "Too many attempts. Please wait and try again.",
    "permission-denied":
      "Firebase blocked this action. Check your Firestore rules.",
  };
  return (
    messages[error.code] ||
    error.message ||
    "Something went wrong. Please try again."
  );
}
function setAuthMode(register) {
  isRegister = register;
  $("auth-title").textContent = register
    ? "Join the celebration"
    : "Welcome back";
  $("auth-subtitle").textContent = register
    ? "Create your account for the friends’ Christmas space."
    : "Sign in to visit your Christmas corner.";
  $("name-label").classList.toggle("hidden", !register);
  $("display-name").classList.toggle("hidden", !register);
  $("display-name").required = register;
  $("password").autocomplete = register ? "new-password" : "current-password";
  $("auth-submit").textContent = register ? "Create account" : "Sign in";
  $("switch-copy").textContent = register ? "Already a member?" : "New here?";
  $("switch-auth").textContent = register ? "Sign in" : "Create an account";
  setMessage("auth-error", "");
}
$("switch-auth").addEventListener("click", () => setAuthMode(!isRegister));

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("auth-submit");
  button.disabled = true;
  setMessage("auth-error", "");
  const email = $("email").value.trim();
  const password = $("password").value;
  try {
    if (isRegister) {
      const displayName = $("display-name").value.trim();
      if (!displayName) throw new Error("Please enter your name.");
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      await updateProfile(credential.user, { displayName });
      await setDoc(doc(db, "users", credential.user.uid), {
        displayName,
        createdAt: serverTimestamp(),
      });
      showToast("Welcome to Christmas Together! 🎄");
    } else {
      await signInWithEmailAndPassword(auth, email, password);
      showToast("You’re signed in. Welcome back!");
    }
    authForm.reset();
  } catch (error) {
    setMessage("auth-error", friendlyError(error), true);
  } finally {
    button.disabled = false;
  }
});

$("logout-btn").addEventListener("click", async () => {
  try {
    await signOut(auth);
    showToast("You have logged out. See you soon!");
  } catch (error) {
    showToast(friendlyError(error));
  }
});

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  if (!user) {
    authView.classList.remove("hidden");
    appView.classList.add("hidden");
    $("logout-btn").classList.add("hidden");
    $("user-label").textContent = "";
    setAuthMode(false);
    return;
  }
  authView.classList.add("hidden");
  appView.classList.remove("hidden");
  $("logout-btn").classList.remove("hidden");
  const displayName = user.displayName || user.email?.split("@")[0] || "friend";
  $("user-label").textContent = displayName;
  $("welcome-name").textContent = displayName;
  $("year").textContent = new Date().getFullYear();
  updateCountdown();
  await ensureUserProfile(user);
  await Promise.all([loadFriends(), loadInbox(), loadWishes()]);
});

async function ensureUserProfile(user) {
  const userRef = doc(db, "users", user.uid);
  await setDoc(
    userRef,
    { displayName: user.displayName || user.email?.split("@")[0] || "Friend" },
    { merge: true },
  );
}

function updateCountdown() {
  const now = new Date();
  let christmas = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
  if (now >= christmas)
    christmas = new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
  const days = Math.ceil((christmas - now) / 86400000);
  $("countdown-text").textContent =
    days === 1 ? "1 day to go" : `${days} days to go`;
}

let friendsCache = [];
async function loadFriends() {
  const snapshot = await getDocs(collection(db, "users"));
  friendsCache = snapshot.docs
    .map((d) => ({ uid: d.id, ...d.data() }))
    .filter((friend) => friend.uid !== currentUser.uid);
  const select = $("recipient");
  select.innerHTML = '<option value="">Choose a friend…</option>';
  friendsCache.forEach((friend) => {
    const option = document.createElement("option");
    option.value = friend.uid;
    option.textContent = friend.displayName || "Friend";
    select.appendChild(option);
  });
  const list = $("friends-list");
  list.replaceChildren();
  const everyone = [
    { uid: currentUser.uid, displayName: currentUser.displayName || "You" },
    ...friendsCache,
  ];
  if (!everyone.length) {
    list.innerHTML = '<p class="empty-state">No members yet.</p>';
    return;
  }
  everyone.forEach((friend) => {
    const chip = document.createElement("div");
    chip.className = "friend-chip";
    const name = document.createElement("span");
    name.textContent = "🎄";
    const label = document.createElement("b");
    label.textContent = friend.displayName || "Friend";
    chip.append(name, label);
    list.appendChild(chip);
  });
  if (!friendsCache.length)
    select.innerHTML =
      '<option value="">Invite a friend to join first</option>';
}

$("secret-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const recipientUid = $("recipient").value;
  const message = $("secret-message").value.trim();
  if (!recipientUid || !message) return;
  const button = $("secret-form").querySelector("button");
  button.disabled = true;
  try {
    await addDoc(collection(db, "secrets"), {
      senderUid: currentUser.uid,
      senderName: currentUser.displayName || "A friend",
      recipientUid,
      message,
      createdAt: serverTimestamp(),
    });
    $("secret-form").reset();
    setMessage("secret-status", "Your surprise has been sent privately. 💌");
    showToast("Secret surprise sent!");
  } catch (error) {
    setMessage("secret-status", friendlyError(error), true);
  } finally {
    button.disabled = false;
  }
});

async function loadInbox() {
  const inboxQuery = query(
    collection(db, "secrets"),
    where("recipientUid", "==", currentUser.uid),
  );
  const sentQuery = query(
    collection(db, "secrets"),
    where("senderUid", "==", currentUser.uid),
  );
  const [received, sent] = await Promise.all([
    getDocs(inboxQuery),
    getDocs(sentQuery),
  ]);
  const items = received.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    kind: "received",
  }));
  const sentItems = sent.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    kind: "sent",
  }));
  const list = $("inbox-list");
  list.replaceChildren();
  if (!items.length && !sentItems.length) {
    list.innerHTML =
      '<p class="empty-state">No surprises yet. Send the first one to a friend!</p>';
    return;
  }
  [...items, ...sentItems]
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
    .forEach((item) => {
      const card = document.createElement("article");
      card.className = "secret-card";
      const meta = document.createElement("div");
      meta.className = "card-meta";
      const from = document.createElement("span");
      from.textContent =
        item.kind === "received"
          ? `💌 From ${item.senderName || "a friend"}`
          : `↗ Sent to ${friendsCache.find((f) => f.uid === item.recipientUid)?.displayName || "a friend"}`;
      const date = document.createElement("span");
      date.textContent = item.createdAt?.toDate
        ? item.createdAt.toDate().toLocaleDateString()
        : "Just now";
      const body = document.createElement("p");
      body.textContent = item.message;
      meta.append(from, date);
      card.append(meta, body);
      list.appendChild(card);
    });
}

$("wish-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = $("wish-message").value.trim();
  if (!message) return;
  const button = $("wish-form").querySelector("button");
  button.disabled = true;
  try {
    await addDoc(collection(db, "wishes"), {
      uid: currentUser.uid,
      displayName: currentUser.displayName || "A friend",
      message,
      createdAt: serverTimestamp(),
    });
    $("wish-form").reset();
    setMessage("wish-status", "Your wish is on the wall. ⭐");
    await loadWishes();
  } catch (error) {
    setMessage("wish-status", friendlyError(error), true);
  } finally {
    button.disabled = false;
  }
});

async function loadWishes() {
  const snapshot = await getDocs(collection(db, "wishes"));
  const wishes = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
  wishes.sort(
    (a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0),
  );
  const list = $("wish-list");
  list.replaceChildren();
  if (!wishes.length) {
    list.innerHTML =
      '<p class="empty-state">The wish wall is waiting for its first message.</p>';
    return;
  }
  wishes.slice(0, 30).forEach((wish) => {
    const card = document.createElement("article");
    card.className = "wish-card";
    const meta = document.createElement("div");
    meta.className = "card-meta";
    const author = document.createElement("span");
    author.textContent = `✨ ${wish.displayName || "A friend"}`;
    const date = document.createElement("span");
    date.textContent = wish.createdAt?.toDate
      ? wish.createdAt.toDate().toLocaleDateString()
      : "Just now";
    const body = document.createElement("p");
    body.textContent = wish.message;
    meta.append(author, date);
    card.append(meta, body);
    list.appendChild(card);
  });
}
