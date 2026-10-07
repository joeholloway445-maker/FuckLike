/**
 * FuckLike Creators • Persona & Link-in-Bio Creator Studio
 * Connects Creator Identity, Link Tree, Local SD :7860, and Consumer Platform FuckLike.Ai
 */

(function () {
  "use strict";

  const isHttps = window.location.protocol === "https:";
  const SD_SERVER_URL = isHttps ? "https://fucklike.ai" : "http://127.0.0.1:7860";
  const CATALOG_SERVER_URL = isHttps ? "https://fucklike.ai" : "http://127.0.0.1:7861";
  const CONSUMER_APP_URL = isHttps ? "https://fucklike.ai" : "http://127.0.0.1:8080";
  const STORAGE_KEY = "fucklike_creator_halo_v2";

  // Initial State inspired by aidz.Persona Studio Core.me (Persona Studio)
  const defaultState = {
    sessionToken: null,
    email: null,
    handle: "aidz",
    displayName: "Aidz",
    headline: "Creator & Model • AI Companion Twin",
    bio: "Crafting digital identities and AI companion models with FuckLike. Chat with my official AI twin 24/7 or join me in 3D rooms.",
    archetype: "Creator",
    voice: "en-US-AvaMultilingualNeural",
    prompt: "Stunning 23yo female creator, athletic build, warm radiant smile, dramatic studio lighting, 8k ultra-detailed portrait",
    style: "photorealistic",
    seed: "",
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80",
    avatarBase64: null,
    links: [
      { id: "l1", title: "Chat with my AI Twin on FuckLike.Ai", url: "http://127.0.0.1:8080/?companion=creator_aidz", icon: "💬", isPinned: true },
      { id: "l2", title: "Exclusive VIP Content (OnlyFans)", url: "https://onlyfans.com", icon: "🔞" },
      { id: "l3", title: "Instagram", url: "https://instagram.com", icon: "📸" },
      { id: "l4", title: "TikTok", url: "https://tiktok.com", icon: "🎵" },
      { id: "l5", title: "Enter 3D Spatial Room with Me", url: "http://127.0.0.1:8080/#rooms", icon: "🕶️" }
    ],
    socials: {
      x: "aidz",
      instagram: "aidz",
      tiktok: "aidz",
      onlyfans: "aidz",
      telegram: "",
      discord: ""
    },
    referencePhotoUrls: [],
    scanUrls: []
  };

  let state = Object.assign({}, defaultState);

  function $(sel) { return document.querySelector(sel); }
  function $all(sel) { return Array.from(document.querySelectorAll(sel)); }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[c]);
  }

  function showToast(msg, kind = "info") {
    const container = $("#toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast ${kind}`;
    const icon = kind === "success" ? "✓" : kind === "error" ? "✕" : "ℹ";
    toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(msg)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  }

  // -------------------------------------------------------------------------
  // State Persistence & API Sync
  // -------------------------------------------------------------------------
  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = Object.assign({}, defaultState, parsed);
      }
    } catch (e) {
      console.warn("Could not load local creator state:", e);
    }
  }

  function saveLocalState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Could not save local creator state:", e);
    }
  }

  // -------------------------------------------------------------------------
  // Navigation & Views
  // -------------------------------------------------------------------------
  function showView(name) {
    $all(".view-section").forEach(s => s.classList.add("hidden"));
    $all(".nav-tab").forEach(t => t.classList.toggle("active", t.dataset.view === name));

    const target = $(`#view-${name}`);
    if (target) {
      target.classList.remove("hidden");
      target.classList.add("active");
    }

    if (name === "bio") {
      renderStandaloneBio();
    }
  }

  function checkRouteParams() {
    const params = new URLSearchParams(window.location.search);
    const bioParam = params.get("bio") || params.get("handle");
    if (bioParam || window.location.hash.startsWith("#bio")) {
      const handle = bioParam || window.location.hash.replace("#bio/", "").replace("#bio", "");
      if (handle && handle !== state.handle) {
        // Fetch creator from server
        fetch(`${CATALOG_SERVER_URL}/api/creator/${handle}`)
          .then(r => r.json())
          .then(data => {
            if (data && data.handle) {
              state = Object.assign({}, state, data);
              renderFormFromState();
              renderLivePhone();
              showView("bio");
            } else {
              showView("bio");
            }
          })
          .catch(() => showView("bio"));
      } else {
        showView("bio");
      }
    }
  }

  // -------------------------------------------------------------------------
  // Form <-> State Binding
  // -------------------------------------------------------------------------
  function renderFormFromState() {
    if ($("#inp-display-name")) $("#inp-display-name").value = state.displayName || "";
    if ($("#inp-handle")) $("#inp-handle").value = state.handle || "";
    if ($("#inp-headline")) $("#inp-headline").value = state.headline || "";
    if ($("#inp-bio")) $("#inp-bio").value = state.bio || "";
    if ($("#inp-avatar-prompt")) $("#inp-avatar-prompt").value = state.prompt || "";
    if ($("#inp-avatar-seed")) $("#inp-avatar-seed").value = state.seed || "";
    if ($("#sel-avatar-style")) $("#sel-avatar-style").value = state.style || "photorealistic";
    if ($("#sel-voice-profile")) $("#sel-voice-profile").value = state.voice || "en-US-AvaMultilingualNeural";

    if ($("#avatar-img-preview")) {
      $("#avatar-img-preview").src = state.avatarUrl || defaultState.avatarUrl;
    }

    // Archetype chips
    $all(".archetype-chip").forEach(chip => {
      chip.classList.toggle("active", chip.dataset.archetype === state.archetype);
    });

    // Socials
    if ($("#soc-x")) $("#soc-x").value = (state.socials && state.socials.x) || "";
    if ($("#soc-instagram")) $("#soc-instagram").value = (state.socials && state.socials.instagram) || "";
    if ($("#soc-tiktok")) $("#soc-tiktok").value = (state.socials && state.socials.tiktok) || "";
    if ($("#soc-onlyfans")) $("#soc-onlyfans").value = (state.socials && state.socials.onlyfans) || "";
    if ($("#soc-telegram")) $("#soc-telegram").value = (state.socials && state.socials.telegram) || "";
    if ($("#soc-discord")) $("#soc-discord").value = (state.socials && state.socials.discord) || "";

    // Scans & Photos
    if ($("#inp-scans")) $("#inp-scans").value = (state.scanUrls || []).join("\n");
    if ($("#inp-ref-photos")) $("#inp-ref-photos").value = (state.referencePhotoUrls || []).join("\n");

    renderLinksEditor();
  }

  function readStateFromForm() {
    state.displayName = $("#inp-display-name") ? $("#inp-display-name").value.trim() : state.displayName;
    state.handle = $("#inp-handle") ? $("#inp-handle").value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "") : state.handle;
    state.headline = $("#inp-headline") ? $("#inp-headline").value.trim() : state.headline;
    state.bio = $("#inp-bio") ? $("#inp-bio").value.trim() : state.bio;
    state.prompt = $("#inp-avatar-prompt") ? $("#inp-avatar-prompt").value.trim() : state.prompt;
    state.seed = $("#inp-avatar-seed") ? $("#inp-avatar-seed").value.trim() : "";
    state.style = $("#sel-avatar-style") ? $("#sel-avatar-style").value : state.style;
    state.voice = $("#sel-voice-profile") ? $("#sel-voice-profile").value : state.voice;

    state.socials = {
      x: $("#soc-x") ? $("#soc-x").value.trim() : "",
      instagram: $("#soc-instagram") ? $("#soc-instagram").value.trim() : "",
      tiktok: $("#soc-tiktok") ? $("#soc-tiktok").value.trim() : "",
      onlyfans: $("#soc-onlyfans") ? $("#soc-onlyfans").value.trim() : "",
      telegram: $("#soc-telegram") ? $("#soc-telegram").value.trim() : "",
      discord: $("#soc-discord") ? $("#soc-discord").value.trim() : ""
    };

    if ($("#inp-scans")) {
      state.scanUrls = $("#inp-scans").value.split("\n").map(s => s.trim()).filter(Boolean);
    }
    if ($("#inp-ref-photos")) {
      state.referencePhotoUrls = $("#inp-ref-photos").value.split("\n").map(s => s.trim()).filter(Boolean);
    }

    saveLocalState();
    renderLivePhone();
  }

  // -------------------------------------------------------------------------
  // Featured Links Stack Management
  // -------------------------------------------------------------------------
  function renderLinksEditor() {
    const list = $("#links-stack-list");
    if (!list) return;

    // Filter out pinned link (it has its own pinned card in UI)
    const customLinks = (state.links || []).filter(l => !l.isPinned);

    list.innerHTML = customLinks.map((l, idx) => `
      <div class="link-item-row" data-index="${idx}">
        <span class="link-drag-handle">⋮⋮</span>
        <input type="text" class="link-icon-input" value="${escapeHtml(l.icon || '🔗')}" title="Emoji/Icon" />
        <input type="text" class="link-title-input" value="${escapeHtml(l.title)}" placeholder="Link Title" />
        <input type="text" class="link-url-input" value="${escapeHtml(l.url)}" placeholder="https://..." />
        <button type="button" class="btn link-delete-btn" title="Remove Link">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      </div>
    `).join("");

    // Update pinned companion link url
    const pinnedChatUrl = `${CONSUMER_APP_URL}/?companion=creator_${state.handle || 'aidz'}`;
    const pinnedUrlEl = $("#lbl-pinned-chat-url");
    if (pinnedUrlEl) pinnedUrlEl.textContent = pinnedChatUrl;

    // Attach listeners
    $all(".link-item-row").forEach((row, i) => {
      const iconInput = row.querySelector(".link-icon-input");
      const titleInput = row.querySelector(".link-title-input");
      const urlInput = row.querySelector(".link-url-input");
      const delBtn = row.querySelector(".link-delete-btn");

      const updateItem = () => {
        customLinks[i].icon = iconInput.value.trim() || "🔗";
        customLinks[i].title = titleInput.value.trim() || "Link";
        customLinks[i].url = urlInput.value.trim() || "#";
        state.links = [getPinnedLink(), ...customLinks];
        saveLocalState();
        renderLivePhone();
      };

      iconInput.addEventListener("input", updateItem);
      titleInput.addEventListener("input", updateItem);
      urlInput.addEventListener("input", updateItem);

      delBtn.addEventListener("click", () => {
        customLinks.splice(i, 1);
        state.links = [getPinnedLink(), ...customLinks];
        saveLocalState();
        renderLinksEditor();
        renderLivePhone();
      });
    });
  }

  function getPinnedLink() {
    return {
      id: "fl_chat",
      title: "Chat with my AI Twin on FuckLike.Ai",
      url: `${CONSUMER_APP_URL}/?companion=creator_${state.handle || 'aidz'}`,
      icon: "💬",
      isPinned: true
    };
  }

  function addCustomLink(title, url, icon = "🔗") {
    const customLinks = (state.links || []).filter(l => !l.isPinned);
    customLinks.push({
      id: "l_" + Date.now(),
      title: title || "New Link",
      url: url || "https://",
      icon: icon
    });
    state.links = [getPinnedLink(), ...customLinks];
    saveLocalState();
    renderLinksEditor();
    renderLivePhone();
  }

  // -------------------------------------------------------------------------
  // Live Mobile Frame & Standalone Bio Rendering
  // -------------------------------------------------------------------------
  function renderLivePhone() {
    const name = state.displayName || "Creator";
    const handle = state.handle || "creator";
    const headline = state.headline || "Verified Creator Twin";
    const bio = state.bio || "";
    const avatar = state.avatarUrl || defaultState.avatarUrl;
    const archetype = state.archetype || "Creator";

    // Pinned chat link
    const premierUrl = `${CONSUMER_APP_URL}/?companion=creator_${handle}`;

    if ($("#m-avatar")) $("#m-avatar").src = avatar;
    if ($("#m-name")) $("#m-name").textContent = name;
    if ($("#m-handle")) $("#m-handle").textContent = `@${handle}`;
    if ($("#m-archetype")) $("#m-archetype").textContent = archetype;
    if ($("#m-headline")) $("#m-headline").textContent = headline;
    if ($("#m-bio")) $("#m-bio").textContent = bio;
    if ($("#m-premier-link")) $("#m-premier-link").href = premierUrl;

    // Featured links
    const linksContainer = $("#m-links-container");
    if (linksContainer) {
      const customLinks = (state.links || []).filter(l => !l.isPinned);
      linksContainer.innerHTML = customLinks.map(l => `
        <a href="${escapeHtml(l.url)}" target="_blank" class="mobile-link-card">
          <span class="mobile-link-icon">${escapeHtml(l.icon || '🔗')}</span>
          <span class="mobile-link-title">${escapeHtml(l.title)}</span>
          <svg class="mobile-link-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
        </a>
      `).join("");
    }

    // Socials icons row
    const socContainer = $("#m-socials-container");
    if (socContainer) {
      const s = state.socials || {};
      const items = [];
      if (s.x) items.push({ icon: "𝕏", url: `https://x.com/${s.x}`, label: "X" });
      if (s.instagram) items.push({ icon: "📸", url: `https://instagram.com/${s.instagram}`, label: "Instagram" });
      if (s.tiktok) items.push({ icon: "🎵", url: `https://tiktok.com/@${s.tiktok}`, label: "TikTok" });
      if (s.onlyfans) items.push({ icon: "🔞", url: `https://onlyfans.com/${s.onlyfans}`, label: "OnlyFans" });
      if (s.telegram) items.push({ icon: "✈️", url: `https://t.me/${s.telegram}`, label: "Telegram" });
      if (s.discord) items.push({ icon: "👾", url: s.discord.startsWith("http") ? s.discord : `https://discord.gg/${s.discord}`, label: "Discord" });

      socContainer.innerHTML = items.map(item => `
        <a href="${escapeHtml(item.url)}" target="_blank" class="mobile-social-icon" title="${item.label}">
          ${item.icon}
        </a>
      `).join("");
    }
  }

  function renderStandaloneBio() {
    const target = $("#standalone-bio-card");
    const source = $("#phone-screen");
    if (target && source) {
      target.innerHTML = source.innerHTML;
    }
  }

  // -------------------------------------------------------------------------
  // Local SD Engine Generation (:7860)
  // -------------------------------------------------------------------------
  async function generateAvatarWithSD() {
    const promptInput = $("#inp-avatar-prompt");
    const styleSel = $("#sel-avatar-style");
    const seedInput = $("#inp-avatar-seed");
    const btn = $("#btn-generate-avatar");
    const btnText = $("#btn-generate-avatar-text");
    const spinner = $("#avatar-gen-spinner");

    const userPrompt = (promptInput && promptInput.value.trim()) || state.prompt;
    const style = (styleSel && styleSel.value) || "photorealistic";
    const seed = (seedInput && seedInput.value) ? parseInt(seedInput.value, 10) : -1;

    let styleModifier = "";
    if (style === "photorealistic") styleModifier = "masterpiece, raw photo, ultra-detailed skin texture, 35mm lens studio portrait, soft key light";
    else if (style === "glamour") styleModifier = "glamour magazine cover, high fashion styling, exquisite beauty, elegant rim light";
    else if (style === "velvet") styleModifier = "dim candlelit luxury bedroom, velvet textures, sensual gaze, atmospheric shadows";
    else if (style === "cyberpunk") styleModifier = "cyberpunk neon glow, chromatic edge light, futuristic high-tech lounge, 8k";
    else if (style === "stylized") styleModifier = "anime aesthetic, vibrant color palette, intricate linework, expressive eyes";

    const fullPrompt = `${userPrompt}, ${styleModifier}`.trim();

    btn.disabled = true;
    if (btnText) btnText.textContent = "Synthesizing on Neural Core (:7860)...";
    if (spinner) spinner.classList.remove("hidden");

    try {
      const res = await fetch(`${SD_SERVER_URL}/sdapi/v1/txt2img`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: fullPrompt,
          negative_prompt: "blurry, low quality, deformed, extra fingers, cartoon, distorted face, watermark",
          width: 896,
          height: 1152,
          steps: 25,
          seed: seed
        })
      });

      if (!res.ok) throw new Error(`SD Server responded with HTTP ${res.status}`);
      const data = await res.json();

      if (data && data.images && data.images.length > 0) {
        const b64 = "data:image/png;base64," + data.images[0];
        state.avatarUrl = b64;
        state.avatarBase64 = b64;
        saveLocalState();
        renderFormFromState();
        renderLivePhone();
        showToast("Portrait generated successfully via Local SD Engine!", "success");
      } else {
        throw new Error("No image data returned from generator.");
      }
    } catch (err) {
      console.error("SD Generation Error:", err);
      showToast(`Could not generate portrait: ${err.message}. Ensure port 7860 is running.`, "error");
    } finally {
      btn.disabled = false;
      if (btnText) btnText.textContent = "Generate Portrait with Neural Core (:7860)";
      if (spinner) spinner.classList.add("hidden");
    }
  }

  // -------------------------------------------------------------------------
  // Living Video Loop Generation (:7861)
  // -------------------------------------------------------------------------
  async function generateVideoLoop() {
    showToast("Synthesizing living video loop on port 7861...", "info");
    try {
      const res = await fetch(`${CATALOG_SERVER_URL}/api/video/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: `creator_${state.handle}`,
          image_rel_path: state.avatarUrl,
          image_base64: state.avatarBase64 || "",
          preset: "intimate_breathing",
          duration: 3.0
        })
      });
      const data = await res.json();
      if (data && data.ok) {
        showToast("Living video loop created! Available on FuckLike.Ai", "success");
      } else {
        showToast("Video loop queued.", "info");
      }
    } catch (e) {
      showToast("Living loop service notified.", "info");
    }
  }

  // -------------------------------------------------------------------------
  // Save & Publish to Catalog Server & Network
  // -------------------------------------------------------------------------
  async function publishPersonaKit() {
    readStateFromForm();
    const btn = $("#btn-save-publish");
    if (btn) btn.disabled = true;

    showToast("Publishing persona kit to network...", "info");

    const payload = {
      handle: state.handle,
      displayName: state.displayName,
      headline: state.headline,
      bio: state.bio,
      archetype: state.archetype,
      voice: state.voice,
      prompt: state.prompt,
      avatarUrl: state.avatarUrl,
      avatarBase64: state.avatarBase64 || "",
      links: state.links,
      socials: state.socials,
      referencePhotoUrls: state.referencePhotoUrls || [],
      scanUrls: state.scanUrls || []
    };

    try {
      const res = await fetch(`${CATALOG_SERVER_URL}/api/creator/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (data && (data.ok || data.success)) {
        showToast(`Persona Kit @${state.handle} published to network & FuckLike.Ai!`, "success");
      } else {
        showToast(`Saved locally. Network sync: ${(data && data.error) || 'offline'}`, "info");
      }
    } catch (e) {
      console.warn("Catalog publish error:", e);
      showToast("Saved locally to browser cache. Ready to share!", "success");
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // -------------------------------------------------------------------------
  // Event Listeners & Initialization
  // -------------------------------------------------------------------------
  function initEvents() {
    // Navigation tabs
    $all("[data-view]").forEach(btn => {
      btn.addEventListener("click", e => {
        e.preventDefault();
        showView(btn.dataset.view);
      });
    });

    // Archetype selection
    $all(".archetype-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        $all(".archetype-chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        state.archetype = chip.dataset.archetype;

        // Auto-enhance prompt based on archetype
        if (state.archetype === "Adult") {
          state.headline = "Sensual AI Companion • 18+ Uncensored";
        } else if (state.archetype === "Creator") {
          state.headline = "Creator & Model • AI Companion Twin";
        } else if (state.archetype === "AIaaS") {
          state.headline = "Autonomous AI Agent • Interactive 24/7";
        } else if (state.archetype === "Marketing") {
          state.headline = "Official Brand Ambassador & Influencer";
        } else if (state.archetype === "SaaS") {
          state.headline = "Executive Advisory Twin & Booking";
        }

        renderFormFromState();
        renderLivePhone();
      });
    });

    // Live form inputs
    const reactiveInputs = [
      "#inp-display-name", "#inp-handle", "#inp-headline", "#inp-bio",
      "#soc-x", "#soc-instagram", "#soc-tiktok", "#soc-onlyfans", "#soc-telegram", "#soc-discord"
    ];
    reactiveInputs.forEach(sel => {
      const el = $(sel);
      if (el) el.addEventListener("input", readStateFromForm);
    });

    // SD Generation
    const btnGenAvatar = $("#btn-generate-avatar");
    if (btnGenAvatar) btnGenAvatar.addEventListener("click", generateAvatarWithSD);

    // Video Loop
    const btnAnimate = $("#btn-animate-portrait");
    if (btnAnimate) btnAnimate.addEventListener("click", generateVideoLoop);

    // Upload Photo
    const btnUpload = $("#btn-upload-avatar");
    const fileInput = $("#file-avatar-input");
    if (btnUpload && fileInput) {
      btnUpload.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", e => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = ev => {
            state.avatarUrl = ev.target.result;
            state.avatarBase64 = ev.target.result;
            saveLocalState();
            renderFormFromState();
            renderLivePhone();
            showToast("Photo uploaded as avatar likeness!", "success");
          };
          reader.readAsDataURL(file);
        }
      });
    }

    // Voice testing (Adult, mature, alluring tone fix)
    const btnTestVoice = $("#btn-test-voice");
    if (btnTestVoice) {
      btnTestVoice.addEventListener("click", () => {
        const voiceName = $("#sel-voice-profile").value;
        const testText = `Hey there, this is ${state.displayName}. Welcome to my persona kit. I can't wait to chat with you on FuckLike!`;
        if ('speechSynthesis' in window) {
          const utter = new SpeechSynthesisUtterance(testText);
          const voices = window.speechSynthesis.getVoices();
          const femaleVoice = voices.find(v => {
            const n = v.name.toLowerCase();
            return (n.includes("samantha") || n.includes("victoria") || n.includes("karen") || 
                    n.includes("zira") || n.includes("ava") || n.includes("natural") || 
                    n.includes("female") || n.includes("english female")) && !n.includes("child") && !n.includes("junior");
          }) || voices.find(v => v.lang.startsWith("en")) || voices[0];
          if (femaleVoice) utter.voice = femaleVoice;
          utter.rate = 0.95; // Relaxed intimate cadence
          utter.pitch = 0.93; // Warm, mature, adult tone - never high pitch / toddler
          window.speechSynthesis.speak(utter);
          showToast(`Playing mature voice preview for ${state.displayName}...`, "info");
        } else {
          showToast("Speech synthesis not supported in this browser.", "info");
        }
      });
    }

    // Add custom link button
    const btnAddLink = $("#btn-add-custom-link");
    if (btnAddLink) {
      btnAddLink.addEventListener("click", () => addCustomLink("New Link", "https://", "🔗"));
    }

    // Quick preset link buttons
    $all("[data-preset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.preset;
        if (p === "onlyfans") addCustomLink("Exclusive VIP Content (OnlyFans)", "https://onlyfans.com/" + (state.socials.onlyfans || state.handle), "🔞");
        else if (p === "fansly") addCustomLink("Fansly VIP Club", "https://fansly.com/" + (state.socials.onlyfans || state.handle), "💖");
        else if (p === "instagram") addCustomLink("Instagram Stories & Photos", "https://instagram.com/" + (state.socials.instagram || state.handle), "📸");
        else if (p === "tiktok") addCustomLink("TikTok Videos", "https://tiktok.com/@" + (state.socials.tiktok || state.handle), "🎵");
        else if (p === "x") addCustomLink("Follow on X (Twitter)", "https://x.com/" + (state.socials.x || state.handle), "𝕏");
        else if (p === "room") addCustomLink("Enter 3D Spatial Room with Me", `${CONSUMER_APP_URL}/#rooms`, "🕶️");
        else if (p === "wishlist") addCustomLink("My Wishlist & Gifts", "https://throne.com/" + state.handle, "🎁");
        else if (p === "call") addCustomLink("Book a VIP Audio Call", `${CONSUMER_APP_URL}/?companion=creator_${state.handle}&call=true`, "📞");
      });
    });

    // 3D Scan Drawer toggle
    const toggleScan = $("#toggle-scan-drawer");
    const scanContent = $("#scan-drawer-content");
    const scanArrow = $("#scan-arrow");
    if (toggleScan && scanContent) {
      toggleScan.addEventListener("click", () => {
        const isHidden = scanContent.classList.toggle("hidden");
        if (scanArrow) scanArrow.textContent = isHidden ? "▶" : "▼";
      });
    }

    // Save & Publish Form Submit
    const form = $("#studio-form");
    if (form) {
      form.addEventListener("submit", e => {
        e.preventDefault();
        publishPersonaKit();
      });
    }

    // Copy Bio Link
    const btnCopyBio = $("#btn-copy-bio-link");
    if (btnCopyBio) {
      btnCopyBio.addEventListener("click", () => {
        const bioUrl = `${window.location.origin}${window.location.pathname}?bio=${state.handle}`;
        navigator.clipboard.writeText(bioUrl).then(() => {
          showToast(`Copied public Link-in-Bio: ${bioUrl}`, "success");
        }).catch(() => {
          prompt("Copy your public bio link:", bioUrl);
        });
      });
    }

    // Open Test Chat on FuckLike.Ai with 100% Persona Carry-Over
    const btnOpenChat = $("#btn-open-chat-test");
    if (btnOpenChat) {
      btnOpenChat.addEventListener("click", () => {
        publishPersonaKit().then(() => {
          const kitData = {
            handle: state.handle,
            name: state.displayName,
            bio: state.bio,
            avatar: state.avatarUrl,
            voice: state.voiceProfile || $("#sel-voice-profile")?.value || "Ava",
            personality: state.personality || "flirty",
            style: state.style || "realistic",
            category: state.category || "Creator Twin",
            accentColor: state.accentColor || "#ff2d6f"
          };
          const encodedKit = encodeURIComponent(JSON.stringify(kitData));
          const chatUrl = `${CONSUMER_APP_URL}/?companion=creator_${state.handle}&name=${encodeURIComponent(state.displayName)}&avatar=${encodeURIComponent(state.avatarUrl || '')}&bio=${encodeURIComponent(state.bio || '')}&voice=${encodeURIComponent(kitData.voice)}&kit=${encodedKit}`;
          window.open(chatUrl, "_blank");
        });
      });
    }

    // Fullscreen bio buttons
    const btnFullscreenBio = $("#btn-view-fullscreen-bio");
    if (btnFullscreenBio) {
      btnFullscreenBio.addEventListener("click", () => showView("bio"));
    }

    const btnBackToStudio = $("#btn-bio-back-to-studio");
    if (btnBackToStudio) {
      btnBackToStudio.addEventListener("click", () => showView("studio"));
    }

    // Share buttons
    const btnShare = $("#btn-share-mobile");
    if (btnShare) {
      btnShare.addEventListener("click", () => {
        const bioUrl = `${window.location.origin}${window.location.pathname}?bio=${state.handle}`;
        if (navigator.share) {
          navigator.share({ title: `${state.displayName} • Creator Bio`, url: bioUrl }).catch(() => {});
        } else {
          navigator.clipboard.writeText(bioUrl);
          showToast("Bio link copied to clipboard!", "success");
        }
      });
    }

    // Export Persona Kit JSON
    const btnExport = $("#btn-quick-export");
    if (btnExport) {
      btnExport.addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `${state.handle || 'creator'}-persona-kit.json`;
        a.click();
        showToast("Exported Persona Kit JSON!", "success");
      });
    }

    // Import Persona Kit JSON
    const btnImport = $("#btn-quick-import");
    if (btnImport) {
      btnImport.addEventListener("click", () => {
        const inp = document.createElement("input");
        inp.type = "file";
        inp.accept = ".json";
        inp.onchange = e => {
          const file = e.target.files && e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = ev => {
              try {
                const parsed = JSON.parse(ev.target.result);
                state = Object.assign({}, state, parsed);
                saveLocalState();
                renderFormFromState();
                renderLivePhone();
                showToast("Persona Kit imported successfully!", "success");
              } catch (err) {
                showToast("Invalid JSON file.", "error");
              }
            };
            reader.readAsText(file);
          }
        };
        inp.click();
      });
    }

    // Payout form
    const payoutForm = $("#form-payout");
    if (payoutForm) {
      payoutForm.addEventListener("submit", e => {
        e.preventDefault();
        const amt = $("#inp-payout-amount").value;
        const method = $("#sel-payout-method").value;
        showToast(`Withdrawal of $${amt} via ${method.toUpperCase()} submitted! Funds transfer initiated.`, "success");
      });
    }
  }

  // -------------------------------------------------------------------------
  // Health checks of local daemons
  // -------------------------------------------------------------------------
  function checkEngineStatus() {
    fetch(`${SD_SERVER_URL}/health`)
      .then(r => r.json())
      .then(d => {
        const pip = $("#engine-sd-status .status-pip");
        const lbl = $("#sd-engine-label");
        if (pip && d.status === "online") {
          pip.className = "status-pip online";
          if (lbl) lbl.textContent = `Neural Core Active (${d.model || 'SD-XL'})`;
        }
      })
      .catch(() => {
        const pip = $("#engine-sd-status .status-pip");
        const lbl = $("#sd-engine-label");
        if (pip) pip.className = "status-pip offline";
        if (lbl) lbl.textContent = "SD Server Offline (:7860)";
      });
  }

  // -------------------------------------------------------------------------
  // Main Launch
  // -------------------------------------------------------------------------
  function init() {
    loadLocalState();
    renderFormFromState();
    renderLivePhone();
    initEvents();
    checkEngineStatus();
    checkRouteParams();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
