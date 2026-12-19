import { state } from './state.js';
import { parseGPX } from './gpxParser.js';
import { addTrack } from './tracks.js';

function handleFiles(files) {
  [...files].forEach(file => {
    if (!file.name.toLowerCase().endsWith('.gpx')) return;
    const reader = new FileReader();
    reader.onload = e => {
      try { const parsed = parseGPX(e.target.result, file.name); addTrack(parsed, file.name); }
      catch (err) { alert(state.T.errorIn + ' ' + file.name + ' : ' + err.message); }
    };
    reader.readAsText(file);
  });
}

export function initUpload() {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');

  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop', e => { e.preventDefault(); dropZone.classList.remove('drag-over'); handleFiles(e.dataTransfer.files); });
  fileInput.addEventListener('change', e => { handleFiles(e.target.files); fileInput.value = ''; });

  dropZone.addEventListener('click', () => fileInput.click());
  document.getElementById('empty-add-btn').addEventListener('click', () => fileInput.click());
}
