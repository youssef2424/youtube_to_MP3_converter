// PulseTune - Main JS
function formatBytes(bytes) {
    if (!bytes || bytes === 0) return 'Unknown';
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
}

const urlInput = document.getElementById('url');
const searchForm = document.getElementById('search-form');
const searchBtn = document.getElementById('search-btn');
const preview = document.getElementById('video-preview');
const thumb = document.getElementById('video-thumb');
const title = document.getElementById('video-title');
const channel = document.getElementById('video-channel');
const qualitySelect = document.getElementById('quality');
const downloadForm = document.getElementById('download-form');
const downloadBtn = document.getElementById('download-btn');
const progressGroup = document.getElementById('progress-group');
const progressBar = document.getElementById('progress-bar');
const successMessage = document.getElementById('success-message');
const explanation = document.getElementById('explanation');
const themeToggle = document.getElementById('theme-toggle');
let currentUrl = '';

// Theme toggle
function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    themeToggle.innerHTML = theme === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
}
if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        setTheme(current === 'dark' ? 'light' : 'dark');
    });
    // Init theme
    setTheme(localStorage.getItem('theme') || 'dark');
}

searchForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const url = urlInput.value.trim();
    if (!url) return;
    searchBtn.disabled = true;
    searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
    fetch('/video_info', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url})
    })
    .then(res => res.json())
    .then(data => {
        if (data.error) throw new Error(data.error);
        thumb.src = data.thumbnail;
        title.textContent = data.title;
        channel.textContent = data.channel ? 'By ' + data.channel : '';
        // Populate qualities with size
        qualitySelect.innerHTML = '';
        (data.qualities || []).forEach(q => {
            const opt = document.createElement('option');
            opt.value = q.abr;
            opt.textContent = `${q.abr} kbps (${formatBytes(q.filesize)})`;
            qualitySelect.appendChild(opt);
        });
        preview.style.display = 'block';
        successMessage.style.display = 'none';
        progressGroup.style.display = 'none';
        currentUrl = url;
        explanation.style.display = 'block';
    })
    .catch(err => {
        preview.style.display = 'none';
        successMessage.style.display = 'none';
        alert('Error: ' + err.message);
    })
    .finally(() => {
        searchBtn.disabled = false;
        searchBtn.innerHTML = '<i class="fas fa-search"></i> Search';
    });
});

downloadForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const quality = qualitySelect.value;
    if (!currentUrl || !quality) return;
    downloadBtn.disabled = true;
    downloadBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Downloading...';
    progressGroup.style.display = 'block';
    progressBar.style.width = '0%';
    progressBar.textContent = '0%';
    let percent = 0;
    const interval = setInterval(() => {
        percent += Math.random() * 12 + 8;
        if (percent > 98) percent = 98;
        progressBar.style.width = percent + '%';
        progressBar.textContent = Math.floor(percent) + '%';
    }, 300);
    fetch('/download', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url: currentUrl, quality})
    })
    .then(res => res.json())
    .then(data => {
        clearInterval(interval);
        progressBar.style.width = '100%';
        progressBar.textContent = '100%';
        if (data.error) throw new Error(data.error);
        // Show success message and download link
        successMessage.style.display = 'block';
        successMessage.innerHTML = `<i class='fas fa-check-circle'></i> Download completed! <br><a href='/downloads/${encodeURIComponent(data.filename)}' class='btn btn-light mt-2'><i class='fas fa-file-audio'></i> Download MP3</a>`;
    })
    .catch(err => {
        clearInterval(interval);
        progressBar.style.width = '0%';
        progressBar.textContent = '0%';
        successMessage.style.display = 'none';
        alert('Error: ' + err.message);
    })
    .finally(() => {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML = '<i class="fas fa-download"></i> Download';
    });
});
