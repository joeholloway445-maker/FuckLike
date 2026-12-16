/* FuckLike <-> SillyTavern Story Bridge */
(function () {
  var isHttps = window.location.protocol === "https:";
  var DEFAULT_API = isHttps ? window.location.origin : "http://127.0.0.1:30000";

  function $(sel) {
    return document.querySelector(sel);
  }

  function bridge() {
    return window.__flBridge || null;
  }

  function getApiBase() {
    var b = bridge();
    if (b && typeof b.apiBase === "function") {
      return b.apiBase().replace(/\/$/, "");
    }
    return DEFAULT_API;
  }

  function getCompanions() {
    var b = bridge();
    var st = b && b.getState ? b.getState() : null;
    return (st && Array.isArray(st.companions)) ? st.companions : [];
  }

  function getActiveCompanion() {
    var b = bridge();
    var st = b && b.getState ? b.getState() : null;
    if (!st || !Array.isArray(st.companions)) return null;
    var select = $("#st-companion-select");
    var targetId = (select && select.value) || st.activeId;
    var match = st.companions.filter(function (x) { return x.id === targetId; })[0];
    return match || st.companions[0] || null;
  }

  function showStatus(msg, isError) {
    var el = $("#st-sync-status");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden", "st-status-ok", "st-status-err");
    el.classList.add(isError ? "st-status-err" : "st-status-ok");
  }

  async function checkSillyTavernHealth() {
    var badge = $("#st-conn-badge");
    if (!badge) return;
    try {
      var res = await fetch(getApiBase() + "/api/sillytavern/health", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      var data = await res.json();
      if (data && data.online) {
        badge.textContent = "● SillyTavern 8000 Live";
        badge.className = "badge-conn-live";
      } else {
        badge.textContent = "○ SillyTavern 8000 Offline";
        badge.className = "badge-conn-offline";
      }
    } catch (err) {
      badge.textContent = "○ Bridge 30000 Offline";
      badge.className = "badge-conn-offline";
    }
  }

  function renderPreview(c) {
    var box = $("#st-preview-avatar");
    var meta = $("#st-preview-meta");
    if (!box || !meta) return;
    if (!c) {
      box.innerHTML = '<div class="st-avatar-empty">No Persona Selected</div>';
      meta.innerHTML = '<p class="muted">Create a companion or pick one from the 4,096 Matrix first.</p>';
      return;
    }
    var imgSrc = c.portrait || c.avatar || "";
    if (imgSrc) {
      box.innerHTML = '<img src="' + imgSrc.replace(/"/g, "&quot;") + '" alt="' + (c.name || "Persona").replace(/"/g, "&quot;") + '" />';
    } else {
      box.innerHTML = '<div class="st-avatar-empty">' + ((c.name || "?")[0]).toUpperCase() + "</div>";
    }
    var pills = [];
    if (c.age) pills.push("Age " + c.age);
    if (c.personality) pills.push(c.personality);
    if (c.faction) pills.push(c.faction);
    if (c.presetId && String(c.presetId).indexOf("persona_") === 0) pills.push("4,096 Matrix");
    meta.innerHTML =
      "<strong>" + (c.name || "Companion") + "</strong>" +
      '<div class="st-pill-row">' +
      pills.map(function (p) { return '<span class="st-pill">' + String(p).replace(/</g, "&lt;") + "</span>"; }).join("") +
      "</div>";
  }

  function populateStoriesForm(c) {
    renderPreview(c);
    var nameEl = $("#st-name");
    var persEl = $("#st-personality");
    var wardEl = $("#st-wardrobe");
    var setEl = $("#st-setting");
    var backEl = $("#st-backstory");
    var greetEl = $("#st-greeting");
    var promptEl = $("#st-story-prompt");
    if (!nameEl) return;

    if (!c) {
      nameEl.value = "";
      persEl.value = "";
      wardEl.value = "";
      setEl.value = "";
      backEl.value = "";
      greetEl.value = "";
      promptEl.value = "";
      return;
    }

    var firstBot = "";
    if (Array.isArray(c.messages)) {
      var botMsg = c.messages.filter(function (m) { return m.role === "bot" && m.text; })[0];
      if (botMsg) firstBot = botMsg.text;
    }

    nameEl.value = c.name || "";
    persEl.value = c.personality || c.archetype || "";
    wardEl.value = c.wardrobe || "";
    setEl.value = c.scenario || c.setting || "";
    backEl.value = c.backstory || "";
    greetEl.value = c.greeting || firstBot || "";
    promptEl.value = c.storyPrompt || "";
  }

  function refreshCompanionSelect(preferredId) {
    var select = $("#st-companion-select");
    if (!select) return;
    var list = getCompanions();
    var b = bridge();
    var activeId = preferredId || (b && b.getState ? b.getState().activeId : null);

    if (!list.length) {
      select.innerHTML = '<option value="">-- No companions yet --</option>';
      populateStoriesForm(null);
      return;
    }

    select.innerHTML = list.map(function (c) {
      var selected = c.id === activeId ? " selected" : "";
      var label = (c.name || "Companion") + (c.personality ? " (" + c.personality + ")" : "");
      return '<option value="' + String(c.id).replace(/"/g, "&quot;") + '"' + selected + ">" +
        label.replace(/</g, "&lt;") + "</option>";
    }).join("");

    var chosen = list.filter(function (c) { return c.id === select.value; })[0] || list[0];
    populateStoriesForm(chosen);
  }

  function applyFormEditsToCompanion(c) {
    if (!c) return null;
    var nameVal = ($("#st-name") && $("#st-name").value.trim()) || c.name;
    var persVal = ($("#st-personality") && $("#st-personality").value.trim()) || c.personality;
    var wardVal = $("#st-wardrobe") ? $("#st-wardrobe").value.trim() : (c.wardrobe || "");
    var setVal = $("#st-setting") ? $("#st-setting").value.trim() : (c.setting || "");
    var backVal = $("#st-backstory") ? $("#st-backstory").value.trim() : (c.backstory || "");
    var greetVal = $("#st-greeting") ? $("#st-greeting").value.trim() : "";
    var promptVal = $("#st-story-prompt") ? $("#st-story-prompt").value.trim() : "";

    c.name = nameVal;
    c.personality = persVal;
    c.wardrobe = wardVal;
    c.setting = setVal;
    c.scenario = setVal;
    c.backstory = backVal;
    c.greeting = greetVal;
    c.storyPrompt = promptVal;

    var b = bridge();
    if (b && typeof b.saveState === "function") {
      b.saveState();
    }
    return c;
  }

  function buildSyncPayload(c) {
    var firstBot = "";
    if (Array.isArray(c.messages)) {
      var botMsg = c.messages.filter(function (m) { return m.role === "bot" && m.text; })[0];
      if (botMsg) firstBot = botMsg.text;
    }
    return {
      id: c.id,
      slug: c.presetId || c.slug || null,
      name: c.name || "Companion",
      age: c.age || 23,
      personality: c.personality || "Sensual Muse",
      archetype: c.archetype || c.personality || null,
      traits: c.traits || null,
      backstory: c.backstory || "",
      wardrobe: c.wardrobe || "",
      setting: c.setting || "",
      scenario: c.scenario || c.setting || "",
      story_prompt: c.storyPrompt || "",
      greeting: c.greeting || firstBot || "",
      avatar: c.avatar || null,
      portrait: c.portrait || null,
      faction: c.faction || "",
      style: c.style || "realistic"
    };
  }

  async function syncAndLaunch(c) {
    if (!c) {
      alert("Select or create a companion first.");
      return;
    }
    // Open tab synchronously inside click event so browser popup blockers allow navigation
    var popup = window.open("", "_blank");
    if (popup && popup.document) {
      popup.document.title = "Launching SillyTavern Story...";
      popup.document.body.innerHTML =
        '<div style="background:#0a0d14;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;">' +
        "<div><h2>Syncing " + String(c.name || "Persona").replace(/</g, "&lt;") + " to SillyTavern...</h2></div></div>";
    }

    showStatus("Syncing " + c.name + " to SillyTavern...", false);
    try {
      var res = await fetch(getApiBase() + "/api/sillytavern/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildSyncPayload(c))
      });
      if (!res.ok) throw new Error("Sync failed (HTTP " + res.status + ")");
      var data = await res.json();
      if (!data || !data.sillytavern_url) throw new Error("Missing SillyTavern URL in response");

      showStatus("Synced as " + data.filename + " — opened in SillyTavern!", false);
      if (popup) {
        popup.location.href = data.sillytavern_url;
      } else {
        window.open(data.sillytavern_url, "_blank");
      }
    } catch (err) {
      if (popup) popup.close();
      showStatus("Could not sync to SillyTavern: " + err.message + " (ensure port 30000 & 8000 are running)", true);
    }
  }

  function init() {
    window.__flInitStoriesView = function () {
      refreshCompanionSelect();
      checkSillyTavernHealth();
    };

    var select = $("#st-companion-select");
    if (select) {
      select.addEventListener("change", function () {
        var c = getActiveCompanion();
        if (c && bridge()) {
          bridge().getState().activeId = c.id;
          bridge().saveState();
        }
        populateStoriesForm(c);
      });
    }

    var btnCheck = $("#btn-st-check");
    if (btnCheck) {
      btnCheck.addEventListener("click", checkSillyTavernHealth);
    }

    var btnSave = $("#btn-st-save");
    if (btnSave) {
      btnSave.addEventListener("click", function () {
        var c = getActiveCompanion();
        if (!c) {
          showStatus("No companion selected to save.", true);
          return;
        }
        applyFormEditsToCompanion(c);
        refreshCompanionSelect(c.id);
        if (bridge() && bridge().renderChatList) bridge().renderChatList();
        showStatus("Saved customizations for " + c.name + " in FuckLike.", false);
      });
    }

    var form = $("#st-story-form");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var c = getActiveCompanion();
        if (!c) {
          showStatus("Select or create a companion first.", true);
          return;
        }
        applyFormEditsToCompanion(c);
        refreshCompanionSelect(c.id);
        syncAndLaunch(c);
      });
    }

    var btnChatStory = $("#btn-sillytavern-story");
    if (btnChatStory) {
      btnChatStory.addEventListener("click", function () {
        var b = bridge();
        var st = b && b.getState ? b.getState() : null;
        if (!st) return;
        var c = st.companions.filter(function (x) { return x.id === st.activeId; })[0];
        if (!c) return;
        syncAndLaunch(c);
      });
    }

    var btnCreateStory = $("#btn-create-sillytavern");
    if (btnCreateStory) {
      btnCreateStory.addEventListener("click", function () {
        var b = bridge();
        if (!b) return;
        var nameEl = $("#c-name");
        var name = nameEl ? nameEl.value.trim() : "";
        if (!name) {
          if (nameEl) nameEl.focus();
          alert("Enter a name for your companion first.");
          return;
        }
        var companion = {
          id: b.uid(),
          name: name,
          style: $("#c-style") ? $("#c-style").value : "realistic",
          personality: $("#c-personality") ? $("#c-personality").value : "flirty",
          age: $("#c-age") ? Number($("#c-age").value) : 23,
          voice: $("#c-voice") ? $("#c-voice").value : "warm",
          backstory: $("#c-backstory") ? $("#c-backstory").value.trim() : "",
          adult: $("#c-adult") ? $("#c-adult").checked : true,
          favorite: false,
          messages: [{ role: "bot", text: "Hi, I'm " + name + ". I just came to life for you… where should our story begin?" }]
        };
        var st = b.getState();
        st.companions.unshift(companion);
        st.activeId = companion.id;
        b.saveState();
        b.useArchetypeAssets(companion);
        b.renderChatList();
        b.openChat(companion.id);
        syncAndLaunch(companion);
      });
    }

    window.addEventListener("fl:companion-active", function (ev) {
      if (ev && ev.detail) {
        refreshCompanionSelect(ev.detail.id);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
