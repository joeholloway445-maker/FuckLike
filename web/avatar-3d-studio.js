/* FuckLike 3D Avatar & Self-Scan Studio (RealityScan / Polycam / GLB / VRM) */
(function () {
  var isHttps = window.location.protocol === "https:";
  var DEFAULT_API = isHttps ? window.location.origin : "http://127.0.0.1:30000";

  function $(sel) {
    return document.querySelector(sel);
  }

  function bridge() {
    return window.__flBridge || null;
  }

  function apiBase() {
    var b = bridge();
    if (b && typeof b.apiBase === "function") {
      return b.apiBase().replace(/\/$/, "");
    }
    return DEFAULT_API;
  }

  function showStatus(msg, isError) {
    var el = $("#avatar3d-status");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden", "st-status-ok", "st-status-err");
    el.classList.add(isError ? "st-status-err" : "st-status-ok");
  }

  function setViewerSrc(src, iosSrc, badgeText) {
    var viewer = $("#fl-3d-viewer");
    var overlay = $("#avatar3d-empty-overlay");
    var badge = $("#avatar3d-format-badge");
    if (!viewer) return;
    if (src) {
      viewer.setAttribute("src", src);
      if (iosSrc) {
        viewer.setAttribute("ios-src", iosSrc);
      } else {
        viewer.removeAttribute("ios-src");
      }
      if (overlay) overlay.classList.add("hidden");
    } else {
      viewer.removeAttribute("src");
      if (overlay) overlay.classList.remove("hidden");
    }
    if (badge && badgeText) badge.textContent = badgeText;
  }

  function populateCompanionDropdown() {
    var select = $("#avatar3d-companion");
    if (!select) return;
    var b = bridge();
    var st = b && b.getState ? b.getState() : null;
    var list = (st && Array.isArray(st.companions)) ? st.companions : [];
    var options = ['<option value="">-- Create New 3D Persona --</option>'];
    list.forEach(function (c) {
      var selected = st && st.activeId === c.id ? " selected" : "";
      options.push(
        '<option value="' + String(c.id).replace(/"/g, "&quot;") + '"' + selected + ">" +
        String(c.name || "Companion").replace(/</g, "&lt;") + "</option>"
      );
    });
    select.innerHTML = options.join("");
  }

  async function refresh3DGallery() {
    var listEl = $("#avatar3d-gallery-list");
    if (!listEl) return;
    try {
      var res = await fetch(apiBase() + "/api/persona/models_3d", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      var data = await res.json();
      var models = (data && Array.isArray(data.models)) ? data.models : [];
      if (!models.length) {
        listEl.innerHTML = '<p class="muted" style="font-size:0.82rem;margin:0;">No 3D scans uploaded yet.</p>';
        return;
      }
      listEl.innerHTML = models.map(function (m) {
        return (
          '<button type="button" class="avatar3d-item-btn" data-url="' +
          String(m.model_url || "").replace(/"/g, "&quot;") +
          '" data-fmt="' + String(m.format || "GLB").toUpperCase() + '">' +
          '<span class="avatar3d-item-name">' + String(m.name || "Avatar").replace(/</g, "&lt;") + "</span>" +
          '<span class="avatar3d-item-meta">' +
          String(m.source_app || "3D").replace(/</g, "&lt;") + " · " + String(m.format || "glb").toUpperCase() +
          "</span></button>"
        );
      }).join("");

      listEl.querySelectorAll(".avatar3d-item-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var u = btn.getAttribute("data-url");
          var fmt = btn.getAttribute("data-fmt") || "3D";
          setViewerSrc(u, null, fmt);
        });
      });

      var viewer = $("#fl-3d-viewer");
      if (viewer && !viewer.getAttribute("src") && models[0] && models[0].model_url) {
        setViewerSrc(models[0].model_url, null, String(models[0].format || "3D").toUpperCase());
      }
    } catch (err) {
      listEl.innerHTML = '<p class="muted" style="font-size:0.82rem;margin:0;">3D backend offline (start port 30000).</p>';
    }
  }

  function init() {
    window.__flRefresh3DAvatarStudio = function () {
      populateCompanionDropdown();
      refresh3DGallery();
    };

    var fileInput = $("#avatar3d-file");
    var localPreviewUrl = null;
    if (fileInput) {
      fileInput.addEventListener("change", function () {
        var f = fileInput.files && fileInput.files[0];
        if (!f) return;
        if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
        localPreviewUrl = URL.createObjectURL(f);
        var ext = f.name.split(".").pop().toUpperCase();
        if (ext === "USDZ") {
          setViewerSrc(null, localPreviewUrl, "USDZ (iOS AR)");
          showStatus("USDZ selected for upload (browser preview supports .glb/.gltf/.vrm).", false);
        } else {
          setViewerSrc(localPreviewUrl, null, ext);
        }
        var nameInput = $("#avatar3d-name");
        if (nameInput && !nameInput.value.trim()) {
          nameInput.value = f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ");
        }
      });
    }

    var btnRefresh = $("#btn-refresh-3d-list");
    if (btnRefresh) {
      btnRefresh.addEventListener("click", refresh3DGallery);
    }

    var form = $("#form-upload-3d");
    if (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var f = fileInput && fileInput.files && fileInput.files[0];
        var nameVal = ($("#avatar3d-name") && $("#avatar3d-name").value.trim()) || "Custom 3D Persona";
        var compSelect = $("#avatar3d-companion");
        var selectedId = compSelect ? compSelect.value : "";
        var sourceApp = ($("#avatar3d-source-app") && $("#avatar3d-source-app").value) || "RealityScan";
        var notes = ($("#avatar3d-notes") && $("#avatar3d-notes").value.trim()) || "";
        var consent = $("#avatar3d-consent") && $("#avatar3d-consent").checked;

        if (!f) {
          showStatus("Select a .glb, .gltf, .vrm, or .usdz 3D file first.", true);
          return;
        }
        if (!consent) {
          showStatus("You must confirm 18+ age verification and consent attestation.", true);
          return;
        }

        var b = bridge();
        var st = b && b.getState ? b.getState() : null;
        var targetComp = (st && Array.isArray(st.companions) && selectedId)
          ? st.companions.filter(function (x) { return x.id === selectedId; })[0]
          : null;

        var fd = new FormData();
        fd.append("file", f);
        fd.append("name", nameVal);
        if (targetComp && (targetComp.presetId || targetComp.slug)) {
          fd.append("persona_slug", targetComp.presetId || targetComp.slug);
        }
        fd.append("source_app", sourceApp);
        fd.append("age_verified_18_plus", "true");
        fd.append("consent_attested", "true");
        fd.append("notes", notes);

        var btn = $("#btn-upload-3d");
        if (btn) btn.disabled = true;
        showStatus("Uploading 3D avatar to Persona Matrix...", false);

        try {
          var res = await fetch(apiBase() + "/api/persona/upload_3d", { method: "POST", body: fd });
          var data = await res.json();
          if (!res.ok) throw new Error((data && data.detail) || "HTTP " + res.status);

          if (b && st) {
            if (targetComp) {
              targetComp.model3dUrl = data.model_url;
              targetComp.model3dSource = sourceApp;
              st.activeId = targetComp.id;
            } else {
              var newComp = {
                id: b.uid(),
                name: nameVal,
                style: "realistic",
                personality: "alluring",
                age: 24,
                voice: "warm",
                backstory: notes || ("Uploaded 3D avatar scan via " + sourceApp),
                adult: true,
                favorite: false,
                model3dUrl: data.model_url,
                model3dSource: sourceApp,
                messages: [{ role: "bot", text: "Hey... my 3D avatar is synced and ready. What should we do first?" }]
              };
              st.companions.unshift(newComp);
              st.activeId = newComp.id;
              b.useArchetypeAssets(newComp);
            }
            b.saveState();
            b.renderChatList();
            populateCompanionDropdown();
          }

          setViewerSrc(data.model_url, null, sourceApp);
          showStatus("3D Avatar uploaded & attached! URL ready for FuckLike, SillyTavern & UE5 bridge.", false);
          refresh3DGallery();
        } catch (err) {
          showStatus("3D upload failed: " + err.message, true);
        } finally {
          if (btn) btn.disabled = false;
        }
      });
    }

    var btnStory = $("#btn-3d-to-sillytavern");
    if (btnStory) {
      btnStory.addEventListener("click", function () {
        var b = bridge();
        if (b && typeof b.showView === "function") {
          b.showView("stories");
          if (window.__flInitStoriesView) window.__flInitStoriesView();
        }
      });
    }

    populateCompanionDropdown();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
