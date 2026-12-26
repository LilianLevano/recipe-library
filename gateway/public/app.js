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
const recipesSection = document.getElementById("recipes-section");
const detailSection = document.getElementById("detail-section");
const detailBackButton = document.getElementById("detail-back");
const detailTitle = document.getElementById("detail-title");
const detailMeta = document.getElementById("detail-meta");
const detailDescription = document.getElementById("detail-description");
const detailIngredients = document.getElementById("detail-ingredients");
const detailInstructions = document.getElementById("detail-instructions");
const favoritesButton = document.getElementById("favorites-button");

const ratingBox = document.getElementById("rating-box");
const ratingSummary = document.getElementById("rating-summary");
const ratingForm = document.getElementById("rating-form");

const pdfBox = document.getElementById("pdf-box");
const pdfStatus = document.getElementById("pdf-status");
const pdfButton = document.getElementById("pdf-button");
const shoppingButton = document.getElementById("shopping-button");
const pdfDownloadButton = document.getElementById("pdf-download");

const statsText = document.getElementById("stats-text");
const healthText = document.getElementById("health-text");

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

// The logged-in user (id, email, role), or null when logged out
let currentUser = null;

// Logged in: hide the forms, show who is logged in and the Logout button
function showLoggedIn(user) {
  currentUser = user;

  sessionUser.textContent = `Logged in as ${user.email} (${user.role})`;
  sessionBox.hidden = false;
  authSection.hidden = true;
  favoritesButton.hidden = false;
  pdfButton.hidden = false;
  shoppingButton.hidden = false;

  loadFavorites();
  refreshRating();
}

// Logged out: show the forms again
function showLoggedOut() {
  currentUser = null;
  favoriteIds = [];

  sessionUser.textContent = "";
  sessionBox.hidden = true;
  authSection.hidden = false;
  favoritesButton.hidden = true;

  pdfButton.hidden = true;
  shoppingButton.hidden = true;
  pdfBox.hidden = true;
  selectedIds = [];
  updatePdfButtons();

  setOnlyFavorites(false);
  refreshRecipes();
  refreshRating();
}

// For every protected route: a 401 means the session is over
function handleApiError(error) {
  if (error.status === 401) {
    localStorage.removeItem(TOKEN_KEY);
    showLoggedOut();
    showError(`${error.message}, please log in again`);
  } else {
    showError(error.message, error.details);
  }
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
      handleApiError(error);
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

// The last list received from the API, or null when there is none
let loadedRecipes = null;

// Replaces the list with one card per recipe
function showRecipes(recipes) {
  let visibleRecipes = recipes;
  if (onlyFavorites) {
    visibleRecipes = recipes.filter((recipe) =>
      favoriteIds.includes(recipe.id),
    );
  }

  recipeList.textContent = "";
  // "No recipes found" only when the list is empty
  recipesEmpty.hidden = visibleRecipes.length > 0;

  for (const recipe of visibleRecipes) {
    const item = document.createElement("li");
    item.className = "card recipe";

    const title = document.createElement("h3");
    title.textContent = recipe.title;

    const servings = countLabel(recipe.servings, "serving");
    const ingredients = countLabel(recipe.ingredients.length, "ingredient");

    const meta = document.createElement("p");
    meta.className = "recipe-meta";
    meta.textContent = `${recipe.prepTimeMinutes} min · ${servings} · ${ingredients}`;

    const actions = document.createElement("div");
    actions.className = "recipe-actions";

    const detailsButton = document.createElement("button");
    detailsButton.type = "button";
    detailsButton.className = "secondary";
    detailsButton.textContent = "Details";
    detailsButton.addEventListener("click", () => loadRecipeDetail(recipe.id));
    actions.appendChild(detailsButton);

    // Favorites need an account
    if (currentUser !== null) {
      const favoriteButton = document.createElement("button");
      favoriteButton.type = "button";
      favoriteButton.className = "secondary";
      if (favoriteIds.includes(recipe.id)) {
        favoriteButton.textContent = "Remove from favorites";
      } else {
        favoriteButton.textContent = "Add to favorites";
      }
      favoriteButton.addEventListener("click", () =>
        toggleFavorite(recipe.id, favoriteButton),
      );
      actions.appendChild(favoriteButton);

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      // Still checked after a search or a refresh
      checkbox.checked = selectedIds.includes(recipe.id);
      checkbox.addEventListener("change", () =>
        handleSelect(recipe.id, checkbox),
      );

      const selectLabel = document.createElement("label");
      selectLabel.className = "select-recipe";
      selectLabel.appendChild(checkbox);
      selectLabel.append("Shopping list");
      actions.appendChild(selectLabel);
    }

    item.appendChild(title);
    item.appendChild(meta);
    item.appendChild(actions);
    recipeList.appendChild(item);
  }
}

// Draws the same list again, without a request (e.g. after a favorite changed)
function refreshRecipes() {
  if (loadedRecipes !== null) {
    showRecipes(loadedRecipes);
  }
}

// "200 g flour", "2 eggs" or "salt": quantity and unit can be null
function ingredientLabel(ingredient) {
  let label = ingredient.name;

  if (ingredient.unit !== null) {
    label = `${ingredient.unit} ${label}`;
  }
  if (ingredient.quantity !== null) {
    label = `${ingredient.quantity} ${label}`;
  }

  return label;
}

// Fills the detail section and shows it in place of the list
function showRecipeDetail(recipe) {
  const servings = countLabel(recipe.servings, "serving");

  detailTitle.textContent = recipe.title;
  detailMeta.textContent = `${recipe.prepTimeMinutes} min (${servings})`;
  detailInstructions.textContent = recipe.instructions;

  // Set both ways: the same paragraph is used again for the next recipe
  detailDescription.textContent = recipe.description;
  detailDescription.hidden = recipe.description === null;

  // Remove the ingredients of the previous recipe
  detailIngredients.textContent = "";
  for (const ingredient of recipe.ingredients) {
    const item = document.createElement("li");
    item.textContent = ingredientLabel(ingredient);
    detailIngredients.appendChild(item);
  }

  recipesSection.hidden = true;
  detailSection.hidden = false;
  openRecipe = recipe;
  refreshRating();
}

// The Back button: show the list again
function handleDetailBack() {
  clearMessage();
  openRecipe = null;
  detailSection.hidden = true;
  recipesSection.hidden = false;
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
    loadedRecipes = data.recipes;
    showRecipes(data.recipes);
  } catch (error) {
    // No old list under an error message (e.g. 502 recipe-service off)
    loadedRecipes = null;
    recipeList.textContent = "";
    recipesEmpty.hidden = true;
    showError(error.message);
  }
}

// GET /api/recipes/:id -> 200 {recipes}, 404, 502
async function loadRecipeDetail(id) {
  clearMessage();

  try {
    const data = await callApi("GET", `/api/recipes/${id}`);
    showRecipeDetail(data.recipe);
  } catch (error) {
    showError(error.message, error.details);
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

// ---------- Favorites ----------

// Ids of the favorite recipes of the logged-in user
let favoriteIds = [];

// true: the list only shows the favorites
let onlyFavorites = false;

function setOnlyFavorites(value) {
  onlyFavorites = value;

  if (onlyFavorites) {
    favoritesButton.textContent = "All recipes";
  } else {
    favoritesButton.textContent = "My favorites";
  }
}

// GET /api/favorites -> 200 { favorites: [{ recipeId, createdAt }] }
async function loadFavorites() {
  try {
    const data = await callApi("GET", "/api/favorites");
    favoriteIds = data.favorites.map((favorite) => favorite.recipeId);

    // The recipes may already be on the page: update their buttons
    refreshRecipes();
  } catch (error) {
    handleApiError(error);
  }
}

// POST /api/favorites { recipeId } -> 201, 404, 409
// DELETE /api/favorites/:recipeId -> 204, 404
async function toggleFavorite(recipeId, button) {
  clearMessage();
  // A double click would send the request twice
  button.disabled = true;

  try {
    if (favoriteIds.includes(recipeId)) {
      await callApi("DELETE", `/api/favorites/${recipeId}`);
      favoriteIds = favoriteIds.filter((id) => id !== recipeId);
    } else {
      await callApi("POST", "/api/favorites", { recipeId: recipeId });
      favoriteIds.push(recipeId);
    }
  } catch (error) {
    handleApiError(error);
  }

  // Success or error: new cards, with an enabled button
  refreshRecipes();
}

// Switches between all recipes and only the favorites
function handleFavoritesToggle() {
  clearMessage();
  setOnlyFavorites(!onlyFavorites);
  searchInput.value = "";
  loadRecipes("");
}
// ---------- Ratings ----------

// The recipe shown in the detail section, or null when the list is shown
let openRecipe = null;

// Shows the rating part only for a logged-in user with an open recipe
function refreshRating() {
  if (currentUser === null || openRecipe === null) {
    ratingBox.hidden = true;
    return;
  }

  // Remove what belongs to the previous recipe
  ratingSummary.textContent = "";
  ratingForm.reset();
  ratingBox.hidden = false;

  loadRating(openRecipe.id);
}

// GET /api/ratings/:recipeId -> 200 { recipeId, average, count }
async function loadRating(recipeId) {
  try {
    const data = await callApi("GET", `/api/ratings/${recipeId}`);

    // Another recipe was opened in the meantime: ignore this answer
    if (openRecipe === null || openRecipe.id !== recipeId) {
      return;
    }

    if (data.average === null) {
      ratingSummary.textContent = "No ratings yet";
    } else {
      const ratings = countLabel(data.count, "rating");
      ratingSummary.textContent = `Average: ${data.average} / 5 (${ratings})`;
    }
  } catch (error) {
    handleApiError(error);
  }
}

// PUT /api/ratings/:recipeId { score } -> 200 { rating }, 400, 404, 502
async function handleRate(event) {
  event.preventDefault();
  clearMessage();

  const recipeId = openRecipe.id;
  // The value of a radio button is text, the API wants a number
  const body = { score: Number(ratingForm.elements["score"].value) };

  try {
    await callApi("PUT", `/api/ratings/${recipeId}`, body);
    showMessage("Your rating is saved");

    // The average has changed: ask for it again
    loadRating(recipeId);
  } catch (error) {
    handleApiError(error);
  }
}
// ---------- PDF ----------

// The API accepts 1 to 10 recipes per PDF
const MAX_PDF_RECIPES = 10;

// Ask for the status every 2 seconds, at most 10 times
const PDF_WAIT_MS = 2000;
const MAX_PDF_CHECKS = 10;

// Ids of the checked recipes
let selectedIds = [];

// true while a PDF is being requested
let pdfBusy = false;

// Id of the PDF that is ready to download, or null
let readyJobId = null;

function updatePdfButtons() {
  pdfButton.disabled = pdfBusy;
  shoppingButton.disabled = pdfBusy || selectedIds.length === 0;
  shoppingButton.textContent = `Shopping list (${selectedIds.length})`;
}

// A checkbox on a card was checked or unchecked
function handleSelect(recipeId, checkbox) {
  clearMessage();

  if (!checkbox.checked) {
    selectedIds = selectedIds.filter((id) => id !== recipeId);
  } else if (selectedIds.length >= MAX_PDF_RECIPES) {
    checkbox.checked = false;
    showError(`At most ${MAX_PDF_RECIPES} recipes per shopping list`);
  } else {
    selectedIds.push(recipeId);
  }

  updatePdfButtons();
}

// Pauses an async function: await wait(2000)
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// GET /api/pdf/jobs/:id -> 200 { job }, 404, 502, 504
// Asks for the status until the PDF is done or failed
async function followPdfJob(jobId, user) {
  for (let check = 1; check <= MAX_PDF_CHECKS; check++) {
    await wait(PDF_WAIT_MS);

    // Logged out in the meantime: stop asking
    if (currentUser !== user) {
      return;
    }

    const data = await callApi("GET", `/api/pdf/jobs/${jobId}`);

    if (data.job.status === "done") {
      pdfStatus.textContent = "Your PDF is ready";
      readyJobId = jobId;
      pdfDownloadButton.hidden = false;
      reloadStats();
      return;
    }
    if (data.job.status === "failed") {
      pdfStatus.textContent = "Your PDF could not be made, please try again";
      reloadStats();
      return;
    }
  }

  pdfStatus.textContent = "Your PDF takes too long, please try again later";
}

// POST /api/pdf/jobs { type, recipeIds } -> 202 { job }, 404, 429, 502, 504
async function createPdfJob(type, recipeIds) {
  clearMessage();
  pdfBox.hidden = true;
  // Forget the previous PDF
  readyJobId = null;
  pdfDownloadButton.hidden = true;

  // A double click would count twice in the limit of 5 PDFs
  pdfBusy = true;
  updatePdfButtons();

  const user = currentUser;

  try {
    const body = { type: type, recipeIds: recipeIds };
    const data = await callApi("POST", "/api/pdf/jobs", body);

    // Logged out during the request: there is nothing to follow
    if (currentUser === user) {
      pdfStatus.textContent = "Your PDF is being made...";
      pdfBox.hidden = false;
      await followPdfJob(data.job.id, user);
    }
  } catch (error) {
    // Also the errors of followPdfJob
    pdfBox.hidden = true;
    handleApiError(error);
  }

  // Success or error: the buttons work again
  pdfBusy = false;
  updatePdfButtons();
}

function handleRecipePdf() {
  createPdfJob("recipe", [openRecipe.id]);
}

function handleShoppingList() {
  createPdfJob("shoppingList", selectedIds);
}

// GET /api/pdf/jobs/:id/pdf -> 200 a PDF file, or a JSON error (409, 502, 504)
async function fetchPdf(jobId) {
  const token = localStorage.getItem(TOKEN_KEY);
  const options = { headers: { Authorization: "Bearer " + token } };

  let response;
  try {
    response = await fetch(`/api/pdf/jobs/${jobId}/pdf`, options);
  } catch {
    throw new Error("Cannot reach the server");
  }

  // Only a successful answer is a PDF: an error is still JSON
  if (!response.ok) {
    const data = await response.json();
    const error = new Error(data.error.message);
    error.status = data.error.status;
    throw error;
  }

  return response.blob();
}

async function handleDownload() {
  clearMessage();
  pdfDownloadButton.disabled = true;

  try {
    const blob = await fetchPdf(readyJobId);

    // A temporary address for the file that is now in memory
    const url = URL.createObjectURL(blob);

    // An invisible link with "download" saves the file
    const link = document.createElement("a");
    link.href = url;
    link.download = "recipe-library.pdf";
    link.click();

    // Free the memory
    URL.revokeObjectURL(url);
  } catch (error) {
    handleApiError(error);
  }

  pdfDownloadButton.disabled = false;
}

// ---------- Stats and health ----------

// RabbitMQ needs a moment before the counter knows about a new PDF
const STATS_WAIT_MS = 1000;

// GET /api/stats -> 200 { stats: { generated, failed } }
async function loadStats() {
  try {
    const data = await callApi("GET", "/api/stats");
    statsText.textContent = `PDFs generated: ${data.stats.generated}, failed: ${data.stats.failed}`;
  } catch {
    statsText.textContent = "PDF counter not available";
  }
}

// After a PDF: wait for the RabbitMQ event, then read the counter again
async function reloadStats() {
  await wait(STATS_WAIT_MS);
  loadStats();
}

// GET /api/health -> 200 { status, database: "up" } or 503 { status, database: "down" }
// Not with callApi: this 503 has no "error" field
async function loadHealth() {
  try {
    const response = await fetch("/api/health");
    const data = await response.json();

    if (data.database === "up" || data.database === "down") {
      healthText.textContent = `Database: ${data.database}`;
    } else {
      // Another answer, e.g. 429
      healthText.textContent = "Database: unknown";
    }
  } catch {
    healthText.textContent = "Database: unknown";
  }
}

// ---------- Start ----------

registerForm.addEventListener("submit", handleRegister);
loginForm.addEventListener("submit", handleLogin);
logoutButton.addEventListener("click", handleLogout);
searchForm.addEventListener("submit", handleSearch);
searchClearButton.addEventListener("click", handleSearchClear);
detailBackButton.addEventListener("click", handleDetailBack);
favoritesButton.addEventListener("click", handleFavoritesToggle);
ratingForm.addEventListener("submit", handleRate);
pdfButton.addEventListener("click", handleRecipePdf);
shoppingButton.addEventListener("click", handleShoppingList);
pdfDownloadButton.addEventListener("click", handleDownload);

checkSession();
loadRecipes("");
loadStats();
loadHealth();
