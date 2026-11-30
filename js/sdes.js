(function (global) {
  "use strict";

  // Tabel standar S-DES
  const P10 = [3, 5, 2, 7, 4, 10, 1, 9, 8, 6];
  const P8 = [6, 3, 7, 4, 8, 5, 10, 9];
  const IP = [2, 6, 3, 1, 4, 8, 5, 7];
  const IP_INV = [4, 1, 3, 5, 7, 2, 8, 6];
  const EP = [4, 1, 2, 3, 2, 3, 4, 1];
  const P4 = [2, 4, 3, 1];
  const S0 = [[1, 0, 3, 2], [3, 2, 1, 0], [0, 2, 1, 3], [3, 1, 3, 2]];
  const S1 = [[0, 1, 2, 3], [2, 0, 1, 3], [3, 0, 1, 0], [2, 1, 0, 3]];

  const vectors = [
    { name: "Slide Pertemuan 8 (B, key y+01)", pt: "01000010", key: "0111100101", ct: "10100111" },
    { name: "Contoh umum S-DES (K1=10100100, K2=01000011)", pt: "10010111", key: "1010000010", ct: "00111000" }
  ];

  // Helper bit
  const permute = (bits, table) => table.map(i => bits[i - 1]).join("");
  const rotl = (bits, n) => bits.slice(n) + bits.slice(0, n);
  const xor = (a, b) => { let r = ""; for (let i = 0; i < a.length; i++) r += a[i] === b[i] ? "0" : "1"; return r; };
  const byteToBits = b => b.toString(2).padStart(8, "0");
  const bitsToByte = s => parseInt(s, 2);
  const sp4 = s => s.slice(0, 4) + " " + s.slice(4);
  const toHex = arr => arr.map(b => b.toString(16).padStart(2, "0").toUpperCase()).join(" ");
  const toBin = arr => arr.map(byteToBits).join(" ");
  const row = (label, val) => label.padEnd(30) + ": " + val;
  const pushStage = (stages, title, lines) => { if (stages) stages.push({ title, detail: lines.join("\n") }); };

  // Pembangkitan kunci
  function generateKeys(key, stages) {
    const p10 = permute(key, P10);
    const l0 = p10.slice(0, 5), r0 = p10.slice(5);
    const l1 = rotl(l0, 1), r1 = rotl(r0, 1);
    const k1 = permute(l1 + r1, P8);
    const l2 = rotl(l1, 2), r2 = rotl(r1, 2);
    const k2 = permute(l2 + r2, P8);

    pushStage(stages, "Key generation (K1 & K2)", [
      row("Key (10 bit)", key),
      row("P10 (3 5 2 7 4 10 1 9 8 6)", p10),
      row("Split", `L = ${l0} | R = ${r0}`),
      row("LS-1 (geser kiri 1)", `L = ${l1} | R = ${r1}`),
      row("P8 (6 3 7 4 8 5 10 9)", `${l1 + r1} -> K1 = ${k1}`),
      row("LS-2 (geser kiri 2 lagi)", `L = ${l2} | R = ${r2}`),
      row("P8 (6 3 7 4 8 5 10 9)", `${l2 + r2} -> K2 = ${k2}`)
    ]);

    return { k1, k2 };
  }

  // S-box
  function sbox(bits4, S) {
    const row = bits4[0] + bits4[3];
    const col = bits4[1] + bits4[2];
    const r = parseInt(row, 2), c = parseInt(col, 2);
    const v = S[r][c];

    return { row, col, r, c, v, out: v.toString(2).padStart(2, "0") };
  }

  // Satu putaran Feistel
  function fK(x, k, title, kname, stages) {
    const L = x.slice(0, 4), R = x.slice(4);
    const ep = permute(R, EP);
    const t = xor(ep, k);
    const a = sbox(t.slice(0, 4), S0), b = sbox(t.slice(4), S1);
    const sOut = a.out + b.out;
    const p4 = permute(sOut, P4);
    const left = xor(L, p4);

    pushStage(stages, title, [
      row("Input", `${sp4(x)}   (L = ${L}, R = ${R})`),
      row("EP(R)  (4 1 2 3 2 3 4 1)", ep),
      row(kname, k),
      row(`EP(R) XOR ${kname}`, `${t}   -> ${t.slice(0, 4)} | ${t.slice(4)}`),
      row(`S0 input ${t.slice(0, 4)}`, `baris(b1b4)=${a.row}(${a.r}), kolom(b2b3)=${a.col}(${a.c}) -> S0[${a.r}][${a.c}] = ${a.v} = ${a.out}`),
      row(`S1 input ${t.slice(4)}`, `baris(b1b4)=${b.row}(${b.r}), kolom(b2b3)=${b.col}(${b.c}) -> S1[${b.r}][${b.c}] = ${b.v} = ${b.out}`),
      row("S0 || S1", sOut),
      row("P4 (2 4 3 1)", p4),
      row("L XOR P4", `${L} XOR ${p4} = ${left}`),
      row("Output fK", `${left} ${R}   (kiri = L XOR P4, kanan = R tetap)`)
    ]);

    return left + R;
  }

  // Proses satu blok 8 bit
  function cryptBlock(bits, first, second, stages) {
    const ip = permute(bits, IP);

    pushStage(stages, "Initial Permutation (IP)", [
      row("Input 8 bit", bits),
      row("IP (2 6 3 1 4 8 5 7)", sp4(ip))
    ]);

    const r1 = fK(ip, first[0], `Round 1 : fK dengan ${first[1]}`, first[1], stages);
    const sw = r1.slice(4) + r1.slice(0, 4);

    pushStage(stages, "Switch (SW)", [
      row("Sebelum SW", sp4(r1)),
      row("Sesudah SW (tukar kiri-kanan)", sp4(sw))
    ]);

    const r2 = fK(sw, second[0], `Round 2 : fK dengan ${second[1]}`, second[1], stages);
    const out = permute(r2, IP_INV);

    pushStage(stages, "Inverse Permutation (IP-1)", [
      row("Input", sp4(r2)),
      row("IP-1 (4 1 3 5 7 2 8 6)", out)
    ]);

    return out;
  }

  // Parsing dan validasi input
  function parseInput(input, format, op) {
    if (format === "text") {
      if (op === "decrypt") throw new Error("Decrypt needs Hex or Binary input (ciphertext is not plain text).");
      if (!input.length) throw new Error("Input cannot be empty");
      return Array.from(new TextEncoder().encode(input));
    }

    const clean = input.replace(/\s+/g, "");
    if (!clean) throw new Error("Input cannot be empty");

    if (format === "hex") {
      if (!/^[0-9a-fA-F]+$/.test(clean) || clean.length % 2) throw new Error("Hex input must contain whole bytes (pairs of 0-9 / A-F)");
      const out = [];

      for (let i = 0; i < clean.length; i += 2) out.push(parseInt(clean.slice(i, i + 2), 16));

      return out;
    }

    if (format === "binary") {
      if (!/^[01]+$/.test(clean) || clean.length % 8) throw new Error("Binary input must be a multiple of 8 bits (0 or 1)");
      const out = [];

      for (let i = 0; i < clean.length; i += 8) out.push(parseInt(clean.slice(i, i + 8), 2));

      return out;
    }

    throw new Error("Unknown input format: " + format);
  }

  function bytesToText(arr) {
    try {
      const t = new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(arr));
      return /[\u0000-\u0008\u000E-\u001F\u007F]/.test(t) ? null : t;
    } catch (e) { return null; }
  }

  // Proses utama
  function run(op, input, key, format, opts) {
    opts = opts || {};
    key = String(key).trim();

    if (!/^[01]{10}$/.test(key)) throw new Error("Key must be exactly 10 bits");

    const cmode = String(opts.cipherMode || "ecb").toLowerCase();
    let iv = null;

    if (cmode === "cbc") {
      iv = String(opts.iv || "").trim();
      if (!/^[01]{8}$/.test(iv)) throw new Error("CBC needs an IV of exactly 8 bits");
    } else if (cmode !== "ecb") throw new Error("Unknown block mode: " + cmode);

    const bytes = parseInput(String(input), format, op);
    const enc = op === "encrypt";
    const stages = [];
    const kstages = [];
    const { k1, k2 } = generateKeys(key, kstages);
    const order = enc ? [[k1, "K1"], [k2, "K2"]] : [[k2, "K2"], [k1, "K1"]];

    const first = bytes[0];
    const printable = first >= 32 && first < 127 ? ` ('${String.fromCharCode(first)}')` : "";

    pushStage(stages, "Input & parameters", [
      row("Operasi", enc ? "Enkripsi" : "Dekripsi"),
      row("Format input", format),
      row("Mode blok", cmode.toUpperCase() + (iv ? "   IV = " + iv : "")),
      row("Jumlah blok (1 byte)", bytes.length),
      row("Blok pertama (dirinci)", `${byteToBits(first)} = 0x${first.toString(16).padStart(2, "0").toUpperCase()} = ${first}${printable}`),
      row("Kunci", key)
    ]);

    kstages.forEach(s => stages.push(s));

    const outBytes = [];
    const rows = [];
    let prev = iv !== null ? parseInt(iv, 2) : null;

    for (let i = 0; i < bytes.length; i++) {
      const st = i === 0 ? stages : null;
      let res;

      if (enc) {
        let x = byteToBits(bytes[i]);

        if (cmode === "cbc") {
          const mixed = xor(x, byteToBits(prev));

          pushStage(st, "CBC : Plaintext XOR IV", [
            row("Plaintext", x),
            row(i === 0 ? "IV" : "Ciphertext sebelumnya", byteToBits(prev)),
            row("Hasil XOR (masuk S-DES)", mixed)
          ]);

          x = mixed;
        }

        res = bitsToByte(cryptBlock(x, order[0], order[1], st));
        prev = res;
      } else {
        const c = byteToBits(bytes[i]);
        let d = cryptBlock(c, order[0], order[1], st);

        if (cmode === "cbc") {
          const plain = xor(d, byteToBits(prev));

          pushStage(st, "CBC : Hasil dekripsi XOR IV", [
            row("Hasil S-DES", d),
            row(i === 0 ? "IV" : "Ciphertext sebelumnya", byteToBits(prev)),
            row("Plaintext", plain)
          ]);

          d = plain;
        }

        res = bitsToByte(d);
        prev = bytes[i];
      }

      outBytes.push(res);
      rows.push(`#${String(i + 1).padStart(2, "0")}  ${byteToBits(bytes[i])} -> ${byteToBits(res)}`);
    }

    const MAX = 32;

    pushStage(stages, `Result (${bytes.length} block${bytes.length > 1 ? "s" : ""})`,
      rows.slice(0, MAX).concat(rows.length > MAX ? [`... ${rows.length - MAX} more block(s)`] : []));

    let output;

    if (enc) output = format === "binary" ? toBin(outBytes) : toHex(outBytes);
    else if (format === "binary") output = toBin(outBytes);
    else {
      const t = bytesToText(outBytes);
      output = t !== null ? t : toHex(outBytes);
    }

    const result = { output, binary: toBin(outBytes), hex: toHex(outBytes), k1, k2, trace: stages };

    if (iv !== null) result.iv = iv;

    return result;
  }

  // Pengujian
  function selfTest() {
    const results = [];

    vectors.forEach(v => {
      const { k1, k2 } = generateKeys(v.key);
      const ct = cryptBlock(v.pt, [k1, "K1"], [k2, "K2"]);
      const pt = cryptBlock(v.ct, [k2, "K2"], [k1, "K1"]);

      results.push({ name: v.name, pass: ct === v.ct && pt === v.pt });
    });

    let rt = true;
    const key = "0111100101";

    for (let b = 0; b < 256; b++) {
      for (const cm of ["ecb", "cbc"]) {
        const o = { cipherMode: cm, iv: "10110010" };
        const hex = run("encrypt", byteToBits(b), key, "binary", o).hex;

        if (parseInt(run("decrypt", hex, key, "hex", o).hex, 16) !== b) rt = false;
      }
    }

    results.push({ name: "Round-trip 256 byte (ECB & CBC)", pass: rt });

    return { ok: results.every(r => r.pass), results };
  }

  global.SDES = {
    encrypt: (input, key, format, opts) => run("encrypt", input, key, format, opts),
    decrypt: (input, key, format, opts) => run("decrypt", input, key, format, opts),
    generateKeys: key => generateKeys(key),
    vectors,
    selfTest
  };
})(typeof window !== "undefined" ? window : globalThis);