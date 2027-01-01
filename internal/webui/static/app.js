(() => {
  "use strict";

  const SESSION_KEY = "midnight-council.sessions.v1";
  const LAST_NAME_KEY = "midnight-council.last-name.v1";
  const MAX_LOCAL_CHAT_MESSAGES = 150;
  const MAX_PENDING_EVENTS = 50;
  const RECONNECT_BASE_DELAY_MS = 500;
  const RECONNECT_MAX_DELAY_MS = 10000;
  const AFK_AFTER_MS = 2 * 60 * 1000;
  const presetLabels = {
    STANDARD: "標準",
    QUICK: "快速",
    BEGINNER: "新手",
    ADVANCED: "進階",
    MINIMAL: "極簡",
    CUSTOM: "自訂",
  };

  const roles = {
    VILLAGER: {
      name: "平民",
      symbol: "◇",
      description: "觀察言行、參與表決，與議會一同找出殺手。",
    },
    KILLER: {
      name: "殺手",
      symbol: "◆",
      description: "每晚選擇一名目標，讓殺手陣營控制議會。",
    },
    DETECTIVE: {
      name: "偵探",
      symbol: "◉",
      description: "每晚查驗一名玩家，結果只有你能看見。",
    },
    DOCTOR: {
      name: "醫生",
      symbol: "✚",
      description: "每晚保護一名玩家，也可以選擇保護自己。",
    },
    ESCORT: {
      name: "阻擋者",
      symbol: "⊘",
      description: "每晚選一個人，讓對方的夜間行動失效。",
    },
    SHOOTER: {
      name: "槍手",
      symbol: "✦",
      description: "白天可開槍一次，使一名存活玩家立即出局。",
    },
  };

  const phases = {
    WAITING: {
      label: "等待中",
      title: "等大家入座",
      description: "等大家準備好，房主就能開局。",
    },
    NIGHT: {
      label: "夜晚",
      title: "天黑了",
      description: "有夜間能力的人，請私下選擇目標。大家都選好就會天亮。",
    },
    DAY_DISCUSSION: {
      label: "白天討論",
      title: "昨晚發生了什麼？",
      description: "和大家交換線索。倒數結束就會投票，房主也可以提前開始。",
    },
    DAY_VOTING: {
      label: "白天表決",
      title: "你懷疑誰？",
      description: "還在場上的人可以投票。時間到還沒投，就算棄權。",
    },
    LAST_WORDS: {
      label: "遺言",
      title: "最後想說什麼？",
      description: "現在輪到剛出局的人發言。",
    },
    FINISHED: {
      label: "已結束",
      title: "身分揭曉",
      description: "現在可以看大家的身分了。想再玩一局，請房主到設定裡重開。",
    },
  };

  const logLabels = {
    game_started: "遊戲開始",
    night_started: "夜幕降臨",
    day_started: "天亮了",
    night_eliminated: "昨夜有人出局",
    night_no_elimination: "昨夜無人出局",
    voting_started: "表決開始",
    player_executed: "議會執行處決",
    last_words_started: "遺言開始",
    vote_no_execution: "本輪無人被處決",
    shooter_fired: "槍手開火",
    phase_timed_out: "階段時間結束",
    game_finished: "遊戲結束",
  };

  const app = {
    socket: null,
    roomID: "",
    playerID: "",
    playerName: "",
    spectator: false,
    state: null,
    private: null,
    intentionallyClosed: false,
    toastTimer: null,
    countdownInterval: null,
    serverClockOffset: 0,
    settingsDirty: false,
    renderedSettingsSignature: "",
    nextClientSequence: 1,
    pendingEvents: [],
    reconnectAttempt: 0,
    reconnectTimer: null,
    reconnectBlocked: false,
    activityTimer: null,
    lastActivityAt: Date.now(),
    desiredAFK: false,
    sentAFK: null,
  };

  const ui = Object.fromEntries(
    [
      "connection-status",
      "connection-label",
      "join-view",
      "join-form",
      "room-id",
      "player-name",
      "join-as-spectator",
      "random-room-button",
      "resume-note",
      "join-error",
      "join-button",
      "game-view",
      "room-code",
      "settings",
      "settings-button",
      "guide",
      "guide-button",
      "invite-button",
      "invite",
      "invite-code",
      "invite-qr",
      "invite-link",
      "invite-note",
      "share-button",
      "copy-room-button",
      "mobile-clock",
      "countdown-meta",
      "phase-countdown",
      "phase-label",
      "round-label",
      "room-access",
      "room-capacity",
      "cover",
      "cover-button",
      "leave-button",
      "life-badge",
      "role-sigil",
      "role-name",
      "role-description",
      "investigation-block",
      "investigation-list",
      "player-count",
      "player-list",
      "spectators-card",
      "spectator-count",
      "spectator-list",
      "game-settings-card",
      "game-settings-preset-badge",
      "game-settings-summary",
      "game-settings-form",
      "game-preset-select",
      "setting-night-seconds",
      "setting-discussion-seconds",
      "setting-voting-seconds",
      "setting-last-words-seconds",
      "setting-minimum-players",
      "setting-killers",
      "setting-detective",
      "setting-doctor",
      "setting-escort",
      "setting-shooter",
      "setting-reveal-roles",
      "game-settings-submit",
      "game-settings-hint",
      "room-admin-card",
      "room-lock-button",
      "player-limit-form",
      "player-limit-input",
      "owner-transfer-form",
      "owner-transfer-target",
      "return-waiting-button",
      "room-admin-hint",
      "phase-art",
      "phase-kicker",
      "phase-title",
      "phase-description",
      "result-panel",
      "result-icon",
      "result-title",
      "result-reason",
      "waiting-actions",
      "ready-button",
      "start-game-button",
      "waiting-hint",
      "night-action-form",
      "night-target-label",
      "night-target",
      "night-action-button",
      "night-pass-button",
      "night-action-hint",
      "discussion-actions",
      "start-vote-button",
      "discussion-hint",
      "vote-form",
      "vote-target",
      "vote-hint",
      "shoot-form",
      "shoot-target",
      "chat-list",
      "chat-empty",
      "chat-form",
      "chat-message",
      "chat-hint",
      "event-log",
      "toast",
    ].map((id) => [toCamelCase(id), document.getElementById(id)]),
  );

  function toCamelCase(value) {
    return value.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  function start() {
    const params = new URLSearchParams(window.location.search);
    const roomFromURL = params.get("room") || "";
    const lastName = safeLocalStorageGet(LAST_NAME_KEY) || "";

    ui.joinView.classList.toggle("invited", /^[A-Za-z0-9_-]{2,48}$/.test(roomFromURL));
    if (ui.joinView.classList.contains("invited")) {
      ui.joinView.querySelector(".intro").textContent = "房號已填好，取個暱稱就能加入。";
    }
    ui.roomId.value = roomFromURL;
    ui.playerName.value = lastName;
    if (!ui.roomId.value) {
      ui.roomId.value = randomRoomID();
    }
    updateResumeNote();

    ui.joinForm.addEventListener("submit", joinRoom);
    ui.roomId.addEventListener("input", updateResumeNote);
    ui.randomRoomButton.addEventListener("click", () => {
      ui.roomId.value = randomRoomID();
      ui.joinView.querySelector(".intro").textContent = "入座後，就可以把新房號傳給朋友。";
      updateResumeNote();
      ui.playerName.focus();
    });
    ui.guideButton.addEventListener("click", () => ui.guide.showModal());
    ui.settingsButton.addEventListener("click", () => {
      ui.settings.showModal();
      ui.settings.scrollTop = 0;
    });
    ui.inviteButton.addEventListener("click", openInvite);
    ui.inviteLink.addEventListener("click", () => ui.inviteLink.select());
    ui.shareButton.addEventListener("click", shareInvite);
    ui.copyRoomButton.addEventListener("click", copyInviteLink);
    document.querySelector(".shortcuts").addEventListener("click", (event) => {
      const link = event.target.closest("a");
      if (!link) return;
      event.preventDefault();
      const section = document.querySelector(link.hash);
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: "start" });
    });
    ui.coverButton.addEventListener("click", () => ui.cover.showModal());
    ui.leaveButton.addEventListener("click", leaveRoom);
    ui.readyButton.addEventListener("click", toggleReady);
    ui.startGameButton.addEventListener("click", () => sendEvent({ type: "start_game" }));
    ui.roomLockButton.addEventListener("click", toggleRoomLock);
    ui.playerLimitForm.addEventListener("submit", updatePlayerLimit);
    ui.ownerTransferForm.addEventListener("submit", transferOwner);
    ui.returnWaitingButton.addEventListener("click", returnToWaiting);
    ui.gameSettingsForm.addEventListener("submit", updateGameSettings);
    ui.gamePresetSelect.addEventListener("change", selectGamePreset);
    ui.gameSettingsForm.addEventListener("input", markGameSettingsDirty);
    ui.nightActionForm.addEventListener("submit", submitNightAction);
    ui.nightPassButton.addEventListener("click", () => sendEvent({ type: "night_pass" }));
    ui.startVoteButton.addEventListener("click", () => sendEvent({ type: "start_vote" }));
    ui.voteForm.addEventListener("submit", submitVote);
    ui.shootForm.addEventListener("submit", submitShot);
    ui.chatForm.addEventListener("submit", submitChat);
    for (const eventType of ["pointerdown", "keydown", "touchstart"]) {
      window.addEventListener(eventType, recordActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", () => {
      app.intentionallyClosed = true;
      clearReconnectTimer();
      app.socket?.close();
    });
  }

  function joinRoom(event) {
    event.preventDefault();
    hideJoinError();

    const roomID = ui.roomId.value.trim();
    const playerName = ui.playerName.value.trim();

    if (!/^[A-Za-z0-9_-]{2,48}$/.test(roomID)) {
      showJoinError("房號限用 2–48 個英文字母、數字、連字號或底線。");
      ui.roomId.focus();
      return;
    }
    if (!playerName || playerName.length > 32) {
      showJoinError("請輸入 1–32 個字元的暱稱。");
      ui.playerName.focus();
      return;
    }

    const session = getSession(roomID);
    const spectator = session ? session.spectator === true : ui.joinAsSpectator.checked;
    app.roomID = roomID;
    app.playerID = session?.playerID || newPlayerID();
    app.playerName = playerName;
    app.spectator = spectator;
    app.state = null;
    app.private = null;
    ui.chatList.replaceChildren(element("li", "empty-message", "還沒有人發言。"));
    app.intentionallyClosed = false;
    app.settingsDirty = false;
    app.renderedSettingsSignature = "";
    app.pendingEvents = restorePendingEvents(session);
    const highestPendingSequence = app.pendingEvents.reduce(
      (highest, pending) => Math.max(highest, pending.sequence),
      0,
    );
    app.nextClientSequence = Math.max(
      positiveSafeInteger(session?.nextClientSequence) || 1,
      highestPendingSequence + 1,
    );
    app.reconnectAttempt = 0;
    app.reconnectBlocked = false;
    app.lastActivityAt = Date.now();
    app.desiredAFK = document.hidden;
    app.sentAFK = null;
    clearReconnectTimer();
    stopActivityTimer();

    safeLocalStorageSet(LAST_NAME_KEY, playerName);
    setConnection("connecting", "正在進入議會…");
    ui.joinButton.disabled = true;

    openSocket();
  }

  function openSocket() {
    clearReconnectTimer();
    if (app.intentionallyClosed || app.reconnectBlocked) {
      return;
    }
    const session = getSession(app.roomID);
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const path = `/ws/rooms/${encodeURIComponent(app.roomID)}`;
    const query = new URLSearchParams({
      player_id: app.playerID,
      name: app.playerName,
    });
    if (session?.reconnectToken) {
      query.set("reconnect_token", session.reconnectToken);
    }
    if (app.spectator) {
      query.set("spectator", "true");
    }

    const socket = new WebSocket(`${protocol}//${window.location.host}${path}?${query}`);
    app.socket = socket;
    socket.addEventListener("open", () => {
      if (app.socket !== socket) {
        socket.close();
        return;
      }
      const reconnected = app.reconnectAttempt > 0;
      app.reconnectAttempt = 0;
      app.sentAFK = null;
      setConnection("online", reconnected ? "已重新連線" : "已連線");
      replayPendingEvents();
      flushPresence();
    });
    socket.addEventListener("message", (event) => {
      if (app.socket === socket) {
        handleEnvelope(event);
      }
    });
    socket.addEventListener("error", () => {
      if (app.socket === socket && !app.state && app.reconnectAttempt === 0) {
        showJoinError("無法連接遊戲伺服器，請稍後再試。");
      }
    });
    socket.addEventListener("close", (event) => {
      if (app.socket === socket) {
        handleSocketClose(event);
      }
    });
  }

  function handleEnvelope(event) {
    let envelope;
    try {
      envelope = JSON.parse(event.data);
    } catch {
      showToast("收到無法解析的伺服器訊息。", true);
      return;
    }

    switch (envelope.type) {
      case "state":
        if (!envelope.state) {
          return;
        }
        if (app.state && app.state.phase !== envelope.state.phase) {
          // Keep a shared QR code or covered table private through the deal.
          ui.guide.close();
          ui.settings.close();
        }
        syncServerClock(envelope.state.server_time);
        app.state = envelope.state;
        const previousToken = app.private?.reconnect_token;
        app.private = envelope.private || null;
        app.spectator = app.private?.spectator === true;
        if (app.private?.reconnect_token && app.private.reconnect_token !== previousToken) {
          saveCurrentSession(app.private.reconnect_token);
        }
        enterGameView();
        coverHiddenGame();
        render();
        scheduleActivityTimer();
        break;
      case "chat":
        if (envelope.chat) {
          appendChat(envelope.chat);
        }
        break;
      case "error":
        handleServerError(envelope.error || "伺服器拒絕了這項操作。");
        break;
      case "ack":
        handleEventAck(envelope.ack);
        break;
      default:
        showToast("收到不支援的伺服器訊息。", true);
    }
  }

  function handleServerError(message) {
    const translated = translateError(message);
    if (message.includes("connection replaced by a newer session")) {
      app.reconnectBlocked = true;
      clearReconnectTimer();
      setConnection("offline", "連線已被較新的分頁取代");
      disableGameInputs();
      ui.leaveButton.disabled = true;
      closeDialogs();
      showToast(translated, true);
      return;
    }
    if (message.includes("removed from room by the owner")) {
      deleteSession(app.roomID);
      app.intentionallyClosed = true;
      app.reconnectBlocked = true;
      clearReconnectTimer();
      app.socket?.close();
      app.socket = null;
      app.state = null;
      app.private = null;
      stopCountdown();
      closeDialogs();
      ui.gameView.hidden = true;
      ui.joinView.hidden = false;
      ui.roomId.value = app.roomID;
      setConnection("offline", "尚未連線");
      updateResumeNote();
      showJoinError(translated);
      return;
    }
    if (message.includes("reconnect token") || message.includes("participant type")) {
      deleteSession(app.roomID);
      app.reconnectBlocked = true;
      clearReconnectTimer();
      updateResumeNote();
      if (app.state) {
        app.socket?.close();
        app.socket = null;
        app.state = null;
        app.private = null;
        app.pendingEvents = [];
        stopCountdown();
        stopActivityTimer();
        closeDialogs();
        ui.gameView.hidden = true;
        ui.joinView.hidden = false;
        ui.roomId.value = app.roomID;
        setConnection("offline", "重連資料失效");
        showJoinError(translated);
        return;
      }
    }
    if (!app.state) {
      showJoinError(translated);
      return;
    }
    showToast(translated, true);
  }

  function handleSocketClose(event) {
    ui.joinButton.disabled = false;
    app.socket = null;
    app.sentAFK = null;
    if (app.intentionallyClosed) {
      setConnection("offline", "尚未連線");
      return;
    }
    if (app.reconnectBlocked) {
      return;
    }
    if (event.code === 1008) {
      app.reconnectBlocked = true;
      clearReconnectTimer();
      setConnection("offline", "伺服器拒絕重新連線");
      if (app.state) {
        disableGameInputs();
        showToast(event.reason ? translateError(event.reason) : "伺服器拒絕重新連線。", true);
      } else {
        showJoinError(event.reason ? translateError(event.reason) : "伺服器拒絕連線，請檢查房間資料。");
      }
      return;
    }

    setConnection("offline", "連線中斷");
    stopCountdown(false);
    if (app.state && getSession(app.roomID)?.reconnectToken) {
      if (app.reconnectAttempt === 0) {
        showToast("與伺服器的連線已中斷，正在自動重連。", true);
      }
      disableGameInputs();
      scheduleReconnect();
    } else if (ui.joinError.hidden) {
      showJoinError(event.reason
        ? translateError(event.reason)
        : "連線已關閉，請確認房間資料後再試一次。");
    }
  }

  function scheduleReconnect() {
    if (app.intentionallyClosed || app.reconnectBlocked || app.reconnectTimer) {
      return;
    }
    app.reconnectAttempt += 1;
    const delay = Math.min(
      RECONNECT_MAX_DELAY_MS,
      RECONNECT_BASE_DELAY_MS * (2 ** Math.min(app.reconnectAttempt - 1, 5)),
    );
    setConnection("connecting", `重新連線中（第 ${app.reconnectAttempt} 次）`);
    app.reconnectTimer = window.setTimeout(() => {
      app.reconnectTimer = null;
      openSocket();
    }, delay);
  }

  function clearReconnectTimer() {
    if (app.reconnectTimer) {
      window.clearTimeout(app.reconnectTimer);
      app.reconnectTimer = null;
    }
  }

  function enterGameView() {
    if (!ui.joinView.hidden) window.scrollTo(0, 0);
    ui.joinView.hidden = true;
    ui.gameView.hidden = false;
    ui.joinButton.disabled = false;
    enableGameInputs();
    const url = inviteURL();
    if (window.location.href !== url) window.history.replaceState(null, "", url);
  }

  function playing() {
    return app.state && !app.spectator && !["WAITING", "FINISHED"].includes(app.state.phase);
  }

  function leaveRoom() {
    if (playing() && !window.confirm("離開後就不能回到原本的座位。確定要離開嗎？")) return;
    app.intentionallyClosed = true;
    app.reconnectBlocked = true;
    clearReconnectTimer();
    stopActivityTimer();
    deleteSession(app.roomID);
    app.socket?.close(1000, "player left");
    app.socket = null;
    app.state = null;
    app.private = null;
    app.pendingEvents = [];
    stopCountdown();
    closeDialogs();
    ui.gameView.hidden = true;
    ui.joinView.hidden = false;
    ui.roomId.value = app.roomID;
    setConnection("offline", "尚未連線");
    updateResumeNote();
  }

  function sendEvent(payload, quiet = false) {
    if (!app.socket || app.socket.readyState !== WebSocket.OPEN) {
      if (!quiet) {
        showToast("目前未連線，無法送出操作。", true);
      }
      return false;
    }
    if (app.pendingEvents.length >= MAX_PENDING_EVENTS) {
      if (!quiet) {
        showToast("等待伺服器確認的操作過多，請等候連線恢復。", true);
      }
      return false;
    }

    const sequence = app.nextClientSequence;
    app.nextClientSequence += 1;
    const sequencedPayload = { ...payload, sequence };
    app.pendingEvents.push(sequencedPayload);
    persistReliabilityState();
    try {
      app.socket.send(JSON.stringify(sequencedPayload));
    } catch {
      if (!quiet) {
        showToast("操作已保留，將在重新連線後再次送出。", true);
      }
    }
    return true;
  }

  function handleEventAck(ack) {
    const sequence = positiveSafeInteger(ack?.sequence);
    if (!sequence) {
      return;
    }
    app.pendingEvents = app.pendingEvents.filter((pending) => pending.sequence !== sequence);
    persistReliabilityState();
  }

  function replayPendingEvents() {
    if (!app.socket || app.socket.readyState !== WebSocket.OPEN) {
      return;
    }
    for (const pending of app.pendingEvents.slice().sort((left, right) => left.sequence - right.sequence)) {
      app.socket.send(JSON.stringify(pending));
    }
  }

  function recordActivity() {
    if (!app.state || document.hidden) {
      return;
    }
    app.lastActivityAt = Date.now();
    app.desiredAFK = false;
    flushPresence();
    scheduleActivityTimer();
  }

  function coverHiddenGame() {
    if (document.hidden && playing() && !ui.invite.open && !ui.cover.open) {
      ui.cover.showModal();
    }
  }

  function handleVisibilityChange() {
    if (!app.state) {
      return;
    }
    if (!document.hidden) {
      app.lastActivityAt = Date.now();
    }
    coverHiddenGame();
    app.desiredAFK = document.hidden;
    flushPresence();
    scheduleActivityTimer();
  }

  function scheduleActivityTimer() {
    stopActivityTimer();
    if (!app.state || document.hidden) {
      return;
    }
    const remaining = AFK_AFTER_MS - (Date.now() - app.lastActivityAt);
    if (remaining <= 0) {
      app.desiredAFK = true;
      flushPresence();
      return;
    }
    app.activityTimer = window.setTimeout(() => {
      app.activityTimer = null;
      app.desiredAFK = true;
      flushPresence();
    }, remaining);
  }

  function stopActivityTimer() {
    if (app.activityTimer) {
      window.clearTimeout(app.activityTimer);
      app.activityTimer = null;
    }
  }

  function flushPresence() {
    if (app.sentAFK === app.desiredAFK) {
      return;
    }
    if (sendEvent({ type: "presence", afk: app.desiredAFK }, true)) {
      app.sentAFK = app.desiredAFK;
    }
  }

  function toggleReady() {
    const self = currentPlayer();
    if (self) {
      sendEvent({ type: "ready", ready: !self.ready });
    }
  }

  function toggleRoomLock() {
    sendEvent({ type: "set_room_locked", locked: !app.state.locked });
  }

  function updatePlayerLimit(event) {
    event.preventDefault();
    const maxPlayers = Number.parseInt(ui.playerLimitInput.value, 10);
    if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > 20) {
      showToast("玩家上限必須介於 2 到 20。", true);
      return;
    }
    sendEvent({ type: "set_player_limit", max_players: maxPlayers });
  }

  function transferOwner(event) {
    event.preventDefault();
    const targetID = ui.ownerTransferTarget.value;
    if (!targetID) {
      showToast("目前沒有可轉移房主的連線玩家。", true);
      return;
    }
    sendEvent({ type: "transfer_owner", target_id: targetID });
  }

  function returnToWaiting() {
    const active = !["WAITING", "FINISHED"].includes(app.state.phase);
    const prompt = active
      ? "確定要中止目前對局並返回等待室嗎？本局進度會被清除。"
      : "確定要返回等待室並準備下一局嗎？";
    if (window.confirm(prompt)) {
      sendEvent({ type: "return_to_waiting" });
    }
  }

  function kickParticipant(participantID, participantName) {
    if (window.confirm(`確定要將 ${participantName} 移出房間嗎？`)) {
      sendEvent({ type: "kick_participant", target_id: participantID });
    }
  }

  function updateGameSettings(event) {
    event.preventDefault();
    const preset = ui.gamePresetSelect.value;
    if (preset && preset !== "CUSTOM") {
      app.settingsDirty = false;
      sendEvent({ type: "set_game_preset", preset });
      return;
    }

    const nightSeconds = integerInput(ui.settingNightSeconds);
    const discussionSeconds = integerInput(ui.settingDiscussionSeconds);
    const votingSeconds = integerInput(ui.settingVotingSeconds);
    const lastWordsSeconds = integerInput(ui.settingLastWordsSeconds);
    const minimumPlayers = integerInput(ui.settingMinimumPlayers);
    const killers = integerInput(ui.settingKillers);
    if ([nightSeconds, discussionSeconds, votingSeconds, lastWordsSeconds].some((value) => value < 1 || value > 3600)) {
      showToast("每個階段必須介於 1 秒到 1 小時。", true);
      return;
    }
    if (minimumPlayers < 2 || minimumPlayers > 20) {
      showToast("最低玩家人數必須介於 2 到 20。", true);
      return;
    }
    if (killers !== 1) {
      showToast("目前規則固定使用一名殺手。", true);
      return;
    }

    app.settingsDirty = false;
    sendEvent({
      type: "set_game_settings",
      night_duration: `${nightSeconds}s`,
      day_discussion_duration: `${discussionSeconds}s`,
      day_voting_duration: `${votingSeconds}s`,
      last_words_duration: `${lastWordsSeconds}s`,
      minimum_players: minimumPlayers,
      reveal_roles_on_death: ui.settingRevealRoles.checked,
      killers,
      detectives: ui.settingDetective.checked ? 1 : 0,
      doctors: ui.settingDoctor.checked ? 1 : 0,
      escorts: ui.settingEscort.checked ? 1 : 0,
      shooters: ui.settingShooter.checked ? 1 : 0,
    });
  }

  function selectGamePreset() {
    const preset = ui.gamePresetSelect.value;
    const settings = app.state.game_presets?.find((candidate) => candidate.preset === preset);
    if (settings) {
      populateGameSettingsForm(settings);
    }
    app.settingsDirty = true;
    updateSettingsFieldAvailability();
  }

  function markGameSettingsDirty(event) {
    if (event.target === ui.gamePresetSelect) {
      return;
    }
    ui.gamePresetSelect.value = "CUSTOM";
    app.settingsDirty = true;
    updateSettingsFieldAvailability();
  }

  function submitNightAction(event) {
    event.preventDefault();
    if (!ui.nightTarget.value) {
      showToast("請先選擇夜間行動目標。", true);
      return;
    }
    sendEvent({ type: "night_action", target_id: ui.nightTarget.value });
  }

  function submitVote(event) {
    event.preventDefault();
    const payload = { type: "vote" };
    if (ui.voteTarget.value) {
      payload.target_id = ui.voteTarget.value;
    }
    sendEvent(payload);
  }

  function submitShot(event) {
    event.preventDefault();
    const targetID = ui.shootTarget.value;
    if (!targetID) {
      showToast("請先選擇射擊目標。", true);
      return;
    }
    const target = playerByID(targetID);
    if (!window.confirm(`確定要對 ${target?.name || "這名玩家"} 開槍嗎？這項操作無法撤銷。`)) {
      return;
    }
    sendEvent({ type: "shoot", target_id: targetID });
  }

  function submitChat(event) {
    event.preventDefault();
    const message = ui.chatMessage.value.trim();
    if (!message) {
      return;
    }
    if (sendEvent({ type: "chat", message })) {
      ui.chatMessage.value = "";
    }
  }

  function render() {
    if (!app.state) {
      return;
    }
    renderRoomHeader();
    renderIdentity();
    renderPlayers();
    renderSpectators();
    renderGameSettings();
    renderRoomAdmin();
    renderPhase();
    renderActions();
    renderLog();
    startCountdown();
  }

  function renderRoomHeader() {
    const phase = phases[app.state.phase] || phases.WAITING;
    ui.roomCode.textContent = app.state.room_id;
    ui.phaseLabel.textContent = phase.label;
    ui.roundLabel.textContent = app.state.round > 0 ? String(app.state.round) : "—";
    ui.roomAccess.textContent = app.state.locked ? "已鎖定" : "公開";
    ui.roomCapacity.textContent = `${app.state.players?.length || 0} / ${app.state.max_players || 12}`;
  }

  function renderIdentity() {
    if (app.private?.spectator) {
      ui.lifeBadge.textContent = "旁觀";
      ui.lifeBadge.classList.remove("dead");
      ui.roleSigil.dataset.role = "SPECTATOR";
      ui.roleSigil.textContent = "◌";
      ui.roleName.textContent = "旁觀者";
      ui.roleDescription.textContent = "你可以看公開資訊，不能參與投票。";
      ui.investigationBlock.hidden = true;
      ui.investigationList.replaceChildren();
      return;
    }

    const role = roles[app.private?.role];
    const alive = app.private?.alive !== false;

    ui.lifeBadge.textContent = alive ? "存活" : "已出局";
    ui.lifeBadge.classList.toggle("dead", !alive);
    ui.roleSigil.dataset.role = app.private?.role || "UNKNOWN";
    ui.roleSigil.textContent = role?.symbol || "?";
    ui.roleName.textContent = role?.name || "尚未揭曉";
    ui.roleDescription.textContent = role?.description || "開局後，只有你看得到自己的身分。";

    const investigations = app.private?.investigations || [];
    ui.investigationBlock.hidden = investigations.length === 0;
    const items = investigations.map((result) => {
      const item = element("li");
      const name = element("span", "", `第 ${result.round} 輪 · ${result.target_name}`);
      const verdict = element("strong", result.killer ? "killer" : "safe", result.killer ? "殺手" : "非殺手");
      item.append(name, verdict);
      return item;
    });
    ui.investigationList.replaceChildren(...items);
  }

  function renderPlayers() {
    const players = app.state.players || [];
    const canKick = isCurrentOwner() && ["WAITING", "FINISHED"].includes(app.state.phase);
    ui.playerCount.textContent = String(players.length);

    const items = players.map((player) => {
      const item = element("li", "player-item");
      item.classList.toggle("self", player.id === app.playerID);
      item.classList.toggle("dead", !player.alive);

      const avatar = element("span", "player-avatar", initials(player.name));
      const copy = element("span", "player-copy");
      const name = element("strong", "", player.name + (player.id === app.playerID ? "（你）" : ""));
      const details = [];
      if (player.owner) details.push("房主");
      if (app.state.phase === "WAITING" && !player.owner) details.push(player.ready ? "已準備" : "未準備");
      if (app.state.phase !== "WAITING") details.push(player.alive ? "存活" : "已出局");
      if (player.role) details.push(roles[player.role]?.name || player.role);
      if (!player.connected) details.push("已斷線");
      if (player.connected && player.afk) details.push("暫離");
      copy.append(name, element("small", "", details.join(" · ")));

      const state = element("span", "player-state");
      state.classList.toggle("ready", app.state.phase === "WAITING" && (player.owner || player.ready));
      state.classList.toggle("connected", app.state.phase !== "WAITING" && player.connected);
      state.classList.toggle("afk", player.connected && player.afk);
      state.title = !player.connected ? "已斷線" : player.afk ? "暫離" : "已連線";
      const actions = element("span", "participant-actions");
      actions.append(state);
      if (canKick && !player.owner) {
        const remove = element("button", "participant-remove-button", "×");
        remove.type = "button";
        remove.title = `移出 ${player.name}`;
        remove.setAttribute("aria-label", `將 ${player.name} 移出房間`);
        remove.addEventListener("click", () => kickParticipant(player.id, player.name));
        actions.append(remove);
      }
      item.append(avatar, copy, actions);
      return item;
    });

    ui.playerList.replaceChildren(...items);
  }

  function renderSpectators() {
    const spectators = app.state.spectators || [];
    const canKick = isCurrentOwner() && ["WAITING", "FINISHED"].includes(app.state.phase);
    ui.spectatorsCard.hidden = spectators.length === 0;
    ui.spectatorCount.textContent = String(spectators.length);

    const items = spectators.map((spectator) => {
      const item = element("li", "player-item");
      item.classList.toggle("self", spectator.id === app.playerID);
      const avatar = element("span", "player-avatar", initials(spectator.name));
      const copy = element("span", "player-copy");
      const name = element("strong", "", spectator.name + (spectator.id === app.playerID ? "（你）" : ""));
      const spectatorDetails = ["旁觀者"];
      if (!spectator.connected) spectatorDetails.push("已斷線");
      if (spectator.connected && spectator.afk) spectatorDetails.push("暫離");
      copy.append(name, element("small", "", spectatorDetails.join(" · ")));

      const actions = element("span", "participant-actions");
      const state = element("span", "player-state");
      state.classList.toggle("connected", spectator.connected);
      state.classList.toggle("afk", spectator.connected && spectator.afk);
      state.title = !spectator.connected ? "已斷線" : spectator.afk ? "暫離" : "已連線";
      actions.append(state);
      if (canKick) {
        const remove = element("button", "participant-remove-button", "×");
        remove.type = "button";
        remove.title = `移出 ${spectator.name}`;
        remove.setAttribute("aria-label", `將 ${spectator.name} 移出房間`);
        remove.addEventListener("click", () => kickParticipant(spectator.id, spectator.name));
        actions.append(remove);
      }
      item.append(avatar, copy, actions);
      return item;
    });

    ui.spectatorList.replaceChildren(...items);
  }

  function renderGameSettings() {
    const settings = app.state.game_settings;
    if (!settings) {
      ui.gameSettingsCard.hidden = true;
      return;
    }
    ui.gameSettingsCard.hidden = false;
    ui.gameSettingsPresetBadge.textContent = presetLabels[settings.preset] || settings.preset;

    const enabledRoles = [`殺手 ×${settings.roles?.killers || 0}`];
    if (settings.roles?.detectives) enabledRoles.push("偵探");
    if (settings.roles?.doctors) enabledRoles.push("醫生");
    if (settings.roles?.escorts) enabledRoles.push("阻擋者");
    if (settings.roles?.shooters) enabledRoles.push("槍手");
    enabledRoles.push("其餘為平民");
    ui.gameSettingsSummary.replaceChildren(
      settingSummaryItem("夜／討論／投票／遺言", `${formatRuleDuration(settings.night_duration)}／${formatRuleDuration(settings.day_discussion_duration)}／${formatRuleDuration(settings.day_voting_duration)}／${formatRuleDuration(settings.last_words_duration)}`),
      settingSummaryItem("最低人數", `${settings.minimum_players} 人`),
      settingSummaryItem("角色組合", enabledRoles.join("、")),
      settingSummaryItem("出局後的身分", settings.reveal_roles_on_death ? "立即公開" : "結算時公開"),
    );

    const isOwner = isCurrentOwner();
    ui.gameSettingsForm.hidden = !isOwner;
    if (!isOwner) {
      return;
    }

    const signature = JSON.stringify(settings);
    ui.settingMinimumPlayers.max = String(app.state.max_players || 20);
    if (!app.settingsDirty || signature !== app.renderedSettingsSignature) {
      ui.gamePresetSelect.replaceChildren(
        ...(app.state.game_presets || []).map((preset) => option(
          preset.preset,
          presetLabels[preset.preset] || preset.preset,
        )),
        option("CUSTOM", presetLabels.CUSTOM),
      );
      populateGameSettingsForm(settings);
      ui.gamePresetSelect.value = settings.preset || "CUSTOM";
      app.settingsDirty = false;
      app.renderedSettingsSignature = signature;
    }

    updateSettingsFieldAvailability();
    ui.gameSettingsHint.textContent = ["WAITING", "FINISHED"].includes(app.state.phase)
      ? "改完設定，其他玩家要重新按準備。每局有一名殺手，依序分配特殊角色後，剩下的人都是平民。"
      : "開局後不能改設定，請等這局結束。";
  }

  function populateGameSettingsForm(settings) {
    ui.settingNightSeconds.value = String(durationSeconds(settings.night_duration));
    ui.settingDiscussionSeconds.value = String(durationSeconds(settings.day_discussion_duration));
    ui.settingVotingSeconds.value = String(durationSeconds(settings.day_voting_duration));
    ui.settingLastWordsSeconds.value = String(durationSeconds(settings.last_words_duration));
    ui.settingMinimumPlayers.value = String(settings.minimum_players);
    ui.settingKillers.value = String(settings.roles?.killers || 1);
    ui.settingDetective.checked = settings.roles?.detectives === 1;
    ui.settingDoctor.checked = settings.roles?.doctors === 1;
    ui.settingEscort.checked = settings.roles?.escorts === 1;
    ui.settingShooter.checked = settings.roles?.shooters === 1;
    ui.settingRevealRoles.checked = settings.reveal_roles_on_death === true;
  }

  function updateSettingsFieldAvailability() {
    const canEdit = isCurrentOwner() &&
      ["WAITING", "FINISHED"].includes(app.state.phase) &&
      app.socket?.readyState === WebSocket.OPEN;
    const custom = ui.gamePresetSelect.value === "CUSTOM";
    ui.gamePresetSelect.disabled = !canEdit;
    ui.gameSettingsSubmit.disabled = !canEdit;
    for (const control of [
      ui.settingNightSeconds,
      ui.settingDiscussionSeconds,
      ui.settingVotingSeconds,
      ui.settingLastWordsSeconds,
      ui.settingMinimumPlayers,
      ui.settingKillers,
      ui.settingDetective,
      ui.settingDoctor,
      ui.settingEscort,
      ui.settingShooter,
      ui.settingRevealRoles,
    ]) {
      control.disabled = !canEdit || !custom;
    }
  }

  function renderRoomAdmin() {
    const isOwner = isCurrentOwner();
    const phaseAllowsRosterChanges = ["WAITING", "FINISHED"].includes(app.state.phase);
    ui.roomAdminCard.hidden = !isOwner;
    if (!isOwner) {
      return;
    }

    ui.roomLockButton.textContent = app.state.locked ? "解除鎖房" : "鎖定房間";
    ui.playerLimitInput.value = String(app.state.max_players || 12);
    ui.playerLimitInput.disabled = !phaseAllowsRosterChanges;
    ui.playerLimitForm.querySelector("button").disabled = !phaseAllowsRosterChanges;

    const ownerTargets = (app.state.players || []).filter((player) => !player.owner && player.connected);
    ui.ownerTransferTarget.replaceChildren(
      option("", ownerTargets.length === 0 ? "沒有可轉移的玩家" : "選擇新房主"),
      ...ownerTargets.map((player) => option(player.id, player.name)),
    );
    ui.ownerTransferTarget.disabled = ownerTargets.length === 0;
    ui.ownerTransferForm.querySelector("button").disabled = ownerTargets.length === 0;

    ui.returnWaitingButton.hidden = app.state.phase === "WAITING";
    ui.returnWaitingButton.textContent = app.state.phase === "FINISHED" ? "返回等待室，再來一局" : "中止對局並返回等待室";
    ui.roomAdminHint.textContent = phaseAllowsRosterChanges
      ? "開局前或結束後，可以調整人數上限、請人離開。"
      : "對局進行中仍可鎖房、轉移房主或返回等待室。";
  }

  function renderPhase() {
    const phase = phases[app.state.phase] || phases.WAITING;
    ui.phaseLabel.textContent = phase.label;
    ui.phaseKicker.textContent = app.state.round > 0 ? `第 ${app.state.round} 輪・${phase.label}` : phase.label;
    ui.phaseTitle.textContent = phase.title;
    ui.phaseDescription.textContent = phase.description;
    ui.phaseArt.dataset.phase = app.state.phase;
    ui.gameView.dataset.phase = app.state.phase;

    const result = app.state.result;
    ui.resultPanel.hidden = !result;
    if (result) {
      const villagersWon = result.winner === "VILLAGERS";
      ui.resultIcon.textContent = villagersWon ? "✦" : "◆";
      ui.resultTitle.textContent = villagersWon ? "議會陣營獲勝" : "殺手陣營獲勝";
      ui.resultReason.textContent = result.reason === "all_killers_eliminated"
        ? "所有殺手都已被淘汰。"
        : "殺手已控制半數以上的存活席次。";
    }
  }

  function renderActions() {
    ui.waitingActions.hidden = true;
    ui.nightActionForm.hidden = true;
    ui.discussionActions.hidden = true;
    ui.voteForm.hidden = true;
    ui.shootForm.hidden = true;

    const self = currentPlayer();
    const isOwner = isCurrentOwner();
    const phase = app.state.phase;

    if (app.private?.spectator) {
      ui.phaseDescription.textContent = ["WAITING", "FINISHED"].includes(phase)
        ? "你正在旁觀，現在可以和大家聊天。"
        : "你正在旁觀，這局結束後就能發言。";
      updateChatAvailability();
      return;
    }

    if (phase === "WAITING") {
      ui.waitingActions.hidden = false;
      ui.readyButton.hidden = isOwner;
      ui.startGameButton.hidden = !isOwner;
      if (isOwner) {
        const nonOwners = app.state.players.filter((player) => !player.owner);
        const minimumPlayers = app.state.game_settings?.minimum_players || 2;
        const enoughPlayers = app.state.players.length >= minimumPlayers;
        const everyoneReady = nonOwners.every((player) => player.ready);
        ui.startGameButton.disabled = !enoughPlayers || !everyoneReady;
        ui.waitingHint.textContent = !enoughPlayers
          ? `還差 ${minimumPlayers - app.state.players.length} 人。按「邀請朋友」把房號傳給大家。`
          : everyoneReady
            ? "所有人都已準備，可以開始遊戲。"
            : "還有人沒按準備。";
      } else if (self) {
        ui.readyButton.textContent = self.ready ? "取消準備" : "準備好了";
        ui.waitingHint.textContent = self.ready ? "你準備好了，等房主開局。" : "按下準備，讓房主知道你可以開始了。";
      }
      updateChatAvailability();
      return;
    }

    if (phase === "NIGHT" && available("night_action")) {
      ui.nightActionForm.hidden = false;
      const role = app.private?.role;
      const action = {
        KILLER: ["選擇刺殺目標", "執行刺殺"],
        DETECTIVE: ["選擇查驗目標", "進行查驗"],
        DOCTOR: ["選擇保護目標", "進行保護"],
        ESCORT: ["選擇阻擋目標", "執行阻擋"],
      }[role] || ["選擇夜間目標", "確認行動"];
      ui.nightTargetLabel.textContent = action[0];
      ui.nightActionButton.textContent = action[1];
      fillPlayerSelect(ui.nightTarget, (player) => {
        if (!player.alive) return false;
        return role === "DOCTOR" || player.id !== app.playerID;
      });
      ui.nightActionHint.textContent = app.private?.action_required
        ? "時間到還沒選，就會跳過這回合。"
        : "已送出。天亮前還能更改目標。";
    } else if (phase === "NIGHT" && app.private?.alive) {
      ui.phaseDescription.textContent = "今晚不用行動，等天亮就好。";
    } else if (phase === "NIGHT") {
      ui.phaseDescription.textContent = "你已出局，請等待存活玩家完成夜間行動。";
    }

    if (phase === "DAY_DISCUSSION") {
      ui.discussionActions.hidden = !isOwner;
      ui.startVoteButton.hidden = !isOwner;
      ui.discussionHint.textContent = isOwner
        ? "大家都說完了嗎？你可以提前開始投票。"
        : "";
    }

    if (phase === "DAY_VOTING" && app.private?.can_vote) {
      ui.voteForm.hidden = false;
      fillPlayerSelect(ui.voteTarget, (player) => player.alive, true);
      if (app.private.voted_for) {
        ui.voteTarget.value = app.private.voted_for;
        ui.voteHint.textContent = "已投票，開票前還能改。";
      } else {
        ui.voteHint.textContent = "";
      }
    } else if (phase === "DAY_VOTING" && !app.private?.alive) {
      ui.phaseDescription.textContent = "你已出局，無法參與表決。等待存活玩家完成投票。";
    }

    if (phase === "LAST_WORDS") {
      const speaker = playerByID(app.state.last_words_player_id);
      ui.phaseDescription.textContent = app.state.last_words_player_id === app.playerID
        ? "輪到你留遺言了。時間到之前，只有你能在聊天室發言。"
        : `${speaker?.name || "被處決者"} 正在留遺言，等他說完再聊。`;
    }

    if (app.private?.can_shoot && available("shoot")) {
      ui.shootForm.hidden = false;
      fillPlayerSelect(ui.shootTarget, (player) => player.alive && player.id !== app.playerID);
    }

    updateChatAvailability();
  }

  function appendChat(message) {
    const list = ui.chatList;
    const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 24;
    list.querySelector(".empty-message")?.remove();
    const item = element("li", "chat-message");
    const avatar = element("span", "player-avatar", initials(message.name));
    const content = element("div");
    const header = document.createElement("header");
    const name = element("strong", "", message.name + (message.player_id === app.playerID ? "（你）" : ""));
    const time = element("time", "", formatTime(message.sent_at));
    time.dateTime = message.sent_at;
    header.append(name, time);
    content.append(header, element("p", "", message.message));
    item.append(avatar, content);
    list.append(item);
    if (list.childElementCount > MAX_LOCAL_CHAT_MESSAGES) list.firstElementChild.remove();
    if (atBottom) list.scrollTop = list.scrollHeight;
  }

  function renderLog() {
    const logs = app.state.log || [];
    if (logs.length === 0) {
      ui.eventLog.replaceChildren(element("li", "empty-message", "開局後，這裡會記錄每一輪發生的事。"));
      return;
    }

    const items = logs.slice().reverse().map((entry) => {
      const item = element("li", "event-item");
      item.classList.toggle("important", ["game_started", "game_finished", "player_executed", "night_eliminated", "phase_timed_out"].includes(entry.type));
      const title = element("strong", "", logLabels[entry.type] || entry.type);
      const detail = element("span", "", describeLog(entry));
      item.append(title, detail);
      return item;
    });
    ui.eventLog.replaceChildren(...items);
  }

  function describeLog(entry) {
    const playerName = playerByID(entry.player_id)?.name;
    const targetName = playerByID(entry.target_id)?.name;
    switch (entry.type) {
      case "game_started":
        return `${playerName || "房主"} 開始了遊戲`;
      case "night_started":
        return `第 ${entry.round} 輪夜晚`;
      case "day_started":
        return `第 ${entry.round} 輪白天`;
      case "night_eliminated":
        return `${targetName || "一名玩家"} 在夜裡出局`;
      case "night_no_elimination":
        return "所有人都迎來了早晨";
      case "voting_started":
        return `${playerName || "房主"} 宣布開始表決`;
      case "player_executed":
        return `${targetName || "一名玩家"} 遭議會處決`;
      case "last_words_started":
        return `${targetName || "被處決者"} 獲得最後發言時間`;
      case "vote_no_execution":
        return "平票或無有效票數";
      case "shooter_fired":
        return `${playerName || "槍手"} 對 ${targetName || "一名玩家"} 開槍`;
      case "phase_timed_out":
        return `${phases[entry.phase]?.label || "目前階段"}倒數結束，伺服器已自動推進`;
      case "game_finished":
        return entry.winner === "VILLAGERS" ? "議會陣營獲勝" : "殺手陣營獲勝";
      default:
        return formatTime(entry.at);
    }
  }

  function updateChatAvailability() {
    const connected = app.socket?.readyState === WebSocket.OPEN;
    const ongoing = !["WAITING", "FINISHED"].includes(app.state.phase);
    const dead = app.private?.alive === false;
    const spectator = app.private?.spectator === true;
    const lastWords = app.state.phase === "LAST_WORDS";
    const lastWordsSpeaker = lastWords && app.state.last_words_player_id === app.playerID;
    const disabled = !connected || (ongoing && (spectator || (lastWords ? !lastWordsSpeaker : dead)));
    ui.chatMessage.disabled = disabled;
    ui.chatForm.querySelector("button").disabled = disabled;
    ui.chatHint.textContent = ongoing && spectator
      ? "旁觀者在遊戲結束前無法公開發言。"
      : lastWordsSpeaker
        ? "請在時間到之前說完遺言。"
        : lastWords
          ? "現在只有剛被票選出局的人能發言。"
          : ongoing && dead
            ? "出局玩家在遊戲結束前無法公開發言。"
            : "";
  }

  function disableGameInputs() {
    ui.gameView.querySelectorAll("button, input, select").forEach((control) => {
      if (control !== ui.leaveButton && !control.closest(".dismiss")) {
        control.disabled = true;
      }
    });
  }

  function syncServerClock(serverTime) {
    const parsed = Date.parse(serverTime);
    if (Number.isFinite(parsed)) {
      app.serverClockOffset = parsed - Date.now();
    }
  }

  function startCountdown() {
    stopCountdown();
    const deadline = Date.parse(app.state?.phase_deadline);
    if (!Number.isFinite(deadline)) {
      return;
    }

    ui.countdownMeta.hidden = false;
    ui.mobileClock.hidden = false;
    const update = () => {
      const remaining = Math.max(0, deadline - (Date.now() + app.serverClockOffset));
      const clock = formatCountdown(remaining);
      if (ui.phaseCountdown.textContent !== clock) ui.phaseCountdown.textContent = clock;
      const mobile = ui.phaseLabel.textContent + "　" + clock;
      if (ui.mobileClock.textContent !== mobile) ui.mobileClock.textContent = mobile;
      switch (true) {
        case remaining <= 0:
          ui.countdownMeta.dataset.urgency = "expired";
          ui.countdownMeta.title = "時間已到，等待伺服器結算";
          window.clearInterval(app.countdownInterval);
          app.countdownInterval = null;
          break;
        case remaining <= 10_000:
          ui.countdownMeta.dataset.urgency = "urgent";
          ui.countdownMeta.title = "階段即將結束";
          break;
        default:
          ui.countdownMeta.dataset.urgency = "normal";
          ui.countdownMeta.title = "本階段剩餘時間";
      }
    };

    update();
    if (deadline > Date.now() + app.serverClockOffset) {
      app.countdownInterval = window.setInterval(update, 250);
    }
  }

  function stopCountdown(hide = true) {
    window.clearInterval(app.countdownInterval);
    app.countdownInterval = null;
    if (hide) {
      ui.countdownMeta.hidden = true;
      ui.mobileClock.hidden = true;
    } else {
      ui.phaseCountdown.textContent = "--:--";
      ui.countdownMeta.dataset.urgency = "expired";
      ui.countdownMeta.title = "連線中斷，倒數已停止同步";
    }
  }

  function formatCountdown(milliseconds) {
    const totalSeconds = Math.ceil(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function enableGameInputs() {
    ui.gameView.querySelectorAll("button, input, select").forEach((control) => {
      control.disabled = false;
    });
  }

  function fillPlayerSelect(select, include, includeAbstain = false) {
    const previous = select.value;
    const options = [];
    if (includeAbstain) {
      options.push(option("", "棄權（不投給任何人）"));
    } else {
      options.push(option("", "請選擇玩家"));
    }
    for (const player of app.state.players.filter(include)) {
      options.push(option(player.id, player.name + (player.id === app.playerID ? "（你）" : "")));
    }
    select.replaceChildren(...options);
    if ([...select.options].some((item) => item.value === previous)) {
      select.value = previous;
    }
  }

  function option(value, label) {
    const item = document.createElement("option");
    item.value = value;
    item.textContent = label;
    return item;
  }

  function settingSummaryItem(label, value) {
    const item = document.createElement("li");
    item.append(element("span", "", label), element("strong", "", value));
    return item;
  }

  function integerInput(input) {
    const value = Number.parseInt(input.value, 10);
    return Number.isInteger(value) ? value : -1;
  }

  function durationSeconds(value) {
    if (typeof value !== "string" || value.length === 0) {
      return 0;
    }
    const matches = [...value.matchAll(/(\d+(?:\.\d+)?)(ms|us|ns|h|m|s)/g)];
    if (matches.map((match) => match[0]).join("") !== value) {
      return 0;
    }
    const multipliers = {
      h: 3600,
      m: 60,
      s: 1,
      ms: 0.001,
      us: 0.000001,
      ns: 0.000000001,
    };
    return matches.reduce((total, match) => total + Number(match[1]) * multipliers[match[2]], 0);
  }

  function formatRuleDuration(value) {
    const total = durationSeconds(value);
    if (!Number.isFinite(total) || total <= 0) {
      return value;
    }
    const minutes = Math.floor(total / 60);
    const seconds = Math.round(total % 60);
    if (minutes > 0 && seconds > 0) {
      return `${minutes} 分 ${seconds} 秒`;
    }
    if (minutes > 0) {
      return `${minutes} 分`;
    }
    return `${seconds} 秒`;
  }

  function currentPlayer() {
    return playerByID(app.playerID);
  }

  function isCurrentOwner() {
    return app.private?.spectator !== true && app.state?.owner_id === app.playerID;
  }

  function playerByID(playerID) {
    return app.state?.players?.find((player) => player.id === playerID);
  }

  function available(eventType) {
    return app.private?.available?.includes(eventType) === true;
  }

  function closeDialogs() {
    for (const dialog of [ui.guide, ui.invite, ui.settings, ui.cover]) dialog.close();
  }

  function inviteURL() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set("room", app.roomID);
    return url.href;
  }

  async function openInvite() {
    const url = inviteURL();
    ui.inviteLink.value = url;
    ui.inviteCode.textContent = app.roomID;
    ui.shareButton.hidden = typeof navigator.share !== "function";
    ui.inviteNote.textContent = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
      ? "這是本機網址。其他裝置請使用可連線的網址開啟遊戲。"
      : "";
    ui.inviteQr.hidden = true;
    ui.invite.showModal();
    try {
      const { default: qrcode } = await import("./vendor/qrcode.mjs");
      if (!ui.invite.open || ui.inviteLink.value !== url) return;
      const qr = qrcode(0, "M");
      qr.addData(url);
      qr.make();
      ui.inviteQr.src = qr.createDataURL(6);
      ui.inviteQr.hidden = false;
    } catch {
      ui.inviteNote.textContent = "QR Code 暫時無法顯示，請改用連結。";
    }
  }

  async function copyInviteLink() {
    try {
      await navigator.clipboard.writeText(ui.inviteLink.value);
      ui.inviteNote.textContent = "邀請連結已複製。";
    } catch {
      ui.inviteLink.focus();
      ui.inviteLink.select();
      ui.inviteNote.textContent = "已選取連結，請手動複製。";
    }
  }

  async function shareInvite() {
    try {
      await navigator.share({ title: "午夜議會", url: ui.inviteLink.value });
    } catch (error) {
      if (error.name !== "AbortError") ui.inviteNote.textContent = "分享失敗，請改用複製連結。";
    }
  }

  function setConnection(state, label) {
    ui.connectionStatus.dataset.state = state;
    ui.connectionLabel.textContent = label;
  }

  function showJoinError(message) {
    ui.joinError.textContent = message;
    ui.joinError.hidden = false;
    ui.joinButton.disabled = false;
  }

  function hideJoinError() {
    ui.joinError.hidden = true;
    ui.joinError.textContent = "";
  }

  function showToast(message, isError = false) {
    window.clearTimeout(app.toastTimer);
    (document.querySelector("dialog[open]") || document.body).append(ui.toast);
    ui.toast.textContent = message;
    ui.toast.classList.toggle("error", isError);
    ui.toast.hidden = false;
    app.toastTimer = window.setTimeout(() => {
      ui.toast.hidden = true;
    }, 4500);
  }

  function translateError(message) {
    const translations = [
      ["reconnect token is required", "找不到原本的座位，請重新加入。"],
      ["reconnect token is invalid", "原本的座位已失效，請重新加入。"],
      ["room is not joinable", "遊戲已經開始，目前無法加入新玩家。"],
      ["room is locked", "房主已經鎖房，只有原本的成員能回來。"],
      ["room player limit has been reached", "房間滿了。如果房主還沒鎖房，可以改成旁觀。"],
      ["only the room owner", "只有房主可以執行這項操作。"],
      ["all non-owner players must be ready", "所有非房主玩家都必須先準備。"],
      ["not enough players", "玩家人數不足，至少需要兩名玩家。"],
      ["action is not allowed", "目前階段無法執行這項操作。"],
      ["player is dead", "你已出局，無法執行這項操作。"],
      ["only the executed player can speak during last words", "現在只有剛被票選出局的人能發言。"],
      ["spectators cannot chat", "旁觀者在對局進行中無法公開發言。"],
      ["participant type does not match", "這次選的身分和上次不同，請重新加入。"],
      ["participant not found", "這個席次已不存在。"],
      ["the room owner cannot be kicked", "房主不能移除自己，請先轉移房主。"],
      ["participants can only be kicked", "只能在等待室或遊戲結束後移除參與者。"],
      ["removed from room by the owner", "你已被房主移出房間。"],
      ["connection replaced by a newer session", "你在其他分頁或裝置回到了座位，這裡已停止連線。"],
      ["new owner must be a connected seated player", "新房主必須是目前在線的玩家。"],
      ["player limit is out of range", "玩家上限必須介於 2 到 20。"],
      ["player limit cannot be below the configured minimum", "玩家上限不能低於遊戲設定的最低人數。"],
      ["player limit cannot be below", "玩家上限不能低於目前已就座人數。"],
      ["game preset is invalid", "所選規則預設不存在。"],
      ["phase duration is invalid", "每個階段必須介於 1 秒到 1 小時，並使用有效時間格式。"],
      ["minimum players is out of range", "最低玩家人數必須介於 2 到 20。"],
      ["minimum players cannot exceed", "最低玩家人數不能高於房間玩家上限。"],
      ["role configuration is invalid", "角色設定不合法：目前固定一名殺手，其他特殊角色各限 0–1 名。"],
      ["room is already waiting", "房間目前已在等待室。"],
      ["target is invalid", "所選目標已失效，請重新選擇。"],
      ["self target is not allowed", "這個能力不能以自己為目標。"],
      ["message is too long", "訊息超過 500 bytes，請縮短內容。"],
      ["chat event rate limit exceeded", "聊天訊息送得太快，請稍後再試。"],
      ["game event rate limit exceeded", "操作送得太快，請稍後再試。"],
      ["chat message rejected by moderation", "訊息未通過聊天室審核。"],
      ["chat moderation unavailable", "聊天室審核暫時無法使用，請稍後再試。"],
    ];
    return translations.find(([fragment]) => message.includes(fragment))?.[1] || message;
  }

  function updateResumeNote() {
    const roomID = ui.roomId.value.trim();
    const session = getSession(roomID);
    ui.joinAsSpectator.checked = session?.spectator === true;
    ui.joinAsSpectator.disabled = Boolean(session);
    ui.resumeNote.hidden = !session;
    ui.resumeNote.textContent = session
      ? `你上次用「${session.playerName || "訪客"}」加入。入座後會嘗試回到原本的${session.spectator ? "旁觀席" : "座位"}。`
      : "";
    if (session?.playerName && !ui.playerName.value.trim()) {
      ui.playerName.value = session.playerName;
    }
  }

  function getSessions() {
    try {
      return JSON.parse(safeLocalStorageGet(SESSION_KEY) || "{}") || {};
    } catch {
      return {};
    }
  }

  function getSession(roomID) {
    return getSessions()[roomID] || null;
  }

  function saveCurrentSession(reconnectToken = "") {
    const existing = getSession(app.roomID) || {};
    const token = reconnectToken || existing.reconnectToken;
    if (!app.roomID || !token) {
      return;
    }
    saveSession(app.roomID, {
      playerID: app.playerID,
      playerName: app.playerName,
      reconnectToken: token,
      spectator: app.spectator === true,
      nextClientSequence: app.nextClientSequence,
      pendingEvents: app.pendingEvents,
    });
  }

  function persistReliabilityState() {
    saveCurrentSession();
  }

  function restorePendingEvents(session) {
    if (!Array.isArray(session?.pendingEvents)) {
      return [];
    }
    const bySequence = new Map();
    for (const pending of session.pendingEvents) {
      const sequence = positiveSafeInteger(pending?.sequence);
      if (sequence && typeof pending?.type === "string") {
        bySequence.set(sequence, { ...pending, sequence });
      }
    }
    return [...bySequence.values()]
      .sort((left, right) => left.sequence - right.sequence)
      .slice(-MAX_PENDING_EVENTS);
  }

  function positiveSafeInteger(value) {
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  }

  function saveSession(roomID, session) {
    const sessions = getSessions();
    sessions[roomID] = session;
    safeLocalStorageSet(SESSION_KEY, JSON.stringify(sessions));
  }

  function deleteSession(roomID) {
    const sessions = getSessions();
    delete sessions[roomID];
    safeLocalStorageSet(SESSION_KEY, JSON.stringify(sessions));
  }

  function safeLocalStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeLocalStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // The game still works for the current connection when storage is disabled.
    }
  }

  function randomRoomID() {
    const words = ["moon", "raven", "mist", "ember", "echo", "night", "council", "lantern"];
    const word = words[Math.floor(Math.random() * words.length)];
    const number = Math.floor(1000 + Math.random() * 9000);
    return `${word}-${number}`;
  }

  function newPlayerID() {
    if (window.crypto?.randomUUID) {
      return window.crypto.randomUUID();
    }
    return `player-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function initials(name) {
    return [...(name || "?").trim()].slice(0, 2).join("").toUpperCase();
  }

  function formatTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "";
    }
    return new Intl.DateTimeFormat("zh-TW", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  }

  function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    node.textContent = text;
    return node;
  }

  start();
})();
