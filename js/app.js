const $ = id => document.getElementById(id);

const mode = $("mode"), msg = $("message"), key = $("key"), traceList = $("trace-list"), cmode = $("cipher-mode"), iv = $("iv");

const IDLE = "Press Encrypt or Decrypt to see the result and the full step-by-step trace.";
let lastTrace = [];

function setNotice(t, ok) {
  $("notice").textContent = t;
  $("notice").className = ok ? "notice ok" : "notice";
}

function updateInputUI() {
  const m = mode.value;

  $("message-label").textContent = m === "text" ? "Plaintext" : m === "hex" ? "Hex bytes" : "Binary (8-bit blocks)";
  msg.placeholder = m === "text" ? "Enter plaintext…" : m === "hex" ? "e.g. 4A 7F 02 (plaintext to encrypt, or ciphertext to decrypt)" : "e.g. 01000010 (multiples of 8 bits)";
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
    showStatus("Key must be exactly 10 bits");
    return false;
  }

  if (!msg.value.trim()) {
    showStatus("Input cannot be empty");
    return false;
  }

  if (mode.value === "text" && operation === "decrypt") {
    showStatus("Use Hex or Binary");
    setNotice("Ciphertext is raw bytes, not plain text. Switch Input format to Hex or Binary to decrypt.");
    return false;
  }

  const c = msg.value.replace(/\s+/g, "");

  if (mode.value === "binary" && !(/^([01])+$/.test(c) && c.length % 8 === 0)) {
    showStatus("Binary must be a multiple of 8 bits");
    return false;
  }

  if (mode.value === "hex" && !(/^[0-9a-fA-F]+$/.test(c) && c.length % 2 === 0)) {
    showStatus("Hex must be whole bytes (pairs)");
    return false;
  }

  if (cmode.value === "cbc" && !/^([01]){8}$/.test(iv.value.trim())) {
    showStatus("IV must be exactly 8 bits");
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

  return v ? ` ✓ Matches test vector: ${v.name}.` : "";
}

function render(result, operation) {
  if (!result || typeof result !== "object") {
    throw new Error("Engine result must be an object");
  }

  $("output-label").textContent = operation === "encrypt" ? "Ciphertext" : "Plaintext";
  $("output").textContent = result.output ?? "—";
  $("binary-result").textContent = result.binary ?? "—";
  $("hex-result").textContent = result.hex ?? "—";
  $("k1").textContent = result.k1 ?? "—";
  $("k2").textContent = result.k2 ?? "—";

  setNotice("Calculation returned by the S-DES engine." + (result.iv ? ` IV used: ${result.iv}.` : "") + vectorNote(result, operation), true);

  lastTrace = result.trace || [];
  renderTrace(lastTrace);
  showStatus("Completed");
}

function renderTrace(items) {
  if (!items.length) {
    traceList.innerHTML = '<div class="empty"><div class="empty-symbol">⌘</div><b>Your trace will appear here</b><p>Run encryption or decryption to display key generation and both rounds.</p></div>';
    $("trace-summary").textContent = "No trace yet";
    $("expand").textContent = "Expand all";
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

  $("expand").textContent = "Expand all";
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
    showStatus("Engine not connected");
    setNotice("S-DES engine not found. Make sure js/sdes.js is loaded before js/app.js.");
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
    showStatus("Error");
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
  showStatus("Waiting for input");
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

    showStatus("Vector loaded");
    setNotice(`${v.name}: plaintext ${v.pt} + key ${v.key} should give ciphertext ${v.ct}. Press Encrypt (or paste the ciphertext and press Decrypt).`);
  })
);

$("copy").addEventListener("click", async () => {
  const v = $("output").textContent;

  if (v === "—") return;

  try {
    await navigator.clipboard.writeText(v);
    $("copy").textContent = "Copied";
    setTimeout(() => $("copy").textContent = "Copy", 1000);
  } catch {
    $("copy").textContent = "Copy failed";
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

  $("expand").textContent = expand ? "Collapse all" : "Expand all";
});

$("burger").addEventListener("click", () =>
  $("drawer").classList.toggle("open")
);

$("drawer").querySelectorAll("a").forEach(a =>
  a.addEventListener("click", () =>
    $("drawer").classList.remove("open")
  )
);

updateInputUI();
renderTrace([]);
setNotice(IDLE);