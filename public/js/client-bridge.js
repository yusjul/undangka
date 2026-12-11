/**
 * ============================================================================
 * UNDANGKA STUDIO — UNIVERSAL CLIENT HYDRATION & LIVE WISHES BRIDGE
 * ============================================================================
 * Aktif otomatis ketika template dibuka melalui rute klien (/u/<slug>)
 * dengan parameter ?client=<slug>.
 *
 * Fitur:
 * 1. Menghidrasi seluruh teks & konten undangan klien (nama mempelai, orang tua,
 *    tanggal & countdown, jadwal acara, alamat, Google Maps, amplop digital/bank,
 *    alamat kirim kado, kutipan, foto cover/mempelai/galeri) pada ke-7 tema.
 * 2. Mengganti form Ucapan & RSVP dari localStorage lokal menjadi Live Server
 *    (/api/wishes?slug=<slug>) sehingga pesan dari HP tamu mana pun langsung
 *    terlihat oleh semua tamu dan mempelai.
 */
(function () {
  const params = new URLSearchParams(window.location.search);
  const clientSlug = (params.get("client") || "").trim().toLowerCase();
  if (!clientSlug) return; // Mode Preview Katalog: biarkan demo asli template

  const SELF_SRC = (document.currentScript && document.currentScript.src) || "";
  function loadSchema() {
    if (window.UNDANGKA_TEMPLATE_SCHEMA) return Promise.resolve();
    return new Promise((resolve) => {
      try {
        const src = SELF_SRC
          ? SELF_SRC.replace(/client-bridge\.js(\?.*)?$/i, "template-schema.js")
          : "../../js/template-schema.js";
        const s = document.createElement("script");
        s.src = src;
        s.onload = () => resolve();
        s.onerror = () => resolve();
        document.head.appendChild(s);
      } catch {
        resolve();
      }
    });
  }

  const PROFILES = {
    "bugis-obsidian": {
      coupleDisplay: ["Fadhil & Alya", "Alya & Fadhil"],
      groomShort: ["Fadhil"],
      brideShort: ["Alya"],
      groomFull: ["Fadhil Pratama, S.T.", "Fadhil Pratama"],
      brideFull: ["Alya Ramadhani, S.Ars.", "Alya Ramadhani"],
      groomParents: ["Putra Pertama dari Bapak Ir. H. Darmawan & Ibu Hj. Siti Rahma"],
      brideParents: ["Putri Kedua dari Bapak H. Ahmad Syarif & Ibu Hj. Nurhayati"],
      groomIg: ["@fadhil.pratama"],
      brideIg: ["@alya.ramadhani"],
      dates: ["Sabtu, 24 Juli 2027", "24/07/2027"],
      bank1Name: ["BANK BCA"],
      bank1Num: ["7840 9921 45", "7840992145"],
      bank1Holder: ["Fadhil Pratama"],
      bank2Name: ["BANK MANDIRI"],
      bank2Num: ["1520 0884 7120", "152008847120"],
      bank2Holder: ["Alya Ramadhani"],
      coverImgs: ["obsidian-seated.jpg"],
      coupleImgs: ["umbrella-couple.jpg"],
      groomImgs: ["groom-portrait.jpg"],
      brideImgs: ["bride-portrait.jpg"],
      darkWish: true
    },
    "mocha-atelier": {
      coupleDisplay: ["Rafka & Nabila"],
      groomShort: ["Rafka"],
      brideShort: ["Nabila"],
      groomFull: ["Rafka Pratama"],
      brideFull: ["Nabila Ayudia"],
      groomParents: ["Putra Pertama dari Bpk. H. Hendra Wijaya & Ibu Hj. Ratna Sari"],
      brideParents: ["Putri Kedua dari Bpk. Ir. Darmawan & Ibu Dra. Laila Kusuma"],
      groomIg: ["@rafkapratama"],
      brideIg: ["@nabilaayudia"],
      dates: ["27 . 02 . 2027", "27 . 02 . 27"],
      bank1Name: ["BANK BCA"],
      bank1Num: ["7840 2918 55", "7840291855"],
      bank1Holder: ["Rafka Pratama"],
      bank2Name: ["MANDIRI"],
      bank2Num: ["1310 0482 9910", "131004829910"],
      bank2Holder: ["Nabila Ayudia"],
      giftAddr: [
        "Rafka & Nabila — Cluster Dago Pakar Resort Blok C-14, Cimenyan, Bandung 40198 (0812-3456-7890)",
        "Cluster Dago Pakar Resort Blok C-14, Cimenyan, Bandung 40198"
      ],
      coverImgs: ["street-walk.jpg", "mocha-glasshouse.jpg"],
      coupleImgs: ["studio-standing.jpg", "studio-seated.jpg"],
      groomImgs: ["groom-studio.jpg"],
      brideImgs: ["bride-studio.jpg"],
      wishCardClass: "wish-postcard",
      darkWish: true
    },
    "adat-bugis": {
      coupleDisplay: ["Raka & Aulia", "Andi Raka & Besse Aulia"],
      groomShort: ["Raka"],
      brideShort: ["Aulia"],
      groomFull: ["Andi Raka Pratama, S.T.", "Andi Raka Pratama"],
      brideFull: ["Besse Aulia Putri, S.Ked.", "Besse Aulia Putri"],
      groomIg: ["@andiraka.pratama", "@andiraka"],
      brideIg: ["@besseaulia.p", "@besseaulia"],
      dates: ["Sabtu, 28 November 2026", "28 November 2026", "28 . 11 . 2026"],
      bank1Name: ["Bank Central Asia (BCA)"],
      bank1Num: ["8824 0012 3456", "882400123456"],
      bank1Holder: ["Andi Raka Pratama"],
      bank2Name: ["Bank Sulselbar"],
      bank2Num: ["1302 0100 8899", "130201008899"],
      bank2Holder: ["Besse Aulia Putri"],
      coverImgs: ["cover-bg.jpg"],
      coupleImgs: ["couple-portrait.jpg"],
      groomImgs: ["groom-portrait.jpg"],
      brideImgs: ["bride-portrait.jpg"],
      darkWish: false
    },
    "adat-jawa": {
      coupleDisplay: ["Arjuna & Sekar"],
      groomShort: ["Arjuna"],
      brideShort: ["Sekar"],
      groomFull: ["R.M. Arjuna Wiratama, S.Ars.", "R.M. Arjuna Wiratama"],
      brideFull: ["dr. R.A. Sekar Ayuningtyas", "Sekar Ayuningtyas"],
      groomParents: ["Putra Pertama dari Bapak H. Bambang Suryoatmojo & Ibu Hj. Retno Wulandari"],
      groomIg: ["@arjunawiratama"],
      brideIg: ["@sekarayuningtyas"],
      dates: ["Minggu, 24 Januari 2027", "24 Januari 2027", "24 . 01 . 2027"],
      bank1Name: ["BANK CENTRAL ASIA (BCA)"],
      bank1Num: ["4560 8821 94", "4560882194"],
      bank1Holder: ["R.M. Arjuna Wiratama"],
      bank2Name: ["BANK MANDIRI"],
      bank2Num: ["1370 0219 4810", "137002194810"],
      bank2Holder: ["Sekar Ayuningtyas"],
      coverImgs: ["joglo-toile-scene.jpg"],
      coupleImgs: ["jawa-couple.jpg"],
      groomImgs: ["groom-portrait.jpg"],
      brideImgs: ["bride-portrait.jpg"],
      darkWish: false
    },
    "adat-makassar": {
      coupleDisplay: ["Karaeng Reza & Daeng Nadia", "Reza & Nadia"],
      groomShort: ["Karaeng Reza", "Reza"],
      brideShort: ["Daeng Nadia", "Nadia"],
      groomFull: ["dr. Andi Reza Pahlevi Karaeng Tinggi, Sp.PD", "dr. Andi Reza Pahlevi Karaeng Tinggi"],
      brideFull: ["Siti Nadia Maharani Daeng Kebo, S.Ars., M.Des.", "Siti Nadia Maharani Daeng Kebo", "Andi Nadia Kusuma Daeng Bau, S.Ars.", "Andi Nadia Kusuma"],
      groomParents: ["Putra Pertama dari Bapak H. Andi Mallombassang Karaeng Tinggi & Ibu Hj. Siti Aminah Daeng Ngugi"],
      groomIg: ["@karaeng.reza"],
      brideIg: ["@daeng.nadia"],
      dates: ["Minggu, 20 Desember 2026", "Minggu · 20 Desember 2026 · Makassar", "20 Desember 2026"],
      bank1Name: ["BANK MANDIRI · PASSOLO'"],
      bank1Num: ["1520 0988 7721 4", "1520098877214"],
      bank1Holder: ["dr. Andi Reza Pahlevi Karaeng Tinggi"],
      bank2Name: ["BANK SULSELBAR · MAKASSAR"],
      bank2Num: ["0130 2026 8891 0", "0130202688910"],
      bank2Holder: ["Siti Nadia Maharani Daeng Kebo"],
      giftAddr: ["Jl. Sultan Alauddin No. 88, Kec. Tamalate, Kota Makassar, Sulawesi Selatan 90221"],
      coverImgs: ["makassar-cover-bg.jpg"],
      coupleImgs: ["makassar-couple.jpg"],
      groomImgs: ["groom-portrait.jpg"],
      brideImgs: ["bride-portrait.jpg"],
      darkWish: false
    },
    "enchanted-garden": {
      coupleDisplay: ["Keenan & Clarissa"],
      groomShort: ["Keenan"],
      brideShort: ["Clarissa"],
      groomFull: ["dr. Keenan Alvaro Wijaya, Sp.JP", "Keenan Alvaro Wijaya", "Keenan Alvaro"],
      brideFull: ["Clarissa Maharani Putri, S.Ars., M.Des.", "Clarissa Maharani Putri", "Clarissa Maharani"],
      groomIg: ["@keenan.alvaro"],
      brideIg: ["@clarissa.maharani"],
      dates: ["Minggu, 14 Desember 2026", "14 Desember 2026", "14 . 12 . 2026"],
      bank1Name: ["Bank Central Asia (BCA)"],
      bank1Num: ["7710 8824 9901", "771088249901"],
      bank1Holder: ["Keenan Alvaro Wijaya"],
      bank2Name: ["Bank Mandiri"],
      bank2Num: ["1520 0988 1234", "152009881234"],
      bank2Holder: ["Clarissa Maharani Putri"],
      coverImgs: ["glasshouse-bg.jpg"],
      coupleImgs: ["garden-couple.jpg"],
      groomImgs: ["groom-portrait.jpg"],
      brideImgs: ["bride-portrait.jpg"],
      darkWish: false
    },
    "phinisi-pink": {
      coupleDisplay: ["Ardi & Sitti"],
      groomShort: ["Ardi"],
      brideShort: ["Sitti"],
      groomFull: ["Andi Ardiansyah, S.T.", "Andi Ardiansyah"],
      brideFull: ["Sitti Aulia Rahma, S.E.", "Sitti Aulia Rahma"],
      groomParents: ["Putra pertama dari Bapak H. Andi Mappatoba & Ibu Hj. St. Nurhayati"],
      groomIg: ["@ardi.mappatoba"],
      brideIg: ["@sittiaulia.r", "@sittiaulia"],
      dates: ["24 JANUARI 2027", "Minggu, 24 Januari 2027", "24 Januari 2027"],
      bank1Name: ["BANK SYARIAH INDONESIA"],
      bank1Num: ["7190 4428 15", "7190442815"],
      bank1Holder: ["Andi Ardiansyah"],
      bank2Name: ["BANK CENTRAL ASIA"],
      bank2Num: ["8824 1903 77", "8824190377"],
      bank2Holder: ["Sitti Aulia Rahma"],
      coverImgs: ["phinisi-sunset-bg.jpg"],
      coupleImgs: ["phinisi-couple.jpg"],
      groomImgs: ["groom-portrait.jpg"],
      brideImgs: ["bride-portrait.jpg"],
      darkWish: false
    },
    "royal-andalusia": {
      coupleDisplay: ["Zayd & Nabila"],
      groomShort: ["Zayd"],
      brideShort: ["Nabila"],
      groomFull: ["dr. Zayd Al-Mansur, M.Kes.", "Zayd Al-Mansur"],
      brideFull: ["Nabila Zahra, S.Ars.", "Nabila Zahra"],
      groomParents: ["Putra pertama dari Bapak H. Irfan Al-Mansur & Ibu Hj. Salma Rahayu"],
      groomIg: ["@zaydalmansur"],
      brideIg: ["@nabilazahra.ars", "@nabilazahra"],
      dates: ["16 JANUARI 2027", "Sabtu, 16 Januari 2027", "16 Januari 2027"],
      bank1Name: ["BANK SYARIAH INDONESIA"],
      bank1Num: ["7204 8819 52", "7204881952"],
      bank1Holder: ["Zayd Al-Mansur"],
      bank2Name: ["BANK MANDIRI"],
      bank2Num: ["1520 0194 7812", "152001947812"],
      bank2Holder: ["Nabila Zahra"],
      coverImgs: ["andalusia-courtyard.jpg"],
      coupleImgs: ["andalusia-couple.jpg"],
      groomImgs: ["groom-portrait.jpg"],
      brideImgs: ["bride-portrait.jpg"],
      darkWish: false
    }
  };

  function detectTemplateKey() {
    const m = window.location.pathname.match(/\/templates\/([^/]+)\//i);
    return m ? m[1].toLowerCase() : "";
  }

  function resolveUrl(u) {
    if (!u) return "";
    const s = String(u).trim();
    if (/^(https?:|data:|blob:)/i.test(s)) return s;
    const appRoot = window.location.pathname.replace(/\/templates\/[^/]+\/.*$/i, "/");
    if (s.startsWith("/")) {
      if (s.startsWith("/templates/") && appRoot !== "/") {
        return `${window.location.origin}${appRoot}${s.slice(1)}`;
      }
      return `${window.location.origin}${s}`;
    }
    return `${window.location.origin}${appRoot}${s.replace(/^(\.\.\/|\.\/)+/, "")}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function replaceTextNodes(root, replacements) {
    if (!root || !replacements.length) return;
    const valid = replacements
      .filter((r) => r.from && r.to && r.from !== r.to)
      .sort((a, b) => b.from.length - a.from.length);
    if (!valid.length) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        const tag = p.tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach((node) => {
      let text = node.nodeValue;
      let changed = false;
      for (const { from, to, exact } of valid) {
        if (exact) {
          if (text.trim() === from) {
            text = text.replace(from, to);
            changed = true;
          }
        } else if (text.includes(from)) {
          text = text.split(from).join(to);
          changed = true;
        }
      }
      if (changed) node.nodeValue = text;
    });

    // Also replace demo couple names inside placeholder, alt, title & aria-label attributes
    const attrTargets = root.querySelectorAll("input[placeholder], textarea[placeholder], img[alt], [title], [aria-label]");
    const attrNames = ["placeholder", "alt", "title", "aria-label"];
    attrTargets.forEach((el) => {
      attrNames.forEach((attr) => {
        const raw = el.getAttribute(attr);
        if (!raw) return;
        let next = raw;
        let changed = false;
        for (const { from, to, exact } of valid) {
          if (exact) {
            if (next.trim() === from) {
              next = next.replace(from, to);
              changed = true;
            }
          } else if (next.includes(from)) {
            next = next.split(from).join(to);
            changed = true;
          }
        }
        if (changed) el.setAttribute(attr, next);
      });
    });
  }

  function parseClientNames(client) {
    const c = (client && client.content) || {};
    const coupleName = String(client.coupleName || "").trim();
    const parts = coupleName.split(/\s*(?:&|dan|&amp;)\s*/i).filter(Boolean);
    const groomShort = String(c.groomShort || parts[0] || "").trim();
    const brideShort = String(c.brideShort || parts[1] || "").trim();
    const displayCouple =
      coupleName || (groomShort && brideShort ? `${groomShort} & ${brideShort}` : "");
    return { groomShort, brideShort, displayCouple };
  }

  function detachCountdownNode(id, key) {
    const existingLive = document.querySelector(`[data-undangka-cd="${key}"]`);
    if (existingLive) return existingLive;
    const orig = document.getElementById(id);
    if (!orig || !orig.parentNode) return null;

    // Replace visible node with a clone (no id) so template's hardcoded setInterval
    // can NEVER overwrite the visible countdown anymore!
    const clone = orig.cloneNode(true);
    clone.removeAttribute("id");
    clone.setAttribute("data-undangka-cd", key);
    orig.parentNode.replaceChild(clone, orig);

    // Move original id into a hidden decoy container so template's getElementById(id).textContent
    // writes silently off-screen with zero console errors.
    let decoyBox = document.getElementById("undangkaCdDecoy");
    if (!decoyBox) {
      decoyBox = document.createElement("div");
      decoyBox.id = "undangkaCdDecoy";
      decoyBox.hidden = true;
      decoyBox.style.display = "none";
      decoyBox.setAttribute("aria-hidden", "true");
      document.body.appendChild(decoyBox);
    }
    const decoy = document.createElement("span");
    decoy.id = id;
    decoyBox.appendChild(decoy);
    return clone;
  }

  function hydrateCountdown(isoDateStr) {
    if (!isoDateStr) return;
    const targetMs = Date.parse(isoDateStr);
    if (Number.isNaN(targetMs)) return;

    const dEl = detachCountdownNode("cdDays", "d");
    const hEl = detachCountdownNode("cdHours", "h");
    const mEl = detachCountdownNode("cdMins", "m");
    const sEl = detachCountdownNode("cdSecs", "s");
    if (!dEl || !hEl || !mEl || !sEl) return;

    const pad = (n) => String(Math.max(0, Math.floor(n))).padStart(2, "0");
    function tick() {
      const diff = Math.max(0, targetMs - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      dEl.textContent = pad(days);
      hEl.textContent = pad(hours);
      mEl.textContent = pad(mins);
      sEl.textContent = pad(secs);
    }

    tick();
    if (window.__UNDANGKA_CD_TIMER__) clearInterval(window.__UNDANGKA_CD_TIMER__);
    window.__UNDANGKA_CD_TIMER__ = setInterval(tick, 1000);
  }

  // ---------------------------------------------------------------------
  // ACARA BERBASIS SKEMA TEMA (jumlah & isi kartu mengikuti template asli)
  // ---------------------------------------------------------------------
  const ID_MONTHS = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
  const ID_DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  function parseIdDate(text) {
    const m = String(text || "").match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (!m) return null;
    const low = m[2].toLowerCase();
    let mi = ID_MONTHS.indexOf(low);
    if (mi < 0) mi = ID_MONTHS.findIndex((n) => n.startsWith(low.slice(0, 3)));
    if (mi < 0) return null;
    const monthName = ID_MONTHS[mi].charAt(0).toUpperCase() + ID_MONTHS[mi].slice(1);
    const lead = String(text).split(",")[0].trim();
    const weekday = /^[A-Za-z]+$/.test(lead) && String(text).includes(",")
      ? lead
      : ID_DAYS[new Date(Number(m[3]), mi, Number(m[1])).getDay()];
    return { day: String(Number(m[1])), weekday, monthYear: `${monthName} ${m[3]}` };
  }

  function legacyEvents(c) {
    return [
      { title: c.event1Title, date: c.event1Date, time: c.event1Time, venue: c.event1Venue, address: c.event1Address, maps: c.event1Maps },
      { title: c.event2Title, date: c.event2Date, time: c.event2Time, venue: c.event2Venue, address: c.event2Address, maps: c.event2Maps }
    ];
  }

  function findEventCard(acara, def, allDefs) {
    const walker = document.createTreeWalker(acara, NodeFilter.SHOW_TEXT);
    let exact = null;
    let loose = null;
    while (walker.nextNode()) {
      const t = (walker.currentNode.nodeValue || "").trim();
      if (!t) continue;
      if (t === def.title) {
        exact = walker.currentNode;
        break;
      }
      if (!loose && t.includes(def.title)) loose = walker.currentNode;
    }
    const node = exact || loose;
    if (!node || !node.parentElement) return null;
    const others = allDefs.filter((d) => d !== def).map((d) => d.title);
    const hasOther = (el) => {
      const txt = el.textContent || "";
      return others.some((t) => txt.includes(t));
    };
    let el = node.parentElement;
    while (el.parentElement && el.parentElement !== acara && !hasOther(el.parentElement)) {
      el = el.parentElement;
    }
    return el;
  }

  function hydrateEventsBySchema(c, schema) {
    const acara = document.getElementById("acara");
    if (!acara || !schema || !Array.isArray(schema.events)) return false;
    const userEvents = Array.isArray(c.events) ? c.events : legacyEvents(c);

    let activeEventsCount = 0;
    schema.events.forEach((def, i) => {
      const u = userEvents[i] || {};
      const card = findEventCard(acara, def, schema.events);
      if (!card) return;
      if (u.enabled === false) {
        card.hidden = true;
        card.style.display = "none";
        return;
      }
      activeEventsCount++;
      const val = (k) => String(u[k] || "").trim();
      const changed = (k, defVal) => {
        const v = val(k);
        return v && v !== defVal ? v : "";
      };
      const reps = [];

      const nt = changed("title", def.title);
      if (nt) reps.push({ from: def.title, to: nt });
      const ntime = changed("time", def.time);
      if (ntime) reps.push({ from: def.time, to: ntime });

      const ndate = changed("date", def.date);
      if (ndate) {
        if (def.dateSplit) {
          const p = parseIdDate(ndate);
          if (p) {
            reps.push({ from: def.dateSplit.day, to: p.day, exact: true });
            reps.push({ from: def.dateSplit.weekday, to: p.weekday, exact: true });
            reps.push({ from: def.dateSplit.monthYear, to: p.monthYear, exact: true });
          }
        } else {
          reps.push({ from: def.date, to: ndate });
        }
      }

      const nv = changed("venue", def.venue);
      const na = changed("address", def.addr);
      if (nv || na) {
        const toV = nv || def.venue;
        const toA = na || def.addr;
        if (def.join) {
          reps.push({ from: def.venue + def.join + def.addr, to: toV + def.join + toA });
        } else {
          if (nv) reps.push({ from: def.venue, to: nv });
          if (na) reps.push({ from: def.addr, to: na });
        }
      }

      replaceTextNodes(card, reps);

      const maps = val("maps");
      if (maps) {
        card.querySelectorAll('a[href*="maps"], a[href*="goo.gl"]').forEach((a) => a.setAttribute("href", maps));
      }
    });

    if (activeEventsCount === 0 && c.sections && c.sections.countdown === false) {
      acara.hidden = true;
      acara.style.display = "none";
      hideNavTarget("acara");
    }
    return true;
  }

  function hideNavTarget(secId) {
    document.querySelectorAll(`a[href="#${secId}"], [data-target="${secId}"], [data-sec="${secId}"]`).forEach((el) => {
      el.hidden = true;
      el.style.display = "none";
    });
  }

  function applySectionVisibility(c) {
    const s = (c && c.sections) || {};

    // 1. Countdown toggle
    if (s.countdown === false) {
      const cdWrap =
        document.querySelector(".countdown-grid, .countdown-editorial, .countdown-tower, .countdown-strip") ||
        document.getElementById("cdDays")?.parentElement?.parentElement;
      if (cdWrap) {
        cdWrap.hidden = true;
        cdWrap.style.display = "none";
      }
    }

    // 2. E-Amplop (Bank 1 / Bank 2) & Send Gift toggles
    const amplopSec = document.getElementById("amplop");
    if (amplopSec) {
      const showEamplop = s.eamplop !== false && !(s.bank1 === false && s.bank2 === false);
      const showSendGift = s.sendgift !== false;
      const panelEa = amplopSec.querySelector("#panel-eamplop");
      const panelSg = amplopSec.querySelector("#panel-sendgift");
      const switcher = amplopSec.querySelector(".gift-switcher");

      if (!showEamplop && !showSendGift) {
        amplopSec.hidden = true;
        amplopSec.style.display = "none";
        hideNavTarget("amplop");
      } else {
        if (panelEa) {
          if (!showEamplop) {
            panelEa.hidden = true;
            panelEa.style.display = "none";
          } else {
            const bankCards = [...panelEa.querySelectorAll(".silver-bank-card, .bronze-pass-card, .bank-card, .gift-card")];
            if (s.bank1 === false && bankCards[0]) {
              bankCards[0].hidden = true;
              bankCards[0].style.display = "none";
            }
            if (s.bank2 === false && bankCards[1]) {
              bankCards[1].hidden = true;
              bankCards[1].style.display = "none";
            }
          }
        }
        if (panelSg) {
          if (!showSendGift) {
            panelSg.hidden = true;
            panelSg.style.display = "none";
          } else if (!showEamplop) {
            panelSg.hidden = false;
            panelSg.style.display = "";
          }
        }
        if (switcher && (!showEamplop || !showSendGift)) {
          switcher.hidden = true;
          switcher.style.display = "none";
        }
      }
    }

    // 3. Cover Video toggle
    if (s.coverVideo === false) {
      document.querySelectorAll("#coverVideo, .desk-bg-video").forEach((v) => {
        try { v.pause(); } catch {}
        v.hidden = true;
        v.style.display = "none";
      });
    }

    // 4. Gallery Video & Gallery Photos toggles
    const galSec = document.getElementById("galeri");
    if (galSec) {
      const vidBlock = galSec.querySelector("#videoSlideshow");
      if (s.galleryVideos === false && vidBlock) {
        vidBlock.querySelectorAll("video").forEach((v) => { try { v.pause(); } catch {} });
        const vidWrap = vidBlock.closest(".video-stage-wrap, .vid-block") || vidBlock;
        vidWrap.hidden = true;
        vidWrap.style.display = "none";
        const prev = vidWrap.previousElementSibling;
        if (prev && /video|film|prewedding/i.test(prev.textContent || "")) {
          prev.hidden = true;
          prev.style.display = "none";
        }
      }
      if (s.gallery === false) {
        if (!vidBlock || s.galleryVideos === false) {
          galSec.hidden = true;
          galSec.style.display = "none";
          hideNavTarget("galeri");
        } else {
          galSec
            .querySelectorAll(".photo-slideshow, #photoSlideshow, .contact-sheet, .gallery-grid, .mosaic-grid, .gal-grid, .photo-stage, .atelier-photo-stage")
            .forEach((el) => {
              el.hidden = true;
              el.style.display = "none";
            });
        }
      }
    }

    // 5. Wishes & RSVP toggle
    if (s.wishes === false) {
      const ucapSec = document.getElementById("ucapan");
      if (ucapSec) {
        const hasClosing = Boolean(ucapSec.querySelector(".finale-wrap, .finale-ribbon, .finale-palace-wrap, .closing-card"));
        if (!hasClosing) {
          ucapSec.hidden = true;
          ucapSec.style.display = "none";
          hideNavTarget("ucapan");
        } else {
          ucapSec
            .querySelectorAll(".guestbook-card, .guestbook-sheet, .rsvp-atelier-box, .rsvp-card, .rsvp-box, #rsvpForm, #wishForm, #wishesList")
            .forEach((el) => {
              el.hidden = true;
              el.style.display = "none";
            });
        }
      }
    }
  }

  function hydrateEventSection(client, c) {
    const key = detectTemplateKey();
    const schemaAll = window.UNDANGKA_TEMPLATE_SCHEMA || {};
    if (schemaAll[key] && hydrateEventsBySchema(c, schemaAll[key])) return;
    hydrateEventSectionLegacy(client, c);
  }

  function hydrateBankSection(c) {
    const panelEa = document.getElementById("panel-eamplop") || document.getElementById("amplop");
    if (!panelEa) return;
    const bankCards = [...panelEa.querySelectorAll(".silver-bank-card, .bronze-pass-card, .bank-card, .gift-card")];
    const banks = [
      { name: String(c.bank1Name || "").trim(), num: String(c.bank1Number || "").trim(), holder: String(c.bank1Holder || "").trim() },
      { name: String(c.bank2Name || "").trim(), num: String(c.bank2Number || "").trim(), holder: String(c.bank2Holder || "").trim() }
    ];
    banks.forEach((b, i) => {
      const card = bankCards[i];
      if (!card) return;
      if (b.name) {
        const nameEl = card.querySelector(".bank-logo-pill, .pass-bank-name, .bank-name-open, .bank-name, .gift-bank");
        if (nameEl) nameEl.textContent = b.name;
      }
      if (b.num) {
        const numEl = card.querySelector(".bank-num-val, .pass-acc-num, .bank-number, .gift-number, .gift-num");
        if (numEl) numEl.textContent = b.num;
        const copyBtn = card.querySelector("[data-copy]");
        if (copyBtn) copyBtn.setAttribute("data-copy", b.num.replace(/\s+/g, ""));
      }
      if (b.holder) {
        const holderEl = card.querySelector(".bank-holder, .pass-holder, .bank-holder-name, .gift-holder");
        if (holderEl) {
          const orig = (holderEl.textContent || "").trim();
          const hasAn = /^a\.n\.\s*/i.test(orig);
          holderEl.textContent = hasAn && !/^a\.n\.\s*/i.test(b.holder) ? `a.n. ${b.holder}` : b.holder;
        }
      }
    });
  }

  function hydrateGiftAddress(c) {
    const addr = String(c.giftAddress || "").trim();
    if (!addr) return;
    document.querySelectorAll(".gift-addr-text, .physical-addr, .parcel-tag-card p").forEach((el) => {
      el.innerHTML = escapeHtml(addr).replace(/\n/g, "<br />");
    });
    const sendPanel = document.getElementById("panel-sendgift");
    const copyBtn = sendPanel?.querySelector("[data-copy]");
    if (copyBtn) copyBtn.setAttribute("data-copy", addr);
  }

  function hydrateEventSectionLegacy(client, c) {
    const acara = document.getElementById("acara");
    if (!acara) return;

    // Update Google Maps buttons sequentially
    const mapLinks = [...acara.querySelectorAll('a[href*="maps"], a[href*="goo.gl"]')];
    if (c.event1Maps && mapLinks[0]) mapLinks[0].setAttribute("href", c.event1Maps);
    if ((c.event2Maps || c.event1Maps) && mapLinks[1]) {
      mapLinks[1].setAttribute("href", c.event2Maps || c.event1Maps);
    }
    if ((c.event2Maps || c.event1Maps) && mapLinks[2]) {
      mapLinks[2].setAttribute("href", c.event2Maps || c.event1Maps);
    }

    // Update event cards generically when custom event fields are filled
    const cards = [
      ...acara.querySelectorAll(
        ".quarter-ticket-card, .event-card, .acara-card, .session-card, .schedule-card, .tl-card, article"
      )
    ];
    const events = [
      {
        title: c.event1Title,
        date: c.event1Date || client.eventDate,
        time: c.event1Time,
        venue: c.event1Venue || client.venue,
        addr: c.event1Address
      },
      {
        title: c.event2Title,
        date: c.event2Date || client.eventDate,
        time: c.event2Time,
        venue: c.event2Venue || client.venue,
        addr: c.event2Address
      }
    ];

    // If only 2 events filled on a 2-or-3 card layout, update matching cards
    const startIdx = cards.length === 3 ? 1 : 0;
    events.forEach((ev, i) => {
      const card = cards[startIdx + i] || cards[i];
      if (!card) return;
      if (ev.title) {
        const h = card.querySelector("h3, h4, .event-title, .ticket-title, .session-title");
        if (h) h.textContent = ev.title;
      }
      if (ev.venue) {
        const vEl = card.querySelector(".event-venue, .ticket-venue, .acara-venue, .venue-name, strong.venue");
        if (vEl) vEl.textContent = ev.venue;
      }
      if (ev.addr) {
        const aEl = card.querySelector(".event-address, .ticket-addr, .acara-addr, .venue-addr");
        if (aEl) aEl.textContent = ev.addr;
      }
      if (ev.time) {
        const tEl = card.querySelector(".event-time, .ticket-time, .acara-time, .session-time");
        if (tEl) tEl.textContent = ev.time;
      }
    });
  }

  function hydratePhotos(profile, c) {
    const coverUrl = resolveUrl(c.coverPhoto);
    const coupleUrl = resolveUrl(c.couplePhoto);
    const groomUrl = resolveUrl(c.groomPhoto);
    const brideUrl = resolveUrl(c.bridePhoto);

    document.querySelectorAll("img").forEach((img) => {
      const src = (img.getAttribute("src") || "").toLowerCase();
      if (groomUrl && profile.groomImgs?.some((k) => src.includes(k))) {
        img.src = groomUrl;
      } else if (brideUrl && profile.brideImgs?.some((k) => src.includes(k))) {
        img.src = brideUrl;
      } else if (coupleUrl && profile.coupleImgs?.some((k) => src.includes(k))) {
        img.src = coupleUrl;
      } else if (coverUrl && profile.coverImgs?.some((k) => src.includes(k))) {
        img.src = coverUrl;
      }
    });

    if (coverUrl) {
      const bgTargets = [
        document.getElementById("coverOverlay"),
        document.getElementById("desktopParallaxBg")
      ].filter(Boolean);
      bgTargets.forEach((el) => {
        if (getComputedStyle(el).backgroundImage !== "none") {
          el.style.backgroundImage = `linear-gradient(rgba(10,10,14,0.45), rgba(10,10,14,0.6)), url("${coverUrl}")`;
        }
      });
    }

    // Gallery photos array (optional) — sync each visual group independently so slides, thumbs, and grid stay aligned 1-to-1
    const galList = Array.isArray(c.galleryPhotos)
      ? c.galleryPhotos.map(resolveUrl).filter(Boolean)
      : [];
    if (galList.length) {
      const galSec = document.getElementById("galeri");
      if (galSec) {
        const groups = [
          ".ph-slide img",
          ".ph-thumb img",
          ".sheet-cell img",
          ".gal-item img, .gallery-card img, .mosaic-card img"
        ];
        groups.forEach((sel) => {
          const imgs = [...galSec.querySelectorAll(sel)];
          imgs.forEach((img, i) => {
            const nextSrc = galList[i % galList.length];
            img.src = nextSrc;
            if (img.dataset && img.dataset.full) img.dataset.full = nextSrc;
          });
        });
      }
    }

    // Cover Video & Gallery Video Slideshow URLs (TM-07 / TM-08)
    const coverVidUrl = resolveUrl(c.coverVideo);
    if (coverVidUrl) {
      document.querySelectorAll("#coverVideo, .desk-bg-video").forEach((v) => {
        v.src = coverVidUrl;
        v.load?.();
        v.play?.().catch(() => {});
      });
    }
    const vidList = Array.isArray(c.galleryVideos)
      ? c.galleryVideos.map(resolveUrl).filter(Boolean)
      : [];
    if (vidList.length) {
      const vidViewport = document.querySelector("#videoSlideshow .video-viewport");
      const vidTabs = document.getElementById("vidTabs");
      const vidPrev = document.getElementById("vidPrevBtn");
      const vidNext = document.getElementById("vidNextBtn");
      const vidCounter = document.getElementById("vidCounterTxt");
      const singleLbl = document.getElementById("vidSingleLabel");

      if (vidList.length === 1) {
        // Single video mode: show only 1 video and hide all slide arrows/tabs/counter
        const slides = [...document.querySelectorAll("#videoSlideshow .vid-slide")];
        slides.forEach((sl, i) => {
          if (i === 0) {
            sl.classList.add("is-active");
            const v = sl.querySelector("video");
            if (v) { v.src = vidList[0]; v.load?.(); v.play?.().catch(() => {}); }
            const badge = sl.querySelector(".vid-top-badge");
            if (badge) badge.style.display = "none";
          } else {
            sl.remove();
          }
        });
        if (vidTabs) vidTabs.hidden = true;
        if (vidPrev) vidPrev.hidden = true;
        if (vidNext) vidNext.hidden = true;
        if (vidCounter) vidCounter.hidden = true;
        if (singleLbl) singleLbl.hidden = false;
      } else if (vidViewport) {
        // Multi-video mode: ensure enough slides & show slide controls
        let slides = [...vidViewport.querySelectorAll(".vid-slide")];
        const firstSlide = slides[0];
        while (slides.length < vidList.length && firstSlide) {
          const clone = firstSlide.cloneNode(true);
          clone.classList.remove("is-active");
          vidViewport.insertBefore(clone, vidPrev || null);
          slides.push(clone);
        }
        slides.forEach((sl, i) => {
          if (i < vidList.length) {
            const v = sl.querySelector("video");
            if (v) { v.src = vidList[i]; v.load?.(); }
          } else {
            sl.remove();
          }
        });
        if (vidPrev) vidPrev.hidden = false;
        if (vidNext) vidNext.hidden = false;
        if (vidCounter) { vidCounter.hidden = false; vidCounter.textContent = `01 / ${String(vidList.length).padStart(2, "0")}`; }
        if (singleLbl) singleLbl.hidden = true;
        if (vidTabs) {
          vidTabs.hidden = false;
          vidTabs.innerHTML = vidList
            .map((_, i) => `<button type="button" class="vid-tab-btn ${i === 0 ? "is-active" : ""}" data-vid-idx="${i}">Film 0${i + 1}</button>`)
            .join("");
        }
      }
    }
  }

  function hydrateClientContent(client) {
    if (!client) return;
    const tplKey = detectTemplateKey();
    const profile = PROFILES[tplKey] || {};
    const c = client.content || {};
    const { groomShort, brideShort, displayCouple } = parseClientNames(client);

    if (client.ogTitle || displayCouple) {
      document.title = client.ogTitle || `The Wedding of ${displayCouple}`;
    }

    const reps = [];
    if (displayCouple && profile.coupleDisplay) {
      profile.coupleDisplay.forEach((from) => reps.push({ from, to: displayCouple }));
    }
    if (c.groomFull && profile.groomFull) {
      profile.groomFull.forEach((from) => reps.push({ from, to: c.groomFull }));
    } else if (groomShort && profile.groomFull) {
      profile.groomFull.forEach((from) => reps.push({ from, to: groomShort }));
    }
    if (c.brideFull && profile.brideFull) {
      profile.brideFull.forEach((from) => reps.push({ from, to: c.brideFull }));
    } else if (brideShort && profile.brideFull) {
      profile.brideFull.forEach((from) => reps.push({ from, to: brideShort }));
    }
    if (groomShort && profile.groomShort) {
      profile.groomShort.forEach((from) => reps.push({ from, to: groomShort, exact: true }));
    }
    if (brideShort && profile.brideShort) {
      profile.brideShort.forEach((from) => reps.push({ from, to: brideShort, exact: true }));
    }
    if (c.groomParents && profile.groomParents) {
      profile.groomParents.forEach((from) => reps.push({ from, to: c.groomParents }));
    }
    if (c.brideParents && profile.brideParents) {
      profile.brideParents.forEach((from) => reps.push({ from, to: c.brideParents }));
    }
    if (c.groomIg && profile.groomIg) {
      profile.groomIg.forEach((from) => reps.push({ from, to: c.groomIg }));
    }
    if (c.brideIg && profile.brideIg) {
      profile.brideIg.forEach((from) => reps.push({ from, to: c.brideIg }));
    }
    if (client.eventDate && profile.dates) {
      profile.dates.forEach((from) => reps.push({ from, to: client.eventDate }));
    }

    if (c.giftAddress && profile.giftAddr) {
      profile.giftAddr.forEach((from) => reps.push({ from, to: c.giftAddress }));
    }

    // Acara & Kartu Bank dulu (langsung per kartu agar nama pemilik rekening tidak tertimpa Nama Lengkap Mempelai)
    hydrateEventSection(client, c);
    hydrateBankSection(c);
    replaceTextNodes(document.body, reps);

    // Update parent bio paragraphs inside #mempelai even if template parent text differed
    const mempelai = document.getElementById("mempelai");
    if (mempelai) {
      const parentNodes = [...mempelai.querySelectorAll("p")].filter((p) =>
        /putra|putri/i.test(p.textContent || "")
      );
      if (c.groomParents && parentNodes[0]) parentNodes[0].textContent = c.groomParents;
      if (c.brideParents && parentNodes[1]) parentNodes[1].textContent = c.brideParents;
    }

    // Update data-copy attributes for bank accounts & gift address
    const copyBtns = [...document.querySelectorAll("[data-copy]")];
    const cleanNum = (v) => String(v || "").replace(/\s+/g, "");
    if (c.bank1Number && copyBtns[0]) copyBtns[0].setAttribute("data-copy", cleanNum(c.bank1Number));
    if (c.bank2Number && copyBtns[1]) copyBtns[1].setAttribute("data-copy", cleanNum(c.bank2Number));
    if (c.giftAddress && copyBtns[2]) copyBtns[2].setAttribute("data-copy", c.giftAddress);

    // Update Google Calendar link if present
    document.querySelectorAll('a[href*="calendar.google.com"]').forEach((a) => {
      if (displayCouple) {
        const href = a.getAttribute("href") || "";
        a.setAttribute(
          "href",
          href.replace(/text=[^&]+/, `text=${encodeURIComponent(`The Wedding of ${displayCouple}`)}`)
        );
      }
    });

    // Update Quote if custom quote provided
    if (c.quote) {
      const qEls = document.querySelectorAll(".desk-quote, .showcase-quote, .quote-text, .quote-verse, .capsule-verse-text, .hero-quote, .hero-verse, blockquote");
      if (qEls.length) {
        qEls.forEach((qEl) => { qEl.textContent = c.quote; });
      }
    }

    hydrateGiftAddress(c);
    hydrateCountdown(c.eventDateIso);
    hydratePhotos(profile, c);
    applySectionVisibility(c);
  }

  // =========================================================================
  // LIVE SHARED WISHES & RSVP (/api/wishes?slug=<slug>)
  // =========================================================================
  function formatRelativeTime(iso) {
    if (!iso) return "";
    const diffSec = Math.floor((Date.now() - Date.parse(iso)) / 1000);
    if (Number.isNaN(diffSec) || diffSec < 0) return "Baru saja";
    if (diffSec < 60) return "Baru saja";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)} menit lalu`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} jam lalu`;
    const d = new Date(iso);
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  function showInlineToast(msg) {
    const existing =
      document.getElementById("toast") ||
      document.getElementById("toastMsg") ||
      document.getElementById("toastPill") ||
      document.getElementById("toastBar");
    if (existing) {
      existing.textContent = msg;
      existing.classList.add("show");
      setTimeout(() => existing.classList.remove("show"), 3200);
      return;
    }
    let t = document.getElementById("undangkaLiveToast");
    if (!t) {
      t = document.createElement("div");
      t.id = "undangkaLiveToast";
      t.style.cssText =
        "position:fixed;bottom:84px;left:50%;transform:translateX(-50%);z-index:9999;padding:10px 18px;border-radius:999px;background:#111114;color:#fafafa;border:1px solid rgba(255,255,255,0.2);font-family:Inter,sans-serif;font-size:13px;font-weight:600;box-shadow:0 10px 26px rgba(0,0,0,0.4);";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.style.display = "block";
    clearTimeout(t._timer);
    t._timer = setTimeout(() => (t.style.display = "none"), 3400);
  }

  function initLiveWishes() {
    const form = document.getElementById("rsvpForm") || document.getElementById("wishForm");
    const listEl = document.getElementById("wishesList") || document.getElementById("wishList");
    if (!form || !listEl) return;

    const tplKey = detectTemplateKey();
    const isDark = Boolean(PROFILES[tplKey] && PROFILES[tplKey].darkWish);

    const nameInput = form.querySelector("#rsvpName, #wishName, input[type='text']");
    const msgInput = form.querySelector("#rsvpMsg, #wishMessage, #wishText, #wishMsg, textarea");
    const attendSelect = form.querySelector("#wishAttend, select");
    const pillsWrap = form.querySelector("#statusPills, #attPills");
    const submitBtn = form.querySelector("button[type='submit']");

    function getSelectedStatus() {
      if (attendSelect) return attendSelect.value || "Hadir";
      if (pillsWrap) {
        const activeBtn = pillsWrap.querySelector("button.is-selected, button.active, button[aria-pressed='true']");
        if (activeBtn) {
          return (
            activeBtn.getAttribute("data-status") ||
            activeBtn.getAttribute("data-att") ||
            activeBtn.textContent.trim() ||
            "Hadir"
          );
        }
      }
      return "Hadir";
    }

    // Pre-fill guest name from ?to=...
    const guestParam = params.get("to");
    if (guestParam && nameInput && !nameInput.value) {
      nameInput.value = guestParam;
    }

    function renderWishes(wishes) {
      const countEl = document.getElementById("wishCountPill");
      if (countEl) countEl.textContent = `${wishes.length} Ucapan`;
      const hEl = document.getElementById("countHadir");
      const tEl = document.getElementById("countTidak");
      if (hEl || tEl) {
        const hadirCount = wishes.filter((w) => w.status === "Hadir").length;
        if (hEl) hEl.textContent = String(hadirCount);
        if (tEl) tEl.textContent = String(wishes.length - hadirCount);
      }

      if (!wishes.length) {
        listEl.innerHTML = `<div style="padding:20px;text-align:center;font-size:13px;opacity:0.75;border-radius:12px;border:1px dashed currentColor;">Belum ada ucapan. Jadilah yang pertama mengirim doa restu.</div>`;
        return;
      }

      const bg = isDark ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.82)";
      const border = isDark ? "rgba(255,255,255,0.14)" : "rgba(15,23,42,0.12)";
      const textCol = isDark ? "#f7f3ed" : "#1e293b";
      const mutedCol = isDark ? "rgba(247,243,237,0.68)" : "rgba(30,41,59,0.65)";

      listEl.innerHTML = wishes
        .map((w) => {
          const badgeBg =
            w.status === "Tidak Hadir"
              ? "rgba(239,68,68,0.16)"
              : w.status === "Doa Restu"
                ? "rgba(168,85,247,0.18)"
                : w.status === "Masih Ragu"
                  ? "rgba(245,158,11,0.16)"
                  : "rgba(34,197,94,0.16)";
          const badgeCol =
            w.status === "Tidak Hadir"
              ? isDark ? "#fca5a5" : "#991b1b"
              : w.status === "Doa Restu"
                ? isDark ? "#e9d5ff" : "#6b21a8"
                : w.status === "Masih Ragu"
                  ? isDark ? "#fde68a" : "#92400e"
                  : isDark ? "#86efac" : "#166534";
          return `
            <article style="padding:14px 16px;border-radius:14px;background:${bg};border:1px solid ${border};margin-bottom:10px;text-align:left;color:${textCol};">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <strong style="font-size:14px;color:${textCol};">${escapeHtml(w.name)}</strong>
                <span style="font-size:11px;font-weight:600;padding:3px 9px;border-radius:999px;background:${badgeBg};color:${badgeCol};">${escapeHtml(w.status || "Hadir")}</span>
              </div>
              <p style="margin:0;font-size:13px;line-height:1.55;color:${textCol};opacity:0.92;">${escapeHtml(w.msg)}</p>
              <div style="margin-top:6px;font-size:11px;color:${mutedCol};">${escapeHtml(formatRelativeTime(w.createdAt))}</div>
            </article>`;
        })
        .join("");
    }

    async function loadWishes() {
      try {
        const res = await fetch(`/api/wishes?slug=${encodeURIComponent(clientSlug)}`, { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (json && json.ok && Array.isArray(json.wishes)) {
          renderWishes(json.wishes);
        }
      } catch {}
    }

    // Intercept submit in CAPTURE phase on document so the original <form> node
    // (and its scroll-reveal IntersectionObserver + pill handlers) stays 100% intact!
    document.addEventListener(
      "submit",
      async (e) => {
        if (e.target !== form) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        e.stopPropagation();

        const name = (nameInput?.value || "").trim();
        const msg = (msgInput?.value || "").trim();
        const status = getSelectedStatus();

        if (name.length < 2 || msg.length < 2) {
          showInlineToast("Isi nama dan ucapan minimal 2 karakter.");
          return;
        }

        const origBtnText = submitBtn ? submitBtn.textContent : "";
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Mengirim ucapan...";
        }

        try {
          const res = await fetch(`/api/wishes?slug=${encodeURIComponent(clientSlug)}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, status, msg })
          });
          const json = await res.json().catch(() => ({}));
          if (res.ok && json && json.ok && Array.isArray(json.wishes)) {
            renderWishes(json.wishes);
            if (msgInput) msgInput.value = "";
            showInlineToast("Terima kasih! Ucapan Anda berhasil terkirim.");
          } else {
            showInlineToast(json.error || "Gagal mengirim ucapan. Coba lagi.");
          }
        } catch {
          showInlineToast("Koneksi gagal. Periksa internet lalu coba lagi.");
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = origBtnText;
          }
        }
      },
      true
    );

    loadWishes();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") loadWishes();
    });
  }

  function notifyHydrated() {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: "UNDANGKA_HYDRATED", slug: clientSlug }, "*");
      }
    } catch {}
  }

  async function boot() {
    // Always wire live server wishes immediately
    initLiveWishes();
    await loadSchema();

    // 1. If parent page was served live by /api/u, hydrate immediately & reveal iframe with zero demo-name flash
    let parentClient = null;
    let parentIsLive = false;
    try {
      parentClient = window.parent && window.parent.__UNDANGKA_CLIENT__;
      parentIsLive = Boolean(window.parent && window.parent.__UNDANGKA_CLIENT_LIVE__);
    } catch {}

    if (parentIsLive && parentClient && String(parentClient.slug || "").toLowerCase() === clientSlug) {
      hydrateClientContent(parentClient);
      requestAnimationFrame(() => notifyHydrated());
      return;
    }

    // 2. Otherwise (e.g. statically generated /u/<slug>/index.html), fetch latest live client FIRST
    //    so newly saved edits take effect immediately without stale double-replacement.
    try {
      const res = await fetch(`/api/u?slug=${encodeURIComponent(clientSlug)}&format=json`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (json && json.ok && json.client) {
          hydrateClientContent(json.client);
          requestAnimationFrame(() => notifyHydrated());
          return;
        }
      }
    } catch {}

    // 3. Offline / Laragon static fallback
    if (parentClient && String(parentClient.slug || "").toLowerCase() === clientSlug) {
      hydrateClientContent(parentClient);
    }
    requestAnimationFrame(() => notifyHydrated());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
