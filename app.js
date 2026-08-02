const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const PLACEHOLDER_POSTER = 'https://via.placeholder.com/300x450?text=No+Poster';

const searchInput = document.getElementById('movie-search-input');
const movieGrid = document.getElementById('movie-display-grid');

let searchTimeoutId = null;

function formatRating(voteAverage) {
    if (voteAverage == null || Number.isNaN(voteAverage)) {
        return 'N/A';
    }
    return voteAverage.toFixed(1);
}

function getPosterUrl(posterPath) {
    if (!posterPath) {
        return PLACEHOLDER_POSTER;
    }
    return `${TMDB_IMAGE_BASE_URL}${posterPath}`;
}

function createMovieCard(movie) {
    const title = movie.title || 'Untitled';
    const rating = formatRating(movie.vote_average);
    const posterUrl = getPosterUrl(movie.poster_path);

    const article = document.createElement('article');
    article.className = 'movie-card';
    article.dataset.movieId = String(movie.id);

    const poster = document.createElement('img');
    poster.src = posterUrl;
    poster.alt = `${title} poster`;
    poster.className = 'movie-poster';
    poster.loading = 'lazy';
    poster.addEventListener('error', () => {
        poster.src = PLACEHOLDER_POSTER;
    });

    const info = document.createElement('div');
    info.className = 'movie-info';

    const titleEl = document.createElement('h2');
    titleEl.className = 'movie-title';
    titleEl.textContent = title;

    const ratingEl = document.createElement('p');
    ratingEl.className = 'movie-rating';
    ratingEl.setAttribute('aria-label', `Rating ${rating} out of 10`);
    ratingEl.textContent = `★ ${rating}`;

    info.append(titleEl, ratingEl);
    article.append(poster, info);

    return article;
}

function renderMovies(movies) {
    movieGrid.replaceChildren();

    if (!movies.length) {
        const message = document.createElement('p');
        message.className = 'grid-message';
        message.textContent = 'No movies found. Try a different search.';
        movieGrid.appendChild(message);
        return;
    }

    const fragment = document.createDocumentFragment();
    movies.forEach((movie) => fragment.appendChild(createMovieCard(movie)));
    movieGrid.appendChild(fragment);
}

function renderMessage(text, type = 'info') {
    movieGrid.replaceChildren();
    const message = document.createElement('p');
    message.className = `grid-message grid-message--${type}`;
    message.textContent = text;
    movieGrid.appendChild(message);
}

function ensureApiKey() {
    if (typeof TMDB_API_KEY !== 'string' || TMDB_API_KEY === 'YOUR_TMDB_API_KEY_HERE' || !TMDB_API_KEY.trim()) {
        renderMessage(
            'Add your TMDB API key in config.js. Get one free at themoviedb.org/settings/api.',
            'error'
        );
        return false;
    }
    return true;
}

async function fetchFromTmdb(endpoint, params = {}) {
    const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
    url.searchParams.set('api_key', TMDB_API_KEY);

    Object.entries(params).forEach(([key, value]) => {
        if (value != null && value !== '') {
            url.searchParams.set(key, value);
        }
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`TMDB request failed (${response.status})`);
    }

    return response.json();
}

async function loadPopularMovies() {
    if (!ensureApiKey()) {
        return;
    }

    renderMessage('Loading movies...', 'loading');

    try {
        const data = await fetchFromTmdb('/movie/popular');
        renderMovies(data.results || []);
    } catch (error) {
        renderMessage('Could not load movies. Check your API key and connection.', 'error');
        console.error(error);
    }
}

async function searchMovies(query) {
    if (!ensureApiKey()) {
        return;
    }

    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
        loadPopularMovies();
        return;
    }

    renderMessage('Searching...', 'loading');

    try {
        const data = await fetchFromTmdb('/search/movie', { query: trimmedQuery });
        renderMovies(data.results || []);
    } catch (error) {
        renderMessage('Search failed. Please try again.', 'error');
        console.error(error);
    }
}

function handleSearchInput(event) {
    clearTimeout(searchTimeoutId);
    searchTimeoutId = setTimeout(() => {
        searchMovies(event.target.value);
    }, 350);
}

searchInput.addEventListener('input', handleSearchInput);

loadPopularMovies();
