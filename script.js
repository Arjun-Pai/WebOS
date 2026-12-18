// ---------- Clock and widgets ----------

function updateClock() {
  const now = new Date();
  const dateStr = now.toLocaleDateString([], { month: "numeric", day: "numeric", year: "numeric" });
  const timeStr = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  document.getElementById("live-time").textContent = `${dateStr} ${timeStr}`;
  document.getElementById("widget-day").textContent = now.toLocaleDateString([], { weekday: "long" });
  document.getElementById("widget-date").textContent = now.toLocaleDateString([], { month: "short", day: "numeric" });
}

updateClock();
setInterval(updateClock, 1000);

// ---------- Dragging ----------

var TOPBAR_HEIGHT = 40;

function dragElement(element) {
  if (!element) return;

  var lastX = 0;
  var lastY = 0;
  var handle = document.getElementById(element.id + "header") || element;

  handle.onmousedown = startDragging;

  function startDragging(e) {
    // Don't drag when clicking the window control dots
    if (e.target.closest(".dot")) return;

    e.preventDefault();
    lastX = e.clientX;
    lastY = e.clientY;
    document.onmouseup = stopDragging;
    document.onmousemove = moveWindow;
  }

  function moveWindow(e) {
    e.preventDefault();
    var deltaX = e.clientX - lastX;
    var deltaY = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    element.style.top = Math.max(TOPBAR_HEIGHT, element.offsetTop + deltaY) + "px";
    element.style.left = element.offsetLeft + deltaX + "px";
  }

  function stopDragging() {
    document.onmouseup = null;
    document.onmousemove = null;
  }
}

// ---------- Window manager ----------

var LOADING_MS = 900;
var biggestIndex = 1;
var topBar = document.querySelector("#top");

function bringToFront(element) {
  biggestIndex++;
  element.style.zIndex = biggestIndex;
  topBar.style.zIndex = biggestIndex + 1;
}

function closeWindow(element) {
  element.style.display = "none";
}

function openWindow(element) {
  var wasHidden = getComputedStyle(element).display === "none";
  element.style.display = "flex";
  bringToFront(element);

  // Every window that opens gets a loading screen
  if (wasHidden) showLoading(element);
}

function showLoading(element) {
  var old = element.querySelector(".loading");
  if (old) old.remove();

  var loading = document.createElement("div");
  loading.className = "loading";
  loading.innerHTML = `
    <div class="spinner"></div>
    <p style="margin: 0px">Loading...</p>
  `;
  element.appendChild(loading);

  setTimeout(function () {
    loading.remove();
  }, LOADING_MS);
}

function handleWindowTap(element) {
  bringToFront(element);
  if (selectedIcon) deselectIcon(selectedIcon);
}

function addWindowTapHandling(element) {
  element.addEventListener("mousedown", function () {
    handleWindowTap(element);
  });
}

function makeClosable(name) {
  var closeButton = document.querySelector("#" + name + "close");
  var element = document.querySelector("#" + name);

  if (closeButton) {
    closeButton.addEventListener("click", function () {
      closeWindow(element);
    });
  }
}

// Call this once for every new app window: it needs an id of "name",
// a header with id "nameheader" and a close dot with id "nameclose"
function initializeWindow(name) {
  var screen = document.querySelector("#" + name);
  addWindowTapHandling(screen);
  makeClosable(name);
  dragElement(screen);
}

// ---------- Desktop icons ----------

var selectedIcon = null;

function selectIcon(element) {
  if (selectedIcon && selectedIcon !== element) {
    deselectIcon(selectedIcon);
  }
  element.classList.add("selected");
  selectedIcon = element;
}

function deselectIcon(element) {
  element.classList.remove("selected");
  if (selectedIcon === element) {
    selectedIcon = null;
  }
}

function handleIconTap(element, targetWindow) {
  if (element.classList.contains("selected")) {
    deselectIcon(element);
    openWindow(targetWindow);
  } else {
    selectIcon(element);
  }
}

function initializeIcon(iconName, windowName) {
  var icon = document.querySelector("#" + iconName);
  var target = document.querySelector("#" + windowName);

  icon.addEventListener("click", function () {
    handleIconTap(icon, target);
  });
}

// Clicking empty desktop deselects the icon
document.addEventListener("mousedown", function (e) {
  if (selectedIcon && !e.target.closest(".appicon")) {
    deselectIcon(selectedIcon);
  }
});

// ---------- Welcome window ----------

var welcomeScreen = document.querySelector("#welcome");
var welcomeContent = document.querySelector("#welcomecontent");
var welcomeScreenMinimize = document.querySelector("#welcomeminimize");
var welcomeScreenMaximize = document.querySelector("#welcomemaximize");
var welcomeScreenOpen = document.querySelector("#welcomeopen");

initializeWindow("welcome");

welcomeScreenOpen.addEventListener("click", function () {
  openWindow(welcomeScreen);
});

welcomeScreenMinimize.addEventListener("click", function () {
  if (welcomeContent.style.display === "none") {
    welcomeContent.style.display = "block";
    welcomeScreen.style.width = "auto";
    welcomeScreen.style.paddingBottom = "0px";
  } else {
    welcomeContent.style.display = "none";
    welcomeScreen.style.width = "372px";
    welcomeScreen.style.paddingBottom = "8px";
  }
});

var isMaximized = false;

welcomeScreenMaximize.addEventListener("click", function () {
  if (!isMaximized) {
    welcomeScreen.style.top = TOPBAR_HEIGHT + "px";
    welcomeScreen.style.left = "0px";
    welcomeScreen.style.width = "100vw";
    welcomeScreen.style.height = "calc(100vh - " + TOPBAR_HEIGHT + "px)";
    welcomeScreen.style.borderRadius = "0px";
    welcomeContent.style.width = "calc(100% - 12px)";
    welcomeContent.style.height = "100%";
    isMaximized = true;
  } else {
    welcomeScreen.style.top = "calc(50% - 110px)";
    welcomeScreen.style.left = "calc(50% - 196px)";
    welcomeScreen.style.width = "auto";
    welcomeScreen.style.height = "auto";
    welcomeScreen.style.borderRadius = "16px";
    welcomeContent.style.width = "360px";
    welcomeContent.style.height = "auto";
    isMaximized = false;
  }
});

// ---------- Notes app ----------

var NOTES_KEY = "paios.notes";

var sidebar = document.querySelector("#sidebar");
var noteContent = document.querySelector("#notecontent");
var newNoteButton = document.querySelector("#newnote");
var deleteNoteButton = document.querySelector("#deletenote");

var noteList = [];
var selectedNote = 0;

try {
  noteList = JSON.parse(localStorage.getItem(NOTES_KEY)) || [];
} catch (error) {
  noteList = [];
}

function createBlankNote() {
  return {
    date: new Date().toLocaleDateString([], { month: "numeric", day: "numeric", year: "numeric" }),
    content: "",
  };
}

function saveNotes() {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(noteList));
  } catch (error) {
    // Storage blocked: notes last until the page is closed
  }
}

// The title is the first line of the note
function getNoteTitle(note) {
  var temp = document.createElement("div");
  temp.innerHTML = note.content.replace(/<(br|\/div|\/p)>/gi, "\n");

  var lines = temp.textContent.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() !== "") return lines[i].trim().slice(0, 24);
  }
  return "Untitled";
}

function addToSideBar(index) {
  var note = noteList[index];
  var newDiv = document.createElement("div");
  var title = document.createElement("p");
  var date = document.createElement("p");

  newDiv.className = "sidebaritem";
  if (index === selectedNote) newDiv.classList.add("selected");

  title.style.margin = "0px";
  title.textContent = getNoteTitle(note);
  date.style.cssText = "font-size: 12px; margin: 0px";
  date.textContent = note.date;

  newDiv.appendChild(title);
  newDiv.appendChild(date);
  newDiv.addEventListener("click", function () {
    setNotesContent(index);
  });

  sidebar.appendChild(newDiv);
}

function renderSideBar() {
  sidebar.innerHTML = "";
  for (let i = 0; i < noteList.length; i++) {
    addToSideBar(i);
  }
}

function setNotesContent(index) {
  var note = noteList[index];
  selectedNote = index;
  noteContent.innerHTML = note.content;

  // Every edit is saved straight away
  noteContent.oninput = function () {
    if (noteContent.textContent.trim() === "") noteContent.innerHTML = "";
    note.content = noteContent.innerHTML;
    saveNotes();
    renderSideBar();
  };

  renderSideBar();
}

newNoteButton.addEventListener("click", function () {
  noteList.unshift(createBlankNote());
  saveNotes();
  setNotesContent(0);
  noteContent.focus();
});

deleteNoteButton.addEventListener("click", function () {
  noteList.splice(selectedNote, 1);
  if (noteList.length === 0) noteList.push(createBlankNote());
  saveNotes();
  setNotesContent(Math.min(selectedNote, noteList.length - 1));
});

if (noteList.length === 0) noteList.push(createBlankNote());
setNotesContent(0);

initializeWindow("notes");
initializeIcon("notesopen", "notes");

// ---------- Settings: themes ----------

var PRESETS = {
  light: {
    "bar": "#ffffff",
    "bar-text": "#111111",
    "window": "#ffffff",
    "window-text": "#111111",
    "panel": "#ffffff",
    "text": "#111111",
    "accent": "#007aff",
    "label": "#ffffff",
  },
  dark: {
    "bar": "#000000",
    "bar-text": "#ffffff",
    "window": "#000000",
    "window-text": "#ffffff",
    "panel": "#1c1c1e",
    "text": "#f2f2f7",
    "accent": "#0a84ff",
    "label": "#ffffff",
  },
};

// ---------- Settings: accounts (stored in this browser only) ----------

var ACCOUNTS_KEY = "paios.accounts";
var CURRENT_KEY = "paios.current";

var accounts = {};
var currentUser = "guest";

try {
  accounts = JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {};
  currentUser = localStorage.getItem(CURRENT_KEY) || "guest";
} catch (error) {
  accounts = {};
}

// The guest account has no password
if (!accounts.guest) {
  accounts.guest = { hash: null, mode: "light", colors: {} };
}
if (!accounts[currentUser]) {
  currentUser = "guest";
}

function saveAccounts() {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    localStorage.setItem(CURRENT_KEY, currentUser);
  } catch (error) {
    // Storage blocked: everything still works until the page is closed
  }
}

async function hashPassword(username, password) {
  var text = username + ":" + password;

  if (window.crypto && crypto.subtle) {
    var buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buffer))
      .map(function (b) {
        return b.toString(16).padStart(2, "0");
      })
      .join("");
  }

  // Fallback for pages not served over https
  var hash = 5381;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  }
  return "f" + hash;
}

var modeLight = document.querySelector("#modelight");
var modeDark = document.querySelector("#modedark");
var resetColors = document.querySelector("#resetcolors");
var colorInputs = document.querySelectorAll("[data-color]");
var currentUserLabel = document.querySelector("#currentuser");
var loginUser = document.querySelector("#loginuser");
var loginPass = document.querySelector("#loginpass");
var signInButton = document.querySelector("#signin");
var signUpButton = document.querySelector("#signup");
var signOutButton = document.querySelector("#signout");
var accountMessage = document.querySelector("#accountmsg");

function applyTheme() {
  var account = accounts[currentUser];
  var theme = Object.assign({}, PRESETS[account.mode], account.colors);
  var root = document.documentElement;

  root.setAttribute("data-mode", account.mode);

  for (var name in theme) {
    root.style.setProperty("--" + name, theme[name]);
  }

  colorInputs.forEach(function (input) {
    input.value = theme[input.dataset.color];
  });

  modeLight.classList.toggle("active", account.mode === "light");
  modeDark.classList.toggle("active", account.mode === "dark");
  currentUserLabel.textContent = currentUser;
  signOutButton.style.display = currentUser === "guest" ? "none" : "inline-block";
}

function setMode(mode) {
  accounts[currentUser].mode = mode;
  accounts[currentUser].colors = {};
  saveAccounts();
  applyTheme();
}

modeLight.addEventListener("click", function () {
  setMode("light");
});

modeDark.addEventListener("click", function () {
  setMode("dark");
});

resetColors.addEventListener("click", function () {
  accounts[currentUser].colors = {};
  saveAccounts();
  applyTheme();
});

colorInputs.forEach(function (input) {
  input.addEventListener("input", function () {
    accounts[currentUser].colors[input.dataset.color] = input.value;
    saveAccounts();
    applyTheme();
  });
});

function switchUser(username) {
  currentUser = username;
  saveAccounts();
  applyTheme();
  loginUser.value = "";
  loginPass.value = "";
}

async function signIn() {
  var username = loginUser.value.trim().toLowerCase();
  var account = accounts[username];

  if (!account) {
    accountMessage.textContent = "No account called \"" + username + "\". Use Create account.";
    return;
  }

  var hash = await hashPassword(username, loginPass.value);

  if (account.hash === null || account.hash === hash) {
    switchUser(username);
    accountMessage.textContent = "Signed in as " + username + ".";
  } else {
    accountMessage.textContent = "Wrong password.";
  }
}

async function signUp() {
  var username = loginUser.value.trim().toLowerCase();
  var password = loginPass.value;

  if (!/^[a-z0-9_]{2,20}$/.test(username)) {
    accountMessage.textContent = "Username: 2 to 20 letters, numbers or underscores.";
    return;
  }
  if (accounts[username]) {
    accountMessage.textContent = "That username is taken.";
    return;
  }
  if (password.length < 4) {
    accountMessage.textContent = "Password needs at least 4 characters.";
    return;
  }

  accounts[username] = {
    hash: await hashPassword(username, password),
    mode: "light",
    colors: {},
  };
  switchUser(username);
  accountMessage.textContent = "Account created. Signed in as " + username + ".";
}

signInButton.addEventListener("click", signIn);
signUpButton.addEventListener("click", signUp);

signOutButton.addEventListener("click", function () {
  switchUser("guest");
  accountMessage.textContent = "Signed out.";
});

loginPass.addEventListener("keydown", function (e) {
  if (e.key === "Enter") signIn();
});

applyTheme();

initializeWindow("settings");
initializeIcon("settingsopen", "settings");