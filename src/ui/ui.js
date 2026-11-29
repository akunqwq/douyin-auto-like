  const UI = {
    el: {},
    css: `__PANEL_CSS__`,
    html: `__PANEL_HTML__`,

    mount() {
      GM_addStyle(UI.css);
      const panel = document.createElement("div");
      panel.id = "dy-panel";
      panel.innerHTML = UI.html;
      document.body.appendChild(panel);
      Runtime.panel = panel;

      const $ = (s) => panel.querySelector(s);
      UI.el = {
        panel, status: $("#dy-status"), count: $("#dy-count"),
        title: $("#dy-title"), timerControls: $("#dy-timer-controls"), timerHours: $("#dy-timer-hours"),
        timerMinutes: $("#dy-timer-minutes"), timerCustom: $("#dy-timer-custom"),
        timerCancel: $("#dy-timer-toggle"), timerStatus: $("#dy-timer-status"),
        close: $("#dy-close"), minimize: $("#dy-minimize"), header: $("#dy-header"),
      };

      UI.el.status.textContent = AppState.lastStatus || "未启动";
      UI.setCollapsed(AppState.collapsed);
      UI.restorePosition();
    },

    contains: (node) => Boolean(node && (node === Runtime.panel || Runtime.panel.contains(node))),

    setStatus(message, color = "#f5a623") {
      if (message === AppState.lastStatus && color === AppState.lastColor) return;
      AppState.lastStatus = message;
      AppState.lastColor = color;
      UI.el.status.textContent = message;
      UI.el.status.style.color = color;
    },

    setTimerStatus: (msg) => UI.el.timerStatus.textContent = msg,

    updateTimerUI() {
      const active = AppState.timer.active;
      UI.el.timerControls.style.opacity = active ? "0.5" : "1";
      UI.el.timerCancel.hidden = !active;
    },

    restorePosition() {
      const saved = GM_getValue(CONFIG.STORAGE_KEY_POS, null);
      const rect = Runtime.panel.getBoundingClientRect();
      // 无存档时读 CSS 的 right/top 定位结果，之后一律用 left/top 绝对坐标
      Runtime.panel.style.left = `${Number.isFinite(saved?.left) ? saved.left : rect.left}px`;
      Runtime.panel.style.top = `${Number.isFinite(saved?.top) ? saved.top : rect.top}px`;
      Runtime.panel.style.right = "auto";
      Runtime.panel.style.bottom = "auto";
      UI.clampPosition();
    },

    savePosition() {
      GM_setValue(CONFIG.STORAGE_KEY_POS, {
        left: parseFloat(Runtime.panel.style.left),
        top: parseFloat(Runtime.panel.style.top),
      });
    },

    clampPosition() {
      // mount 时 setCollapsed 先于 restorePosition 执行，绝对坐标还没建立
      if (AppState.panelHidden || !Runtime.panel.style.left) return;
      const panel = Runtime.panel;
      const maxLeft = Math.max(0, window.innerWidth - panel.offsetWidth);
      const maxTop = Math.max(0, window.innerHeight - panel.offsetHeight);
      panel.style.left = `${Math.min(Math.max(parseFloat(panel.style.left) || 0, 0), maxLeft)}px`;
      panel.style.top = `${Math.min(Math.max(parseFloat(panel.style.top) || 0, 0), maxTop)}px`;
    },

    setCollapsed(collapsed) {
      // 形态切换固定右边缘：展开向左生长，收起后 pill 回到原位
      const rect = Runtime.panel.style.left ? Runtime.panel.getBoundingClientRect() : null;
      AppState.collapsed = collapsed;
      Runtime.panel.classList.toggle("collapsed", collapsed);
      UI.updateUI();
      if (rect) Runtime.panel.style.left = `${rect.right - Runtime.panel.offsetWidth}px`;
      UI.clampPosition(); // 展开后高度变大，可能越过视口下边缘
    },

    hidePanel() {
      AppState.panelHidden = true;
      Runtime.panel.classList.add("panel-hidden");
    },

    showPanel() {
      AppState.panelHidden = false;
      Runtime.panel.classList.remove("panel-hidden");
      UI.clampPosition();
    },

    updateUI() {
      UI.el.title.textContent = AppState.collapsed ? "运行中" : "抖音自动点赞";
      UI.el.count.textContent = `${Records.getCount()} 条`;
    },

    bindEvents() {
      const el = UI.el;
      on(el.timerControls, "click", (e) => {
        const btn = e.target.closest("[data-minutes]");
        if (btn) SleepTimer.start(Number(btn.dataset.minutes));
      });

      on(el.timerCustom, "click", () => {
        const mins = (el.timerHours.valueAsNumber || 0) * 60 + (el.timerMinutes.valueAsNumber || 0);
        if (!Number.isFinite(mins) || mins <= 0) {
          UI.setTimerStatus("请输入有效时长");
          return;
        }
        SleepTimer.start(Math.min(mins, 24 * 60));
      });

      on(el.timerCancel, "click", () => { SleepTimer.stop(); UI.updateTimerUI(); UI.setTimerStatus("已取消"); });
      on(el.minimize, "click", () => UI.setCollapsed(true));
      on(el.close, "click", () => UI.hidePanel());

      on(el.header, "pointerdown", (e) => {
        if (e.target.closest("#dy-close, #dy-minimize")) return;
        const rect = Runtime.panel.getBoundingClientRect();
        AppState.press = {
          id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top, moved: false,
          timer: setTimeout(() => {
            AppState.press = null;
            if (AppState.collapsed) UI.setCollapsed(false);
          }, CONFIG.timing.longPressMs),
        };
        e.preventDefault();
      });

      on(document, "pointermove", (e) => {
        const p = AppState.press;
        if (!p || e.pointerId !== p.id) return;
        if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) >= CONFIG.timing.dragThresholdPx) {
          p.moved = true;
          clearTimeout(p.timer);
        }
        if (p.moved) {
          Runtime.panel.style.left = `${p.left + e.clientX - p.x}px`;
          Runtime.panel.style.top = `${p.top + e.clientY - p.y}px`;
          Runtime.panel.style.right = "auto";
          Runtime.panel.style.bottom = "auto";
        }
      });

      on(document, "pointerup", (e) => {
        const p = AppState.press;
        if (!p || e.pointerId !== p.id) return;
        clearTimeout(p.timer);
        AppState.press = null;
        if (p.moved) {
          UI.clampPosition();
          UI.savePosition();
        }
      });

      on(window, "resize", UI.clampPosition);
    },
  };
