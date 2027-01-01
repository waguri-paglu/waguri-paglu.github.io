(() => {
  const REPO = "waguri-paglu/ais-mod-releases";
  const API_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
  const FALLBACK_PAGE = `https://github.com/${REPO}/releases/latest`;

  // Pre-rendered fallback matches the live published release until GitHub API responds.
  const state = {
    tag: "v1.6.7",
    title: "AIS Mod v1.6.7",
    apkName: "AtharvMod-v1.6.7-debug.apk",
    sizeStr: "",
    dateStr: "Latest",
    sha: "dd9df188d93d0f0746554003bd8b84685d4cb738d399fb7c312d9309fc91722d",
    url: "https://github.com/waguri-paglu/ais-mod-releases/releases/download/v1.6.7/AtharvMod-v1.6.7-debug.apk",
    notes: [
      "• Answer Key Priority: grades by verified .json solutions and warns when the school notice key differs.",
      "• Smarter Fuzzy Search across Drive PDFs, CPT/PPT exams, and JEE PYQ papers.",
      "• Zero-WebView native JLatexMath + AndroidSVG rendering."
    ].join("\n"),
    activeTab: "release"
  };

  const formatBytes = (bytes) => {
    if (!bytes || bytes <= 0) return "";
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const extractSha = (assetDigest, body) => {
    if (typeof assetDigest === "string") {
      const clean = assetDigest.trim().replace(/^sha256:/i, "");
      if (/^[a-fA-F0-9]{64}$/.test(clean)) return clean.toLowerCase();
    }
    if (typeof body === "string") {
      const m = body.match(/sha-?256[^a-fA-F0-9]{0,20}([a-fA-F0-9]{64})/i);
      if (m) return m[1].toLowerCase();
    }
    return "";
  };

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  const setHref = (id, href) => {
    const el = document.getElementById(id);
    if (el && href) el.href = href;
  };

  // Toast
  let toastTimer = null;
  const showToast = (msg) => {
    const toast = document.getElementById("toast");
    const label = document.getElementById("toast-msg");
    if (!toast || !label) return;
    label.textContent = msg;
    toast.classList.remove("translate-y-20", "opacity-0", "pointer-events-none");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("translate-y-20", "opacity-0", "pointer-events-none");
    }, 2400);
  };

  const copyText = (text, label) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => showToast(label || "Copied!"))
        .catch(() => fallbackCopy(text, label));
    } else {
      fallbackCopy(text, label);
    }
  };

  const fallbackCopy = (text, label) => {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(label || "Copied!");
    } catch {
      showToast("Select text manually to copy");
    }
    document.body.removeChild(ta);
  };

  // Terminal content builder
  const getTabPayload = (tab) => {
    if (tab === "notes") {
      return {
        status: `${state.tag} release notes`,
        code: state.notes || "See full changelog on GitHub Releases."
      };
    }
    if (tab === "verify") {
      const cmd = state.sha
        ? `# Verify APK integrity before installing\nsha256sum "${state.apkName}"\n\n# Expected SHA-256:\n${state.sha}`
        : `# Download and inspect checksum on GitHub Releases\nsha256sum "${state.apkName}"`;
      return {
        status: state.sha ? "sha-256 checksum ready" : "open releases for hash",
        code: cmd
      };
    }
    const obj = {
      app: "AIS Mod",
      version: state.tag,
      asset: state.apkName,
      size: state.sizeStr || "see GitHub",
      published: state.dateStr || "latest",
      sha256: state.sha || "see release notes",
      repo: REPO
    };
    return {
      status: `${state.sha ? "sha-256 verified" : "live release"} · ${state.tag}`,
      code: JSON.stringify(obj, null, 2)
    };
  };

  const renderTerminal = (tab) => {
    state.activeTab = tab;
    const payload = getTabPayload(tab);
    setText("terminal-code", payload.code);
    const statusEl = document.getElementById("terminal-status");
    if (statusEl) {
      statusEl.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400 shrink-0"></span><span class="truncate">${escapeHtml(payload.status)}</span>`;
    }
    document.querySelectorAll(".term-tab").forEach((btn) => {
      const active = btn.dataset.tab === tab;
      btn.className = active
        ? "term-tab px-2.5 py-1 rounded-md bg-sky-500/20 text-sky-600 dark:text-sky-300 font-semibold transition-colors whitespace-nowrap"
        : "term-tab px-2.5 py-1 rounded-md text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors whitespace-nowrap";
    });
  };

  const escapeHtml = (s) =>
    String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  const applyReleaseToDom = () => {
    setText("latest-pill", `Latest: ${state.tag} · Android 8.0+`);
    setText("download-primary-label", `Download Latest APK (${state.tag})`);
    setText("release-meta-btn", `Direct APK · ${state.tag}${state.sizeStr ? ` (${state.sizeStr})` : ""}`);
    setText("apk-name", state.apkName);
    setHref("download-primary", state.url);
    setHref("download-card", state.url);
    setHref("download-nav", state.url);
    renderTerminal(state.activeTab);
  };

  const loadLatestRelease = async () => {
    try {
      const res = await fetch(API_URL, { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rel = await res.json();
      if (!rel || rel.draft) return;

      const apk = Array.isArray(rel.assets)
        ? rel.assets.find((a) => a && typeof a.name === "string" && a.name.toLowerCase().endsWith(".apk"))
        : null;

      state.tag = rel.tag_name || state.tag;
      state.title = rel.name || `AIS Mod ${state.tag}`;
      state.apkName = apk ? apk.name : "Latest APK";
      state.sizeStr = apk ? formatBytes(apk.size) : "";
      state.dateStr = (rel.published_at || "").slice(0, 10) || "Latest";
      state.sha = extractSha(apk && apk.digest, rel.body);
      state.url = (apk && apk.browser_download_url) || rel.html_url || FALLBACK_PAGE;
      state.notes = (rel.body || "See full changelog on GitHub Releases.").trim();

      applyReleaseToDom();
    } catch {
      // Keep fallback data intact if rate-limited or offline.
    }
  };

  // Particle constellation canvas (matches waguri-paglu.github.io)
  const initCanvas = () => {
    const canvas = document.getElementById("bg-canvas");
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, particles = [];
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const count = Math.min(54, Math.max(20, Math.floor((w * h) / 26000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.42,
        r: Math.random() * 1.7 + 0.85
      }));
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    window.addEventListener("mouseleave", () => { mouse.x = -9999; mouse.y = -9999; });

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const isDark = document.documentElement.classList.contains("dark");
      const dotColor = isDark ? "rgba(56, 189, 248, 0.5)" : "rgba(14, 116, 144, 0.3)";
      const lineRgb = isDark ? "129, 140, 248" : "56, 189, 248";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        const dxm = p.x - mouse.x;
        const dym = p.y - mouse.y;
        const dm = Math.hypot(dxm, dym);
        if (dm < 110 && dm > 1) {
          p.x += (dxm / dm) * 0.85;
          p.y += (dym / dm) * 0.85;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = dotColor;
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < 125) {
            const alpha = (1 - dist / 125) * (isDark ? 0.2 : 0.12);
            ctx.strokeStyle = `rgba(${lineRgb}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(draw);
    };

    resize();
    draw();
  };

  // Spotlight + subtle 3D tilt on desktop
  const attachCardEffects = () => {
    document.querySelectorAll(".tilt-card, .glass-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        card.style.setProperty("--mx", `${x}px`);
        card.style.setProperty("--my", `${y}px`);
        if (card.classList.contains("tilt-card") && window.innerWidth >= 768) {
          const rx = ((y / r.height) - 0.5) * -6;
          const ry = ((x / r.width) - 0.5) * 6;
          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
        }
      });
      card.addEventListener("mouseleave", () => {
        if (card.classList.contains("tilt-card")) card.style.transform = "";
      });
    });
  };

  // Scroll progress bar & reveal
  const initScrollObservers = () => {
    const bar = document.getElementById("scroll-progress");
    if (bar) {
      window.addEventListener("scroll", () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.style.transform = `scaleX(${pct})`;
      }, { passive: true });
    }

    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
    } else {
      document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
    }
  };

  // Init
  document.addEventListener("DOMContentLoaded", () => {
    setText("year-now", String(new Date().getFullYear()));
    if (window.lucide) lucide.createIcons();

    applyReleaseToDom();
    initCanvas();
    initScrollObservers();
    attachCardEffects();

    // Theme toggle (shared yd_theme key with portfolio)
    const themeBtn = document.getElementById("theme-toggle");
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        const root = document.documentElement;
        const nextLight = root.classList.contains("dark");
        root.classList.toggle("dark", !nextLight);
        try { localStorage.setItem("yd_theme", nextLight ? "light" : "dark"); } catch {}
        showToast(nextLight ? "Switched to Light Mode" : "Switched to Dark Mode");
      });
    }

    // Mobile drawer
    const menuBtn = document.getElementById("mobile-menu-btn");
    const menu = document.getElementById("mobile-menu");
    if (menuBtn && menu) {
      menuBtn.addEventListener("click", () => {
        const hidden = menu.classList.toggle("hidden");
        menuBtn.setAttribute("aria-expanded", String(!hidden));
      });
      document.querySelectorAll(".mobile-nav-link").forEach((a) => {
        a.addEventListener("click", () => {
          menu.classList.add("hidden");
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }

    // Terminal tabs
    document.querySelectorAll(".term-tab").forEach((btn) => {
      btn.addEventListener("click", () => renderTerminal(btn.dataset.tab));
    });

    // Copy buttons
    const copyTermBtn = document.getElementById("copy-terminal-btn");
    if (copyTermBtn) {
      copyTermBtn.addEventListener("click", () => {
        copyText(getTabPayload(state.activeTab).code, "Copied snippet!");
      });
    }

    const copyShaBtn = document.getElementById("copy-sha-btn");
    if (copyShaBtn) {
      copyShaBtn.addEventListener("click", () => {
        if (!state.sha) { showToast("Check GitHub Releases for SHA-256"); return; }
        copyText(state.sha, "SHA-256 copied!");
      });
    }

    loadLatestRelease();
  });
})();
