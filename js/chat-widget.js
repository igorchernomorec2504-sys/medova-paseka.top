(function () {
  const FUNCTION_URL = "https://qqfnbzfmjemknxivfktb.supabase.co/functions/v1/support-chat";
  const SESSION_KEY = "medova_paseka_chat_session";
  const USER_KEY = "medova_paseka_chat_user";
  const CHAT_ICON_URL = "/images/chat-honeycomb.png";

  const UK_FALLBACK = {
    chatTitle: "Медова Пасіка",
    chatSubDay: "Відповідаємо в чаті та Telegram",
    chatSubNight: "Залиште контакти — відповімо з 09:00",
    chatGreeting: "Вітаємо! Підкажіть, який мед або свічки вас цікавлять?",
    chatQ1Label: "Який мед в наявності?",
    chatQ1Text: "Який мед зараз в наявності?",
    chatQ2Label: "Свічки та стільниковий мед",
    chatQ2Text: "Які є свічки та стільниковий мед?",
    chatQ3Label: "Доставка",
    chatQ3Text: "Як відбувається доставка?",
    chatQ4Label: "Оплата та самовивіз",
    chatQ4Text: "Які є способи оплати та чи можливий самовивіз?",
    chatPhName: "Ваше ім'я",
    chatPhPhone: "Телефон *",
    chatPhInput: "Напишіть повідомлення...",
    chatDefaultUser: "Покупець",
    chatNoPhone: "без номера",
    chatSendErr: "Не вдалося надіслати повідомлення. Спробуйте ще раз.",
    chatBtnTitle: "Чат з пасікою",
    chatCloseLabel: "Закрити"
  };

  function getActiveDict() {
    const rootDict = window.MEDOVA_DICT || window.Window?.MEDOVA_DICT;
    if (!rootDict) return UK_FALLBACK;

    const htmlLang = (document.documentElement.lang || "").toLowerCase();
    const savedLang = (
      localStorage.getItem("medova_lang") ||
      localStorage.getItem("lang") ||
      localStorage.getItem("site_lang") ||
      ""
    ).toLowerCase();

    let lang = "uk";
    if (htmlLang.startsWith("ru") || savedLang.startsWith("ru")) {
      lang = "ru";
    } else if (htmlLang.startsWith("uk") || htmlLang.startsWith("ua") || savedLang.startsWith("uk") || savedLang.startsWith("ua")) {
      lang = "uk";
    }

    return {
      ...UK_FALLBACK,
      ...(rootDict.uk || {}),
      ...(rootDict[lang] || {})
    };
  }

  function t(key) {
    const dict = getActiveDict();
    return dict[key] || UK_FALLBACK[key] || "";
  }

  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = "chat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    localStorage.setItem(SESSION_KEY, sessionId);
  }

  let savedUser = {};
  try {
    savedUser = JSON.parse(localStorage.getItem(USER_KEY) || "{}");
  } catch (_) {
    savedUser = {};
  }

  // Проверка нерабочего времени по Киеву: с 20:00 до 09:00
  function isAfterHoursKyiv() {
    try {
      const hourStr = new Intl.DateTimeFormat("uk-UA", {
        timeZone: "Europe/Kyiv",
        hour: "2-digit",
        hour12: false
      }).format(new Date());
      const hour = parseInt(hourStr, 10);
      if (!isNaN(hour)) {
        return hour >= 20 || hour < 9;
      }
    } catch (_) {}
    const localHour = new Date().getHours();
    return localHour >= 20 || localHour < 9;
  }

  const style = document.createElement("style");
  style.textContent = `
    #mp-chat-btn {
      position: fixed;
      right: max(28px, calc((100vw - 1180px) / 2 + 28px));
      bottom: 20px;
      width: 100px;
      height: 100px;
      padding: 0;
      margin: 0;
      border: none;
      background: transparent;
      box-shadow: none;
      cursor: pointer;
      z-index: 99999;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: visible;
      -webkit-tap-highlight-color: transparent;
      transition: transform 0.2s ease;
    }
    #mp-chat-btn:hover {
      transform: scale(1.06);
    }
    #mp-chat-btn img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      border-radius: 0;
      background: transparent;
      filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.32));
      display: block;
      pointer-events: none;
    }
    #mp-chat-box {
      position: fixed;
      right: max(28px, calc((100vw - 1180px) / 2 + 28px));
      bottom: 132px;
      width: 340px;
      max-width: calc(100vw - 40px);
      height: 470px;
      max-height: calc(100vh - 156px);
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
      display: none;
      flex-direction: column;
      overflow: hidden;
      z-index: 99999;
      font-family: system-ui, -apple-system, sans-serif;
    }
    @media (max-width: 960px) {
      #mp-chat-btn {
        right: 18px;
        bottom: 18px;
        width: 70px;
        height: 70px;
      }
      #mp-chat-box {
        right: 18px;
        bottom: 98px;
        max-width: calc(100vw - 36px);
        max-height: calc(100vh - 126px);
      }
    }
    #mp-chat-box.open { display: flex; }
    #mp-chat-header {
      background: #b45309;
      color: #fff;
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    #mp-chat-title { font-weight: 700; font-size: 15px; }
    #mp-chat-sub { font-size: 12px; opacity: 0.9; margin-top: 2px; }
    #mp-chat-close {
      background: transparent;
      border: none;
      color: #fff;
      font-size: 20px;
      cursor: pointer;
      padding: 0 4px;
    }
    #mp-chat-messages {
      flex: 1;
      padding: 12px;
      overflow-y: auto;
      background: #fffbeb;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .mp-msg {
      max-width: 82%;
      padding: 9px 12px;
      border-radius: 12px;
      font-size: 14px;
      line-height: 1.4;
      word-break: break-word;
    }
    .mp-msg-user {
      align-self: flex-end;
      background: #f59e0b;
      color: #111827;
      border-bottom-right-radius: 4px;
    }
    .mp-msg-admin {
      align-self: flex-start;
      background: #ffffff;
      color: #111827;
      border: 1px solid #fde68a;
      border-bottom-left-radius: 4px;
    }
    #mp-chat-quick {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 6px 10px;
      background: #fef3c7;
      border-top: 1px solid #fde68a;
    }
    .mp-quick-btn {
      background: #ffffff;
      border: 1px solid #d97706;
      color: #92400e;
      border-radius: 999px;
      padding: 4px 10px;
      font-size: 12px;
      cursor: pointer;
      transition: background 0.15s ease;
    }
    .mp-quick-btn:hover {
      background: #fffbeb;
    }
    #mp-chat-contacts {
      display: none;
      gap: 6px;
      padding: 8px 10px 0;
      background: #fff;
      border-top: 1px solid #e5e7eb;
    }
    #mp-chat-contacts.visible {
      display: flex;
    }
    #mp-chat-contacts input {
      flex: 1;
      min-width: 0;
      padding: 7px 9px;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      font-size: 13px;
    }
    #mp-chat-form {
      display: flex;
      gap: 6px;
      padding: 8px 10px 10px;
      background: #fff;
      border-top: 1px solid #e5e7eb;
    }
    #mp-chat-contacts.visible + #mp-chat-form {
      border-top: none;
    }
    #mp-chat-input {
      flex: 1;
      padding: 9px 11px;
      border: 1px solid #d1d5db;
      border-radius: 10px;
      font-size: 14px;
    }
    #mp-chat-send {
      background: #b45309;
      color: #fff;
      border: none;
      border-radius: 10px;
      padding: 0 14px;
      font-weight: 600;
      cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  const btn = document.createElement("button");
  btn.id = "mp-chat-btn";
  btn.type = "button";

  const btnImg = document.createElement("img");
  btnImg.src = CHAT_ICON_URL;
  btnImg.alt = "Медова Пасіка — чат";
  btnImg.onerror = function () {
    btnImg.remove();
    btn.textContent = "🐝";
    btn.style.fontSize = "44px";
  };
  btn.appendChild(btnImg);

  const box = document.createElement("div");
  box.id = "mp-chat-box";
  box.innerHTML = `
    <div id="mp-chat-header">
      <div>
        <div id="mp-chat-title"></div>
        <div id="mp-chat-sub"></div>
      </div>
      <button id="mp-chat-close" type="button">✕</button>
    </div>
    <div id="mp-chat-messages">
      <div id="mp-chat-greeting" class="mp-msg mp-msg-admin"></div>
    </div>
    <div id="mp-chat-quick">
      <button type="button" class="mp-quick-btn" data-idx="0"></button>
      <button type="button" class="mp-quick-btn" data-idx="1"></button>
      <button type="button" class="mp-quick-btn" data-idx="2"></button>
      <button type="button" class="mp-quick-btn" data-idx="3"></button>
    </div>
    <div id="mp-chat-contacts">
      <input id="mp-name" type="text" value="${savedUser.name || ""}" />
      <input id="mp-phone" type="tel" value="${savedUser.phone || ""}" />
    </div>
    <form id="mp-chat-form">
      <input id="mp-chat-input" type="text" autocomplete="off" />
      <button id="mp-chat-send" type="submit">➤</button>
    </form>
  `;

  document.body.appendChild(btn);
  document.body.appendChild(box);

  const msgBox = document.getElementById("mp-chat-messages");
  const titleEl = document.getElementById("mp-chat-title");
  const subTitle = document.getElementById("mp-chat-sub");
  const closeBtn = document.getElementById("mp-chat-close");
  const greetingEl = document.getElementById("mp-chat-greeting");
  const contactsBox = document.getElementById("mp-chat-contacts");
  const nameInput = document.getElementById("mp-name");
  const phoneInput = document.getElementById("mp-phone");
  const textInput = document.getElementById("mp-chat-input");
  const form = document.getElementById("mp-chat-form");
  const quickBtns = Array.from(box.querySelectorAll(".mp-quick-btn"));

  let renderedIds = new Set();
  let pollTimer = null;

  function applyChatTexts() {
    const nightMode = isAfterHoursKyiv();

    btn.title = t("chatBtnTitle");
    btn.setAttribute("aria-label", t("chatBtnTitle"));
    closeBtn.setAttribute("aria-label", t("chatCloseLabel"));

    titleEl.textContent = t("chatTitle");
    if (greetingEl) {
      greetingEl.textContent = t("chatGreeting");
    }

    const quickConfig = [
      [t("chatQ1Label"), t("chatQ1Text")],
      [t("chatQ2Label"), t("chatQ2Text")],
      [t("chatQ3Label"), t("chatQ3Text")],
      [t("chatQ4Label"), t("chatQ4Text")]
    ];

    quickBtns.forEach((qBtn, idx) => {
      if (quickConfig[idx]) {
        qBtn.textContent = quickConfig[idx][0];
        qBtn.dataset.q = quickConfig[idx][1];
      }
    });

    nameInput.placeholder = t("chatPhName");
    phoneInput.placeholder = t("chatPhPhone");
    textInput.placeholder = t("chatPhInput");

    if (nightMode) {
      contactsBox.classList.add("visible");
      subTitle.textContent = t("chatSubNight");
    } else {
      contactsBox.classList.remove("visible");
      phoneInput.style.borderColor = "#d1d5db";
      subTitle.textContent = t("chatSubDay");
    }

    return nightMode;
  }

  applyChatTexts();
  window.addEventListener("load", applyChatTexts);

  const langObserver = new MutationObserver(() => applyChatTexts());
  langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-lang], .lang-btn, .lang-switch, #lang-toggle")) {
      setTimeout(applyChatTexts, 0);
    }
  });

  function appendMessage(id, sender, body) {
    if (id && renderedIds.has(id)) return;
    if (id) renderedIds.add(id);

    const div = document.createElement("div");
    div.className = "mp-msg " + (sender === "user" ? "mp-msg-user" : "mp-msg-admin");
    div.textContent = body;
    msgBox.appendChild(div);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  async function loadHistory() {
    try {
      const res = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "get_history", session_id: sessionId }),
      });
      const data = await res.json();
      if (data.chat) {
        if (!nameInput.value && data.chat.customer_name) nameInput.value = data.chat.customer_name;
        if (!phoneInput.value && data.chat.customer_phone) phoneInput.value = data.chat.customer_phone;
      }
      if (Array.isArray(data.messages)) {
        data.messages.forEach((m) => appendMessage(m.id, m.sender, m.body));
      }
    } catch (_) {}
  }

  async function sendText(rawText) {
    const text = (rawText || "").trim();
    if (!text) return;

    const nightMode = applyChatTexts();
    const name = nameInput.value.trim() || t("chatDefaultUser");
    const phone = phoneInput.value.trim();

    // Номер телефона обязателен только с 20:00 до 09:00
    if (nightMode && !phone) {
      phoneInput.focus();
      phoneInput.style.borderColor = "#dc2626";
      return;
    }
    phoneInput.style.borderColor = "#d1d5db";

    if (nameInput.value.trim() || phone) {
      localStorage.setItem(USER_KEY, JSON.stringify({
        name: nameInput.value.trim(),
        phone
      }));
    }
    textInput.value = "";

    const tempId = "temp_" + Date.now() + "_" + Math.random();
    appendMessage(tempId, "user", text);

    try {
      const res = await fetch(FUNCTION_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_message",
          session_id: sessionId,
          customer_name: name,
          customer_phone: phone || t("chatNoPhone"),
          page_title: document.title,
          text,
        }),
      });
      const data = await res.json();
      if (data.message && data.message.id) {
        renderedIds.add(data.message.id);
      }
    } catch (_) {
      appendMessage(null, "admin", t("chatSendErr"));
    }
  }

  btn.addEventListener("click", () => {
    applyChatTexts();
    box.classList.toggle("open");
    if (box.classList.contains("open")) {
      loadHistory();
      if (!pollTimer) {
        pollTimer = setInterval(loadHistory, 3000);
      }
    }
  });

  closeBtn.addEventListener("click", () => {
    box.classList.remove("open");
  });

  quickBtns.forEach((qBtn) => {
    qBtn.addEventListener("click", () => sendText(qBtn.dataset.q));
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    sendText(textInput.value);
  });
})();
