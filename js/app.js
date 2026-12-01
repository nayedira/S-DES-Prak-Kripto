const $ = id => document.getElementById(id);

const mode = $("mode"), msg = $("message"), key = $("key"), traceList = $("trace-list"), cmode = $("cipher-mode"), iv = $("iv");

const IDLE = "Pilih Enkripsi atau Dekripsi untuk melihat hasil dan tahapan prosesnya.";
let lastTrace = [];

function setNotice(t, ok) {
  $("notice").textContent = t;
  $("notice").className = ok ? "notice ok" : "notice";
}

function updateInputUI() {
  const m = mode.value;

  $("message-label").textContent = m === "text" ? "Teks asli" : m === "hex" ? "Byte heksadesimal" : "Biner (blok 8-bit)";
  msg.placeholder = m === "text" ? "Masukkan teks yang ingin dienkripsi…" : m === "hex" ? "Contoh: 4A 7F 02" : "Contoh: 01000010 (kelipatan 8 bit)";
}

mode.addEventListener("change", updateInputUI);

cmode.addEventListener("change", () => {
  $("iv-row").hidden = cmode.value !== "cbc";
});

$("random-iv").addEventListener("click", () => {
  const b = new Uint8Array(1);
  crypto.getRandomValues(b);
  iv.value = b[0].toString(2).padStart(8, "0");
});

function valid(operation) {
  const k = key.value.trim();

  if (!/^([01]){10}$/.test(k)) {
    showStatus("Kunci harus tepat 10 bit (0 dan 1)");
    return false;
  }

  if (!msg.value.trim()) {
    showStatus("Masukan tidak boleh kosong");
    return false;
  }

  if (mode.value === "text" && operation === "decrypt") {
    showStatus("Gunakan format Hex atau Biner");
    setNotice("Ciphertext berupa data byte, bukan teks biasa. Ubah format masukan ke Hex atau Biner untuk dekripsi.");
    return false;
  }

  const c = msg.value.replace(/\s+/g, "");

  if (mode.value === "binary" && !(/^([01])+$/.test(c) && c.length % 8 === 0)) {
    showStatus("Data biner harus berupa kelipatan 8 bit");
    return false;
  }

  if (mode.value === "hex" && !(/^[0-9a-fA-F]+$/.test(c) && c.length % 2 === 0)) {
    showStatus("Format Hex harus berpasangan (2 digit per byte)");
    return false;
  }

  if (cmode.value === "cbc" && !/^([01]){8}$/.test(iv.value.trim())) {
    showStatus("IV harus tepat 8 bit");
    return false;
  }

  return true;
}

function showStatus(t) {
  $("status").textContent = t;
}

function vectorNote(result, operation) {
  const list = (window.SDES && window.SDES.vectors) || [];

  if (mode.value !== "binary" || cmode.value !== "ecb") return "";

  const input = msg.value.replace(/\s+/g, "");
  const out = result.binary.replace(/\s+/g, "");
  const k = key.value.trim();

  const v = list.find(v =>
    v.key === k &&
    (operation === "encrypt"
      ? v.pt === input && v.ct === out
      : v.ct === input && v.pt === out)
  );

  return v ? ` ✓ Sesuai dengan vektor uji: ${v.name}.` : "";
}

function render(result, operation) {
  if (!result || typeof result !== "object") {
    throw new Error("Engine result must be an object");
  }

  $("output-label").textContent = operation === "encrypt" ? "Ciphertext" : "Teks asli";
  $("output").textContent = result.output ?? "—";
  $("binary-result").textContent = result.binary ?? "—";
  $("hex-result").textContent = result.hex ?? "—";
  $("k1").textContent = result.k1 ?? "—";
  $("k2").textContent = result.k2 ?? "—";

  setNotice("Perhitungan berhasil dilakukan oleh mesin S-DES." + (result.iv ? ` IV yang digunakan: ${result.iv}.` : "") + vectorNote(result, operation), true);

  lastTrace = result.trace || [];
  renderTrace(lastTrace);
  showStatus("Selesai");
}

function renderTrace(items) {
  if (!items.length) {
    traceList.innerHTML = '<div class="empty"><div class="empty-symbol">⌘</div><b>Jejak proses akan tampil di sini</b><p>Jalankan enkripsi atau dekripsi untuk melihat pembangkitan kunci dan kedua putaran.</p></div>';
    $("trace-summary").textContent = "Belum ada jejak proses";
    $("expand").textContent = "Buka semua tahapan";
    return;
  }

  $("trace-summary").textContent = `${items.length} trace stages`;

  traceList.innerHTML = items.map((step, i) =>
    `<article class="trace-item">
      <button class="trace-toggle" aria-expanded="false">
        <span>${String(i + 1).padStart(2, "0")} · ${escapeHtml(step.title || "Step " + (i + 1))}</span>
        <span>＋</span>
      </button>
      <div class="trace-detail">
        ${typeof step.detail === "string"
          ? `<pre>${escapeHtml(step.detail)}</pre>`
          : escapeHtml(JSON.stringify(step.detail, null, 2))}
      </div>
    </article>`
  ).join("");

  traceList.querySelectorAll(".trace-toggle").forEach(b =>
    b.addEventListener("click", () => {
      const item = b.parentElement;
      item.classList.toggle("open");
      b.setAttribute("aria-expanded", item.classList.contains("open"));
      b.lastElementChild.textContent = item.classList.contains("open") ? "−" : "＋";
    })
  );

  $("expand").textContent = "Buka semua tahapan";
}

function escapeHtml(v) {
  return String(v).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

function run(operation) {
  if (!valid(operation)) return;

  const engine = window.SDES;

  if (!engine || typeof engine[operation] !== "function") {
    showStatus("Mesin S-DES tidak terhubung");
    setNotice("Mesin S-DES tidak ditemukan. Pastikan file js/sdes.js dimuat sebelum js/app.js.");
    return;
  }

  try {
    const input = mode.value === "text" ? msg.value : msg.value.trim();

    const result = engine[operation](
      input,
      key.value.trim(),
      mode.value,
      { cipherMode: cmode.value, iv: iv.value.trim() }
    );

    render(result, operation);
  } catch (e) {
    showStatus("Terjadi kesalahan");
    setNotice(e.message || "Something went wrong");
  }
}

$("encrypt").addEventListener("click", () => run("encrypt"));
$("decrypt").addEventListener("click", () => run("decrypt"));

$("clear").addEventListener("click", () => {
  msg.value = "";
  key.value = "";
  iv.value = "";

  $("output").textContent = "—";
  $("binary-result").textContent = "—";
  $("hex-result").textContent = "—";
  $("k1").textContent = "—";
  $("k2").textContent = "—";

  lastTrace = [];
  renderTrace([]);
  showStatus("Menunggu masukan");
  setNotice(IDLE);
});

document.querySelectorAll("[data-vec]").forEach(b =>
  b.addEventListener("click", () => {
    const v = (window.SDES && window.SDES.vectors || [])[Number(b.dataset.vec)];

    if (!v) return;

    mode.value = "binary";
    updateInputUI();
    cmode.value = "ecb";
    $("iv-row").hidden = true;

    msg.value = v.pt;
    key.value = v.key;

    showStatus("Contoh uji dimuat");
    setNotice(`${v.name}: plaintext ${v.pt} + key ${v.key} akan menghasilkan ciphertext ${v.ct}. Klik Enkripsi (atau tempel ciphertext lalu klik Dekripsi).`);
  })
);

$("copy").addEventListener("click", async () => {
  const v = $("output").textContent;

  if (v === "—") return;

  try {
    await navigator.clipboard.writeText(v);
    $("copy").textContent = "Tersalin";
    setTimeout(() => $("copy").textContent = "Salin", 1000);
  } catch {
    $("copy").textContent = "Salin failed";
  }
});

$("expand").addEventListener("click", () => {
  const items = traceList.querySelectorAll(".trace-item");

  if (!items.length) return;

  const expand = [...items].some(x => !x.classList.contains("open"));

  items.forEach(x => {
    x.classList.toggle("open", expand);
    x.querySelector("button").setAttribute("aria-expanded", expand);
    x.querySelector("button").lastElementChild.textContent = expand ? "−" : "＋";
  });

  $("expand").textContent = expand ? "Tutup semua tahapan" : "Buka semua tahapan";
});

$("burger").addEventListener("click", () =>
  $("drawer").classList.toggle("on")
);

$("drawer").querySelectorAll("a").forEach(a =>
  a.addEventListener("click", () =>
    $("drawer").classList.remove("on")
  )
);

updateInputUI();
renderTrace([]);
setNotice(IDLE);