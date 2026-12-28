(() => {
  "use strict";

  const messages = document.getElementById("messages");
  const form = document.getElementById("composer");
  const input = document.getElementById("input");
  const micBtn = document.getElementById("mic");
  const chips = document.getElementById("chips");
  const profiles = document.getElementById("profiles");

  const chessPanel = document.getElementById("chess-panel");
  const boardEl = document.getElementById("chessboard");
  const openingBadge = document.getElementById("opening-badge");
  const evalFill = document.getElementById("eval-fill");
  const evalLabel = document.getElementById("eval-label");

  const importModal = document.getElementById("import-modal");
  const importFile = document.getElementById("import-file");
  const importText = document.getElementById("import-text");
  const importDedupe = document.getElementById("import-dedupe");
  const importStatus = document.getElementById("import-status");

  const reaInput = document.getElementById("rea-input");
  const reaBadge = document.getElementById("rea-badge");
  const reaNote = document.getElementById("rea-note");
  const btnReaRun = document.getElementById("btn-rea-run");
  const btnReaStatus = document.getElementById("btn-rea-status");
  const btnReaTools = document.getElementById("btn-rea-tools");

  const pillNetwork = document.getElementById("pill-network");
  const btnInstall = document.getElementById("btn-install");
  const btnDiag = document.getElementById("btn-diag");
  const btnHealth = document.getElementById("btn-health");
  const diagNote = document.getElementById("diag-note");
  const autoBadge = document.getElementById("auto-badge");
  const shareNative = document.getElementById("share-native");
  const shareCopy = document.getElementById("share-copy");
  const shareGrid = document.getElementById("share-grid");
  const shareNote = document.getElementById("share-note");

  const FILES = "abcdefgh";
  const PIECE_GLYPHS = {
    K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
    k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
  };

  let voiceEnabled = false;
  let busy = false;
  let recognition = null;
  let listening = false;
  let chessState = null;
  let selectedSq = null;

  // ------------------------------------------------------------------
  // Utilitaires UI
  // ------------------------------------------------------------------
  function scrollDown() {
    messages.scrollTop = messages.scrollHeight;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* repli ci-dessous */ }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) {
      return false;
    }
  }

  function stripForSpeech(text) {
    return String(text)
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/[#*_`|>]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function speakText(text, force = false) {
    if ((!voiceEnabled && !force) || !("speechSynthesis" in window)) return;
    const clean = stripForSpeech(text);
    if (!clean) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean.slice(0, 1200));
      u.lang = "fr-FR";
      u.rate = 1.02;
      u.pitch = 0.95;
      const voices = window.speechSynthesis.getVoices();
      const fr = voices.find(v => (v.lang || "").toLowerCase().startsWith("fr"));
      if (fr) u.voice = fr;
      window.speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  }

  function buildTicketCard(data) {
    if (!data || !Array.isArray(data.tickets) || !data.tickets.length) return null;
    const card = document.createElement("div");
    card.className = "ticket-card";

    data.tickets.forEach((nums, idx) => {
      const row = document.createElement("div");
      row.className = "ticket-row";
      const label = document.createElement("span");
      label.className = "ticket-idx";
      label.textContent = "#" + (idx + 1);
      row.appendChild(label);

      nums.forEach((n) => {
        const ball = document.createElement("span");
        ball.className = "ball";
        ball.textContent = String(n).padStart(2, "0");
        row.appendChild(ball);
      });

      const sum = nums.reduce((a, b) => a + b, 0);
      const odd = nums.filter(n => n % 2 === 1).length;
      const badge = document.createElement("span");
      badge.className = "ticket-badge";
      badge.textContent = `Σ ${sum} · ${odd} imp.`;
      row.appendChild(badge);
      card.appendChild(row);
    });

    if (Array.isArray(data.top_numbers) && data.top_numbers.length) {
      const bars = document.createElement("div");
      bars.className = "score-bars";
      const top = data.top_numbers.slice(0, 8);
      const maxAbs = Math.max(0.5, ...top.map(item => Math.abs(item.score || 0)));
      top.forEach((item) => {
        const row = document.createElement("div");
        row.className = "score-bar-row";
        const num = document.createElement("span");
        num.className = "score-num";
        num.textContent = String(item.numero).padStart(2, "0");
        const track = document.createElement("div");
        track.className = "score-track";
        const fill = document.createElement("div");
        fill.className = "score-fill";
        const pct = Math.max(8, Math.min(100, Math.round((Math.max(0, item.score + maxAbs) / (2 * maxAbs)) * 100)));
        fill.style.width = pct + "%";
        track.appendChild(fill);
        const val = document.createElement("span");
        val.className = "score-val";
        const s = Number(item.score || 0);
        val.textContent = (s >= 0 ? "+" : "") + s.toFixed(2);
        row.append(num, track, val);
        bars.appendChild(row);
      });
      card.appendChild(bars);
    }

    return card;
  }

  function addMessage(role, text, meta, extraData = null) {
    const el = document.createElement("div");
    el.className = "msg " + role;
    const body = document.createElement("div");
    body.textContent = text;
    el.appendChild(body);

    if (role === "bot" && extraData) {
      const card = buildTicketCard(extraData);
      if (card) el.appendChild(card);
    }

    if (meta || role === "bot") {
      const footer = document.createElement("div");
      footer.className = "msg-footer";
      const m = document.createElement("span");
      m.className = "meta";
      m.textContent = meta || "";
      footer.appendChild(m);

      if (role === "bot" && !text.startsWith("…")) {
        const tools = document.createElement("div");
        tools.className = "msg-tools";
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "icon-mini";
        copyBtn.textContent = "Copier";
        copyBtn.addEventListener("click", async () => {
          const ok = await copyText(text);
          copyBtn.textContent = ok ? "Copié" : "Échec";
          setTimeout(() => { copyBtn.textContent = "Copier"; }, 1200);
        });
        const sayBtn = document.createElement("button");
        sayBtn.type = "button";
        sayBtn.className = "icon-mini";
        sayBtn.title = "Lire cette réponse à voix haute";
        sayBtn.textContent = "🔊";
        sayBtn.addEventListener("click", () => speakText(text, true));
        tools.append(copyBtn, sayBtn);
        footer.appendChild(tools);
      }
      el.appendChild(footer);
    }

    messages.appendChild(el);
    scrollDown();
    return el;
  }

  // ------------------------------------------------------------------
  // Échiquier interactif
  // ------------------------------------------------------------------
  function parseFenBoard(fen) {
    const placement = (fen || "").split(" ")[0];
    const grid = {};
    const rows = placement.split("/");
    if (rows.length !== 8) return grid;
    for (let r = 0; r < 8; r++) {
      let file = 0;
      const rank = 8 - r;
      for (const ch of rows[r]) {
        if (ch >= "1" && ch <= "8") {
          file += Number(ch);
        } else {
          grid[FILES[file] + rank] = ch;
          file += 1;
        }
      }
    }
    return grid;
  }

  function renderChessboard(chess) {
    chessState = chess || null;
    if (!chess || !chess.fen) {
      chessPanel.hidden = true;
      selectedSq = null;
      return;
    }
    chessPanel.hidden = false;
    openingBadge.textContent = chess.opening || (chess.actif ? "En cours" : "Analyse");

    // Barre d'évaluation (centipions du point de vue des Blancs)
    const cp = chess.eval_cp;
    if (typeof cp === "number" && !Number.isNaN(cp)) {
      if (Math.abs(cp) > 90000) {
        evalFill.style.height = cp > 0 ? "100%" : "0%";
        evalLabel.textContent = cp > 0 ? "+M" : "-M";
      } else {
        const clamped = Math.max(-800, Math.min(800, cp));
        const pct = Math.round(50 + (clamped / 800) * 48);
        evalFill.style.height = pct + "%";
        evalLabel.textContent = (cp >= 0 ? "+" : "") + (cp / 100).toFixed(1);
      }
    } else {
      evalFill.style.height = "50%";
      evalLabel.textContent = "0.0";
    }

    const pieces = parseFenBoard(chess.fen);
    const flipped = chess.player_color === "b";
    const lastFrom = chess.last_move ? chess.last_move.slice(0, 2) : null;
    const lastTo = chess.last_move ? chess.last_move.slice(2, 4) : null;
    const legalMoves = Array.isArray(chess.legal_moves) ? chess.legal_moves : [];
    const targetsFromSelected = new Set(
      selectedSq ? legalMoves.filter(m => m.startsWith(selectedSq)).map(m => m.slice(2, 4)) : []
    );

    const turnChar = (chess.fen.split(" ")[1] || "w");
    const kingChar = turnChar === "w" ? "K" : "k";

    boardEl.innerHTML = "";
    const rankOrder = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
    const fileOrder = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

    for (const rank of rankOrder) {
      for (const fi of fileOrder) {
        const coord = FILES[fi] + rank;
        const cell = document.createElement("div");
        const isLight = (fi + rank) % 2 === 0;
        cell.className = "sq " + (isLight ? "light" : "dark");
        if (coord === lastFrom || coord === lastTo) cell.classList.add("last-move");
        if (coord === selectedSq) cell.classList.add("selected");
        const piece = pieces[coord];
        if (targetsFromSelected.has(coord)) {
          cell.classList.add(piece ? "legal-cap" : "legal-dot");
        }
        if (chess.in_check && piece === kingChar) {
          cell.classList.add("in-check");
        }
        cell.title = coord;
        cell.dataset.sq = coord;
        if (piece) {
          const span = document.createElement("span");
          span.className = piece === piece.toUpperCase() ? "piece-w" : "piece-b";
          span.textContent = PIECE_GLYPHS[piece] || piece;
          cell.appendChild(span);
        }
        cell.addEventListener("click", () => onSquareClick(coord));
        boardEl.appendChild(cell);
      }
    }
  }

  function onSquareClick(coord) {
    if (!chessState || !chessState.actif || busy) return;
    const legal = chessState.legal_moves || [];
    if (selectedSq) {
      if (selectedSq === coord) {
        selectedSq = null;
        renderChessboard(chessState);
        return;
      }
      const match = legal.find(m => m.slice(0, 4) === selectedSq + coord);
      if (match) {
        selectedSq = null;
        send(match);
        return;
      }
    }
    if (legal.some(m => m.startsWith(coord))) {
      selectedSq = coord;
      renderChessboard(chessState);
    } else {
      selectedSq = null;
      renderChessboard(chessState);
    }
  }

  document.getElementById("btn-undo").addEventListener("click", async () => {
    if (busy) return;
    const r = await fetch("/api/undo", { method: "POST" });
    const j = await r.json();
    if (j.state) applyState(j.state);
    addMessage("bot", j.message || (j.ok ? "Coup annulé." : "Impossible d'annuler."), "échecs — annulation");
  });
  document.getElementById("btn-best").addEventListener("click", () => send("meilleur coup"));
  document.getElementById("btn-pgn").addEventListener("click", () => send("pgn"));
  document.getElementById("btn-resign").addEventListener("click", () => send("abandonne"));

  // ------------------------------------------------------------------
  // État serveur
  // ------------------------------------------------------------------
  function applyState(state) {
    if (!state) return;
    voiceEnabled = !!state.voix;
    document.getElementById("pill-draws").textContent = "Tirages : " + state.tirages;
    document.getElementById("pill-chess").textContent =
      state.echecs_en_cours ? "Échecs : partie en cours" : "Échecs : au repos";
    document.getElementById("pill-voice").textContent =
      "Voix : " + (state.voix ? "activée" : "coupée");
    document.getElementById("pill-rea").textContent =
      "REA : " + (state.rea && state.rea.connecte ? "connecté" :
                  state.rea && state.rea.configure ? "configuré" : "statique");
    if (reaBadge) {
      const rea = state.rea || {};
      reaBadge.textContent = rea.connecte ? (rea.nb_outils + " outils") :
                             rea.configure ? "prêt" : "indisponible";
    }
    if (reaNote && state.rea) {
      const last = state.rea.derniere_analyse;
      if (last) {
        const f = last.fichier ? (" — " + String(last.fichier).split(/[\\/]/).pop()) : "";
        reaNote.textContent = "Dernière analyse : " + (last.intention || last.mode || "REA") +
          " · " + (last.etapes_reussies || 0) + "/" + (last.etapes || 0) + " étapes" + f;
      } else if (state.rea.connecte) {
        reaNote.textContent = "REA connecté : " + state.rea.nb_outils + " outils disponibles.";
      } else if (state.rea.configure) {
        reaNote.textContent = "REA prêt (détecté) : lancez une analyse pour vous connecter.";
      } else {
        reaNote.textContent = "REA indisponible : analyse statique locale seulement.";
      }
    }
    renderChessboard(state.chess);
  }

  async function refreshState() {
    try {
      const r = await fetch("/api/state");
      const j = await r.json();
      if (j && j.state) applyState(j.state);
    } catch (e) { /* silencieux */ }
  }

  // ------------------------------------------------------------------
  // Conversation
  // ------------------------------------------------------------------
  const INTENT_LABELS = {
    prediction: "prédiction heuristique",
    statistiques: "statistiques",
    alea: "test d'aléa",
    backtest: "backtest en aveugle",
    comparaison_profils: "comparaison des profils",
    mathematiques: "mathématiques",
    echecs_nouvelle_partie: "échecs",
    echecs_coup: "échecs",
    echecs_analyse: "échecs — analyse",
    echecs_pgn: "échecs — PGN",
    echecs_undo: "échecs — annulation",
    rea_analyse: "REA — analyse profonde",
    rea_objectif: "REA — mission autonome",
    rea_statut: "REA — statut",
    rea_outils: "REA — outils",
    rea_outil: "REA — outil",
    rea_erreur: "REA",
    aide: "aide"
  };

  async function send(text) {
    const message = (text || "").trim();
    if (!message || busy) return;
    busy = true;
    addMessage("user", message);
    input.value = "";
    autoGrow();
    const thinking = addMessage("bot", "…");
    thinking.classList.add("pending");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
      });
      const data = await res.json();
      thinking.remove();
      if (!res.ok || !data.ok) {
        addMessage("bot error", "Erreur : " + (data.erreur || res.status));
      } else {
        const label = INTENT_LABELS[data.intent] || data.intent;
        addMessage("bot", data.reply, label, data.data);
        voiceEnabled = data.voice !== undefined ? !!data.voice : voiceEnabled;
        applyState(data.state);
        if (data.voice) speakText(data.reply);
      }
    } catch (e) {
      thinking.remove();
      addMessage("bot error", "Serveur local injoignable (ou hors ligne). Vérifiez que « python main.py --web » tourne toujours ; l'interface PWA reste consultable hors ligne.");
      setNetworkPill(false);
    } finally {
      busy = false;
      input.focus();
    }
  }

  // ------------------------------------------------------------------
  // Import CSV modal
  // ------------------------------------------------------------------
  function closeImportModal() {
    importModal.hidden = true;
    importStatus.textContent = "";
  }
  document.getElementById("btn-open-import").addEventListener("click", () => {
    importModal.hidden = false;
    importText.focus();
  });
  document.getElementById("btn-close-import").addEventListener("click", closeImportModal);
  document.getElementById("btn-cancel-import").addEventListener("click", closeImportModal);
  importFile.addEventListener("change", () => {
    const file = importFile.files && importFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { importText.value = String(reader.result || ""); };
    reader.readAsText(file);
  });
  document.getElementById("btn-submit-import").addEventListener("click", async () => {
    const text = importText.value.trim();
    if (!text) {
      importStatus.textContent = "Collez des lignes ou choisissez un fichier CSV.";
      return;
    }
    importStatus.textContent = "Import en cours…";
    try {
      const r = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, dedupe: importDedupe.checked }),
      });
      const j = await r.json();
      if (!j.ok) {
        importStatus.textContent = "Erreur : " + (j.erreur || r.status);
        return;
      }
      const rep = j.report;
      applyState(j.state);
      const summary = `Import terminé : ${rep.importes} ajouté(s), ${rep.doublons} doublon(s), ${rep.rejetes} rejeté(s) — total : ${rep.total} tirage(s).`;
      addMessage("bot", summary, "import CSV");
      importText.value = "";
      closeImportModal();
    } catch (e) {
      importStatus.textContent = "Erreur réseau pendant l'import.";
    }
  });

  // ------------------------------------------------------------------
  // Panneau REA : analyse profonde / autonome
  // ------------------------------------------------------------------
  async function runRea() {
    const goal = (reaInput && reaInput.value || "").trim();
    if (!goal || busy) {
      if (reaInput && !goal) reaInput.focus();
      return;
    }
    busy = true;
    addMessage("user", goal, "REA");
    const thinking = addMessage("bot", "Analyse REA en cours… (connexion, sondes, export Evidence)");
    thinking.classList.add("pending");
    try {
      const res = await fetch("/api/rea", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal })
      });
      const data = await res.json();
      thinking.remove();
      if (!res.ok || !data.ok) {
        addMessage("bot error", "Erreur REA : " + (data.erreur || res.status));
      } else {
        addMessage("bot", data.reply, INTENT_LABELS[data.intent] || data.intent, data.data);
        if (data.state) applyState(data.state);
      }
    } catch (e) {
      thinking.remove();
      addMessage("bot error", "Serveur local injoignable (ou hors ligne). Vérifiez que « python main.py --web » tourne toujours ; l'interface PWA reste consultable hors ligne.");
      setNetworkPill(false);
    } finally {
      busy = false;
      if (reaInput) reaInput.focus();
    }
  }
  if (btnReaRun) btnReaRun.addEventListener("click", runRea);
  if (reaInput) reaInput.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter") { ev.preventDefault(); runRea(); }
  });
  if (btnReaStatus) btnReaStatus.addEventListener("click", () => send("rea statut"));
  if (btnReaTools) btnReaTools.addEventListener("click", () => send("outils rea"));

  // ------------------------------------------------------------------
  // Zone de saisie
  // ------------------------------------------------------------------
  function autoGrow() {
    input.style.height = "auto";
    input.style.height = Math.min(150, input.scrollHeight) + "px";
  }

  input.addEventListener("input", autoGrow);
  input.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault();
      send(input.value);
    }
  });
  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    send(input.value);
  });
  chips.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-msg]");
    if (btn) send(btn.dataset.msg);
  });
  profiles.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-msg]");
    if (btn) send(btn.dataset.msg);
  });

  // ------------------------------------------------------------------
  // Voix : dictée navigateur (Chrome / Edge)
  // ------------------------------------------------------------------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    micBtn.disabled = true;
    micBtn.title = "Reconnaissance vocale non disponible dans ce navigateur (essayez Chrome ou Edge).";
  } else {
    recognition = new SR();
    recognition.lang = "fr-FR";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      listening = true;
      micBtn.classList.add("listening");
      micBtn.textContent = "■";
      input.placeholder = "Je vous écoute…";
    };
    recognition.onend = () => {
      listening = false;
      micBtn.classList.remove("listening");
      micBtn.textContent = "🎙";
      input.placeholder = "Écrivez ou dictez… ex. « tirage 3 17 42 58 89 », « prédis les 5 boules », « joue aux échecs »";
      input.focus();
    };
    recognition.onerror = (ev) => {
      if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
        addMessage("bot error", "Micro refusé. Autorisez le microphone dans le navigateur pour dicter.");
      }
    };
    recognition.onresult = (ev) => {
      let transcript = "";
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        transcript += ev.results[i][0].transcript;
      }
      input.value = transcript;
      autoGrow();
      if (ev.results[ev.results.length - 1].isFinal) {
        const text = transcript.trim();
        if (text) send(text);
      }
    };

    micBtn.addEventListener("click", () => {
      if (listening) {
        recognition.stop();
      } else {
        try { recognition.start(); } catch (e) { /* déjà actif */ }
      }
    });
  }

  // ------------------------------------------------------------------
  // Autonomie : santé API, diagnostic, PWA, hors-ligne
  // ------------------------------------------------------------------
  function formatUptime(seconds) {
    if (typeof seconds !== "number" || Number.isNaN(seconds)) return "–";
    const s = Math.max(0, Math.floor(seconds));
    if (s < 60) return s + " s";
    if (s < 3600) return Math.floor(s / 60) + " min " + (s % 60) + " s";
    return Math.floor(s / 3600) + " h " + Math.floor((s % 3600) / 60) + " min";
  }

  function setNetworkPill(ok) {
    if (!pillNetwork) return;
    pillNetwork.textContent = ok ? "Serveur : OK" : "Serveur : hors ligne";
    pillNetwork.classList.toggle("online", !!ok);
    pillNetwork.classList.toggle("offline", !ok);
  }

  async function checkHealth(notify = false) {
    try {
      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;
      const r = await fetch("/api/health", {
        cache: "no-store",
        signal: controller ? controller.signal : undefined,
      });
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json();
      setNetworkPill(true);
      if (autoBadge) autoBadge.textContent = "API v" + (j.version || "ok");
      if (diagNote) {
        diagNote.textContent = "API locale opérationnelle · v" + j.version + " · en ligne depuis " +
          formatUptime(j.uptime_s) + " · PWA et partage prêts.";
      }
      if (notify) {
        addMessage("bot", "Santé API : opérationnelle (ORACLE-90 v" + j.version +
          ", en ligne depuis " + formatUptime(j.uptime_s) + ").", "santé API");
      }
      return true;
    } catch (e) {
      setNetworkPill(false);
      if (autoBadge) autoBadge.textContent = "hors ligne";
      if (diagNote) {
        diagNote.textContent = "Serveur local injoignable. L'interface PWA reste disponible hors ligne ; en local, relancez « python main.py --web --no-browser ». Sur une vitrine statique (GitHub Pages), l'agent complet nécessite le backend Python (Docker/Render).";
      }
      if (notify) {
        addMessage("bot error", "Santé API : le serveur local ne répond pas. En local, relancez « python main.py --web --no-browser » ; sur un hébergement statique, déployez le backend Python (Dockerfile / render.yaml fournis).", "santé API");
      }
      return false;
    }
  }

  if (btnDiag) btnDiag.addEventListener("click", () => send("autodiagnostic"));
  if (btnHealth) btnHealth.addEventListener("click", () => checkHealth(true));
  window.addEventListener("online", () => { checkHealth(false); refreshState(); });
  window.addEventListener("offline", () => setNetworkPill(false));

  // Installation PWA (Chromium / Edge / Chrome / Android ; repli explicatif ailleurs)
  let deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", (ev) => {
    ev.preventDefault();
    deferredInstallPrompt = ev;
    if (btnInstall) btnInstall.hidden = false;
  });
  if (btnInstall) {
    if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) {
      btnInstall.hidden = true;
    }
    btnInstall.addEventListener("click", async () => {
      if (!deferredInstallPrompt) {
        addMessage("bot",
          "Pour installer ORACLE-90 : menu du navigateur → « Installer l'application » (Chrome/Edge) " +
          "ou « Ajouter à l'écran d'accueil » (Safari iOS / Firefox Android).",
          "installation PWA");
        return;
      }
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch (e) { /* ignoré */ }
      deferredInstallPrompt = null;
      btnInstall.hidden = true;
    });
  }
  window.addEventListener("appinstalled", () => {
    if (btnInstall) btnInstall.hidden = true;
    addMessage("bot",
      "ORACLE-90 est installé comme application : il s'ouvre dans sa propre fenêtre et la coque reste disponible hors ligne.",
      "installation PWA");
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      const swUrl = new URL("sw.js", document.baseURI).href;
      navigator.serviceWorker.register(swUrl, { updateViaCache: "none" }).then(() => {
        if (autoBadge && autoBadge.textContent !== "hors ligne") autoBadge.textContent = "PWA prête";
      }).catch(() => {
        if (autoBadge) autoBadge.textContent = "PWA indisponible";
      });
    });
  } else if (autoBadge) {
    autoBadge.textContent = "PWA non supportée";
  }

  // ------------------------------------------------------------------
  // Partage réseaux sociaux (sans dépendance ni script tiers)
  // ------------------------------------------------------------------
  const SHARE_TITLE = "ORACLE-90 — Agent d'analyse autonome";
  const SHARE_TEXT = "ORACLE-90 : agent d'analyse français autonome — 5/90 (jeu responsable), échecs, maths et enquête REA. Interface PWA installable.";

  // Adresse publique de la vitrine (mettre à jour vers https://edoh.tech/ une fois le domaine enregistré).
  const PUBLIC_SHARE_URL = "https://ugsatre-oss.github.io/edoh-site/";

  function shareLink() {
    const h = location.hostname;
    if (!h || h === "localhost" || h === "127.0.0.1" || h === "::1" || location.protocol === "file:") {
      return PUBLIC_SHARE_URL;
    }
    return location.origin + location.pathname.replace(/[^/]*$/, "");
  }

  function updateShareLinks() {
    const url = shareLink();
    const enc = encodeURIComponent;
    const setHref = (id, href) => {
      const el = document.getElementById(id);
      if (el) el.href = href;
    };
    setHref("share-whatsapp", "https://wa.me/?text=" + enc(SHARE_TEXT + " " + url));
    setHref("share-telegram", "https://t.me/share/url?url=" + enc(url) + "&text=" + enc(SHARE_TEXT));
    setHref("share-x", "https://x.com/intent/post?text=" + enc(SHARE_TEXT) + "&url=" + enc(url));
    setHref("share-facebook", "https://www.facebook.com/sharer/sharer.php?u=" + enc(url));
    setHref("share-linkedin", "https://www.linkedin.com/sharing/share-offsite/?url=" + enc(url));
    setHref("share-email", "mailto:?subject=" + enc(SHARE_TITLE) + "&body=" + enc(SHARE_TEXT + "\n" + url));
    if (shareNative) shareNative.href = url;
    document.querySelectorAll("[data-share]").forEach((el) => {
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
    });
  }

  if (shareNative) {
    shareNative.addEventListener("click", async (ev) => {
      ev.preventDefault();
      if (navigator.share) {
        try {
          await navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: shareLink() });
          return;
        } catch (e) {
          if (e && e.name === "AbortError") return;
        }
      }
      const ok = await copyText(shareLink());
      if (shareNote) {
        shareNote.textContent = ok ? "Lien copié : " + shareLink()
          : "Copie impossible — copiez ce lien : " + shareLink();
      }
    });
  }
  if (shareCopy) {
    shareCopy.addEventListener("click", async () => {
      const ok = await copyText(shareLink());
      if (shareNote) {
        shareNote.textContent = ok ? "Lien copié : " + shareLink()
          : "Copie impossible — copiez ce lien : " + shareLink();
      }
    });
  }
  if (shareGrid) {
    shareGrid.addEventListener("click", (ev) => {
      const link = ev.target.closest("a[data-share]");
      if (!link) return;
      if (shareNote) shareNote.textContent = "Ouverture du partage…";
    });
  }
  updateShareLinks();

  // Raccourcis PWA (?action=predire|echecs|rea) et cible de partage (?text=&url=)
  function handleLaunchParams() {
    let params;
    try { params = new URLSearchParams(location.search || ""); } catch (e) { return; }
    const action = (params.get("action") || "").toLowerCase();
    const sharedText = (params.get("text") || "").trim();
    const sharedUrl = (params.get("url") || "").trim();
    if (action === "predire") {
      send("prédis les 5 boules");
    } else if (action === "echecs") {
      send("joue aux échecs");
    } else if (action === "rea") {
      const panel = document.getElementById("rea-panel");
      if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: "smooth", block: "center" });
      if (reaInput) {
        reaInput.focus();
        if (!reaInput.value) reaInput.placeholder = "Objectif REA ou chemin d'un fichier…";
      }
    } else if (sharedText || sharedUrl) {
      const content = [sharedText, sharedUrl].filter(Boolean).join(" ").slice(0, 1900);
      input.value = content;
      autoGrow();
      input.focus();
      addMessage("bot",
        "Contenu partagé reçu dans ORACLE-90. Vous pouvez le modifier puis l'envoyer " +
        "(par exemple « analyse profonde <chemin> » ou une question).",
        "partage");
    }
  }

  // ------------------------------------------------------------------
  // Démarrage
  // ------------------------------------------------------------------
  refreshState();
  checkHealth(false);
  if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
  window.setInterval(() => {
    if (!document.hidden) checkHealth(false);
  }, 30000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { checkHealth(false); refreshState(); }
  });

  addMessage("bot",
    "Bienvenue. Je suis ORACLE-90 v1.2.\n" +
    "Enregistrez au moins deux tirages 5/90 (ou importez un fichier CSV), puis demandez « prédis les 5 boules ».\n" +
    "L'échiquier interactif apparaît automatiquement lorsque vous lancez une partie.\n" +
    "Je résous aussi des mathématiques (équations, dérivées, intégrales, lois) et j'enquête avec REA : « analyse profonde C:\\Windows\\notepad.exe », « objectif : trouve les imports de … », « outils rea imports ».\n" +
    "Interface installable (bouton « Installer l'app »), coque hors ligne et partage sur les réseaux ; dites « autodiagnostic » pour vérifier l'agent.\n" +
    "Rappel : aucune méthode ne bat le hasard d'un tirage équilibré — je classe, je chiffre, je ne promets rien.",
    "initialisation");
  input.focus();
  handleLaunchParams();
})();
