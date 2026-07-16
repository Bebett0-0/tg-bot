var API_URL = "http://localhost:3000/api";
var authToken = localStorage.getItem("authToken");

document.addEventListener("DOMContentLoaded", function () {
  // Elements
  var loginForm = document.getElementById("loginForm");
  var registerForm = document.getElementById("registerForm");
  var authContainer = document.getElementById("authContainer");
  var dashboard = document.getElementById("dashboard");
  var botsList = document.getElementById("botsList");
  var alertEl = document.getElementById("alert");
  var editModal = document.getElementById("editModal");
  var editModalContent = document.getElementById("editModalContent");

  // Button refs
  var loginBtn = document.getElementById("loginBtn");
  var registerBtn = document.getElementById("registerBtn");
  var logoutBtn = document.getElementById("logoutBtn");
  var createBotBtn = document.getElementById("createBotBtn");
  var toggleToRegister = document.getElementById("toggleToRegister");
  var toggleToLogin = document.getElementById("toggleToLogin");
  var closeModalBtn = document.getElementById("closeModalBtn");

  // Check if already logged in
  if (authToken) {
    showDashboard();
  }

  // Toggle auth forms
  toggleToRegister.addEventListener("click", function () {
    loginForm.classList.add("hidden");
    registerForm.classList.remove("hidden");
  });
  toggleToLogin.addEventListener("click", function () {
    registerForm.classList.add("hidden");
    loginForm.classList.remove("hidden");
  });

  // Close modal
  closeModalBtn.addEventListener("click", function () {
    editModal.style.display = "none";
  });
  window.addEventListener("click", function (event) {
    if (event.target == editModal) {
      editModal.style.display = "none";
    }
  });

  // Login
  loginBtn.addEventListener("click", login);
  // Register
  registerBtn.addEventListener("click", register);
  // Logout
  logoutBtn.addEventListener("click", logout);
  // Create bot
  createBotBtn.addEventListener("click", createBot);

  function showAlert(message, type) {
    if (!type) type = "error";
    alertEl.innerHTML = '<div class="alert ' + type + '">' + message + "</div>";
    window.scrollTo(0, 0);
    setTimeout(function () {
      alertEl.innerHTML = "";
    }, 10000);
  }

  async function register() {
    var name = document.getElementById("registerName").value;
    var email = document.getElementById("registerEmail").value;
    var password = document.getElementById("registerPassword").value;
    var passwordConfirm = document.getElementById(
      "registerPasswordConfirm",
    ).value;

    try {
      var response = await fetch(API_URL + "/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name,
          email: email,
          password: password,
          passwordConfirm: passwordConfirm,
        }),
      });
      var data = await response.json();
      if (!response.ok) throw new Error(data.error);
      localStorage.setItem("authToken", data.token);
      authToken = data.token;
      showDashboard();
      showAlert("Registration successful!", "success");
    } catch (error) {
      showAlert(error.message);
    }
  }

  async function login() {
    var email = document.getElementById("loginEmail").value;
    var password = document.getElementById("loginPassword").value;

    try {
      var response = await fetch(API_URL + "/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, password: password }),
      });
      var data = await response.json();
      if (!response.ok) throw new Error(data.error);
      localStorage.setItem("authToken", data.token);
      authToken = data.token;
      showDashboard();
      showAlert("Login successful!", "success");
    } catch (error) {
      showAlert(error.message);
    }
  }

  function logout() {
    localStorage.removeItem("authToken");
    authToken = null;
    showAuth();
  }

  function showAuth() {
    authContainer.classList.remove("hidden");
    dashboard.classList.add("hidden");
  }

  function showDashboard() {
    authContainer.classList.add("hidden");
    dashboard.classList.remove("hidden");
    loadBots();
  }

  async function createBot() {
    var botName = document.getElementById("botName").value;
    var botToken = document.getElementById("botToken").value;
    var botDescription = document.getElementById("botDescription").value;
    var botPrompt = document.getElementById("botPrompt").value;

    try {
      var response = await fetch(API_URL + "/bots", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + authToken,
        },
        body: JSON.stringify({
          botName: botName,
          telegramToken: botToken,
          description: botDescription,
          systemPrompt: botPrompt,
        }),
      });
      var data = await response.json();
      if (!response.ok) throw new Error(data.error);

      showAlert("Bot created successfully!", "success");
      document.getElementById("botName").value = "";
      document.getElementById("botToken").value = "";
      document.getElementById("botDescription").value = "";
      document.getElementById("botPrompt").value = "";
      loadBots();
    } catch (error) {
      showAlert(error.message);
    }
  }

  async function loadBots() {
    try {
      var response = await fetch(API_URL + "/bots", {
        headers: { Authorization: "Bearer " + authToken },
      });
      var bots = await response.json();

      if (!Array.isArray(bots)) {
        showAlert("Failed to load bots: unexpected response");
        return;
      }

      var html = "";
      for (var i = 0; i < bots.length; i++) {
        var bot = bots[i];
        html +=
          '<div class="bot-card" data-bot-id="' +
          bot.id +
          '" data-bot-status="' +
          bot.status +
          '">';
        html += "<h3>" + bot.bot_name + "</h3>";
        html += "<p>" + (bot.description || "No description") + "</p>";
        html +=
          '<span class="status ' + bot.status + '">' + bot.status + "</span>";
        html += '<p class="token">' + bot.telegram_token + "</p>";
        html += '<div class="bot-actions">';
        html +=
          '<button class="btn-small success btn-toggle-status">' +
          (bot.status === "active" ? "Deactivate" : "Activate") +
          "</button>";
        html += '<button class="btn-small btn-edit-bot">Edit</button>';
        html +=
          '<button class="btn-small danger btn-delete-bot">Delete</button>';
        html += "</div></div>";
      }
      botsList.innerHTML = html;

      // Attach click handlers to bot action buttons
      var cards = botsList.querySelectorAll(".bot-card");
      for (var j = 0; j < cards.length; j++) {
        var card = cards[j];
        var botId = card.getAttribute("data-bot-id");
        var botStatus = card.getAttribute("data-bot-status");

        card.querySelector(".btn-toggle-status").addEventListener(
          "click",
          (function (id, status) {
            return function () {
              toggleBotStatus(id, status);
            };
          })(botId, botStatus),
        );

        card.querySelector(".btn-edit-bot").addEventListener(
          "click",
          (function (id) {
            return function () {
              editBot(id);
            };
          })(botId),
        );

        card.querySelector(".btn-delete-bot").addEventListener(
          "click",
          (function (id) {
            return function () {
              deleteBot(id);
            };
          })(botId),
        );
      }
    } catch (error) {
      showAlert(error.message);
    }
  }

  async function toggleBotStatus(botId, currentStatus) {
    try {
      var newStatus = currentStatus === "active" ? "inactive" : "active";
      var response = await fetch(API_URL + "/bots/" + botId + "/status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + authToken,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!response.ok) throw new Error("Failed to update status");
      showAlert("Bot " + newStatus + "!", "success");
      loadBots();
    } catch (error) {
      showAlert(error.message);
    }
  }

  async function deleteBot(botId) {
    if (!confirm("Are you sure you want to delete this bot?")) return;

    try {
      var response = await fetch(API_URL + "/bots/" + botId, {
        method: "DELETE",
        headers: { Authorization: "Bearer " + authToken },
      });
      if (!response.ok) throw new Error("Failed to delete bot");
      showAlert("Bot deleted!", "success");
      loadBots();
    } catch (error) {
      showAlert(error.message);
    }
  }

  async function editBot(botId) {
    try {
      var response = await fetch(API_URL + "/bots/" + botId, {
        headers: { Authorization: "Bearer " + authToken },
      });
      var bot = await response.json();

      // Build modal using DOM elements (no innerHTML, no XSS risk)
      editModalContent.innerHTML = "";

      function addField(labelText, inputEl) {
        var group = document.createElement("div");
        group.className = "form-group";
        var label = document.createElement("label");
        label.textContent = labelText;
        group.appendChild(label);
        group.appendChild(inputEl);
        editModalContent.appendChild(group);
      }

      var nameInput = document.createElement("input");
      nameInput.type = "text";
      nameInput.id = "editBotName";
      nameInput.value = bot.bot_name;
      addField("Bot Name", nameInput);

      var descInput = document.createElement("input");
      descInput.type = "text";
      descInput.id = "editBotDescription";
      descInput.value = bot.description || "";
      addField("Description", descInput);

      var promptTextarea = document.createElement("textarea");
      promptTextarea.id = "editBotPrompt";
      promptTextarea.className = "edit-textarea";
      promptTextarea.textContent = bot.system_prompt || "";
      addField("System Prompt", promptTextarea);

      var saveBtn = document.createElement("button");
      saveBtn.className = "btn";
      saveBtn.id = "saveBotBtn";
      saveBtn.textContent = "Save Changes";
      editModalContent.appendChild(saveBtn);

      editModal.style.display = "block";

      document
        .getElementById("saveBotBtn")
        .addEventListener("click", function () {
          saveBot(botId);
        });
    } catch (error) {
      showAlert(error.message);
    }
  }

  async function saveBot(botId) {
    try {
      var botName = document.getElementById("editBotName").value;
      var description = document.getElementById("editBotDescription").value;
      var systemPrompt = document.getElementById("editBotPrompt").value;

      var response = await fetch(API_URL + "/bots/" + botId, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + authToken,
        },
        body: JSON.stringify({
          botName: botName,
          description: description,
          systemPrompt: systemPrompt,
        }),
      });
      if (!response.ok) throw new Error("Failed to save bot");
      showAlert("Bot updated!", "success");
      editModal.style.display = "none";
      loadBots();
    } catch (error) {
      showAlert(error.message);
    }
  }
});
