document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const langSelect = document.getElementById('langSelect');
  const tabs = document.querySelectorAll('.tab');
  const tabContents = document.querySelectorAll('.tab-content');
  const urlInput = document.getElementById('urlInput');
  const nameInput = document.getElementById('nameInput');
  const bookmarkletLink = document.getElementById('bookmarkletLink');

  let currentMode = 'external'; // 'external' or 'raw'
  let currentLang = 'en';

  // Initialize CodeMirror
  const editor = CodeMirror.fromTextArea(document.getElementById('rawCodeInput'), {
    lineNumbers: true,
    mode: "javascript",
    theme: "default",
    viewportMargin: Infinity
  });

  // i18n update function
  function updateLanguage(lang) {
    currentLang = lang;
    const dict = translations[lang] || translations['en'];

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) {
        if (el.tagName === 'INPUT') {
          el.placeholder = dict[key];
        } else {
          el.textContent = dict[key];
        }
      }
    });

    document.documentElement.lang = lang;

    // Default name fallback based on language
    if (!nameInput.value.trim()) {
      bookmarkletLink.textContent = dict['defaultName'];
    }
  }

  // Language selector change
  langSelect.addEventListener('change', (e) => {
    updateLanguage(e.target.value);
    updateURL();
  });

  // Tab switching
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active from all
      tabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(tc => tc.classList.remove('active'));

      // Add active to clicked
      tab.classList.add('active');
      currentMode = tab.getAttribute('data-tab');
      const contentId = currentMode === 'external' ? 'externalContent' : 'rawContent';
      document.getElementById(contentId).classList.add('active');

      if (currentMode === 'raw') {
        editor.refresh(); // Fix CodeMirror sizing when made visible
      }

      updateBookmarklet();
      updateURL();
    });
  });

  // Bookmarklet Generation
  function generateBookmarkletURI() {
    if (currentMode === 'external') {
      const url = urlInput.value.trim();
      if (!url) return 'javascript:void(0);';
      // Escaping for safe injection
      const safeUrl = url.replace(/'/g, "\\'").replace(/"/g, '\\"');
      return `javascript:(function(){var s=document.createElement('script');s.src='${safeUrl}';s.type='text/javascript';document.getElementsByTagName('head')[0].appendChild(s);})();`;
    } else {
      const code = editor.getValue().trim();
      if (!code) return 'javascript:void(0);';

      // Minify/Encode basic raw JS for bookmarklet
      let encodedCode = encodeURIComponent(`(function(){${code}})();`);
      return `javascript:${encodedCode}`;
    }
  }

  function updateBookmarklet() {
    const name = nameInput.value.trim();
    const dict = translations[currentLang] || translations['en'];
    bookmarkletLink.textContent = name || dict['defaultName'];
    bookmarkletLink.href = generateBookmarkletURI();
  }

  // Update URL parameters for sharing
  function updateURL() {
    const params = new URLSearchParams();
    params.set('mode', currentMode);
    params.set('lang', currentLang);

    if (nameInput.value.trim()) {
      params.set('name', nameInput.value.trim());
    }

    if (currentMode === 'external') {
      if (urlInput.value.trim()) params.set('url', urlInput.value.trim());
    } else {
      const code = editor.getValue().trim();
      if (code) params.set('code', code);
    }

    const newUrl = window.location.pathname + '?' + params.toString();
    window.history.replaceState({}, '', newUrl);
  }

  // Input listeners
  urlInput.addEventListener('input', () => {
    updateBookmarklet();
    updateURL();
  });

  nameInput.addEventListener('input', () => {
    updateBookmarklet();
    updateURL();
  });

  editor.on('change', () => {
    updateBookmarklet();
    updateURL();
  });

  // Prevent default click on bookmarklet link to avoid navigation if clicked accidentally
  bookmarkletLink.addEventListener('click', (e) => {
    e.preventDefault();
  });

  // Load from URL parameters on startup
  function loadFromURL() {
    const params = new URLSearchParams(window.location.search);

    const lang = params.get('lang');
    if (lang && translations[lang]) {
      langSelect.value = lang;
      updateLanguage(lang);
    } else {
      updateLanguage('en');
    }

    const mode = params.get('mode');
    if (mode === 'raw') {
      const rawTab = document.querySelector('[data-tab="raw"]');
      if (rawTab) rawTab.click();

      const code = params.get('code');
      if (code) {
        editor.setValue(code);
      }
    } else {
      const url = params.get('url');
      if (url) {
        urlInput.value = url;
      }
    }

    const name = params.get('name');
    if (name) {
      nameInput.value = name;
    }

    updateBookmarklet();
  }

  loadFromURL();
});
