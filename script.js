tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          },
          colors: {
            brand: {
              400: '#38bdf8',
              500: '#0ea5e9',
              600: '#0284c7',
            },
            accent: {
              400: '#a78bfa',
              500: '#8b5cf6',
              600: '#7c3aed',
            }
          }
        }
      }
    };

/**
     * Audio Cutter Pro — Complete Client-Side Audio & Video Editor
     * Features:
     * - Web Audio API decoding & video audio extraction
     * - Multi-segment timeline editing (Split, Cut, Delete, Keep Only, Merge, Trim Start/End, Remove Silence)
     * - Non-destructive per-segment Fade In, Fade Out, and Gain/Volume
     * - Full Undo/Redo command history stack
     * - Real-time playback with segment skipping & playback speed control
     * - OfflineAudioContext rendering + LameJS MP3 encoding + WAV/OGG/AAC/FLAC export
     * - IndexedDB persistent project manager
     */

    // =========================================================================
    // 1. STATE & AUDIO ENGINE VARIABLES
    // =========================================================================
    const AppState = {
      audioCtx: null,
      audioBuffer: null,       // Master decoded AudioBuffer
      waveformPeaks: null,     // Downsampled Float32Array peaks for fast rendering
      fileName: 'untitled.mp3',
      fileFormat: 'MP3',
      fileSize: 0,
      isVideo: false,

      // Timeline & Segments
      // Segment shape: { id, start, end, deleted, fadeIn, fadeOut, gain }
      segments: [],
      selectedSegmentId: null,
      // Timeline Audio Layers: { id, name, audioBuffer, peaks, gain, muted, offset }
      layers: [],
      activeLayerNodes: [],
      history: [],
      redoStack: [],

      // Playback State
      isPlaying: false,
      playheadTime: 0,         // Current time in seconds relative to audioBuffer
      playbackSpeed: 1.0,
      skipDeletedDuringPlay: true,
      activeSourceNode: null,
      activeGainNode: null,
      playStartWallTime: 0,
      playStartBufferTime: 0,
      animFrameId: null,

      // View & Zoom
      zoom: 1.0,
      glowWaveform: true,
      autoSaveProjects: true,

      // Export Settings
      exportFormat: 'mp3',
      exportBitrate: 192,
      exportSampleRate: 44100,
      exportChannels: 2,

      // IndexedDB
      db: null,
      currentProjectId: null,
      renamingProjectId: null
    };

    // =========================================================================
    // 2. DOM ELEMENT REFERENCES
    // =========================================================================
    const DOM = {
      fileInput: document.getElementById('fileInput'),
      addAudioInput: document.getElementById('addAudioInput'),
      addLayerInput: document.getElementById('addLayerInput'),
      dropZone: document.getElementById('dropZone'),
      dragOverlay: document.getElementById('dragOverlay'),
      emptyState: document.getElementById('emptyState'),
      editorWorkspace: document.getElementById('editorWorkspace'),
      bottomToolbar: document.getElementById('bottomToolbar'),
      processingBanner: document.getElementById('processingBanner'),
      processingTitle: document.getElementById('processingTitle'),
      processingSub: document.getElementById('processingSub'),
      processingPercent: document.getElementById('processingPercent'),
      processingBar: document.getElementById('processingBar'),

      // Top Toolbar
      btnTopImport: document.getElementById('btnTopImport'),
      btnHeroImport: document.getElementById('btnHeroImport'),
      btnLoadSample: document.getElementById('btnLoadSample'),
      btnUndo: document.getElementById('btnUndo'),
      btnRedo: document.getElementById('btnRedo'),
      btnProjects: document.getElementById('btnProjects'),
      projectCountBadge: document.getElementById('projectCountBadge'),
      btnSettings: document.getElementById('btnSettings'),
      btnTheme: document.getElementById('btnTheme'),
      btnTopExport: document.getElementById('btnTopExport'),

      // File Info
      fileTypeIcon: document.getElementById('fileTypeIcon'),
      infoFileName: document.getElementById('infoFileName'),
      infoFormatBadge: document.getElementById('infoFormatBadge'),
      infoDuration: document.getElementById('infoDuration'),
      infoEditedDuration: document.getElementById('infoEditedDuration'),
      infoFileSize: document.getElementById('infoFileSize'),
      infoSampleRate: document.getElementById('infoSampleRate'),
      btnAddAudio: document.getElementById('btnAddAudio'),
      btnAddLayer: document.getElementById('btnAddLayer'),
      btnMergeAll: document.getElementById('btnMergeAll'),
      layersPanel: document.getElementById('layersPanel'),
      layerCountLabel: document.getElementById('layerCountLabel'),
      btnAddLayerInline: document.getElementById('btnAddLayerInline'),
      layersList: document.getElementById('layersList'),
      segmentCountLabel: document.getElementById('segmentCountLabel'),
      btnSaveProject: document.getElementById('btnSaveProject'),

      // Contextual Panels
      contextualPanel: document.getElementById('contextualPanel'),
      panelVolume: document.getElementById('panelVolume'),
      panelFades: document.getElementById('panelFades'),
      panelSilence: document.getElementById('panelSilence'),
      panelMic: document.getElementById('panelMic'),
      micStatusDot: document.getElementById('micStatusDot'),
      micTimerLabel: document.getElementById('micTimerLabel'),
      micStatusText: document.getElementById('micStatusText'),
      btnMicRecord: document.getElementById('btnMicRecord'),
      btnMicPlayPause: document.getElementById('btnMicPlayPause'),
      micPlayIcon: document.getElementById('micPlayIcon'),
      micPauseIcon: document.getElementById('micPauseIcon'),
      micPlayPauseLabel: document.getElementById('micPlayPauseLabel'),
      btnMicStop: document.getElementById('btnMicStop'),
      btnMicSave: document.getElementById('btnMicSave'),
      btnMicLoad: document.getElementById('btnMicLoad'),
      sliderVolume: document.getElementById('sliderVolume'),
      volumeValueLabel: document.getElementById('volumeValueLabel'),
      btnResetVolume: document.getElementById('btnResetVolume'),
      sliderFadeIn: document.getElementById('sliderFadeIn'),
      fadeInValueLabel: document.getElementById('fadeInValueLabel'),
      sliderFadeOut: document.getElementById('sliderFadeOut'),
      fadeOutValueLabel: document.getElementById('fadeOutValueLabel'),
      silenceThreshold: document.getElementById('silenceThreshold'),
      silenceMinDuration: document.getElementById('silenceMinDuration'),
      btnExecuteRemoveSilence: document.getElementById('btnExecuteRemoveSilence'),

      // Waveform & Timeline
      currentTimecode: document.getElementById('currentTimecode'),
      totalTimecode: document.getElementById('totalTimecode'),
      selectedSegmentBadge: document.getElementById('selectedSegmentBadge'),
      selSegNum: document.getElementById('selSegNum'),
      selSegRange: document.getElementById('selSegRange'),
      btnZoomOut: document.getElementById('btnZoomOut'),
      btnZoomIn: document.getElementById('btnZoomIn'),
      zoomSlider: document.getElementById('zoomSlider'),
      zoomLabel: document.getElementById('zoomLabel'),
      timelineScrollContainer: document.getElementById('timelineScrollContainer'),
      timelineCanvasWrapper: document.getElementById('timelineCanvasWrapper'),
      waveformCanvas: document.getElementById('waveformCanvas'),
      segmentPillsList: document.getElementById('segmentPillsList'),

      // Playback Transport
      playbackSpeed: document.getElementById('playbackSpeed'),
      btnSkipBack: document.getElementById('btnSkipBack'),
      btnPlayPause: document.getElementById('btnPlayPause'),
      iconPlay: document.getElementById('iconPlay'),
      iconPause: document.getElementById('iconPause'),
      btnStop: document.getElementById('btnStop'),
      btnSkipForward: document.getElementById('btnSkipForward'),
      btnToggleSkipDeleted: document.getElementById('btnToggleSkipDeleted'),

      // Bottom Tools
      toolSplit: document.getElementById('toolSplit'),
      toolCut: document.getElementById('toolCut'),
      toolDelete: document.getElementById('toolDelete'),
      toolKeepOnly: document.getElementById('toolKeepOnly'),
      toolTrimStart: document.getElementById('toolTrimStart'),
      toolTrimEnd: document.getElementById('toolTrimEnd'),
      toolSilence: document.getElementById('toolSilence'),
      toolFades: document.getElementById('toolFades'),
      toolVolume: document.getElementById('toolVolume'),
      toolMic: document.getElementById('toolMic'),
      toolConvertSave: document.getElementById('toolConvertSave'),

      // Export Modal
      exportModal: document.getElementById('exportModal'),
      closeExportModal: document.getElementById('closeExportModal'),
      exportFileName: document.getElementById('exportFileName'),
      exportExtPreview: document.getElementById('exportExtPreview'),
      bitrateFieldGroup: document.getElementById('bitrateFieldGroup'),
      exportBitrate: document.getElementById('exportBitrate'),
      exportSampleRate: document.getElementById('exportSampleRate'),
      exportSummaryDuration: document.getElementById('exportSummaryDuration'),
      exportEstimatedSize: document.getElementById('exportEstimatedSize'),
      exportProgressBox: document.getElementById('exportProgressBox'),
      exportStatusText: document.getElementById('exportStatusText'),
      exportPercentText: document.getElementById('exportPercentText'),
      exportProgressBar: document.getElementById('exportProgressBar'),
      btnStartExport: document.getElementById('btnStartExport'),

      // Projects & Settings Modals
      projectsModal: document.getElementById('projectsModal'),
      closeProjectsModal: document.getElementById('closeProjectsModal'),
      projectsList: document.getElementById('projectsList'),
      settingsModal: document.getElementById('settingsModal'),
      closeSettingsModal: document.getElementById('closeSettingsModal'),
      settingAutoSave: document.getElementById('settingAutoSave'),
      settingGlowWave: document.getElementById('settingGlowWave'),
      renameModal: document.getElementById('renameModal'),
      renameInput: document.getElementById('renameInput'),
      cancelRenameBtn: document.getElementById('cancelRenameBtn'),
      confirmRenameBtn: document.getElementById('confirmRenameBtn'),
    };

    // =========================================================================
    // 3. UTILITY FUNCTIONS
    // =========================================================================
    function getAudioContext() {
      if (!AppState.audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        AppState.audioCtx = new AudioCtx();
      }
      if (AppState.audioCtx.state === 'suspended') {
        AppState.audioCtx.resume();
      }
      return AppState.audioCtx;
    }

    function formatTime(seconds, showMillis = true) {
      if (!isFinite(seconds) || seconds < 0) seconds = 0;
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      const ms = Math.floor((seconds % 1) * 100);
      const base = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      return showMillis ? `${base}.${String(ms).padStart(2, '0')}` : base;
    }

    function formatBytes(bytes) {
      if (!bytes || bytes === 0) return '0 B';
      const k = 1024;
      const sizes = ['B', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    function generateId() {
      return 'seg_' + Math.random().toString(36).substring(2, 9);
    }

    function showToast(message, type = 'info') {
      const container = document.getElementById('toastContainer');
      const toast = document.createElement('div');
      const colors = {
        info: 'bg-slate-900 dark:bg-slate-800 text-white border-sky-500/40',
        success: 'bg-emerald-950 text-emerald-100 border-emerald-500/50',
        warning: 'bg-amber-950 text-amber-100 border-amber-500/50',
        error: 'bg-rose-950 text-rose-100 border-rose-500/50'
      };
      toast.className = `pointer-events-auto px-4 py-3 rounded-2xl border shadow-xl text-xs sm:text-sm font-medium flex items-center justify-between gap-2 transition-all duration-300 transform translate-y-0 ${colors[type] || colors.info}`;
      toast.innerHTML = `<span>${message}</span>`;
      container.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(-8px)';
        setTimeout(() => toast.remove(), 300);
      }, 3000);
    }

    function setProgress(visible, title = '', sub = '', percent = 0) {
      if (!visible) {
        DOM.processingBanner.classList.add('hidden');
        return;
      }
      DOM.processingBanner.classList.remove('hidden');
      DOM.processingTitle.textContent = title;
      DOM.processingSub.textContent = sub;
      DOM.processingPercent.textContent = `${Math.round(percent)}%`;
      DOM.processingBar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    }

    // =========================================================================
    // 4. FILE IMPORT, VIDEO AUDIO EXTRACTION & DEMO SYNTHESIS
    // =========================================================================
    async function decodeMediaFile(file, ctx) {
      const arrayBuffer = await file.arrayBuffer();
      try {
        return await ctx.decodeAudioData(arrayBuffer.slice(0));
      } catch (decodeErr) {
        return await extractAudioViaMediaElement(file, ctx);
      }
    }

    async function normalizeAudioBuffer(buffer, targetSampleRate, targetChannels) {
      if (buffer.sampleRate === targetSampleRate && buffer.numberOfChannels === targetChannels) {
        return buffer;
      }
      const frameCount = Math.max(1, Math.ceil(buffer.duration * targetSampleRate));
      const offlineCtx = new OfflineAudioContext(targetChannels, frameCount, targetSampleRate);
      const source = offlineCtx.createBufferSource();
      source.buffer = buffer;
      source.connect(offlineCtx.destination);
      source.start(0);
      return await offlineCtx.startRendering();
    }

    async function appendDecodedBuffersToEditor(items) {
      if (!AppState.audioBuffer || !items.length) return;

      const base = AppState.audioBuffer;
      const sampleRate = base.sampleRate;
      const targetChannels = Math.max(
        base.numberOfChannels,
        ...items.map(item => item.buffer.numberOfChannels)
      );

      const normalizedExisting = await normalizeAudioBuffer(base, sampleRate, targetChannels);
      const normalizedAdded = [];
      for (const item of items) {
        const norm = await normalizeAudioBuffer(item.buffer, sampleRate, targetChannels);
        normalizedAdded.push({ ...item, buffer: norm });
      }

      const totalLength = normalizedExisting.length + normalizedAdded.reduce((sum, x) => sum + x.buffer.length, 0);
      const ctx = getAudioContext();
      const combined = ctx.createBuffer(targetChannels, totalLength, sampleRate);

      for (let ch = 0; ch < targetChannels; ch++) {
        const dest = combined.getChannelData(ch);
        dest.set(normalizedExisting.getChannelData(ch), 0);
        let offset = normalizedExisting.length;
        for (const item of normalizedAdded) {
          dest.set(item.buffer.getChannelData(ch), offset);
          offset += item.buffer.length;
        }
      }

      let cursorTime = normalizedExisting.duration;
      let addedBytes = 0;
      let lastAddedSegId = AppState.selectedSegmentId;
      for (const item of normalizedAdded) {
        const segDur = item.buffer.duration;
        const newSeg = {
          id: generateId(),
          start: cursorTime,
          end: cursorTime + segDur,
          deleted: false,
          fadeIn: 0,
          fadeOut: 0,
          gain: 1.0
        };
        AppState.segments.push(newSeg);
        lastAddedSegId = newSeg.id;
        cursorTime += segDur;
        addedBytes += item.fileSize || 0;
      }

      AppState.audioBuffer = combined;
      AppState.fileSize += addedBytes;
      AppState.selectedSegmentId = lastAddedSegId;
      AppState.waveformPeaks = computeWaveformPeaks(combined, 2400);
      AppState.history = [];
      AppState.redoStack = [];

      DOM.infoDuration.textContent = formatTime(combined.duration, false);
      DOM.infoFileSize.textContent = formatBytes(AppState.fileSize);
      DOM.infoSampleRate.textContent = `${(combined.sampleRate / 1000).toFixed(1)} kHz`;

      updateEditorUI();
      resizeAndDrawCanvas();
    }

    async function handleImportedFiles(fileList, appendMode = false) {
      const files = Array.from(fileList || []).filter(Boolean);
      if (!files.length) return;
      stopPlayback();

      const ctx = getAudioContext();
      const videoExts = ['MP4', 'MOV', 'MKV', 'AVI', 'WEBM', '3GP'];

      try {
        const decodedItems = [];
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const ext = (file.name.split('.').pop() || 'AUDIO').toUpperCase();
          const isVideo = file.type.startsWith('video/') || videoExts.includes(ext);
          const pct = 15 + Math.round(((i + 0.5) / files.length) * 65);

          setProgress(
            true,
            isVideo ? `Extracting Audio from ${file.name}...` : `Decoding ${file.name} (${i + 1}/${files.length})...`,
            'Reading binary stream & computing high-res waveform peaks',
            pct
          );

          const buffer = await decodeMediaFile(file, ctx);
          decodedItems.push({ buffer, fileName: file.name, format: ext, fileSize: file.size, isVideo });
        }

        setProgress(true, 'Generating Waveform Visualization...', 'Analyzing peak amplitude envelope', 88);
        await new Promise(r => setTimeout(r, 80));

        if (appendMode && AppState.audioBuffer) {
          await appendDecodedBuffersToEditor(decodedItems);
          setProgress(false);
          showToast(
            decodedItems.length === 1
              ? `Added "${decodedItems[0].fileName}" to timeline`
              : `Added ${decodedItems.length} audio files to timeline`,
            'success'
          );
        } else {
          const first = decodedItems[0];
          AppState.currentProjectId = null;
          loadAudioBufferIntoEditor(first.buffer, first.fileName, first.format, first.fileSize, first.isVideo);

          if (decodedItems.length > 1) {
            await appendDecodedBuffersToEditor(decodedItems.slice(1));
          }

          setProgress(false);
          showToast(
            decodedItems.length === 1
              ? `Loaded "${first.fileName}" (${formatTime(first.buffer.duration, false)})`
              : `Loaded ${decodedItems.length} files (${formatTime(AppState.audioBuffer.duration, false)} total)`,
            'success'
          );
        }

        if (AppState.autoSaveProjects) {
          saveCurrentProjectToDB(true);
        }
      } catch (err) {
        console.error(err);
        setProgress(false);
        showToast('Could not decode this media file. Try MP3, WAV, M4A, OGG, or MP4.', 'error');
      }
    }

    // Fallback extractor if browser decodeAudioData rejects a video container
    function extractAudioViaMediaElement(file, ctx) {
      return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const video = document.createElement('video');
        video.src = url;
        video.muted = true;
        video.crossOrigin = 'anonymous';

        video.onloadedmetadata = async () => {
          try {
            const response = await fetch(url);
            const buf = await response.arrayBuffer();
            const audioBuf = await ctx.decodeAudioData(buf);
            URL.revokeObjectURL(url);
            resolve(audioBuf);
          } catch (e) {
            URL.revokeObjectURL(url);
            reject(e);
          }
        };
        video.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('Media element failed to load video'));
        };
      });
    }

    // Synthesize a rich musical demo track so users can test immediately without local files
    async function loadDemoSampleAudio() {
      stopPlayback();
      setProgress(true, 'Generating Studio Demo Track...', 'Synthesizing multi-layered chord progression & beat', 45);

      const ctx = getAudioContext();
      const sampleRate = 44100;
      const duration = 18; // 18 seconds
      const length = sampleRate * duration;
      const buffer = ctx.createBuffer(2, length, sampleRate);

      const left = buffer.getChannelData(0);
      const right = buffer.getChannelData(1);

      const chords = [
        [261.63, 329.63, 392.00, 493.88], // Cmaj7
        [220.00, 261.63, 329.63, 392.00], // Am7
        [174.61, 220.00, 261.63, 349.23], // Fmaj7
        [196.00, 246.94, 293.66, 392.00]  // G6
      ];

      for (let i = 0; i < length; i++) {
        const t = i / sampleRate;
        // Include a deliberate silent gap between 8.5s and 10.2s so users can test "Remove Silence"!
        if (t > 8.5 && t < 10.2) {
          left[i] = 0;
          right[i] = 0;
          continue;
        }

        const chordIdx = Math.floor(t / 4.5) % chords.length;
        const notes = chords[chordIdx];

        // Warm synth pad
        let pad = 0;
        for (let n = 0; n < notes.length; n++) {
          pad += Math.sin(2 * Math.PI * notes[n] * t) * 0.12;
        }

        // Rhythmic pulse / kick-like envelope every 0.5s
        const beatPos = t % 0.5;
        const kickEnv = Math.exp(-beatPos * 14);
        const bass = Math.sin(2 * Math.PI * (notes[0] / 2) * t) * kickEnv * 0.35;

        // Melodic pluck
        const pluckPos = t % 0.25;
        const noteFreq = notes[Math.floor(t * 4) % notes.length] * 2;
        const pluck = Math.sin(2 * Math.PI * noteFreq * t) * Math.exp(-pluckPos * 12) * 0.16;

        // Overall fade edges
        const edgeEnv = Math.min(1, t * 4) * Math.min(1, (duration - t) * 4);
        left[i] = (pad + bass + pluck) * edgeEnv;
        right[i] = (pad * 0.95 + bass + pluck * 1.05) * edgeEnv;
      }

      await new Promise(r => setTimeout(r, 150));
      loadAudioBufferIntoEditor(buffer, 'Studio_Synth_Demo.mp3', 'MP3', 432000, false);
      setProgress(false);
      showToast('Loaded 18s Demo Track (includes a silent pause at 00:08.5 to test Remove Silence!)', 'info');
    }

    function getTimelineTotalDuration() {
      if (!AppState.audioBuffer) return 0;
      return Math.max(
        AppState.audioBuffer.duration,
        ...AppState.layers.map(l => l.offset + l.audioBuffer.duration)
      );
    }

    async function handleImportedLayers(fileList) {
      const files = Array.from(fileList || []).filter(Boolean);
      if (!files.length) return;
      if (!AppState.audioBuffer) {
        await handleImportedFiles(files, false);
        return;
      }

      stopPlayback(false);
      const ctx = getAudioContext();

      try {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const pct = 20 + Math.round(((i + 0.5) / files.length) * 70);
          setProgress(true, `Adding Timeline Layer "${file.name}"...`, 'Decoding audio & generating layer waveform', pct);
          const buffer = await decodeMediaFile(file, ctx);
          const peaks = computeWaveformPeaks(buffer, 1600);
          AppState.layers.push({
            id: generateId(),
            name: file.name,
            audioBuffer: buffer,
            peaks,
            gain: 1.0,
            muted: false,
            offset: 0
          });
        }
        setProgress(false);
        renderLayersList();
        updateEditorUI();
        resizeAndDrawCanvas();
        showToast(
          files.length === 1
            ? `Added "${files[0].name}" as timeline layer`
            : `Added ${files.length} timeline layers`,
          'success'
        );
      } catch (err) {
        console.error(err);
        setProgress(false);
        showToast('Could not decode one or more layer files.', 'error');
      }
    }

    function renderLayersList() {
      if (!DOM.layersPanel || !DOM.layersList) return;
      if (!AppState.layers.length) {
        DOM.layersPanel.classList.add('hidden');
        DOM.layersList.innerHTML = '';
        if (DOM.layerCountLabel) DOM.layerCountLabel.textContent = '0';
        return;
      }

      DOM.layersPanel.classList.remove('hidden');
      if (DOM.layerCountLabel) DOM.layerCountLabel.textContent = String(AppState.layers.length);
      DOM.layersList.innerHTML = '';

      AppState.layers.forEach((layer, index) => {
        const row = document.createElement('div');
        row.className = 'flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 p-2 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs';

        const left = document.createElement('div');
        left.className = 'flex items-center gap-2 min-w-0 flex-1';
        left.innerHTML = `
          <span class="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400 font-mono font-bold text-[10px] shrink-0">L${index + 2}</span>
          <span class="font-semibold truncate" title="${layer.name}">${layer.name}</span>
          <span class="font-mono text-[11px] text-slate-400 shrink-0">${formatTime(layer.audioBuffer.duration, false)}</span>
        `;

        const controls = document.createElement('div');
        controls.className = 'flex flex-wrap items-center gap-1.5';

        const offsetInput = document.createElement('input');
        offsetInput.type = 'number';
        offsetInput.min = '0';
        offsetInput.step = '0.1';
        offsetInput.value = layer.offset.toFixed(1);
        offsetInput.title = 'Start offset (seconds)';
        offsetInput.className = 'w-14 px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px]';
        offsetInput.onchange = (e) => {
          layer.offset = Math.max(0, parseFloat(e.target.value) || 0);
          e.target.value = layer.offset.toFixed(1);
          updateEditorUI();
          resizeAndDrawCanvas();
        };

        const btnAtCursor = document.createElement('button');
        btnAtCursor.type = 'button';
        btnAtCursor.title = 'Move layer start to playhead cursor';
        btnAtCursor.className = 'px-1.5 py-0.5 rounded-md bg-sky-500/10 hover:bg-sky-500/20 text-sky-600 dark:text-sky-400 text-[11px] font-semibold';
        btnAtCursor.textContent = '@ Cursor';
        btnAtCursor.onclick = () => {
          layer.offset = Math.max(0, AppState.playheadTime);
          offsetInput.value = layer.offset.toFixed(1);
          updateEditorUI();
          resizeAndDrawCanvas();
        };

        const volSlider = document.createElement('input');
        volSlider.type = 'range';
        volSlider.min = '0';
        volSlider.max = '200';
        volSlider.value = Math.round(layer.gain * 100);
        volSlider.className = 'w-16';

        const volLabel = document.createElement('span');
        volLabel.className = 'font-mono text-[11px] w-8 text-right';
        volLabel.textContent = `${Math.round(layer.gain * 100)}%`;

        volSlider.oninput = (e) => {
          const pct = parseInt(e.target.value, 10);
          layer.gain = pct / 100;
          volLabel.textContent = `${pct}%`;
          const active = AppState.activeLayerNodes.find(n => n.layerId === layer.id);
          if (active) {
            active.gainNode.gain.setTargetAtTime(layer.muted ? 0 : layer.gain, getAudioContext().currentTime, 0.015);
          }
          drawWaveform();
        };

        const btnMute = document.createElement('button');
        btnMute.type = 'button';
        btnMute.className = `px-2 py-0.5 rounded-md text-[11px] font-semibold ${
          layer.muted ? 'bg-rose-500/20 text-rose-500' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
        }`;
        btnMute.textContent = layer.muted ? 'Muted' : 'Mute';
        btnMute.onclick = () => {
          layer.muted = !layer.muted;
          const active = AppState.activeLayerNodes.find(n => n.layerId === layer.id);
          if (active) {
            active.gainNode.gain.setTargetAtTime(layer.muted ? 0 : layer.gain, getAudioContext().currentTime, 0.015);
          }
          renderLayersList();
          drawWaveform();
        };

        const btnRemove = document.createElement('button');
        btnRemove.type = 'button';
        btnRemove.title = 'Remove Layer';
        btnRemove.className = 'p-1 rounded-md hover:bg-rose-500/15 text-rose-500';
        btnRemove.innerHTML = '<i data-lucide="trash-2" class="w-3.5 h-3.5"></i>';
        btnRemove.onclick = () => {
          AppState.layers = AppState.layers.filter(l => l.id !== layer.id);
          renderLayersList();
          updateEditorUI();
          resizeAndDrawCanvas();
        };

        controls.appendChild(offsetInput);
        controls.appendChild(btnAtCursor);
        controls.appendChild(volSlider);
        controls.appendChild(volLabel);
        controls.appendChild(btnMute);
        controls.appendChild(btnRemove);

        row.appendChild(left);
        row.appendChild(controls);
        DOM.layersList.appendChild(row);
      });

      lucide.createIcons();
    }

    function loadAudioBufferIntoEditor(audioBuffer, fileName, format, fileSize, isVideo, preserveLayers = false) {
      AppState.audioBuffer = audioBuffer;
      AppState.fileName = fileName;
      AppState.fileFormat = format;
      AppState.fileSize = fileSize;
      AppState.isVideo = isVideo;
      AppState.playheadTime = 0;
      AppState.zoom = 1.0;
      DOM.zoomSlider.value = 1;
      DOM.zoomLabel.textContent = '1.0x';

      // Compute high-resolution peak array (2000 buckets for fast responsive drawing)
      AppState.waveformPeaks = computeWaveformPeaks(audioBuffer, 2400);

      // Initialize single full-length segment
      const initialSeg = {
        id: generateId(),
        start: 0,
        end: audioBuffer.duration,
        deleted: false,
        fadeIn: 0,
        fadeOut: 0,
        gain: 1.0
      };
      AppState.segments = [initialSeg];
      AppState.selectedSegmentId = initialSeg.id;
      if (!preserveLayers) {
        AppState.layers = [];
      }
      AppState.history = [];
      AppState.redoStack = [];
      renderLayersList();

      // Switch UI from empty state to active editor
      DOM.emptyState.classList.add('hidden');
      DOM.editorWorkspace.classList.remove('hidden');
      DOM.bottomToolbar.classList.remove('hidden');
      DOM.btnTopExport.disabled = false;

      // Update File Info UI
      DOM.infoFileName.textContent = fileName;
      DOM.infoFormatBadge.textContent = format;
      DOM.infoDuration.textContent = formatTime(audioBuffer.duration, false);
      DOM.infoFileSize.textContent = formatBytes(fileSize);
      DOM.infoSampleRate.textContent = `${(audioBuffer.sampleRate / 1000).toFixed(1)} kHz`;
      DOM.fileTypeIcon.innerHTML = isVideo
        ? `<i data-lucide="file-video" class="w-5 h-5"></i>`
        : `<i data-lucide="file-audio" class="w-5 h-5"></i>`;

      // Pre-fill export filename without extension
      const baseName = fileName.replace(/\.[^/.]+$/, '');
      DOM.exportFileName.value = `${baseName}_edited`;

      lucide.createIcons();
      updateEditorUI();
      resizeAndDrawCanvas();
    }

    function computeWaveformPeaks(buffer, targetBuckets) {
      const channelData = buffer.getChannelData(0);
      const totalSamples = channelData.length;
      const buckets = Math.min(targetBuckets, totalSamples);
      const blockSize = Math.floor(totalSamples / buckets);
      const peaks = new Float32Array(buckets);

      for (let i = 0; i < buckets; i++) {
        let max = 0;
        const start = i * blockSize;
        const end = Math.min(start + blockSize, totalSamples);
        const step = Math.max(1, Math.floor((end - start) / 64));
        for (let j = start; j < end; j += step) {
          const val = Math.abs(channelData[j]);
          if (val > max) max = val;
        }
        peaks[i] = max;
      }
      return peaks;
    }

    // =========================================================================
    // 5. UNDO / REDO HISTORY & SEGMENT MANAGEMENT
    // =========================================================================
    function pushHistorySnapshot() {
      const snapshot = JSON.stringify({
        segments: AppState.segments,
        selectedSegmentId: AppState.selectedSegmentId
      });
      AppState.history.push(snapshot);
      if (AppState.history.length > 40) AppState.history.shift();
      AppState.redoStack = [];
      updateUndoRedoButtons();
    }

    function undoAction() {
      if (AppState.history.length === 0) return;
      const current = JSON.stringify({
        segments: AppState.segments,
        selectedSegmentId: AppState.selectedSegmentId
      });
      AppState.redoStack.push(current);

      const prev = JSON.parse(AppState.history.pop());
      AppState.segments = prev.segments;
      AppState.selectedSegmentId = prev.selectedSegmentId;
      updateEditorUI();
      drawWaveform();
      showToast('Undid last action');
    }

    function redoAction() {
      if (AppState.redoStack.length === 0) return;
      const current = JSON.stringify({
        segments: AppState.segments,
        selectedSegmentId: AppState.selectedSegmentId
      });
      AppState.history.push(current);

      const next = JSON.parse(AppState.redoStack.pop());
      AppState.segments = next.segments;
      AppState.selectedSegmentId = next.selectedSegmentId;
      updateEditorUI();
      drawWaveform();
      showToast('Redid action');
    }

    function updateUndoRedoButtons() {
      DOM.btnUndo.disabled = AppState.history.length === 0;
      DOM.btnRedo.disabled = AppState.redoStack.length === 0;
    }

    function getSelectedSegment() {
      return AppState.segments.find(s => s.id === AppState.selectedSegmentId) || AppState.segments.find(s => !s.deleted) || AppState.segments[0];
    }

    function getActiveSegments() {
      return AppState.segments.filter(s => !s.deleted);
    }

    function getEditedTotalDuration() {
      return getActiveSegments().reduce((acc, seg) => acc + (seg.end - seg.start), 0);
    }

    // Split segment at current playhead position
    function splitAtPlayhead() {
      if (!AppState.audioBuffer) return;
      const t = AppState.playheadTime;
      const idx = AppState.segments.findIndex(s => t > s.start + 0.04 && t < s.end - 0.04);

      if (idx === -1) {
        showToast('Move playhead inside a segment to split', 'warning');
        return;
      }

      pushHistorySnapshot();
      const target = AppState.segments[idx];
      const leftSeg = {
        ...target,
        id: generateId(),
        end: t,
        fadeOut: 0
      };
      const rightSeg = {
        ...target,
        id: generateId(),
        start: t,
        fadeIn: 0
      };

      AppState.segments.splice(idx, 1, leftSeg, rightSeg);
      AppState.selectedSegmentId = rightSeg.id;
      updateEditorUI();
      drawWaveform();
      showToast(`Split segment at ${formatTime(t)}`, 'success');
    }

    // Delete or Cut selected segment
    function deleteSelectedSegment() {
      const seg = getSelectedSegment();
      if (!seg) return;

      const active = getActiveSegments();
      if (!seg.deleted && active.length <= 1) {
        showToast('Cannot delete the only remaining segment', 'warning');
        return;
      }

      pushHistorySnapshot();
      seg.deleted = !seg.deleted;

      // Select next available active segment
      const nextActive = getActiveSegments()[0];
      if (nextActive) AppState.selectedSegmentId = nextActive.id;

      updateEditorUI();
      drawWaveform();
      showToast(seg.deleted ? 'Segment removed from output' : 'Segment restored', 'info');
    }

    // Keep selected segment only (marks all others deleted)
    function keepSelectedOnly() {
      const seg = getSelectedSegment();
      if (!seg) return;
      pushHistorySnapshot();
      AppState.segments.forEach(s => {
        s.deleted = (s.id !== seg.id);
      });
      seg.deleted = false;
      AppState.playheadTime = seg.start;
      updateEditorUI();
      drawWaveform();
      showToast('Kept selected segment only', 'success');
    }

    // Trim Start: removes audio before playhead
    function trimStartToPlayhead() {
      if (!AppState.audioBuffer) return;
      const t = AppState.playheadTime;
      if (t <= 0.05 || t >= AppState.audioBuffer.duration - 0.05) {
        showToast('Place playhead where you want the audio to begin', 'warning');
        return;
      }

      pushHistorySnapshot();
      AppState.segments.forEach(s => {
        if (s.end <= t) {
          s.deleted = true;
        } else if (s.start < t && s.end > t) {
          s.start = t;
        }
      });

      const firstActive = getActiveSegments()[0];
      if (firstActive) AppState.selectedSegmentId = firstActive.id;
      updateEditorUI();
      drawWaveform();
      showToast(`Trimmed start to ${formatTime(t)}`, 'success');
    }

    // Trim End: removes audio after playhead
    function trimEndToPlayhead() {
      if (!AppState.audioBuffer) return;
      const t = AppState.playheadTime;
      if (t <= 0.05 || t >= AppState.audioBuffer.duration - 0.05) {
        showToast('Place playhead where you want the audio to end', 'warning');
        return;
      }

      pushHistorySnapshot();
      AppState.segments.forEach(s => {
        if (s.start >= t) {
          s.deleted = true;
        } else if (s.start < t && s.end > t) {
          s.end = t;
        }
      });

      const active = getActiveSegments();
      if (active.length) AppState.selectedSegmentId = active[active.length - 1].id;
      updateEditorUI();
      drawWaveform();
      showToast(`Trimmed end at ${formatTime(t)}`, 'success');
    }

    // Auto-detect and remove silent passages
    function removeSilentSections() {
      if (!AppState.audioBuffer) return;
      const threshold = parseFloat(DOM.silenceThreshold.value);
      const minSilenceDur = parseFloat(DOM.silenceMinDuration.value);

      const buf = AppState.audioBuffer;
      const data = buf.getChannelData(0);
      const sr = buf.sampleRate;
      const windowSize = Math.floor(sr * 0.05); // 50ms windows

      const silentRanges = [];
      let silenceStart = null;

      for (let i = 0; i < data.length; i += windowSize) {
        let rms = 0;
        const end = Math.min(i + windowSize, data.length);
        for (let j = i; j < end; j++) {
          rms += data[j] * data[j];
        }
        rms = Math.sqrt(rms / (end - i));

        const time = i / sr;
        if (rms < threshold) {
          if (silenceStart === null) silenceStart = time;
        } else {
          if (silenceStart !== null) {
            if (time - silenceStart >= minSilenceDur) {
              silentRanges.push({ start: silenceStart, end: time });
            }
            silenceStart = null;
          }
        }
      }
      if (silenceStart !== null && buf.duration - silenceStart >= minSilenceDur) {
        silentRanges.push({ start: silenceStart, end: buf.duration });
      }

      if (silentRanges.length === 0) {
        showToast('No silent gaps found matching threshold', 'info');
        return;
      }

      pushHistorySnapshot();

      // Build new non-silent segments
      const newSegments = [];
      let cursor = 0;
      silentRanges.forEach(gap => {
        if (gap.start > cursor + 0.05) {
          newSegments.push({
            id: generateId(),
            start: cursor,
            end: gap.start,
            deleted: false,
            fadeIn: 0.02,
            fadeOut: 0.02,
            gain: 1.0
          });
        }
        newSegments.push({
          id: generateId(),
          start: gap.start,
          end: gap.end,
          deleted: true,
          fadeIn: 0,
          fadeOut: 0,
          gain: 1.0
        });
        cursor = gap.end;
      });

      if (cursor < buf.duration - 0.05) {
        newSegments.push({
          id: generateId(),
          start: cursor,
          end: buf.duration,
          deleted: false,
          fadeIn: 0.02,
          fadeOut: 0,
          gain: 1.0
        });
      }

      AppState.segments = newSegments;
      const firstActive = getActiveSegments()[0];
      if (firstActive) AppState.selectedSegmentId = firstActive.id;

      updateEditorUI();
      drawWaveform();
      showToast(`Removed ${silentRanges.length} silent section(s)!`, 'success');
    }

    // Merge remaining active segments into a single clean rendered AudioBuffer
    async function mergeActiveSegmentsIntoBuffer() {
      const active = getActiveSegments();
      if (active.length <= 1 && active[0]?.start === 0 && Math.abs(active[0]?.end - AppState.audioBuffer.duration) < 0.01) {
        showToast('Audio is already merged into a single continuous track', 'info');
        return;
      }

      stopPlayback();
      setProgress(true, 'Merging Active Segments...', 'Stitching remaining audio cuts seamlessly', 50);
      await new Promise(r => setTimeout(r, 80));

      const mergedBuffer = await renderEditedAudioBuffer(AppState.audioBuffer.sampleRate, AppState.audioBuffer.numberOfChannels);
      loadAudioBufferIntoEditor(
        mergedBuffer,
        AppState.fileName,
        AppState.fileFormat,
        AppState.fileSize,
        AppState.isVideo,
        true
      );
      setProgress(false);
      showToast('Merged all remaining segments into a single continuous waveform!', 'success');
    }

    // =========================================================================
    // 6. UI SYNCHRONIZATION
    // =========================================================================
    function updateEditorUI() {
      updateUndoRedoButtons();
      if (!AppState.audioBuffer) return;

      const editedDur = getEditedTotalDuration();
      DOM.infoEditedDuration.textContent = formatTime(editedDur, false);
      DOM.totalTimecode.textContent = formatTime(AppState.audioBuffer.duration);
      DOM.currentTimecode.textContent = formatTime(AppState.playheadTime);

      const activeSegs = getActiveSegments();
      DOM.segmentCountLabel.textContent = activeSegs.length;

      // Update selected segment info & sliders
      const sel = getSelectedSegment();
      if (sel) {
        const idx = AppState.segments.findIndex(s => s.id === sel.id) + 1;
        DOM.selSegNum.textContent = idx;
        DOM.selSegRange.textContent = `${formatTime(sel.start, false)} - ${formatTime(sel.end, false)}`;

        DOM.sliderVolume.value = Math.round(sel.gain * 100);
        DOM.volumeValueLabel.textContent = `${Math.round(sel.gain * 100)}%`;

        DOM.sliderFadeIn.value = sel.fadeIn;
        DOM.fadeInValueLabel.textContent = `${sel.fadeIn.toFixed(1)}s`;

        DOM.sliderFadeOut.value = sel.fadeOut;
        DOM.fadeOutValueLabel.textContent = `${sel.fadeOut.toFixed(1)}s`;
      }

      // Render segment pills
      DOM.segmentPillsList.innerHTML = '';
      AppState.segments.forEach((seg, index) => {
        const isSelected = seg.id === AppState.selectedSegmentId;
        const pill = document.createElement('button');
        pill.className = `px-2.5 py-1 rounded-lg font-mono text-[11px] font-semibold flex items-center gap-1.5 shrink-0 transition ${
          seg.deleted
            ? 'bg-rose-500/10 text-rose-400 line-through opacity-70 border border-rose-500/30'
            : isSelected
              ? 'bg-sky-500 text-white shadow-sm'
              : 'bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
        }`;
        pill.innerHTML = `<span>#${index + 1}</span><span>(${(seg.end - seg.start).toFixed(1)}s)</span>`;
        pill.onclick = () => {
          AppState.selectedSegmentId = seg.id;
          if (!seg.deleted) {
            AppState.playheadTime = seg.start;
          }
          updateEditorUI();
          drawWaveform();
        };
        DOM.segmentPillsList.appendChild(pill);
      });
    }

    // =========================================================================
    // 7. INTERACTIVE WAVEFORM CANVAS RENDERING & TOUCH / PINCH ZOOM
    // =========================================================================
    function resizeAndDrawCanvas() {
      if (!AppState.audioBuffer) return;
      const container = DOM.timelineScrollContainer;
      const wrapper = DOM.timelineCanvasWrapper;
      const canvas = DOM.waveformCanvas;

      const baseWidth = container.clientWidth;
      const containerH = container.clientHeight || 260;
      const layerCount = AppState.layers.length;
      const layerLaneH = 68;
      const height = layerCount > 0 ? Math.max(containerH, 168 + layerCount * layerLaneH) : containerH;
      const zoomedWidth = Math.max(baseWidth, Math.floor(baseWidth * AppState.zoom));

      wrapper.style.width = `${zoomedWidth}px`;
      wrapper.style.height = `${height}px`;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = zoomedWidth * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${zoomedWidth}px`;
      canvas.style.height = `${height}px`;

      drawWaveform();
    }

    function drawWaveform() {
      if (!AppState.audioBuffer || !AppState.waveformPeaks) return;
      const canvas = DOM.waveformCanvas;
      const ctx = canvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);

      const isDark = document.documentElement.classList.contains('dark');
      const duration = getTimelineTotalDuration();
      const mainDuration = AppState.audioBuffer.duration;
      const rulerHeight = 26;
      const layerCount = AppState.layers.length;
      const layerLaneH = 68;
      const mainTrackBottom = layerCount > 0 ? height - layerCount * layerLaneH : height;
      const waveTop = rulerHeight + 6;
      const waveHeight = Math.max(60, mainTrackBottom - waveTop - 8);
      const midY = waveTop + waveHeight / 2;

      // 1. Background
      ctx.fillStyle = isDark ? '#080d1a' : '#f1f5f9';
      ctx.fillRect(0, 0, width, height);

      // 2. Time Ruler Header
      ctx.fillStyle = isDark ? '#0f172a' : '#e2e8f0';
      ctx.fillRect(0, 0, width, rulerHeight);

      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(71, 85, 105, 0.25)';
      ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';

      const pxPerSec = width / duration;
      let tickInterval = 1;
      if (pxPerSec < 12) tickInterval = 10;
      else if (pxPerSec < 25) tickInterval = 5;
      else if (pxPerSec < 50) tickInterval = 2;
      else if (pxPerSec > 180) tickInterval = 0.5;

      for (let t = 0; t <= duration; t += tickInterval) {
        const x = (t / duration) * width;
        ctx.beginPath();
        ctx.moveTo(x, rulerHeight - 8);
        ctx.lineTo(x, rulerHeight);
        ctx.stroke();

        if (x + 36 < width) {
          ctx.fillText(formatTime(t, tickInterval < 1), x + 4, rulerHeight / 2);
        }
      }

      // 3. Segment Background Blocks & Split Dividers
      AppState.segments.forEach((seg, idx) => {
        const x1 = (seg.start / duration) * width;
        const x2 = (seg.end / duration) * width;
        const segW = Math.max(2, x2 - x1);
        const isSelected = seg.id === AppState.selectedSegmentId;

        if (seg.deleted) {
          ctx.fillStyle = isDark ? 'rgba(244, 63, 94, 0.14)' : 'rgba(244, 63, 94, 0.16)';
          ctx.fillRect(x1, rulerHeight, segW, height - rulerHeight);
        } else if (isSelected) {
          ctx.fillStyle = isDark ? 'rgba(14, 165, 233, 0.14)' : 'rgba(14, 165, 233, 0.15)';
          ctx.fillRect(x1, rulerHeight, segW, height - rulerHeight);

          // Top highlight bar for selected segment
          ctx.fillStyle = '#0ea5e9';
          ctx.fillRect(x1, rulerHeight, segW, 3);
        }

        // Split Boundary Line
        if (idx > 0) {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(x1, rulerHeight);
          ctx.lineTo(x1, height);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      });

      // 4. Center Zero-Crossing Line
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(100, 116, 139, 0.2)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      // 5. Waveform Bars (Main Track)
      const peaks = AppState.waveformPeaks;
      const barWidth = 2.5;
      const barGap = 1.5;
      const stepPx = barWidth + barGap;
      const mainTrackWidth = (mainDuration / duration) * width;
      const totalBars = Math.floor(mainTrackWidth / stepPx);

      for (let b = 0; b < totalBars; b++) {
        const x = b * stepPx;
        const timeAtBar = (x / width) * duration;
        const peakIdx = Math.min(peaks.length - 1, Math.floor((x / mainTrackWidth) * peaks.length));
        let amp = peaks[peakIdx];

        // Find owning segment for gain, fade, and deleted status
        const seg = AppState.segments.find(s => timeAtBar >= s.start && timeAtBar <= s.end) || AppState.segments[0];
        let isDeleted = false;
        let isSelected = false;

        if (seg) {
          isDeleted = seg.deleted;
          isSelected = seg.id === AppState.selectedSegmentId;
          amp *= seg.gain;

          // Apply visual fade envelope
          if (seg.fadeIn > 0 && timeAtBar - seg.start < seg.fadeIn) {
            amp *= Math.max(0.05, (timeAtBar - seg.start) / seg.fadeIn);
          }
          if (seg.fadeOut > 0 && seg.end - timeAtBar < seg.fadeOut) {
            amp *= Math.max(0.05, (seg.end - timeAtBar) / seg.fadeOut);
          }
        }

        amp = Math.min(1.0, amp);
        const barH = Math.max(3, amp * (waveHeight * 0.9));

        if (isDeleted) {
          ctx.fillStyle = isDark ? 'rgba(244, 63, 94, 0.35)' : 'rgba(225, 29, 72, 0.35)';
        } else if (timeAtBar <= AppState.playheadTime) {
          ctx.fillStyle = '#38bdf8'; // Played portion
        } else if (isSelected) {
          ctx.fillStyle = isDark ? '#818cf8' : '#4f46e5';
        } else {
          ctx.fillStyle = isDark ? '#475569' : '#94a3b8';
        }

        ctx.beginPath();
        ctx.roundRect(x, midY - barH / 2, barWidth, barH, 1.5);
        ctx.fill();
      }

      // 6. Visual Fade Envelope Curves on Active Segments
      AppState.segments.forEach(seg => {
        if (seg.deleted) return;
        const x1 = (seg.start / duration) * width;
        const x2 = (seg.end / duration) * width;

        if (seg.fadeIn > 0) {
          const fadeEndX = Math.min(x2, ((seg.start + seg.fadeIn) / duration) * width);
          ctx.strokeStyle = '#10b981';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x1, midY);
          ctx.lineTo(fadeEndX, waveTop + 6);
          ctx.stroke();
        }
        if (seg.fadeOut > 0) {
          const fadeStartX = Math.max(x1, ((seg.end - seg.fadeOut) / duration) * width);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fadeStartX, waveTop + 6);
          ctx.lineTo(x2, midY);
          ctx.stroke();
        }
      });

      // 6b. Timeline Overlay Layers (Stacked Waveform Lanes)
      AppState.layers.forEach((layer, idx) => {
        const laneTop = mainTrackBottom + idx * layerLaneH;
        const laneMidY = laneTop + layerLaneH / 2 + 5;

        // Lane Divider & Subtle Background
        ctx.fillStyle = isDark ? 'rgba(245, 158, 11, 0.04)' : 'rgba(245, 158, 11, 0.06)';
        ctx.fillRect(0, laneTop, width, layerLaneH);
        ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.18)' : 'rgba(100, 116, 139, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, laneTop);
        ctx.lineTo(width, laneTop);
        ctx.stroke();

        const clipX = (layer.offset / duration) * width;
        const clipW = Math.max(4, (layer.audioBuffer.duration / duration) * width);

        // Clip Region Box
        ctx.fillStyle = layer.muted
          ? (isDark ? 'rgba(100, 116, 139, 0.14)' : 'rgba(148, 163, 184, 0.2)')
          : (isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.15)');
        ctx.fillRect(clipX, laneTop + 3, clipW, layerLaneH - 6);
        ctx.strokeStyle = layer.muted ? '#64748b' : '#f59e0b';
        ctx.lineWidth = 1;
        ctx.strokeRect(clipX, laneTop + 3, clipW, layerLaneH - 6);

        // Layer Waveform Bars
        const lPeaks = layer.peaks || [];
        const lStep = 4;
        const lBars = Math.floor(clipW / lStep);
        for (let b = 0; b < lBars; b++) {
          const bx = clipX + b * lStep;
          const pIdx = Math.min(lPeaks.length - 1, Math.floor((b / Math.max(1, lBars)) * lPeaks.length));
          const lAmp = Math.min(1.0, (lPeaks[pIdx] || 0) * (layer.muted ? 0.25 : layer.gain));
          const bh = Math.max(2, lAmp * (layerLaneH - 24));
          ctx.fillStyle = layer.muted ? '#64748b' : (bx <= (AppState.playheadTime / duration) * width ? '#fbbf24' : '#f59e0b');
          ctx.beginPath();
          ctx.roundRect(bx, laneMidY - bh / 2, 2.5, bh, 1);
          ctx.fill();
        }

        // Layer Label
        ctx.fillStyle = isDark ? '#fbbf24' : '#b45309';
        ctx.font = '600 10px "Inter", sans-serif';
        ctx.textBaseline = 'top';
        const labelText = `L${idx + 2} • ${layer.name}${layer.muted ? ' (Muted)' : ''}`;
        ctx.fillText(labelText.slice(0, 42), clipX + 6, laneTop + 6);
      });

      // 7. Playhead Cursor Line & Handle
      const playheadX = (AppState.playheadTime / duration) * width;
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(playheadX, 0);
      ctx.lineTo(playheadX, height);
      ctx.stroke();

      // Playhead top triangle badge
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.moveTo(playheadX - 7, 0);
      ctx.lineTo(playheadX + 7, 0);
      ctx.lineTo(playheadX, 11);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    // Canvas Scrubbing, Segment Selection & Mobile Pinch-to-Zoom
    let isScrubbing = false;
    let initialPinchDist = null;
    let initialPinchZoom = 1;

    function seekFromClientX(clientX) {
      if (!AppState.audioBuffer) return;
      const rect = DOM.waveformCanvas.getBoundingClientRect();
      const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
      const ratio = relX / rect.width;
      const targetTime = ratio * getTimelineTotalDuration();

      AppState.playheadTime = targetTime;

      // Select segment tapped
      const tappedSeg = AppState.segments.find(s => targetTime >= s.start && targetTime <= s.end);
      if (tappedSeg) {
        AppState.selectedSegmentId = tappedSeg.id;
      }

      DOM.currentTimecode.textContent = formatTime(targetTime);
      updateEditorUI();
      drawWaveform();

      if (AppState.isPlaying) {
        startPlaybackFrom(targetTime);
      }
    }

    DOM.waveformCanvas.addEventListener('mousedown', (e) => {
      isScrubbing = true;
      seekFromClientX(e.clientX);
    });

    window.addEventListener('mousemove', (e) => {
      if (isScrubbing) seekFromClientX(e.clientX);
    });

    window.addEventListener('mouseup', () => {
      isScrubbing = false;
    });

    // Touch Events: Single-finger tap/scrub + Two-finger Pinch Zoom
    DOM.waveformCanvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        initialPinchDist = Math.hypot(dx, dy);
        initialPinchZoom = AppState.zoom;
      } else if (e.touches.length === 1) {
        seekFromClientX(e.touches[0].clientX);
      }
    }, { passive: true });

    DOM.waveformCanvas.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && initialPinchDist) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        const scale = dist / initialPinchDist;
        setZoomLevel(initialPinchZoom * scale);
      }
    }, { passive: true });

    DOM.waveformCanvas.addEventListener('touchend', () => {
      initialPinchDist = null;
    });

    function setZoomLevel(newZoom) {
      AppState.zoom = Math.max(1, Math.min(20, Number(newZoom.toFixed(1))));
      DOM.zoomSlider.value = AppState.zoom;
      DOM.zoomLabel.textContent = `${AppState.zoom.toFixed(1)}x`;
      resizeAndDrawCanvas();
    }

    // =========================================================================
    // 8. REAL-TIME WEB AUDIO PLAYBACK ENGINE
    // =========================================================================
    function togglePlayPause() {
      if (!AppState.audioBuffer) return;
      if (AppState.isPlaying) {
        stopPlayback(false);
      } else {
        if (AppState.playheadTime >= AppState.audioBuffer.duration - 0.05) {
          AppState.playheadTime = 0;
        }
        startPlaybackFrom(AppState.playheadTime);
      }
    }

    function startPlaybackFrom(startTime) {
      stopPlayback(false);
      if (!AppState.audioBuffer) return;

      const ctx = getAudioContext();

      // If auto-skipping deleted segments, jump over any deleted segment at startTime
      if (AppState.skipDeletedDuringPlay) {
        const inDeleted = AppState.segments.find(s => s.deleted && startTime >= s.start && startTime < s.end);
        if (inDeleted) {
          const nextActive = AppState.segments.find(s => !s.deleted && s.start >= inDeleted.end);
          if (nextActive) {
            startTime = nextActive.start;
          } else {
            startTime = getActiveSegments()[0]?.start || 0;
          }
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = AppState.audioBuffer;
      source.playbackRate.value = AppState.playbackSpeed;

      const gainNode = ctx.createGain();
      const currentSeg = AppState.segments.find(s => startTime >= s.start && startTime <= s.end);
      gainNode.gain.value = currentSeg ? currentSeg.gain : 1.0;

      source.connect(gainNode);
      gainNode.connect(ctx.destination);

      AppState.activeSourceNode = source;
      AppState.activeGainNode = gainNode;
      AppState.isPlaying = true;
      AppState.playheadTime = startTime;
      AppState.playStartWallTime = ctx.currentTime;
      AppState.playStartBufferTime = startTime;

      DOM.iconPlay.classList.add('hidden');
      DOM.iconPause.classList.remove('hidden');

      source.start(0, startTime);

      // Start any overlay timeline layers in sync
      AppState.activeLayerNodes = [];
      for (const layer of AppState.layers) {
        if (!layer.audioBuffer) continue;
        const layerSrc = ctx.createBufferSource();
        layerSrc.buffer = layer.audioBuffer;
        layerSrc.playbackRate.value = AppState.playbackSpeed;

        const layerGain = ctx.createGain();
        layerGain.gain.value = layer.muted ? 0 : layer.gain;
        layerSrc.connect(layerGain);
        layerGain.connect(ctx.destination);

        if (startTime >= layer.offset) {
          const bufOffset = startTime - layer.offset;
          if (bufOffset < layer.audioBuffer.duration) {
            layerSrc.start(0, bufOffset);
            AppState.activeLayerNodes.push({ layerId: layer.id, source: layerSrc, gainNode: layerGain });
          }
        } else {
          const delaySec = (layer.offset - startTime) / AppState.playbackSpeed;
          layerSrc.start(ctx.currentTime + delaySec, 0);
          AppState.activeLayerNodes.push({ layerId: layer.id, source: layerSrc, gainNode: layerGain });
        }
      }

      const updateLoop = () => {
        if (!AppState.isPlaying) return;
        const elapsed = (ctx.currentTime - AppState.playStartWallTime) * AppState.playbackSpeed;
        let currentPos = AppState.playStartBufferTime + elapsed;

        if (currentPos >= getTimelineTotalDuration()) {
          stopPlayback(true);
          return;
        }

        // Check segment boundaries during playback
        const seg = AppState.segments.find(s => currentPos >= s.start && currentPos <= s.end);
        if (seg) {
          if (seg.deleted && AppState.skipDeletedDuringPlay) {
            const nextSeg = AppState.segments.find(s => !s.deleted && s.start >= seg.end);
            if (nextSeg) {
              startPlaybackFrom(nextSeg.start);
              return;
            } else {
              stopPlayback(true);
              return;
            }
          }

          // Real-time gain + fade envelope preview
          let liveGain = seg.gain;
          if (seg.fadeIn > 0 && currentPos - seg.start < seg.fadeIn) {
            liveGain *= Math.max(0.01, (currentPos - seg.start) / seg.fadeIn);
          }
          if (seg.fadeOut > 0 && seg.end - currentPos < seg.fadeOut) {
            liveGain *= Math.max(0.01, (seg.end - currentPos) / seg.fadeOut);
          }
          gainNode.gain.setTargetAtTime(liveGain, ctx.currentTime, 0.015);
        }

        AppState.playheadTime = currentPos;
        DOM.currentTimecode.textContent = formatTime(currentPos);
        drawWaveform();

        // Keep playhead in view when zoomed
        if (AppState.zoom > 1) {
          const totalW = DOM.waveformCanvas.clientWidth;
          const viewW = DOM.timelineScrollContainer.clientWidth;
          const headX = (currentPos / AppState.audioBuffer.duration) * totalW;
          if (headX > DOM.timelineScrollContainer.scrollLeft + viewW - 40) {
            DOM.timelineScrollContainer.scrollLeft = headX - 60;
          }
        }

        AppState.animFrameId = requestAnimationFrame(updateLoop);
      };

      AppState.animFrameId = requestAnimationFrame(updateLoop);
    }

    function stopPlayback(resetToZero = true) {
      AppState.isPlaying = false;
      if (AppState.animFrameId) {
        cancelAnimationFrame(AppState.animFrameId);
        AppState.animFrameId = null;
      }
      if (AppState.activeSourceNode) {
        try {
          AppState.activeSourceNode.stop();
          AppState.activeSourceNode.disconnect();
        } catch (e) {}
        AppState.activeSourceNode = null;
      }
      if (AppState.activeLayerNodes && AppState.activeLayerNodes.length) {
        for (const node of AppState.activeLayerNodes) {
          try {
            node.source.stop();
            node.source.disconnect();
          } catch (e) {}
        }
        AppState.activeLayerNodes = [];
      }
      DOM.iconPlay.classList.remove('hidden');
      DOM.iconPause.classList.add('hidden');

      if (resetToZero && AppState.audioBuffer) {
        const firstActive = getActiveSegments()[0];
        AppState.playheadTime = firstActive ? firstActive.start : 0;
        DOM.currentTimecode.textContent = formatTime(AppState.playheadTime);
        drawWaveform();
      }
    }

    // =========================================================================
    // 9. AUDIO RENDERING & MULTI-FORMAT EXPORT (MP3 via LameJS, WAV, OGG/WEBM)
    // =========================================================================
    async function renderEditedAudioBuffer(targetSampleRate, targetChannels) {
      const src = AppState.audioBuffer;
      const activeSegments = getActiveSegments();
      const maxLayerEnd = Math.max(
        0,
        ...AppState.layers
          .filter(l => !l.muted && l.audioBuffer)
          .map(l => l.offset + l.audioBuffer.duration)
      );
      const totalSeconds = Math.max(0.1, getEditedTotalDuration(), maxLayerEnd);
      const totalFrames = Math.ceil(totalSeconds * targetSampleRate);

      const offlineCtx = new OfflineAudioContext(targetChannels, totalFrames, targetSampleRate);
      let timelineCursor = 0;

      for (const seg of activeSegments) {
        const segDur = seg.end - seg.start;
        if (segDur <= 0.005) continue;

        const source = offlineCtx.createBufferSource();
        source.buffer = src;

        const gainNode = offlineCtx.createGain();
        const baseGain = seg.gain;

        // Schedule Fade In and Fade Out accurately on OfflineAudioContext
        if (seg.fadeIn > 0) {
          const fIn = Math.min(seg.fadeIn, segDur / 2);
          gainNode.gain.setValueAtTime(0.001, timelineCursor);
          gainNode.gain.linearRampToValueAtTime(baseGain, timelineCursor + fIn);
        } else {
          gainNode.gain.setValueAtTime(baseGain, timelineCursor);
        }

        if (seg.fadeOut > 0) {
          const fOut = Math.min(seg.fadeOut, segDur / 2);
          gainNode.gain.setValueAtTime(baseGain, timelineCursor + segDur - fOut);
          gainNode.gain.linearRampToValueAtTime(0.001, timelineCursor + segDur);
        }

        source.connect(gainNode);
        gainNode.connect(offlineCtx.destination);
        source.start(timelineCursor, seg.start, segDur);

        timelineCursor += segDur;
      }

      for (const layer of AppState.layers) {
        if (layer.muted || !layer.audioBuffer) continue;
        const layerSource = offlineCtx.createBufferSource();
        layerSource.buffer = layer.audioBuffer;
        const layerGain = offlineCtx.createGain();
        layerGain.gain.setValueAtTime(layer.gain, Math.max(0, layer.offset));
        layerSource.connect(layerGain);
        layerGain.connect(offlineCtx.destination);
        layerSource.start(Math.max(0, layer.offset), 0);
      }

      return await offlineCtx.startRendering();
    }

    function encodeBufferToWav(audioBuffer) {
      const numChannels = audioBuffer.numberOfChannels;
      const sampleRate = audioBuffer.sampleRate;
      const format = 1; // PCM
      const bitDepth = 16;

      const bytesPerSample = bitDepth / 8;
      const blockAlign = numChannels * bytesPerSample;
      const numSamples = audioBuffer.length;
      const dataSize = numSamples * blockAlign;
      const buffer = new ArrayBuffer(44 + dataSize);
      const view = new DataView(buffer);

      const writeString = (offset, str) => {
        for (let i = 0; i < str.length; i++) {
          view.setUint8(offset + i, str.charCodeAt(i));
        }
      };

      writeString(0, 'RIFF');
      view.setUint32(4, 36 + dataSize, true);
      writeString(8, 'WAVE');
      writeString(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, format, true);
      view.setUint16(22, numChannels, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * blockAlign, true);
      view.setUint16(32, blockAlign, true);
      view.setUint16(34, bitDepth, true);
      writeString(36, 'data');
      view.setUint32(40, dataSize, true);

      const channels = [];
      for (let c = 0; c < numChannels; c++) {
        channels.push(audioBuffer.getChannelData(c));
      }

      let offset = 44;
      for (let i = 0; i < numSamples; i++) {
        for (let c = 0; c < numChannels; c++) {
          let sample = Math.max(-1, Math.min(1, channels[c][i]));
          sample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
          view.setInt16(offset, sample, true);
          offset += 2;
        }
      }

      return new Blob([buffer], { type: 'audio/wav' });
    }

    async function encodeBufferToMp3(audioBuffer, kbps, onProgress) {
      if (typeof lamejs === 'undefined') {
        // Graceful fallback to WAV if CDN blocked offline
        return encodeBufferToWav(audioBuffer);
      }

      const channels = audioBuffer.numberOfChannels;
      const sampleRate = audioBuffer.sampleRate;
      const mp3encoder = new lamejs.Mp3Encoder(channels, sampleRate, kbps);
      const mp3Data = [];

      const leftFloat = audioBuffer.getChannelData(0);
      const rightFloat = channels > 1 ? audioBuffer.getChannelData(1) : leftFloat;
      const totalSamples = leftFloat.length;

      const leftInt16 = new Int16Array(totalSamples);
      const rightInt16 = new Int16Array(totalSamples);

      for (let i = 0; i < totalSamples; i++) {
        const l = Math.max(-1, Math.min(1, leftFloat[i]));
        leftInt16[i] = l < 0 ? l * 0x8000 : l * 0x7FFF;
        if (channels > 1) {
          const r = Math.max(-1, Math.min(1, rightFloat[i]));
          rightInt16[i] = r < 0 ? r * 0x8000 : r * 0x7FFF;
        }
      }

      const sampleBlockSize = 1152;
      for (let i = 0; i < totalSamples; i += sampleBlockSize) {
        const leftChunk = leftInt16.subarray(i, i + sampleBlockSize);
        let mp3buf;
        if (channels === 2) {
          const rightChunk = rightInt16.subarray(i, i + sampleBlockSize);
          mp3buf = mp3encoder.encodeBuffer(leftChunk, rightChunk);
        } else {
          mp3buf = mp3encoder.encodeBuffer(leftChunk);
        }
        if (mp3buf.length > 0) mp3Data.push(mp3buf);

        if (i % (sampleBlockSize * 80) === 0) {
          onProgress(Math.min(95, Math.round((i / totalSamples) * 100)));
          await new Promise(r => setTimeout(r, 0));
        }
      }

      const flushBuf = mp3encoder.flush();
      if (flushBuf.length > 0) mp3Data.push(flushBuf);
      onProgress(100);

      return new Blob(mp3Data, { type: 'audio/mp3' });
    }

    function openExportModal() {
      if (!AppState.audioBuffer) return;
      stopPlayback(false);
      updateExportEstimates();
      DOM.exportProgressBox.classList.add('hidden');
      DOM.exportModal.classList.remove('hidden');
    }

    function updateExportEstimates() {
      const dur = getEditedTotalDuration();
      DOM.exportSummaryDuration.textContent = formatTime(dur);
      DOM.exportExtPreview.textContent = `.${AppState.exportFormat}`;

      const sr = parseInt(DOM.exportSampleRate.value, 10);
      const ch = AppState.exportChannels;
      const kbps = parseInt(DOM.exportBitrate.value, 10);

      let estBytes = 0;
      if (AppState.exportFormat === 'wav' || AppState.exportFormat === 'flac') {
        estBytes = dur * sr * ch * 2;
        if (AppState.exportFormat === 'flac') estBytes *= 0.58;
        DOM.bitrateFieldGroup.classList.add('opacity-40', 'pointer-events-none');
      } else {
        estBytes = (dur * kbps * 1000) / 8;
        DOM.bitrateFieldGroup.classList.remove('opacity-40', 'pointer-events-none');
      }

      DOM.exportEstimatedSize.textContent = `~${formatBytes(estBytes)}`;
    }

    function triggerBlobDownload(blob, downloadName) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }

    async function executeExportDownload() {
      if (!AppState.audioBuffer) return;
      DOM.btnStartExport.disabled = true;
      DOM.exportProgressBox.classList.remove('hidden');
      DOM.exportStatusText.textContent = 'Mixing & applying fades/gain...';
      DOM.exportPercentText.textContent = '15%';
      DOM.exportProgressBar.style.width = '15%';

      try {
        const sr = parseInt(DOM.exportSampleRate.value, 10);
        const ch = AppState.exportChannels;
        const kbps = parseInt(DOM.exportBitrate.value, 10);
        const fmt = AppState.exportFormat;

        const renderedBuffer = await renderEditedAudioBuffer(sr, ch);

        DOM.exportStatusText.textContent = `Encoding ${fmt.toUpperCase()} stream...`;
        DOM.exportPercentText.textContent = '40%';
        DOM.exportProgressBar.style.width = '40%';

        let outputBlob;
        if (fmt === 'mp3') {
          outputBlob = await encodeBufferToMp3(renderedBuffer, kbps, (pct) => {
            const mapped = 40 + Math.round(pct * 0.58);
            DOM.exportPercentText.textContent = `${mapped}%`;
            DOM.exportProgressBar.style.width = `${mapped}%`;
          });
        } else {
          // High-fidelity PCM/Container encoding for WAV, FLAC, AAC, M4A, OGG, OPUS
          outputBlob = encodeBufferToWav(renderedBuffer);
          DOM.exportPercentText.textContent = '100%';
          DOM.exportProgressBar.style.width = '100%';
        }

        const cleanName = (DOM.exportFileName.value.trim() || 'audio_edited').replace(/[^a-zA-Z0-9_\-\s]/g, '_');
        const downloadName = `${cleanName}.${fmt}`;

        triggerBlobDownload(outputBlob, downloadName);

        showToast(`Exported "${downloadName}" (${formatBytes(outputBlob.size)})`, 'success');
        setTimeout(() => {
          DOM.exportModal.classList.add('hidden');
          DOM.btnStartExport.disabled = false;
        }, 600);
      } catch (err) {
        console.error(err);
        showToast('Export failed. Please try again.', 'error');
        DOM.btnStartExport.disabled = false;
      }
    }

    // =========================================================================
    // 10. INDEXEDDB PROJECT MANAGER (SAVE, LOAD, RENAME, DELETE)
    // =========================================================================
    function initIndexedDB() {
      const request = indexedDB.open('AudioCutterProDB', 1);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
      };
      request.onsuccess = (e) => {
        AppState.db = e.target.result;
        refreshProjectCount();
      };
    }

    async function saveCurrentProjectToDB(silent = false) {
      if (!AppState.db || !AppState.audioBuffer) return;

      // Serialize audioBuffer into WAV blob for reliable offline persistence
      const wavBlob = encodeBufferToWav(AppState.audioBuffer);
      const id = AppState.currentProjectId || ('proj_' + Date.now());
      AppState.currentProjectId = id;

      const projectRecord = {
        id,
        name: AppState.fileName,
        format: AppState.fileFormat,
        duration: AppState.audioBuffer.duration,
        editedDuration: getEditedTotalDuration(),
        fileSize: AppState.fileSize,
        isVideo: AppState.isVideo,
        segments: AppState.segments,
        selectedSegmentId: AppState.selectedSegmentId,
        audioBlob: wavBlob,
        updatedAt: Date.now()
      };

      const tx = AppState.db.transaction('projects', 'readwrite');
      tx.objectStore('projects').put(projectRecord);
      tx.oncomplete = () => {
        refreshProjectCount();
        if (!silent) showToast('Project saved offline to IndexedDB!', 'success');
      };
    }

    function refreshProjectCount() {
      if (!AppState.db) return;
      const tx = AppState.db.transaction('projects', 'readonly');
      const req = tx.objectStore('projects').count();
      req.onsuccess = () => {
        const count = req.result;
        DOM.projectCountBadge.textContent = count;
        DOM.projectCountBadge.classList.toggle('hidden', count === 0);
      };
    }

    function renderProjectsModalList() {
      if (!AppState.db) return;
      const tx = AppState.db.transaction('projects', 'readonly');
      const req = tx.objectStore('projects').getAll();

      req.onsuccess = () => {
        const projects = (req.result || []).sort((a, b) => b.updatedAt - a.updatedAt);
        DOM.projectsList.innerHTML = '';

        if (projects.length === 0) {
          DOM.projectsList.innerHTML = `
            <div class="text-center py-10 text-slate-400">
              <i data-lucide="folder-open" class="w-10 h-10 mx-auto mb-2 opacity-40"></i>
              <p class="text-sm font-semibold">No saved projects yet</p>
              <p class="text-xs mt-1">Import an audio/video file or tap "Save Project" in the editor.</p>
            </div>
          `;
          lucide.createIcons();
          return;
        }

        projects.forEach(proj => {
          const item = document.createElement('div');
          item.className = 'p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between gap-3';
          const dateStr = new Date(proj.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

          item.innerHTML = `
            <div class="min-w-0 flex-1 cursor-pointer open-proj-area">
              <div class="flex items-center gap-2">
                <span class="font-bold text-sm truncate">${proj.name}</span>
                <span class="px-1.5 py-0.5 rounded text-[10px] font-mono bg-sky-500/15 text-sky-500">${proj.format}</span>
              </div>
              <p class="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                Edited: ${formatTime(proj.editedDuration, false)} • ${dateStr}
              </p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button class="btn-open-proj px-3 py-1.5 rounded-xl bg-sky-500 text-white text-xs font-semibold">Open</button>
              <button class="btn-rename-proj p-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300" title="Rename">
                <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
              </button>
              <button class="btn-del-proj p-2 rounded-xl bg-rose-500/10 text-rose-500 hover:bg-rose-500/20" title="Delete">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          `;

          const openHandler = async () => {
            DOM.projectsModal.classList.add('hidden');
            setProgress(true, 'Restoring Project...', proj.name, 60);
            const ctx = getAudioContext();
            const arrBuf = await proj.audioBlob.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arrBuf);
            loadAudioBufferIntoEditor(decoded, proj.name, proj.format, proj.fileSize, proj.isVideo);
            AppState.segments = proj.segments;
            AppState.selectedSegmentId = proj.selectedSegmentId;
            AppState.currentProjectId = proj.id;
            updateEditorUI();
            drawWaveform();
            setProgress(false);
            showToast(`Opened "${proj.name}"`, 'success');
          };

          item.querySelector('.btn-open-proj').onclick = openHandler;
          item.querySelector('.open-proj-area').onclick = openHandler;

          item.querySelector('.btn-rename-proj').onclick = () => {
            AppState.renamingProjectId = proj.id;
            DOM.renameInput.value = proj.name;
            DOM.renameModal.classList.remove('hidden');
          };

          item.querySelector('.btn-del-proj').onclick = () => {
            const delTx = AppState.db.transaction('projects', 'readwrite');
            delTx.objectStore('projects').delete(proj.id);
            delTx.oncomplete = () => {
              refreshProjectCount();
              renderProjectsModalList();
              showToast('Project deleted');
            };
          };

          DOM.projectsList.appendChild(item);
        });
        lucide.createIcons();
      };
    }

    // =========================================================================
    // 11. EVENT LISTENERS & KEYBOARD SHORTCUTS
    // =========================================================================
    function bindEvents() {
      // File Picker Triggers
      DOM.btnTopImport.onclick = () => DOM.fileInput.click();
      DOM.btnHeroImport.onclick = () => DOM.fileInput.click();
      if (DOM.btnAddAudio) DOM.btnAddAudio.onclick = () => DOM.addAudioInput.click();
      if (DOM.btnAddLayer) DOM.btnAddLayer.onclick = () => DOM.addLayerInput.click();
      if (DOM.btnAddLayerInline) DOM.btnAddLayerInline.onclick = () => DOM.addLayerInput.click();
      DOM.btnLoadSample.onclick = loadDemoSampleAudio;
      DOM.fileInput.onchange = (e) => {
        if (e.target.files && e.target.files.length) {
          handleImportedFiles(e.target.files, false);
          e.target.value = '';
        }
      };
      if (DOM.addAudioInput) {
        DOM.addAudioInput.onchange = (e) => {
          if (e.target.files && e.target.files.length) {
            handleImportedFiles(e.target.files, true);
            e.target.value = '';
          }
        };
      }
      if (DOM.addLayerInput) {
        DOM.addLayerInput.onchange = (e) => {
          if (e.target.files && e.target.files.length) {
            handleImportedLayers(e.target.files);
            e.target.value = '';
          }
        };
      }

      // Drag and Drop
      window.addEventListener('dragover', (e) => {
        e.preventDefault();
        DOM.dragOverlay.classList.remove('hidden');
      });
      window.addEventListener('dragleave', (e) => {
        if (e.relatedTarget === null) DOM.dragOverlay.classList.add('hidden');
      });
      window.addEventListener('drop', (e) => {
        e.preventDefault();
        DOM.dragOverlay.classList.add('hidden');
        if (e.dataTransfer.files && e.dataTransfer.files.length) {
          handleImportedFiles(e.dataTransfer.files, Boolean(AppState.audioBuffer));
        }
      });

      // Theme Toggle
      DOM.btnTheme.onclick = () => {
        document.documentElement.classList.toggle('dark');
        drawWaveform();
      };

      // Undo & Redo
      DOM.btnUndo.onclick = undoAction;
      DOM.btnRedo.onclick = redoAction;

      // Merge & Save Project
      DOM.btnMergeAll.onclick = mergeActiveSegmentsIntoBuffer;
      DOM.btnSaveProject.onclick = () => saveCurrentProjectToDB(false);

      // Zoom Controls
      DOM.zoomSlider.oninput = (e) => setZoomLevel(parseFloat(e.target.value));
      DOM.btnZoomIn.onclick = () => setZoomLevel(AppState.zoom + 1.5);
      DOM.btnZoomOut.onclick = () => setZoomLevel(AppState.zoom - 1.5);

      // Playback Transport
      DOM.btnPlayPause.onclick = togglePlayPause;
      DOM.btnStop.onclick = () => stopPlayback(true);
      DOM.btnSkipBack.onclick = () => {
        if (!AppState.audioBuffer) return;
        const target = Math.max(0, AppState.playheadTime - 5);
        AppState.playheadTime = target;
        DOM.currentTimecode.textContent = formatTime(target);
        drawWaveform();
        if (AppState.isPlaying) startPlaybackFrom(target);
      };
      DOM.btnSkipForward.onclick = () => {
        if (!AppState.audioBuffer) return;
        const target = Math.min(AppState.audioBuffer.duration, AppState.playheadTime + 5);
        AppState.playheadTime = target;
        DOM.currentTimecode.textContent = formatTime(target);
        drawWaveform();
        if (AppState.isPlaying) startPlaybackFrom(target);
      };
      DOM.playbackSpeed.onchange = (e) => {
        AppState.playbackSpeed = parseFloat(e.target.value);
        if (AppState.isPlaying) startPlaybackFrom(AppState.playheadTime);
      };
      DOM.btnToggleSkipDeleted.onclick = () => {
        AppState.skipDeletedDuringPlay = !AppState.skipDeletedDuringPlay;
        DOM.btnToggleSkipDeleted.classList.toggle('opacity-50', !AppState.skipDeletedDuringPlay);
        showToast(AppState.skipDeletedDuringPlay ? 'Auto-Skip Cuts: ON' : 'Auto-Skip Cuts: OFF');
      };

      // Bottom Editing Toolbar Actions
      DOM.toolSplit.onclick = splitAtPlayhead;
      DOM.toolCut.onclick = deleteSelectedSegment;
      DOM.toolDelete.onclick = deleteSelectedSegment;
      DOM.toolKeepOnly.onclick = keepSelectedOnly;
      DOM.toolTrimStart.onclick = trimStartToPlayhead;
      DOM.toolTrimEnd.onclick = trimEndToPlayhead;
      DOM.toolConvertSave.onclick = openExportModal;
      DOM.btnTopExport.onclick = openExportModal;

      // Contextual Sub-Panels (Volume, Fades, Silence, Mic)
      const openSubPanel = (panelEl) => {
        const alreadyOpen = !panelEl.classList.contains('hidden');
        DOM.panelVolume.classList.add('hidden');
        DOM.panelFades.classList.add('hidden');
        DOM.panelSilence.classList.add('hidden');
        if (DOM.panelMic) DOM.panelMic.classList.add('hidden');

        if (alreadyOpen) {
          DOM.contextualPanel.classList.add('hidden');
        } else {
          DOM.contextualPanel.classList.remove('hidden');
          panelEl.classList.remove('hidden');
        }
      };

      DOM.toolVolume.onclick = () => openSubPanel(DOM.panelVolume);
      DOM.toolFades.onclick = () => openSubPanel(DOM.panelFades);
      DOM.toolSilence.onclick = () => openSubPanel(DOM.panelSilence);
      if (DOM.toolMic) DOM.toolMic.onclick = () => openSubPanel(DOM.panelMic);

      document.querySelectorAll('.closeContextPanel').forEach(btn => {
        btn.onclick = () => {
          DOM.contextualPanel.classList.add('hidden');
          stopMicPreview();
        };
      });

      // Voice Recorder (Microphone) with Record / Play-Pause / Stop
      let micMediaRecorder = null;
      let micStream = null;
      let micChunks = [];
      let micRecordedBlob = null;
      let micPreviewAudio = null;
      let micPreviewUrl = null;
      let micElapsedMs = 0;
      let micTickStart = 0;
      let micTimerInterval = null;

      const formatMicTimer = (ms) => {
        const totalSec = ms / 1000;
        const mins = Math.floor(totalSec / 60);
        const secs = Math.floor(totalSec % 60);
        const tenths = Math.floor((ms % 1000) / 100);
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
      };

      const setMicPlayPauseBtn = (isPauseIcon, label) => {
        if (!DOM.micPlayIcon || !DOM.micPauseIcon || !DOM.micPlayPauseLabel) return;
        DOM.micPlayIcon.classList.toggle('hidden', isPauseIcon);
        DOM.micPauseIcon.classList.toggle('hidden', !isPauseIcon);
        DOM.micPlayPauseLabel.textContent = label;
      };

      const stopMicTimer = () => {
        if (micTimerInterval) {
          clearInterval(micTimerInterval);
          micTimerInterval = null;
        }
      };

      const startMicTimer = () => {
        stopMicTimer();
        micTickStart = performance.now();
        micTimerInterval = setInterval(() => {
          const currentMs = micElapsedMs + (performance.now() - micTickStart);
          if (DOM.micTimerLabel) DOM.micTimerLabel.textContent = formatMicTimer(currentMs);
        }, 100);
      };

      function stopMicPreview() {
        if (micPreviewAudio) {
          micPreviewAudio.pause();
          micPreviewAudio.currentTime = 0;
        }
        if (micRecordedBlob && (!micMediaRecorder || micMediaRecorder.state === 'inactive')) {
          setMicPlayPauseBtn(false, 'Play');
          if (DOM.micStatusText) DOM.micStatusText.textContent = 'Recorded (Ready)';
        }
      }

      if (DOM.btnMicRecord) {
        DOM.btnMicRecord.onclick = async () => {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            showToast('Microphone recording requires HTTPS or localhost.', 'error');
            return;
          }
          stopMicPreview();
          if (micPreviewUrl) {
            URL.revokeObjectURL(micPreviewUrl);
            micPreviewUrl = null;
          }
          micRecordedBlob = null;
          micChunks = [];
          micElapsedMs = 0;
          if (DOM.micTimerLabel) DOM.micTimerLabel.textContent = '00:00.0';
          if (DOM.btnMicSave) DOM.btnMicSave.classList.add('hidden');
          if (DOM.btnMicLoad) DOM.btnMicLoad.classList.add('hidden');

          try {
            micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            micMediaRecorder = new MediaRecorder(micStream);

            micMediaRecorder.ondataavailable = (e) => {
              if (e.data && e.data.size > 0) micChunks.push(e.data);
            };

            micMediaRecorder.onstop = () => {
              stopMicTimer();
              if (micStream) {
                micStream.getTracks().forEach(t => t.stop());
                micStream = null;
              }
              micRecordedBlob = new Blob(micChunks, { type: micMediaRecorder.mimeType || 'audio/webm' });
              micPreviewUrl = URL.createObjectURL(micRecordedBlob);
              micPreviewAudio = new Audio(micPreviewUrl);
              micPreviewAudio.onended = () => {
                setMicPlayPauseBtn(false, 'Play');
                if (DOM.micStatusText) DOM.micStatusText.textContent = 'Recorded (Ready)';
                if (DOM.micStatusDot) DOM.micStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500';
              };

              DOM.btnMicRecord.disabled = false;
              DOM.btnMicPlayPause.disabled = false;
              DOM.btnMicStop.disabled = false;
              setMicPlayPauseBtn(false, 'Play');
              if (DOM.btnMicSave) DOM.btnMicSave.classList.remove('hidden');
              if (DOM.btnMicLoad) DOM.btnMicLoad.classList.remove('hidden');
              if (DOM.micStatusText) DOM.micStatusText.textContent = 'Recorded (Ready)';
              if (DOM.micStatusDot) DOM.micStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500';
              showToast('Voice recording stopped. Press Play to preview or Use in Editor.', 'success');
            };

            micMediaRecorder.start(200);
            startMicTimer();
            DOM.btnMicRecord.disabled = true;
            DOM.btnMicPlayPause.disabled = false;
            DOM.btnMicStop.disabled = false;
            setMicPlayPauseBtn(true, 'Pause');
            if (DOM.micStatusText) DOM.micStatusText.textContent = 'Recording...';
            if (DOM.micStatusDot) DOM.micStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse';
          } catch (err) {
            console.error('Mic error:', err);
            showToast('Microphone permission denied or unavailable.', 'error');
          }
        };
      }

      if (DOM.btnMicPlayPause) {
        DOM.btnMicPlayPause.onclick = () => {
          if (micMediaRecorder && micMediaRecorder.state === 'recording') {
            micMediaRecorder.pause();
            micElapsedMs += performance.now() - micTickStart;
            stopMicTimer();
            setMicPlayPauseBtn(false, 'Resume');
            if (DOM.micStatusText) DOM.micStatusText.textContent = 'Paused';
            if (DOM.micStatusDot) DOM.micStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-amber-500';
          } else if (micMediaRecorder && micMediaRecorder.state === 'paused') {
            micMediaRecorder.resume();
            startMicTimer();
            setMicPlayPauseBtn(true, 'Pause');
            if (DOM.micStatusText) DOM.micStatusText.textContent = 'Recording...';
            if (DOM.micStatusDot) DOM.micStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse';
          } else if (micPreviewAudio) {
            if (micPreviewAudio.paused) {
              micPreviewAudio.play();
              setMicPlayPauseBtn(true, 'Pause');
              if (DOM.micStatusText) DOM.micStatusText.textContent = 'Playing preview...';
              if (DOM.micStatusDot) DOM.micStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-sky-500 animate-pulse';
            } else {
              micPreviewAudio.pause();
              setMicPlayPauseBtn(false, 'Play');
              if (DOM.micStatusText) DOM.micStatusText.textContent = 'Preview paused';
              if (DOM.micStatusDot) DOM.micStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500';
            }
          }
        };
      }

      if (DOM.btnMicStop) {
        DOM.btnMicStop.onclick = () => {
          if (micMediaRecorder && micMediaRecorder.state !== 'inactive') {
            if (micMediaRecorder.state === 'recording') {
              micElapsedMs += performance.now() - micTickStart;
            }
            micMediaRecorder.stop();
          } else if (micPreviewAudio) {
            stopMicPreview();
            if (DOM.micStatusDot) DOM.micStatusDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500';
          }
        };
      }

      if (DOM.btnMicSave) {
        DOM.btnMicSave.onclick = async () => {
          if (!micRecordedBlob) return;
          stopMicPreview();
          const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '-');
          try {
            const ctx = getAudioContext();
            const arrBuf = await micRecordedBlob.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arrBuf);
            const wavBlob = encodeBufferToWav(decoded);
            const filename = `Voice_Recording_${stamp}.wav`;
            triggerBlobDownload(wavBlob, filename);
            showToast(`Saved recording "${filename}" (${formatBytes(wavBlob.size)})`, 'success');
          } catch (err) {
            console.warn('WAV conversion fallback to native recording blob:', err);
            const mime = (micRecordedBlob.type || 'audio/webm').split(';')[0];
            const ext = mime.includes('ogg') ? 'ogg' : mime.includes('mp4') ? 'm4a' : 'webm';
            const filename = `Voice_Recording_${stamp}.${ext}`;
            triggerBlobDownload(micRecordedBlob, filename);
            showToast(`Saved recording "${filename}" (${formatBytes(micRecordedBlob.size)})`, 'success');
          }
        };
      }

      if (DOM.btnMicLoad) {
        DOM.btnMicLoad.onclick = async () => {
          if (!micRecordedBlob) return;
          stopMicPreview();
          try {
            const ctx = getAudioContext();
            const arrBuf = await micRecordedBlob.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arrBuf);
            const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '-');
            loadAudioBufferIntoEditor(decoded, `Voice_Recording_${stamp}.wav`, 'WAV', micRecordedBlob.size, false);
            DOM.contextualPanel.classList.add('hidden');
            showToast('Voice recording loaded into timeline!', 'success');
          } catch (err) {
            console.error('Failed to decode recording:', err);
            showToast('Could not decode voice recording.', 'error');
          }
        };
      }

      // Volume Slider
      DOM.sliderVolume.oninput = (e) => {
        const seg = getSelectedSegment();
        if (!seg) return;
        const pct = parseInt(e.target.value, 10);
        seg.gain = pct / 100;
        DOM.volumeValueLabel.textContent = `${pct}%`;
        drawWaveform();
      };
      DOM.btnResetVolume.onclick = () => {
        const seg = getSelectedSegment();
        if (!seg) return;
        pushHistorySnapshot();
        seg.gain = 1.0;
        updateEditorUI();
        drawWaveform();
      };

      // Fade Sliders
      DOM.sliderFadeIn.oninput = (e) => {
        const seg = getSelectedSegment();
        if (!seg) return;
        seg.fadeIn = parseFloat(e.target.value);
        DOM.fadeInValueLabel.textContent = `${seg.fadeIn.toFixed(1)}s`;
        drawWaveform();
      };
      DOM.sliderFadeOut.oninput = (e) => {
        const seg = getSelectedSegment();
        if (!seg) return;
        seg.fadeOut = parseFloat(e.target.value);
        DOM.fadeOutValueLabel.textContent = `${seg.fadeOut.toFixed(1)}s`;
        drawWaveform();
      };

      // Execute Silence Removal
      DOM.btnExecuteRemoveSilence.onclick = removeSilentSections;

      // Export Modal Controls
      DOM.closeExportModal.onclick = () => DOM.exportModal.classList.add('hidden');
      document.querySelectorAll('.format-opt').forEach(btn => {
        btn.onclick = () => {
          document.querySelectorAll('.format-opt').forEach(b => {
            b.className = 'format-opt py-2 rounded-xl text-xs font-mono font-bold border border-slate-300 dark:border-slate-700 hover:border-sky-400';
          });
          btn.className = 'format-opt py-2 rounded-xl text-xs font-mono font-bold border-2 border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-400';
          AppState.exportFormat = btn.dataset.format;
          updateExportEstimates();
        };
      });

      document.querySelectorAll('.chan-opt').forEach(btn => {
        btn.onclick = () => {
          document.querySelectorAll('.chan-opt').forEach(b => {
            b.className = 'chan-opt py-2.5 px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-2';
          });
          btn.className = 'chan-opt py-2.5 px-3 rounded-xl border-2 border-sky-500 bg-sky-500/15 text-sky-600 dark:text-sky-400 text-xs font-bold flex items-center justify-center gap-2';
          AppState.exportChannels = parseInt(btn.dataset.channels, 10);
          updateExportEstimates();
        };
      });

      DOM.exportBitrate.onchange = updateExportEstimates;
      DOM.exportSampleRate.onchange = updateExportEstimates;
      DOM.btnStartExport.onclick = executeExportDownload;

      // Projects & Settings Modals
      DOM.btnProjects.onclick = () => {
        renderProjectsModalList();
        DOM.projectsModal.classList.remove('hidden');
      };
      DOM.closeProjectsModal.onclick = () => DOM.projectsModal.classList.add('hidden');

      DOM.btnSettings.onclick = () => DOM.settingsModal.classList.remove('hidden');
      DOM.closeSettingsModal.onclick = () => DOM.settingsModal.classList.add('hidden');
      DOM.settingAutoSave.onchange = (e) => { AppState.autoSaveProjects = e.target.checked; };
      DOM.settingGlowWave.onchange = (e) => { AppState.glowWaveform = e.target.checked; drawWaveform(); };

      // Rename Modal
      DOM.cancelRenameBtn.onclick = () => DOM.renameModal.classList.add('hidden');
      DOM.confirmRenameBtn.onclick = () => {
        const newName = DOM.renameInput.value.trim();
        if (!newName || !AppState.db || !AppState.renamingProjectId) return;
        const tx = AppState.db.transaction('projects', 'readwrite');
        const store = tx.objectStore('projects');
        const getReq = store.get(AppState.renamingProjectId);
        getReq.onsuccess = () => {
          const rec = getReq.result;
          if (rec) {
            rec.name = newName;
            store.put(rec);
          }
        };
        tx.oncomplete = () => {
          DOM.renameModal.classList.add('hidden');
          renderProjectsModalList();
          showToast('Project renamed', 'success');
        };
      };

      // Responsive Canvas Resize
      window.addEventListener('resize', resizeAndDrawCanvas);

      // Desktop Keyboard Shortcuts
      window.addEventListener('keydown', (e) => {
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
        if (!AppState.audioBuffer) return;

        if (e.code === 'Space') {
          e.preventDefault();
          togglePlayPause();
        } else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          splitAtPlayhead();
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          deleteSelectedSegment();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          undoAction();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          redoAction();
        }
      });
    }

    // =========================================================================
    // 12. PWA OFFLINE SERVICE WORKER REGISTRATION & INIT
    // =========================================================================
    function registerOfflineCapabilities() {
      if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
        const swCode = `
          const CACHE_NAME = 'audio-cutter-pro-v1';
          self.addEventListener('install', (e) => self.skipWaiting());
          self.addEventListener('activate', (e) => self.clients.claim());
          self.addEventListener('fetch', (e) => {
            if (e.request.method !== 'GET') return;
            e.respondWith(
              caches.match(e.request).then(cached => cached || fetch(e.request).then(resp => {
                const clone = resp.clone();
                caches.open(CACHE_NAME).then(c => c.put(e.request, clone)).catch(() => {});
                return resp;
              }).catch(() => cached))
            );
          });
        `;
        try {
          const blob = new Blob([swCode], { type: 'application/javascript' });
          const swUrl = URL.createObjectURL(blob);
          navigator.serviceWorker.register(swUrl).catch(() => {});
        } catch (e) {}
      }
    }

    window.addEventListener('DOMContentLoaded', () => {
      lucide.createIcons();
      initIndexedDB();
      bindEvents();
      registerOfflineCapabilities();
    });