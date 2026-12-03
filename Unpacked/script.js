const form = document.querySelector("#searchForm");
const input = document.querySelector("#searchInput");
const statusMessage = document.querySelector("#resultsInfo");
const sortSelect = document.querySelector("#sortSelect");
const yearFilter = document.querySelector("#filter-year");
const grid = document.querySelector("#moviesGrid");

let currentMovies = [];
let latestSearch = 0;

function posterPlaceholder() {
  const placeholder = document.createElement("div");
  placeholder.className = "movie-card__poster-placeholder";
  placeholder.textContent = "Poster unavailable";
  return placeholder;
}

function createMovieCard(movie) {
  const card = document.createElement("article");
  card.className = "movie-card";
  if (movie.Poster && movie.Poster !== "N/A") {
    const poster = document.createElement("img");
    poster.className = "movie-card__img";
    poster.alt = "";
    poster.addEventListener("error", () => poster.replaceWith(posterPlaceholder()));
    poster.src = movie.Poster;
    card.append(poster);
  } else {
    card.append(posterPlaceholder());
  }

  const title = document.createElement("h2");
  title.className = "movie-card__title";
  title.textContent = movie.Title;
  const year = document.createElement("p");
  year.className = "movie-card__year";
  year.textContent = movie.Year;
  card.append(title, year);
  return card;
}

function renderMovies() {
  if (!currentMovies.length) return;
  const year = yearFilter.value.trim();
  const visibleMovies = currentMovies.filter(movie => !year || movie.Year === year);
  switch (sortSelect.value) {
    case "a-z":
      visibleMovies.sort((a, b) => a.Title.localeCompare(b.Title));
      break;
    case "z-a":
      visibleMovies.sort((a, b) => b.Title.localeCompare(a.Title));
      break;
    case "newest":
      visibleMovies.sort((a, b) => Number(b.Year) - Number(a.Year));
      break;
    case "oldest":
      visibleMovies.sort((a, b) => Number(a.Year) - Number(b.Year));
      break;
  }
  grid.replaceChildren(...visibleMovies.map(createMovieCard));
  statusMessage.textContent = visibleMovies.length
    ? `Showing ${visibleMovies.length} of ${currentMovies.length} movies on this page.`
    : `No movies from ${year} on this page. Clear the year to see all ${currentMovies.length} results.`;
}

sortSelect.addEventListener("change", renderMovies);
yearFilter.addEventListener("input", renderMovies);

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) {
    input.value = "";
    input.reportValidity();
    return;
  }

  let apiKey = localStorage.getItem("omdbApiKey");
  if (!apiKey) {
    apiKey = prompt("Enter your OMDb API key:")?.trim();
    if (!apiKey) return;
    localStorage.setItem("omdbApiKey", apiKey);
  }
  const params = new URLSearchParams({ apikey: apiKey.trim(), s: title, type: "movie" });
  const searchNumber = ++latestSearch;
  yearFilter.value = "";
  currentMovies = [];
  grid.replaceChildren();
  statusMessage.textContent = "Searching for movies...";

  try {
    const response = await fetch(`https://www.omdbapi.com/?${params}`);
    const data = await response.json();
    if (searchNumber !== latestSearch) return;
    if (data.Response === "False") {
      statusMessage.textContent = data.Error || "No movies found.";
      if (/invalid api key/i.test(data.Error)) {
        localStorage.removeItem("omdbApiKey");
      }
      return;
    }
    if (!response.ok) throw new Error("OMDb request failed");
    currentMovies = data.Search || [];
    if (currentMovies.length) renderMovies();
    else statusMessage.textContent = "No movies found.";
  } catch {
    if (searchNumber === latestSearch) {
      statusMessage.textContent = "Could not reach OMDb. Try again.";
    }
  }
});
