const API_BASE = '';

let apiKey = localStorage.getItem('rubbersearch_apikey') || '';

const apiKeyInput = document.getElementById('apiKeyInput');
const toggleApiKeyBtn = document.getElementById('toggleApiKey');
const generateApiKeyBtn = document.getElementById('generateApiKey');
const apiKeyStatus = document.getElementById('apiKeyStatus');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const maxResultsInput = document.getElementById('maxResults');
const searchResults = document.getElementById('searchResults');
const indexForm = document.getElementById('indexForm');
const indexStatus = document.getElementById('indexStatus');

function showStatus(element, message, isSuccess) {
    element.textContent = message;
    element.className = 'status-text';
    if (isSuccess) {
        element.classList.add('success');
    } else {
        element.classList.add('error');
    }
}

function clearStatus(element) {
    element.textContent = '';
    element.className = 'status-text';
}

function setApiKey(key) {
    apiKey = key;
    localStorage.setItem('rubbersearch_apikey', key);
    apiKeyInput.value = key;
}

apiKeyInput.value = apiKey;

apiKeyInput.addEventListener('input', (e) => {
    setApiKey(e.target.value);
});

toggleApiKeyBtn.addEventListener('click', () => {
    if (apiKeyInput.type === 'password') {
        apiKeyInput.type = 'text';
        toggleApiKeyBtn.textContent = '🙈';
    } else {
        apiKeyInput.type = 'password';
        toggleApiKeyBtn.textContent = '👁️';
    }
});

generateApiKeyBtn.addEventListener('click', async () => {
    try {
        const response = await fetch(`${API_BASE}/api/requestkey`);
        const data = await response.json();
        if (data.apikey) {
            setApiKey(data.apikey);
            showStatus(apiKeyStatus, 'API Key generated successfully!', true);
        }
    } catch (error) {
        showStatus(apiKeyStatus, 'Failed to generate API Key: ' + error.message, false);
    }
});

const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        
        tab.classList.add('active');
        document.getElementById(`${tab.dataset.tab}-tab`).classList.add('active');
    });
});

searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        performSearch();
    }
});

async function performSearch() {
    if (!apiKey) {
        showStatus(searchResults, 'Please enter an API Key first.', false);
        return;
    }

    const query = searchInput.value.trim();
    if (!query) {
        showStatus(searchResults, 'Please enter a search query.', false);
        return;
    }

    const max = parseInt(maxResultsInput.value) || 10;

    try {
        const response = await fetch(`${API_BASE}/api/search?q=${encodeURIComponent(query)}&max=${max}`, {
            headers: {
                'Authorization': `Bearer ${apiKey}`
            }
        });

        if (!response.ok) {
            throw new Error(await response.text() || 'Search failed');
        }

        const results = await response.json();
        displayResults(results);
    } catch (error) {
        searchResults.innerHTML = `<p class="status-text error">Error: ${error.message}</p>`;
    }
}

function displayResults(results) {
    if (results.length === 0) {
        searchResults.innerHTML = '<p class="status-text">No results found.</p>';
        return;
    }

    searchResults.innerHTML = results.map(result => `
        <div class="search-result-item">
            <span class="score">Score: ${result.score.toFixed(4)}</span>
            <h3>${result.url ? `<a href="${result.url}" target="_blank">${result.title || result.docId}</a>` : result.title || result.docId}</h3>
            <p class="snippet">${result.snippet}</p>
        </div>
    `).join('');
}

indexForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!apiKey) {
        showStatus(indexStatus, 'Please enter an API Key first.', false);
        return;
    }

    const doc = {
        docId: document.getElementById('docId').value,
        title: document.getElementById('title').value,
        content: document.getElementById('content').value,
        url: document.getElementById('url').value
    };

    try {
        const response = await fetch(`${API_BASE}/api/index`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify(doc)
        });

        if (!response.ok) {
            throw new Error(await response.text() || 'Failed to index document');
        }

        showStatus(indexStatus, 'Document indexed successfully!', true);
        indexForm.reset();
    } catch (error) {
        showStatus(indexStatus, 'Error: ' + error.message, false);
    }
});