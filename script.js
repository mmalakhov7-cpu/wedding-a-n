const nav = document.querySelector(".main-nav");
const navToggle = document.querySelector("[data-nav-toggle]");
const dressOpenButton = document.querySelector("[data-dress-open]");
const dressOpenButtons = document.querySelectorAll("[data-dress-open]");
const dressDialog = document.querySelector("[data-dress-dialog]");
const dressDialogPanel = dressDialog?.querySelector(".dress-dialog__panel");
const dressCloseButtons = document.querySelectorAll("[data-dress-close]");
const absenceDialog = document.querySelector("[data-absence-dialog]");
const absenceDialogPanel = absenceDialog?.querySelector(".absence-dialog__panel");
const absenceCloseButtons = document.querySelectorAll("[data-absence-close]");
const absenceImage = document.querySelector("[data-absence-image]");
const absenceKicker = document.querySelector("[data-absence-kicker]");
const absenceTitle = document.querySelector("[data-absence-title]");
const absenceMessage = document.querySelector("[data-absence-message]");
const submitDialog = document.querySelector("[data-submit-dialog]");
const submitDialogKicker = document.querySelector("[data-submit-kicker]");
const submitDialogTitle = document.querySelector("[data-submit-title]");
const submitDialogMessage = document.querySelector("[data-submit-message]");
const runawayChoice = document.querySelector("[data-runaway-choice]");
const copyCoordsButton = document.querySelector("[data-copy-coords]");
const copyStatus = document.querySelector("[data-copy-status]");
const guestGate = document.querySelector("[data-guest-gate]");
const guestGatePanel = guestGate?.querySelector(".guest-gate__panel");
const guestForm = document.querySelector("[data-guest-form]");
const guestFirstNameInput = document.querySelector("[data-guest-first-name]");
const guestLastNameInput = document.querySelector("[data-guest-last-name]");
const guestStatus = document.querySelector("[data-guest-status]");
const guestGreetingTarget = document.querySelector("[data-guest-greeting]");
const guestNameTarget = document.querySelector("[data-guest-name]");
const revealTargets = document.querySelectorAll(
  ".story-card, .rsvp-card, .schedule-panel, .place-card, .site-footer"
);
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const rsvpEndpoint =
  "https://script.google.com/macros/s/AKfycbxQXs5gWmClyUVC5rxeX55C84ls0gaIIUHiNxeOLXCXV5_BAVRRZwaHY2A2mofiic-qcQ/exec";
const guestStorageKey = "wedding-guest-v2";
const legacyGuestStorageKeys = ["wedding-guest"];
const submitDialogMinimumMs = 1300;
const submitDialogDoneMs = 760;
let runawayMoveStep = 0;
let runawayClickAttempts = 0;
const requiredRunawayClicks = 3;
const maleNameExceptions = new Set([
  "данила",
  "добрыня",
  "илья",
  "кузьма",
  "лука",
  "микита",
  "никита",
  "савва",
  "фома",
  "юра",
  "яша",
]);
const femaleNameExceptions = new Set(["любовь"]);
const absenceScenes = [
  {
    image: "assets/family/sea-of-sorrow.jpg",
    alt: "Наташа грустит под дождем у моря",
    kicker: "Море в печали",
    title: "Вы хорошо подумали?",
    message: "Мне очень грустно и я верю, что это случайный промах.",
  },
  {
    image: "assets/family/sasha-absence-real.jpg",
    alt: "Саша грустит под дождем в горах",
    kicker: "Горы в печали",
    title: "Вы точно уверены?",
    message: "Я все еще надеюсь, что это мисклик.",
  },
];

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

function focusWithoutScroll(element) {
  if (!element) return;

  try {
    element.focus({ preventScroll: true });
  } catch {
    element.focus();
  }
}

function openDressDialog() {
  if (!dressDialog) return;
  dressDialog.classList.add("is-open");
  dressDialog.setAttribute("aria-hidden", "false");
  document.body.classList.add("dress-dialog-open");
  focusWithoutScroll(dressDialogPanel);
}

function closeDressDialog() {
  if (!dressDialog) return;
  dressDialog.classList.remove("is-open");
  dressDialog.setAttribute("aria-hidden", "true");
  document.body.classList.remove("dress-dialog-open");
  if (window.location.hash === "#dress-dialog") {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  focusWithoutScroll(dressOpenButton);
}

function normalizeNamePart(value) {
  return value.trim().replace(/\s+/g, " ");
}

function getGuestDisplayName(guest) {
  return normalizeNamePart(guest?.firstName || guest?.displayName || "Гость");
}

function getGuestGreeting(guest) {
  const firstName = getGuestDisplayName(guest).toLocaleLowerCase("ru-RU");

  if (femaleNameExceptions.has(firstName)) return "Дорогая";
  if (maleNameExceptions.has(firstName)) return "Дорогой";
  if (/[ая]$/.test(firstName)) return "Дорогая";

  return "Дорогой";
}

function readGuest() {
  try {
    const savedGuest = JSON.parse(localStorage.getItem(guestStorageKey));
    if (savedGuest?.firstName && savedGuest?.lastName) return savedGuest;
  } catch {
    return null;
  }

  return null;
}

function saveGuest(guest) {
  try {
    localStorage.setItem(guestStorageKey, JSON.stringify(guest));
  } catch {
    return;
  }
}

function clearGuestData() {
  try {
    localStorage.removeItem(guestStorageKey);
    legacyGuestStorageKeys.forEach((key) => localStorage.removeItem(key));
  } catch {
    return;
  }
}

function clearLegacyGuestData() {
  try {
    legacyGuestStorageKeys.forEach((key) => localStorage.removeItem(key));
  } catch {
    return;
  }
}

function applyGuestName(guest) {
  if (guestGreetingTarget) guestGreetingTarget.textContent = getGuestGreeting(guest);
  if (guestNameTarget) guestNameTarget.textContent = `${getGuestDisplayName(guest)}!`;
}

function cleanUrlHash() {
  if (!window.location.hash) return;
  history.replaceState(null, "", window.location.pathname + window.location.search);
}

function scrollToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
}

function openGuestGate() {
  if (!guestGate) return;
  cleanUrlHash();
  scrollToTop();
  guestGate.classList.add("is-open");
  guestGate.setAttribute("aria-hidden", "false");
  document.body.classList.add("guest-gate-open");
  focusWithoutScroll(guestFirstNameInput || guestGatePanel);
}

function closeGuestGate() {
  if (!guestGate) return;
  guestGate.classList.remove("is-open");
  guestGate.setAttribute("aria-hidden", "true");
  document.body.classList.remove("guest-gate-open");
}

function initGuestGate() {
  if (new URLSearchParams(window.location.search).has("resetGuest")) {
    clearGuestData();
  } else {
    clearLegacyGuestData();
  }

  const guest = readGuest();

  if (guest?.fullName) {
    applyGuestName(guest);
    return;
  }

  openGuestGate();
}

function syncDressDialogFromHash() {
  if (!dressDialog) return;
  if (window.location.hash === "#dress-dialog") {
    openDressDialog();
    return;
  }

  dressDialog.classList.remove("is-open");
  dressDialog.setAttribute("aria-hidden", "true");
  document.body.classList.remove("dress-dialog-open");
}

function setAbsenceScene(sceneIndex) {
  const scene = absenceScenes[sceneIndex] ?? absenceScenes[absenceScenes.length - 1];

  if (absenceImage) {
    absenceImage.src = scene.image;
    absenceImage.alt = scene.alt;
  }
  if (absenceKicker) absenceKicker.textContent = scene.kicker;
  if (absenceTitle) absenceTitle.textContent = scene.title;
  if (absenceMessage) absenceMessage.textContent = scene.message;
}

function openAbsenceDialog(sceneIndex = 0) {
  if (!absenceDialog) return;
  setAbsenceScene(sceneIndex);
  absenceDialog.classList.add("is-open");
  absenceDialog.setAttribute("aria-hidden", "false");
  document.body.classList.add("absence-dialog-open");
  focusWithoutScroll(absenceDialogPanel);
}

function closeAbsenceDialog() {
  if (!absenceDialog) return;
  absenceDialog.classList.remove("is-open");
  absenceDialog.setAttribute("aria-hidden", "true");
  document.body.classList.remove("absence-dialog-open");
  focusWithoutScroll(runawayChoice);
}

function createCalendarFile() {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Alexander Natalia Wedding//RU",
    "BEGIN:VEVENT",
    "UID:alexander-natalia-wedding-20260912@example.local",
    "DTSTAMP:20260624T000000Z",
    "DTSTART:20260912T130000Z",
    "DTEND:20260912T200000Z",
    "SUMMARY:Свадьба Александра и Натальи",
    "LOCATION:Ресторан Доктор на крыше, 2-й Тверской-Ямской переулок, 10, 12 этаж",
    "DESCRIPTION:Сбор гостей в 16:00. Торжественная церемония в 16:30.",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const file = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "alexander-natalia-wedding.ics";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function fallbackCopyText(text) {
  const copyHandler = (event) => {
    event.clipboardData?.setData("text/plain", text);
    event.preventDefault();
  };
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "0";
  textarea.style.top = "0";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.append(textarea);
  document.addEventListener("copy", copyHandler);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);
  const didCopy = document.execCommand("copy");
  document.removeEventListener("copy", copyHandler);
  textarea.remove();

  if (!didCopy) {
    throw new Error("Copy command failed");
  }
}

async function copyText(text) {
  fallbackCopyText(text);
}

async function submitRsvpResponse(response) {
  await fetch(rsvpEndpoint, {
    method: "POST",
    mode: "no-cors",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify(response),
  });
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function setSubmitDialogCopy({ kicker, title, message }) {
  if (submitDialogKicker) submitDialogKicker.textContent = kicker;
  if (submitDialogTitle) submitDialogTitle.textContent = title;
  if (submitDialogMessage) submitDialogMessage.textContent = message;
}

function openSubmitDialog(presence) {
  if (!submitDialog) return;

  const isAbsence = presence === "Не смогу";
  submitDialog.classList.remove("is-happy", "is-sad", "is-done");
  submitDialog.classList.add("is-open", isAbsence ? "is-sad" : "is-happy");
  submitDialog.setAttribute("aria-hidden", "false");
  document.body.classList.add("submit-dialog-open");

  setSubmitDialogCopy(
    isAbsence
      ? {
          kicker: "Понятно",
          title: "Ну что ж",
          message: "Мы сделали вид, что не осуждаем. Получилось не очень.",
        }
      : {
          kicker: "Отличный выбор",
          title: "Вот это настрой",
          message: "Эй, вот это решение. Спойлер: вы не пожалеете.",
        }
  );
}

async function finishSubmitDialog(presence) {
  if (!submitDialog) return;

  const isAbsence = presence === "Не смогу";
  submitDialog.classList.add("is-done");
  setSubmitDialogCopy(
    isAbsence
      ? {
          kicker: "Понятно",
          title: "Так и запишем",
          message: "Мы сделали вид, что не осуждаем. Получилось не очень.",
        }
      : {
          kicker: "Ура, записали",
          title: "Ответ отправлен",
          message: "Спасибо! Организаторы уже увидят хорошую новость.",
        }
  );

  await wait(submitDialogDoneMs);
}

function closeSubmitDialog() {
  if (!submitDialog) return;

  submitDialog.classList.remove("is-open", "is-happy", "is-sad", "is-done");
  submitDialog.setAttribute("aria-hidden", "true");
  document.body.classList.remove("submit-dialog-open");
}

function setupScrollReveal() {
  revealTargets.forEach((element, index) => {
    element.classList.add("scroll-reveal");
    element.style.setProperty("--reveal-delay", `${Math.min(index * 70, 260)}ms`);
  });

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      rootMargin: "0px 0px -12% 0px",
      threshold: 0.12,
    }
  );

  revealTargets.forEach((element) => observer.observe(element));
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function moveRunawayChoice() {
  if (!runawayChoice || prefersReducedMotion) return;

  const field = runawayChoice.closest(".presence-field");
  if (!field) return;

  const padding = 12;
  const minX = -Math.max(0, runawayChoice.offsetLeft - padding);
  const maxX = Math.max(0, field.clientWidth - runawayChoice.offsetLeft - runawayChoice.offsetWidth - padding);
  const minY = -Math.max(0, runawayChoice.offsetTop - 46);
  const maxY = Math.max(0, field.clientHeight - runawayChoice.offsetTop - runawayChoice.offsetHeight - padding);
  const path = [
    [maxX, -10, 2.4],
    [minX, maxY, -2.2],
    [maxX * 0.72, maxY, 1.6],
    [minX * 0.5, -18, -1.8],
    [maxX * 0.35, maxY * 0.55, 1.2],
  ];
  const [rawX, rawY, rotate] = path[runawayMoveStep % path.length];

  runawayMoveStep += 1;
  runawayChoice.classList.add("is-running");
  runawayChoice.style.setProperty("--runaway-x", `${Math.round(clamp(rawX, minX, maxX))}px`);
  runawayChoice.style.setProperty("--runaway-y", `${Math.round(clamp(rawY, minY, maxY))}px`);
  runawayChoice.style.setProperty("--runaway-rotate", `${rotate}deg`);
}

function resetRunawayChoice() {
  if (!runawayChoice) return;

  runawayMoveStep = 0;
  runawayClickAttempts = 0;
  resetRunawayVisual();
}

function resetRunawayVisual() {
  if (!runawayChoice) return;

  runawayChoice.classList.remove("is-running");
  runawayChoice.style.removeProperty("--runaway-x");
  runawayChoice.style.removeProperty("--runaway-y");
  runawayChoice.style.removeProperty("--runaway-rotate");
}

function blockEarlyRunawayClick(event) {
  if (!runawayChoice) return;
  if (runawayClickAttempts >= requiredRunawayClicks - 1) {
    resetRunawayVisual();
    return;
  }

  event.preventDefault();
  runawayClickAttempts += 1;
  moveRunawayChoice();
  openAbsenceDialog(runawayClickAttempts - 1);
}

navToggle?.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("is-open");
  navToggle.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
});

nav?.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    nav.classList.remove("is-open");
    navToggle?.setAttribute("aria-label", "Открыть меню");
  }
});

document.querySelector("[data-calendar]")?.addEventListener("click", createCalendarFile);

guestForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  const firstName = normalizeNamePart(guestFirstNameInput?.value || "");
  const lastName = normalizeNamePart(guestLastNameInput?.value || "");

  if (!firstName || !lastName) {
    if (guestStatus) guestStatus.textContent = "Заполните, пожалуйста, имя и фамилию.";
    focusWithoutScroll(firstName ? guestLastNameInput : guestFirstNameInput);
    return;
  }

  const guest = {
    firstName,
    lastName,
    fullName: `${lastName} ${firstName}`,
    displayName: firstName,
    savedAt: new Date().toISOString(),
  };

  saveGuest(guest);
  applyGuestName(guest);
  closeGuestGate();
  cleanUrlHash();
  scrollToTop();
});

copyCoordsButton?.addEventListener("click", async () => {
  const coordinates = copyCoordsButton.dataset.coordinates;
  if (!coordinates) return;

  try {
    await copyText(coordinates);
    copyCoordsButton.textContent = "Скопировано";
    if (copyStatus) copyStatus.textContent = "Координаты уже в буфере обмена.";
    window.setTimeout(() => {
      copyCoordsButton.textContent = "Скопировать координаты";
      if (copyStatus) copyStatus.textContent = "";
    }, 2400);
  } catch {
    if (copyStatus) copyStatus.textContent = `Скопируйте вручную: ${coordinates}`;
  }
});

initGuestGate();
setupScrollReveal();

runawayChoice?.addEventListener("pointerenter", moveRunawayChoice);
runawayChoice?.addEventListener("click", blockEarlyRunawayClick);
runawayChoice?.addEventListener("blur", resetRunawayVisual);

dressOpenButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    openDressDialog();
  });
});

dressCloseButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    event.preventDefault();
    closeDressDialog();
  });
});

absenceCloseButtons.forEach((button) => {
  button.addEventListener("click", closeAbsenceDialog);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && absenceDialog?.classList.contains("is-open")) {
    closeAbsenceDialog();
    return;
  }

  if (event.key === "Escape" && dressDialog?.classList.contains("is-open")) {
    closeDressDialog();
  }
});

window.addEventListener("hashchange", syncDressDialogFromHash);
window.addEventListener("load", syncDressDialogFromHash);
syncDressDialogFromHash();
window.setTimeout(syncDressDialogFromHash, 0);
window.setTimeout(syncDressDialogFromHash, 120);

document.querySelector("[data-rsvp-form]")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submitButton = form.querySelector('button[type="submit"]');
  const formStatus = form.querySelector("[data-form-status]");
  const guest = readGuest();

  if (!guest?.fullName) {
    openGuestGate();
    return;
  }

  const formData = new FormData(form);
  const drinks = formData.getAll("drink");
  const presence = formData.get("presence");
  const response = {
    name: guest.fullName,
    firstName: guest.firstName,
    lastName: guest.lastName,
    displayName: getGuestDisplayName(guest),
    presence,
    drinks,
    savedAt: new Date().toISOString(),
    source: "github-pages",
    userAgent: navigator.userAgent,
  };

  localStorage.setItem("wedding-rsvp", JSON.stringify(response));

  if (submitButton) submitButton.disabled = true;
  if (formStatus) formStatus.textContent = "Отправляем ответ...";
  openSubmitDialog(presence);

  try {
    await Promise.all([submitRsvpResponse(response), wait(submitDialogMinimumMs)]);
    await finishSubmitDialog(presence);
    if (formStatus) formStatus.textContent = "Спасибо! Ответ отправлен организаторам.";
    form.reset();
    resetRunawayChoice();
  } catch {
    if (formStatus) {
      formStatus.textContent = "Не получилось отправить. Ответ сохранён в этом браузере, попробуйте ещё раз.";
    }
  } finally {
    closeSubmitDialog();
    if (submitButton) submitButton.disabled = false;
  }
});
