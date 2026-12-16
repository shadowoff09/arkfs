// ArkFS frontend controller
let currentPath = '';

// DOM elements
const elLoginScreen = document.getElementById('login-screen');
const elAppView = document.getElementById('app-view');
const elLoginOidc = document.getElementById('login-oidc-container');
const elLoginDivider = document.getElementById('login-divider');
const elLoginPasswordForm = document.getElementById('login-password-form');
const elLoginPasswordInput = document.getElementById('login-password');
const elLoginErrorMsg = document.getElementById('login-error-msg');
const elBtnLogout = document.getElementById('btn-logout');
const elUserBadge = document.getElementById('user-badge');
const elUsernameDisplay = document.getElementById('username-display');

const elFileList = document.getElementById('file-list');
const elBreadcrumb = document.getElementById('breadcrumb');
const elItemsCount = document.getElementById('items-count');
const elEmptyState = document.getElementById('empty-state');
const elDropOverlay = document.getElementById('drop-overlay');
const elUploadInput = document.getElementById('file-upload-input');
const elUploadToast = document.getElementById('upload-toast');
const elUploadPct = document.getElementById('upload-status-pct');
const elUploadBar = document.getElementById('upload-progress-bar');
const elUploadStatusText = document.getElementById('upload-status-text');

const elModalEditor = document.getElementById('modal-editor');
const elEditorFilename = document.getElementById('editor-filename');
const elEditorTextarea = document.getElementById('editor-textarea');
const elBtnSaveFile = document.getElementById('btn-save-file');
const elBtnCloseEditor = document.getElementById('btn-close-editor');

const elModalPrompt = document.getElementById('modal-prompt');
const elPromptTitle = document.getElementById('prompt-title');
const elPromptDesc = document.getElementById('prompt-desc');
const elPromptInput = document.getElementById('prompt-input');
const elBtnPromptCancel = document.getElementById('btn-prompt-cancel');
const elBtnPromptConfirm = document.getElementById('btn-prompt-confirm');

let promptCallback = null;
let currentEditingPath = null;

// Auth check
async function checkAuthAndInit() {
  try {
    const res = await fetch('/api/auth/config');
    if (!res.ok) {
      showLoginScreen({ oidc_enabled: false, password_enabled: true });
      return;
    }
    const config = await res.json();
    if (config.authenticated) {
      showAppView(config.username);
    } else {
      showLoginScreen(config);
    }
  } catch (err) {
    showLoginScreen({ oidc_enabled: false, password_enabled: true });
  }
}

function showLoginScreen(config) {
  elAppView.classList.add('hidden');
  elLoginScreen.classList.remove('hidden');

  elLoginOidc.classList.toggle('hidden', !config.oidc_enabled);
  elLoginPasswordForm.classList.toggle('hidden', !config.password_enabled);
  elLoginDivider.classList.toggle('hidden', !(config.oidc_enabled && config.password_enabled));
}

function showAppView(username) {
  elLoginScreen.classList.add('hidden');
  elAppView.classList.remove('hidden');

  if (username && username !== 'public') {
    elUserBadge.classList.remove('hidden');
    elUsernameDisplay.textContent = username;
  } else {
    elUserBadge.classList.add('hidden');
  }

  const initialHash = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  loadFolder(initialHash || '');
}

elLoginPasswordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  elLoginErrorMsg.classList.add('hidden');

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: elLoginPasswordInput.value }),
    });

    if (res.ok) {
      elLoginPasswordInput.value = '';
      checkAuthAndInit();
    } else {
      const err = await res.text();
      elLoginErrorMsg.textContent = err || 'Invalid password';
      elLoginErrorMsg.classList.remove('hidden');
    }
  } catch (err) {
    elLoginErrorMsg.textContent = 'Network error while signing in';
    elLoginErrorMsg.classList.remove('hidden');
  }
});

elBtnLogout.addEventListener('click', async () => {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch (e) {}
  window.location.reload();
});

// UI helpers
function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function formatDate(timestamp) {
  if (!timestamp) return '-';
  const d = new Date(timestamp * 1000);
  return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getFileIcon(isDir, name) {
  if (isDir) {
    return `<svg class="w-5 h-5 text-amber-400" fill="currentColor" viewBox="0 0 24 24"><path d="M19.5 21a3 3 0 0 0 3-3v-4.5a3 3 0 0 0-3-3h-1.5V9a3 3 0 0 0-3-3h-3.379a3 3 0 0 1-2.121-.879L8.379 4.04A3 3 0 0 0 6.257 3.16H4.5A3 3 0 0 0 1.5 6.16v11.84A3 3 0 0 0 4.5 21h15Z"/></svg>`;
  }
  const ext = name.split('.').pop().toLowerCase();
  const codeExts = ['rs', 'js', 'ts', 'py', 'go', 'html', 'css', 'json', 'yaml', 'yml', 'toml', 'sh', 'md', 'sql', 'c', 'cpp', 'h'];
  if (codeExts.includes(ext)) {
    return `<svg class="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/></svg>`;
  }
  return `<svg class="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>`;
}

function openPrompt(title, desc, initialValue, callback) {
  elPromptTitle.textContent = title;
  elPromptDesc.textContent = desc;
  elPromptInput.value = initialValue || '';
  promptCallback = callback;
  elModalPrompt.classList.remove('hidden');
  setTimeout(() => {
    elPromptInput.focus();
    elPromptInput.select();
  }, 50);
}

function closePrompt() {
  elModalPrompt.classList.add('hidden');
  promptCallback = null;
}

elBtnPromptCancel.addEventListener('click', closePrompt);
elBtnPromptConfirm.addEventListener('click', () => {
  if (promptCallback) {
    promptCallback(elPromptInput.value.trim());
  }
  closePrompt();
});

elPromptInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    elBtnPromptConfirm.click();
  } else if (e.key === 'Escape') {
    closePrompt();
  }
});

// File navigation
async function loadFolder(path = '') {
  currentPath = path;
  window.location.hash = encodeURIComponent(path);

  try {
    const res = await fetch(`/api/files?path=${encodeURIComponent(path)}`);
    if (res.status === 401) {
      checkAuthAndInit();
      return;
    }
    if (!res.ok) {
      alert(`Error: ${await res.text()}`);
      return;
    }
    const data = await res.json();
    renderBreadcrumb(path);
    renderFileList(data.items || []);
  } catch (e) {}
}

function renderBreadcrumb(path) {
  elBreadcrumb.innerHTML = '';

  const rootBtn = document.createElement('button');
  rootBtn.className = 'hover:text-white transition flex items-center gap-1';
  rootBtn.innerHTML = `
    <svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
    <span>root</span>
  `;
  rootBtn.onclick = () => loadFolder('');
  elBreadcrumb.appendChild(rootBtn);

  if (!path) return;

  const parts = path.split('/').filter(Boolean);
  let acc = '';
  for (let i = 0; i < parts.length; i++) {
    acc += (acc ? '/' : '') + parts[i];
    const targetPath = acc;

    const sep = document.createElement('span');
    sep.className = 'text-slate-600';
    sep.textContent = '/';
    elBreadcrumb.appendChild(sep);

    const btn = document.createElement('button');
    btn.className = (i === parts.length - 1) ? 'text-white font-semibold' : 'hover:text-white transition';
    btn.textContent = parts[i];
    btn.onclick = () => loadFolder(targetPath);
    elBreadcrumb.appendChild(btn);
  }
}

function renderFileList(items) {
  elFileList.innerHTML = '';
  elItemsCount.textContent = `${items.length} item${items.length === 1 ? '' : 's'}`;

  if (items.length === 0) {
    elEmptyState.classList.remove('hidden');
    return;
  }
  elEmptyState.classList.add('hidden');

  if (currentPath) {
    const parentPath = currentPath.includes('/') ? currentPath.substring(0, currentPath.lastIndexOf('/')) : '';
    const tr = document.createElement('tr');
    tr.className = 'cursor-pointer select-none';
    tr.innerHTML = `
      <td class="py-2.5 px-4 text-slate-400">
        <svg class="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 17l-5-5m0 0l5-5m-5 5h12"/></svg>
      </td>
      <td class="py-2.5 px-4 text-slate-300 font-medium" colspan="4">.. (Back)</td>
    `;
    tr.onclick = () => loadFolder(parentPath);
    elFileList.appendChild(tr);
  }

  items.sort((a, b) => {
    if (a.is_dir === b.is_dir) return a.name.localeCompare(b.name);
    return a.is_dir ? -1 : 1;
  });

  items.forEach(item => {
    const tr = document.createElement('tr');
    const itemPath = currentPath ? `${currentPath}/${item.name}` : item.name;

    tr.innerHTML = `
      <td class="py-3 px-4">
        ${getFileIcon(item.is_dir, item.name)}
      </td>
      <td class="py-3 px-4">
        <a href="javascript:void(0)" class="text-slate-200 hover:text-blue-400 font-medium transition flex items-center gap-1.5 break-all">
          ${item.name}
        </a>
      </td>
      <td class="py-3 px-4 text-xs font-mono text-slate-400 text-right">
        ${item.is_dir ? '-' : formatBytes(item.size)}
      </td>
      <td class="py-3 px-4 text-xs text-slate-400 text-right hidden md:table-cell">
        ${formatDate(item.modified)}
      </td>
      <td class="py-3 px-4 text-center">
        <div class="flex items-center justify-center gap-1">
          ${!item.is_dir ? `
            <button class="action-icon-btn action-edit" title="Edit File">
              <svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
            </button>
            <a href="/api/download?path=${encodeURIComponent(itemPath)}" download="${item.name}" class="action-icon-btn" title="Download">
              <svg class="w-4 h-4 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
            </a>
          ` : `
            <button class="action-icon-btn text-slate-500 opacity-50 cursor-not-allowed" title="Folder download not available">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/></svg>
            </button>
          `}
          <button class="action-icon-btn action-rename" title="Rename / Move">
            <svg class="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
          </button>
          <button class="action-icon-btn action-delete hover:text-rose-400" title="Delete">
            <svg class="w-4 h-4 text-rose-400/80 hover:text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
          </button>
        </div>
      </td>
    `;

    const link = tr.querySelector('a');
    link.onclick = () => {
      if (item.is_dir) {
        loadFolder(itemPath);
      } else {
        openEditor(itemPath, item.name);
      }
    };

    const btnEdit = tr.querySelector('.action-edit');
    if (btnEdit) {
      btnEdit.onclick = (e) => {
        e.stopPropagation();
        openEditor(itemPath, item.name);
      };
    }

    const btnRename = tr.querySelector('.action-rename');
    if (btnRename) {
      btnRename.onclick = (e) => {
        e.stopPropagation();
        openPrompt('Rename / Move', `New path or name for "${item.name}":`, itemPath, async (newVal) => {
          if (!newVal || newVal === itemPath) return;
          const res = await fetch('/api/rename', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ from: itemPath, to: newVal })
          });
          if (res.ok) {
            loadFolder(currentPath);
          } else {
            alert(`Error moving/renaming: ${await res.text()}`);
          }
        });
      };
    }

    const btnDelete = tr.querySelector('.action-delete');
    if (btnDelete) {
      btnDelete.onclick = async (e) => {
        e.stopPropagation();
        if (confirm(`Delete "${item.name}"?`)) {
          const res = await fetch(`/api/delete?path=${encodeURIComponent(itemPath)}`, {
            method: 'DELETE'
          });
          if (res.ok) {
            loadFolder(currentPath);
          } else {
            alert(`Error deleting: ${await res.text()}`);
          }
        }
      };
    }

    elFileList.appendChild(tr);
  });
}

// Text editor
async function openEditor(path, filename) {
  currentEditingPath = path;
  elEditorFilename.textContent = filename || path.split('/').pop();
  elEditorTextarea.value = 'Loading...';
  elModalEditor.classList.remove('hidden');

  try {
    const res = await fetch(`/api/content?path=${encodeURIComponent(path)}`);
    if (res.ok) {
      elEditorTextarea.value = await res.text();
      elEditorTextarea.focus();
    } else {
      elEditorTextarea.value = '';
      alert(`Error loading file: ${await res.text()}`);
    }
  } catch (err) {
    elEditorTextarea.value = '';
    alert('Connection error loading file');
  }
}

async function saveCurrentFile() {
  if (!currentEditingPath) return;
  try {
    const res = await fetch(`/api/content?path=${encodeURIComponent(currentEditingPath)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: elEditorTextarea.value
    });
    if (res.ok) {
      const origText = elBtnSaveFile.textContent;
      elBtnSaveFile.textContent = 'Saved!';
      elBtnSaveFile.classList.replace('btn-primary', 'bg-emerald-600');
      setTimeout(() => {
        elBtnSaveFile.textContent = origText;
        elBtnSaveFile.classList.replace('bg-emerald-600', 'btn-primary');
      }, 1500);
      loadFolder(currentPath);
    } else {
      alert(`Error saving: ${await res.text()}`);
    }
  } catch (e) {
    alert('Error saving file');
  }
}

elBtnSaveFile.addEventListener('click', saveCurrentFile);
elBtnCloseEditor.addEventListener('click', () => {
  elModalEditor.classList.add('hidden');
  currentEditingPath = null;
});

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    if (!elModalEditor.classList.contains('hidden')) {
      e.preventDefault();
      saveCurrentFile();
    }
  }
});

// Top bar actions
document.getElementById('btn-refresh').addEventListener('click', () => loadFolder(currentPath));

document.getElementById('btn-new-file').addEventListener('click', () => {
  openPrompt('Create New File', 'Filename (e.g., notes.txt):', '', async (val) => {
    if (!val) return;
    const filePath = currentPath ? `${currentPath}/${val}` : val;
    const res = await fetch(`/api/content?path=${encodeURIComponent(filePath)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: ''
    });
    if (res.ok) {
      loadFolder(currentPath);
      openEditor(filePath, val);
    } else {
      alert(`Error creating file: ${await res.text()}`);
    }
  });
});

document.getElementById('btn-new-folder').addEventListener('click', () => {
  openPrompt('Create New Folder', 'Folder name:', '', async (val) => {
    if (!val) return;
    const dirPath = currentPath ? `${currentPath}/${val}` : val;
    const res = await fetch('/api/mkdir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: dirPath })
    });
    if (res.ok) {
      loadFolder(currentPath);
    } else {
      alert(`Error creating folder: ${await res.text()}`);
    }
  });
});

// Upload with streaming
function uploadFiles(fileList) {
  if (!fileList || fileList.length === 0) return;

  const total = fileList.length;
  let currentIdx = 0;

  function uploadNext() {
    if (currentIdx >= total) {
      elUploadToast.classList.add('hidden');
      loadFolder(currentPath);
      return;
    }

    const file = fileList[currentIdx];
    elUploadToast.classList.remove('hidden');
    elUploadStatusText.textContent = `Uploading (${currentIdx + 1}/${total}): ${file.name}`;
    elUploadBar.style.width = '0%';
    elUploadPct.textContent = '0%';

    const xhr = new XMLHttpRequest();
    const url = `/api/upload?path=${encodeURIComponent(currentPath)}&filename=${encodeURIComponent(file.name)}`;

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        const pct = Math.round((e.loaded / e.total) * 100);
        elUploadBar.style.width = pct + '%';
        elUploadPct.textContent = pct + '%';
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        currentIdx++;
        uploadNext();
      } else {
        alert(`Upload error for "${file.name}": ${xhr.responseText}`);
        currentIdx++;
        uploadNext();
      }
    };

    xhr.onerror = () => {
      alert(`Network error uploading "${file.name}"`);
      currentIdx++;
      uploadNext();
    };

    xhr.open('POST', url, true);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.send(file);
  }

  uploadNext();
}

elUploadInput.addEventListener('change', (e) => {
  uploadFiles(e.target.files);
  e.target.value = '';
});

// Drag & Drop
let dragCounter = 0;
window.addEventListener('dragenter', (e) => {
  e.preventDefault();
  dragCounter++;
  elDropOverlay.classList.remove('opacity-0');
  elDropOverlay.classList.add('opacity-100');
});

window.addEventListener('dragleave', (e) => {
  e.preventDefault();
  dragCounter--;
  if (dragCounter <= 0) {
    dragCounter = 0;
    elDropOverlay.classList.remove('opacity-100');
    elDropOverlay.classList.add('opacity-0');
  }
});

window.addEventListener('dragover', (e) => {
  e.preventDefault();
});

window.addEventListener('drop', (e) => {
  e.preventDefault();
  dragCounter = 0;
  elDropOverlay.classList.remove('opacity-100');
  elDropOverlay.classList.add('opacity-0');

  if (e.dataTransfer && e.dataTransfer.files) {
    uploadFiles(e.dataTransfer.files);
  }
});

window.addEventListener('hashchange', () => {
  const hash = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  if (hash !== currentPath) {
    loadFolder(hash);
  }
});

checkAuthAndInit();
