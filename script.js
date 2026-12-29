const audio = document.querySelector("#audio-player");
const upload = document.querySelector("#audio-upload");
const trackList = document.querySelector("#track-list");
const emptyState = document.querySelector("#empty-state");
const playlistItems = document.querySelector("#playlist-items");
const playlistNav = document.querySelector("#playlist-nav");
const seekBar = document.querySelector("#seek-bar");
const playButton = document.querySelector("#play-button");
const dialog = document.querySelector("#add-to-playlist-dialog");
const playlistSelect = document.querySelector("#playlist-select");

const tracks = [];
const playlists = new Map();
let activePlaylist = "all";
let currentTrackId = null;
let shuffleEnabled = false;
let repeatEnabled = false;
let pendingTrackId = null;

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${String(remainingSeconds).padStart(2, "0")}`;
};

const currentTrack = () => tracks.find((track) => track.id === currentTrackId);

function visibleTracks() {
  if (activePlaylist === "all") return tracks;
  const ids = playlists.get(activePlaylist);
  return ids ? tracks.filter((track) => ids.has(track.id)) : [];
}

function renderTracks() {
  const visible = visibleTracks();
  trackList.replaceChildren();
  document.querySelector("#all-count").textContent = String(tracks.length);
  document.querySelector("#track-count").textContent = `${visible.length} ${visible.length === 1 ? "brano" : "brani"}`;
  document.querySelector("#page-title").textContent = activePlaylist === "all" ? "Tutti i brani" : activePlaylist;

  if (visible.length === 0) {
    const state = emptyState.cloneNode(true);
    state.hidden = false;
    state.querySelector("h3").textContent = activePlaylist === "all"
      ? "La tua colonna sonora inizia qui"
      : "Questa playlist è ancora vuota";
    state.querySelector("p").textContent = activePlaylist === "all"
      ? "Carica file MP3, WAV, OGG o M4A dal tuo dispositivo."
      : "Aggiungi i brani alla playlist dalla tua libreria.";
    trackList.append(state);
    return;
  }

  visible.forEach((track, index) => {
    const row = document.createElement("li");
    row.className = `track-row${track.id === currentTrackId ? " is-playing" : ""}`;

    const number = document.createElement("span");
    number.className = "track-number";
    number.textContent = track.id === currentTrackId && !audio.paused ? "♫" : String(index + 1).padStart(2, "0");

    const main = document.createElement("button");
    main.className = "track-main";
    main.type = "button";
    main.setAttribute("aria-label", `Riproduci ${track.title}`);
    const art = document.createElement("span");
    art.className = "track-art";
    art.setAttribute("aria-hidden", "true");
    art.textContent = "♫";
    const copy = document.createElement("span");
    copy.className = "track-copy";
    const title = document.createElement("span");
    title.className = "track-title";
    title.textContent = track.title;
    const meta = document.createElement("span");
    meta.className = "track-meta";
    meta.textContent = track.fileName;
    copy.append(title, meta);
    main.append(art, copy);
    main.addEventListener("click", () => playTrack(track.id));

    const duration = document.createElement("span");
    duration.className = "track-duration";
    duration.textContent = formatTime(track.duration);

    const add = document.createElement("button");
    add.className = "track-action";
    add.type = "button";
    add.textContent = "+";
    add.title = "Aggiungi a una playlist";
    add.setAttribute("aria-label", `Aggiungi ${track.title} a una playlist`);
    add.addEventListener("click", () => openAddDialog(track));

    row.append(number, main, duration, add);
    trackList.append(row);
  });
}

function renderPlaylists() {
  playlistItems.replaceChildren();
  for (const [name, ids] of playlists) {
    const button = document.createElement("button");
    button.className = `playlist-link${activePlaylist === name ? " is-selected" : ""}`;
    button.type = "button";
    button.dataset.playlist = name;
    const icon = document.createElement("span");
    icon.className = "nav-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "♫";
    const label = document.createElement("span");
    label.className = "playlist-name";
    label.textContent = name;
    const count = document.createElement("span");
    count.className = "playlist-count";
    count.textContent = String(ids.size);
    button.append(icon, label, count);
    button.addEventListener("click", () => selectPlaylist(name));
    playlistItems.append(button);
  }
}

function selectPlaylist(name) {
  activePlaylist = name;
  playlistNav.querySelectorAll(".playlist-link").forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.playlist === name);
  });
  renderTracks();
}

function createPlaylist() {
  const enteredName = window.prompt("Come vuoi chiamare la playlist?");
  if (enteredName === null) return;
  const name = enteredName.trim();
  if (!name) {
    window.alert("Inserisci un nome per la playlist.");
    return;
  }
  if ([...playlists.keys()].some((existing) => existing.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    window.alert("Esiste già una playlist con questo nome.");
    return;
  }
  playlists.set(name, new Set());
  renderPlaylists();
  selectPlaylist(name);
}

function openAddDialog(track) {
  if (playlists.size === 0) {
    window.alert("Crea prima una playlist per poter aggiungere un brano.");
    return;
  }
  pendingTrackId = track.id;
  document.querySelector("#dialog-track-title").textContent = track.title;
  playlistSelect.replaceChildren();
  for (const name of playlists.keys()) {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    playlistSelect.append(option);
  }
  dialog.showModal();
}

function playTrack(id) {
  const track = tracks.find((item) => item.id === id);
  if (!track) return;
  currentTrackId = id;
  audio.src = track.url;
  audio.play().catch((error) => {
    console.error("Impossibile riprodurre questo file audio.", error);
    updatePlayButton(false);
  });
  document.querySelector("#now-title").textContent = track.title;
  document.querySelector("#now-subtitle").textContent = track.fileName;
  seekBar.value = "0";
  seekBar.disabled = false;
  document.querySelector("#current-time").textContent = "0:00";
  document.querySelector("#total-time").textContent = formatTime(track.duration);
  updatePlayButton(true);
  renderTracks();
}

function updatePlayButton(isPlaying) {
  playButton.textContent = isPlaying ? "Ⅱ" : "▶";
  playButton.setAttribute("aria-label", isPlaying ? "Pausa" : "Riproduci");
  playButton.title = isPlaying ? "Pausa" : "Riproduci";
}

function advanceTrack(direction = 1) {
  const queue = visibleTracks();
  if (queue.length === 0) return;
  if (shuffleEnabled && queue.length > 1 && direction > 0) {
    const choices = queue.filter((track) => track.id !== currentTrackId);
    playTrack(choices[Math.floor(Math.random() * choices.length)].id);
    return;
  }
  const currentIndex = queue.findIndex((track) => track.id === currentTrackId);
  const nextIndex = currentIndex < 0
    ? (direction > 0 ? 0 : queue.length - 1)
    : (currentIndex + direction + queue.length) % queue.length;
  playTrack(queue[nextIndex].id);
}

upload.addEventListener("change", (event) => {
  const files = Array.from(event.target.files || []);
  const acceptedExtensions = /\.(mp3|wav|ogg|m4a)$/i;
  const accepted = files.filter((file) => acceptedExtensions.test(file.name));
  const rejectedCount = files.length - accepted.length;

  for (const file of accepted) {
    const track = {
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      title: file.name.replace(/\.[^.]+$/, "") || file.name,
      fileName: file.name,
      url: URL.createObjectURL(file),
      duration: 0
    };
    tracks.push(track);
    const metadataAudio = new Audio();
    metadataAudio.preload = "metadata";
    metadataAudio.addEventListener("loadedmetadata", () => {
      track.duration = metadataAudio.duration;
      renderTracks();
    }, { once: true });
    metadataAudio.addEventListener("error", () => {
      console.warn(`Durata non disponibile per ${track.fileName}.`);
    }, { once: true });
    metadataAudio.src = track.url;
  }
  if (rejectedCount > 0) window.alert(`${rejectedCount} file non supportati: seleziona MP3, WAV, OGG o M4A.`);
  renderPlaylists();
  renderTracks();
  upload.value = "";
});

document.querySelector("#create-playlist").addEventListener("click", createPlaylist);
document.querySelector('[data-playlist="all"]').addEventListener("click", () => selectPlaylist("all"));
document.querySelector("#confirm-add").addEventListener("click", (event) => {
  event.preventDefault();
  const playlist = playlists.get(playlistSelect.value);
  if (!playlist || !pendingTrackId) return;
  playlist.add(pendingTrackId);
  renderPlaylists();
  if (activePlaylist === playlistSelect.value) renderTracks();
  dialog.close();
  pendingTrackId = null;
});

playButton.addEventListener("click", () => {
  if (!currentTrackId) {
    advanceTrack(1);
    return;
  }
  if (audio.paused) {
    audio.play().catch((error) => console.error("Impossibile riprendere la riproduzione.", error));
  } else {
    audio.pause();
  }
});
document.querySelector("#previous-button").addEventListener("click", () => {
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  advanceTrack(-1);
});
document.querySelector("#next-button").addEventListener("click", () => advanceTrack(1));

document.querySelector("#shuffle-button").addEventListener("click", (event) => {
  shuffleEnabled = !shuffleEnabled;
  event.currentTarget.classList.toggle("is-on", shuffleEnabled);
  event.currentTarget.setAttribute("aria-pressed", String(shuffleEnabled));
  event.currentTarget.setAttribute("aria-label", shuffleEnabled ? "Disattiva riproduzione casuale" : "Attiva riproduzione casuale");
});
document.querySelector("#repeat-button").addEventListener("click", (event) => {
  repeatEnabled = !repeatEnabled;
  audio.loop = repeatEnabled;
  event.currentTarget.classList.toggle("is-on", repeatEnabled);
  event.currentTarget.setAttribute("aria-pressed", String(repeatEnabled));
  event.currentTarget.setAttribute("aria-label", repeatEnabled ? "Disattiva ripetizione" : "Attiva ripetizione");
});

audio.addEventListener("play", () => {
  updatePlayButton(true);
  renderTracks();
});
audio.addEventListener("pause", () => {
  updatePlayButton(false);
  renderTracks();
});
audio.addEventListener("loadedmetadata", () => {
  document.querySelector("#total-time").textContent = formatTime(audio.duration);
  seekBar.disabled = false;
});
audio.addEventListener("timeupdate", () => {
  document.querySelector("#current-time").textContent = formatTime(audio.currentTime);
  document.querySelector("#total-time").textContent = formatTime(audio.duration);
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    seekBar.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
  }
});
audio.addEventListener("ended", () => {
  if (!repeatEnabled) advanceTrack(1);
});
audio.addEventListener("error", () => {
  if (currentTrackId) {
    console.error(`Errore durante il caricamento di ${currentTrack()?.fileName || "un brano"}.`);
    updatePlayButton(false);
  }
});

seekBar.addEventListener("input", () => {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    audio.currentTime = (Number(seekBar.value) / 1000) * audio.duration;
  }
});
document.querySelector("#volume").addEventListener("input", (event) => {
  audio.volume = Number(event.target.value);
});

dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
window.addEventListener("beforeunload", () => {
  tracks.forEach((track) => URL.revokeObjectURL(track.url));
});

audio.volume = 0.8;
renderPlaylists();
renderTracks();
