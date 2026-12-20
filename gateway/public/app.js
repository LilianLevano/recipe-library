// ---------- Page elements ----------

const messageBox = document.getElementById("message");

const authSection = document.getElementById("auth-section");
const registerForm = document.getElementById("register-form");
const registerEmail = document.getElementById("register-email");
const registerPassword = document.getElementById("register-password");
const loginForm = document.getElementById("login-form");
const loginEmail = document.getElementById("login-email");
const loginPassword = document.getElementById("login-password");

const sessionBox = document.getElementById("session-box");
const sessionUser = document.getElementById("session-user");
const logoutButton = document.getElementById("logout-button");

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchClearButton = document.getElementById("search-clear");
const recipeList = document.getElementById("recipe-list");
const recipesEmpty = document.getElementById("recipes-empty");

// ---------- Messages ----------

// Hides the message zone and removes its content
function clearMessage() {
  messageBox.textContent = "";
  messageBox.hidden = true;
}

// Shows a red message; for a 400, also lists the validation details.
function showError(message, details) {
  clearMessage();
  messageBox.className = "message error";

  const paragraph = document.createElement("p");
  paragraph.textContent = message;
  messageBox.appendChild(paragraph);

  if (details && details.length > 0) {
    const list = document.createElement("ul");

    for (const detail of details) {
      const item = document.createElement("li");
      const field = detail.path.replace("body.", "");
      item.textContent = field + ": " + detail.message;
      list.appendChild(item);
    }

    messageBox.appendChild(list);
  }

  messageBox.hidden = false;
}

// Shows a green message
function showMessage(text) {
  clearMessage();
  messageBox.className = "message success";

  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  messageBox.appendChild(paragraph);

  messageBox.hidden = false;
}

// ---------- API ----------

// localStorage key where the JWT is kept between page loads
const TOKEN_KEY = "token";

// Calls the gateway and returns the JSON body of a successful response.
// Throws an Error when the server answers with an error status
// (error.message, error.status and error.details come from { error: {...} }),
// or when the server cannot be reached at all.
async function callApi(method, path, body) {
  const headers = {};

  // Send the token when we have one (needed by /api/me, ignored by public routes)
  const token = localStorage.getItem(TOKEN_KEY);
  if (token !== null) {
    headers["Authorization"] = "Bearer " + token;
  }

  const options = { method: method, headers: headers };

  // Only a request with a body sends JSON
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error("Cannot reach the server");
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();

  // 4xx / 5xx: every API error looks like { error: { status, message, details? } }
  if (!response.ok) {
    const error = new Error(data.error.message);
    error.status = data.error.status;
    error.details = data.error.details;
    throw error;
  }

  return data;
}

// ---------- Session ----------

// Logged in: hide the forms, show who is logged in and the Logout button
function showLoggedIn(user) {
  sessionUser.textContent = `Logged in as ${user.email} (${user.role})`;
  sessionBox.hidden = false;
  authSection.hidden = true;
}

// Logged out: show the forms again
function showLoggedOut() {
  sessionUser.textContent = "";
  sessionBox.hidden = true;
  authSection.hidden = false;
}

// The server keeps no session: logging out only means forgetting the token
function handleLogout() {
  localStorage.removeItem(TOKEN_KEY);
  showLoggedOut();
  showMessage("You are logged out");
}

// On page load: is the saved token still valid?
// GET /api/me -> 200 { user }, or 401 (expired or changed token, deleted account)
async function checkSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token === null) {
    return;
  }

  try {
    const data = await callApi("GET", "/api/me");
    showLoggedIn(data.user);
  } catch (error) {
    if (error.status === 401) {
      // The token is no longer accepted: forget it
      localStorage.removeItem(TOKEN_KEY);
      showLoggedOut();
      showError(`${error.message}, please log in again`);
    } else {
      // Server off, 429, 500...: keep the token, it may still be valid on the next load
      showError(error.message);
    }
  }
}

// ---------- Auth ----------

// POST /api/auth/register -> 201 { user }
async function handleRegister(event) {
  // Without this, the browser sends the form itself and reloads the page
  event.preventDefault();
  clearMessage();

  const body = {
    email: registerEmail.value,
    password: registerPassword.value,
  };

  try {
    await callApi("POST", "/api/auth/register", body);

    // Ready for the next step: the login form already has the email
    loginEmail.value = registerEmail.value;
    registerForm.reset();
    loginPassword.focus();

    showMessage("Account created, you can log in");
  } catch (error) {
    showError(error.message, error.details);
  }
}

// POST /api/auth/login -> 200 { token, user }
async function handleLogin(event) {
  event.preventDefault();
  clearMessage();

  const body = {
    email: loginEmail.value,
    password: loginPassword.value,
  };

  try {
    const data = await callApi("POST", "/api/auth/login", body);

    // Kept after a reload; callApi sends it in the Authorization header from now on
    localStorage.setItem(TOKEN_KEY, data.token);
    loginForm.reset();

    showLoggedIn(data.user);
  } catch (error) {
    showError(error.message, error.details);
  }
}

// ---------- Recipes ----------

function countLabel(count, word) {
  if (count === 1) {
    return `${count} ${word}`;
  }
  return `${count} ${word}s`;
}

// Replaces the list with one card per recipe
function showRecipes(recipes) {
  recipeList.textContent = "";
  // "No recipes found" only when the list is empty
  recipesEmpty.hidden = recipes.length > 0;

  for (const recipe of recipes) {
    const item = document.createElement("li");
    item.className = "card recipe";

    const title = document.createElement("h3");
    title.textContent = recipe.title;

    const servings = countLabel(recipe.servings, "serving");
    const ingredients = countLabel(recipe.ingredients.length, "ingredient");

    const meta = document.createElement("p");
    meta.className = "recipe-meta";
    meta.textContent = `${recipe.prepTimeMinutes} min · ${servings} · ${ingredients}`;

    item.appendChild(title);
    item.appendChild(meta);
    recipeList.appendChild(item);
  }
}

// GET /api/recipes or /api/recipes?search=... -> 200 { recipes: [...] }
async function loadRecipes(search) {
  let path = "/api/recipes";

  // Only send ?search= when something was typed
  if (search !== "") {
    path = path + "?search=" + encodeURIComponent(search);
  }

  try {
    const data = await callApi("GET", path);
    showRecipes(data.recipes);
  } catch (error) {
    // No old list under an error message (e.g. 502 recipe-service off)
    recipeList.textContent = "";
    recipesEmpty.hidden = true;
    showError(error.message);
  }
}

function handleSearch(event) {
  event.preventDefault();
  clearMessage();
  loadRecipes(searchInput.value.trim());
}

// The X button: empty the search field and show every recipe again
function handleSearchClear() {
  searchInput.value = "";
  clearMessage();
  loadRecipes("");
  searchInput.focus();
}

// ---------- Start ----------

registerForm.addEventListener("submit", handleRegister);
loginForm.addEventListener("submit", handleLogin);
logoutButton.addEventListener("click", handleLogout);
searchForm.addEventListener("submit", handleSearch);
searchClearButton.addEventListener("click", handleSearchClear);

checkSession();
loadRecipes("");
