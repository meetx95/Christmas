const CONFIG = {
  secretCode: "MERRY25",
  hint: "Hint: a festive greeting + the date (example: MERRY25).",
  recipient: "wonderful human",
  sender: "Your Secret Santa",
  message:
    "I hope this Christmas brings you peaceful moments, unexpected laughter, and plenty of reasons to smile. Thank you for being a bright part of this world. May the coming year be full of good stories, brave beginnings, and lovely surprises.",
};

const gate = document.getElementById("gate");
const reveal = document.getElementById("reveal");
const codeInput = document.getElementById("secretCode");
const hint = document.getElementById("hint");
const modal = document.getElementById("letterModal");

hint.textContent = CONFIG.hint;
document.getElementById("recipientInline").textContent = CONFIG.recipient;
document.getElementById("recipientName").textContent = CONFIG.recipient;
document.getElementById("senderName").textContent = CONFIG.sender;
document.getElementById("letterMessage").textContent = CONFIG.message;
document.getElementById("year").textContent = new Date().getFullYear();

function unlock() {
  const entered = codeInput.value.trim().toUpperCase();
  if (entered === CONFIG.secretCode.toUpperCase()) {
    gate.classList.add("hidden");
    reveal.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    hint.textContent = "That code didn't work. Try the hint again ✦";
    hint.classList.add("error");
    codeInput.focus();
  }
}
document.getElementById("unlockBtn").addEventListener("click", unlock);
codeInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") unlock();
});
document.getElementById("openLetter").addEventListener("click", () => {
  modal.classList.remove("hidden");
  document.getElementById("closeLetter").focus();
});
function closeLetter() {
  modal.classList.add("hidden");
}
document.getElementById("closeLetter").addEventListener("click", closeLetter);
document.getElementById("closeBackdrop").addEventListener("click", closeLetter);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeLetter();
});
