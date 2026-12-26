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
// ---------- Start ----------

registerForm.addEventListener("submit", handleRegister);
loginForm.addEventListener("submit", handleLogin);
logoutButton.addEventListener("click", handleLogout);
searchForm.addEventListener("submit", handleSearch);
searchClearButton.addEventListener("click", handleSearchClear);
detailBackButton.addEventListener("click", handleDetailBack);
favoritesButton.addEventListener("click", handleFavoritesToggle);
ratingForm.addEventListener("submit", handleRate);

checkSession();
loadRecipes("");
