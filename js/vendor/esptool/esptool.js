var EsptoolJS = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var bundle_exports = {};
  __export(bundle_exports, {
    ClassicReset: () => fe,
    CustomReset: () => ke,
    ESPError: () => A,
    ESPLoader: () => yi,
    ESPRESSIF_VID: () => Hi,
    HardReset: () => Ge,
    MissingChipIdError: () => E,
    ROM: () => ue,
    SECURITY_INFO_FLAG_MAP: () => Yi,
    TimeoutError: () => t,
    Transport: () => Pe,
    USB_JTAG_SERIAL_PID: () => ki,
    UnexpectedChipIdError: () => i,
    UnexpectedChipMagicError: () => s,
    UnsupportedCommandError: () => e,
    UsbJtagSerialReset: () => Ye,
    WebUSBSerialPort: () => xi,
    bstrToUi8: () => de,
    decodeBase64Data: () => Ke,
    getStubJsonByChipName: () => ye,
    parseIntelHex: () => pi,
    validateCustomResetStringSequence: () => He
  });
  class A extends Error {
    constructor(A2) {
      super(A2), this.name = new.target.name, Object.setPrototypeOf(this, new.target.prototype);
    }
  }
  class t extends A {
  }
  class e extends A {
    constructor(A2 = "unsupported command error") {
      super(A2);
    }
  }
  class i extends A {
    constructor(A2) {
      super(`Unexpected chip ID value ${A2}. Failed to autodetect chip type.`);
    }
  }
  class s extends A {
    constructor(A2) {
      super(`Unexpected CHIP magic value 0x${A2.toString(16)}. Failed to autodetect chip type.`);
    }
  }
  class E extends A {
    constructor(A2 = "Security info command does not contain chip ID. This is expected for ESP32-S2 which doesn't support chip ID in security info.") {
      super(A2);
    }
  }
  /*! pako 2.1.0 https://github.com/nodeca/pako @license (MIT AND Zlib) */
  function a(A2) {
    let t2 = A2.length;
    for (; --t2 >= 0; ) A2[t2] = 0;
  }
  const h = 256;
  const g = 286;
  const n = 30;
  const r = 15;
  const o = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]);
  const C = new Uint8Array([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13]);
  const B = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 3, 7]);
  const w = new Uint8Array([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
  const c = new Array(576);
  a(c);
  const I = new Array(60);
  a(I);
  const _ = new Array(512);
  a(_);
  const F = new Array(256);
  a(F);
  const M = new Array(29);
  a(M);
  const R = new Array(n);
  function l(A2, t2, e2, i2, s2) {
    this.static_tree = A2, this.extra_bits = t2, this.extra_base = e2, this.elems = i2, this.max_length = s2, this.has_stree = A2 && A2.length;
  }
  let D;
  let S;
  let Q;
  function U(A2, t2) {
    this.dyn_tree = A2, this.max_code = 0, this.stat_desc = t2;
  }
  a(R);
  const d = (A2) => A2 < 256 ? _[A2] : _[256 + (A2 >>> 7)];
  const T = (A2, t2) => {
    A2.pending_buf[A2.pending++] = 255 & t2, A2.pending_buf[A2.pending++] = t2 >>> 8 & 255;
  };
  const P = (A2, t2, e2) => {
    A2.bi_valid > 16 - e2 ? (A2.bi_buf |= t2 << A2.bi_valid & 65535, T(A2, A2.bi_buf), A2.bi_buf = t2 >> 16 - A2.bi_valid, A2.bi_valid += e2 - 16) : (A2.bi_buf |= t2 << A2.bi_valid & 65535, A2.bi_valid += e2);
  };
  const O = (A2, t2, e2) => {
    P(A2, e2[2 * t2], e2[2 * t2 + 1]);
  };
  const f = (A2, t2) => {
    let e2 = 0;
    do {
      e2 |= 1 & A2, A2 >>>= 1, e2 <<= 1;
    } while (--t2 > 0);
    return e2 >>> 1;
  };
  const Y = (A2, t2, e2) => {
    const i2 = new Array(16);
    let s2, E2, a2 = 0;
    for (s2 = 1; s2 <= r; s2++) a2 = a2 + e2[s2 - 1] << 1, i2[s2] = a2;
    for (E2 = 0; E2 <= t2; E2++) {
      let t3 = A2[2 * E2 + 1];
      0 !== t3 && (A2[2 * E2] = f(i2[t3]++, t3));
    }
  };
  const G = (A2) => {
    let t2;
    for (t2 = 0; t2 < g; t2++) A2.dyn_ltree[2 * t2] = 0;
    for (t2 = 0; t2 < n; t2++) A2.dyn_dtree[2 * t2] = 0;
    for (t2 = 0; t2 < 19; t2++) A2.bl_tree[2 * t2] = 0;
    A2.dyn_ltree[512] = 1, A2.opt_len = A2.static_len = 0, A2.sym_next = A2.matches = 0;
  };
  const H = (A2) => {
    A2.bi_valid > 8 ? T(A2, A2.bi_buf) : A2.bi_valid > 0 && (A2.pending_buf[A2.pending++] = A2.bi_buf), A2.bi_buf = 0, A2.bi_valid = 0;
  };
  const k = (A2, t2, e2, i2) => {
    const s2 = 2 * t2, E2 = 2 * e2;
    return A2[s2] < A2[E2] || A2[s2] === A2[E2] && i2[t2] <= i2[e2];
  };
  const y = (A2, t2, e2) => {
    const i2 = A2.heap[e2];
    let s2 = e2 << 1;
    for (; s2 <= A2.heap_len && (s2 < A2.heap_len && k(t2, A2.heap[s2 + 1], A2.heap[s2], A2.depth) && s2++, !k(t2, i2, A2.heap[s2], A2.depth)); ) A2.heap[e2] = A2.heap[s2], e2 = s2, s2 <<= 1;
    A2.heap[e2] = i2;
  };
  const K = (A2, t2, e2) => {
    let i2, s2, E2, a2, g2 = 0;
    if (0 !== A2.sym_next) do {
      i2 = 255 & A2.pending_buf[A2.sym_buf + g2++], i2 += (255 & A2.pending_buf[A2.sym_buf + g2++]) << 8, s2 = A2.pending_buf[A2.sym_buf + g2++], 0 === i2 ? O(A2, s2, t2) : (E2 = F[s2], O(A2, E2 + h + 1, t2), a2 = o[E2], 0 !== a2 && (s2 -= M[E2], P(A2, s2, a2)), i2--, E2 = d(i2), O(A2, E2, e2), a2 = C[E2], 0 !== a2 && (i2 -= R[E2], P(A2, i2, a2)));
    } while (g2 < A2.sym_next);
    O(A2, 256, t2);
  };
  const u = (A2, t2) => {
    const e2 = t2.dyn_tree, i2 = t2.stat_desc.static_tree, s2 = t2.stat_desc.has_stree, E2 = t2.stat_desc.elems;
    let a2, h2, g2, n2 = -1;
    for (A2.heap_len = 0, A2.heap_max = 573, a2 = 0; a2 < E2; a2++) 0 !== e2[2 * a2] ? (A2.heap[++A2.heap_len] = n2 = a2, A2.depth[a2] = 0) : e2[2 * a2 + 1] = 0;
    for (; A2.heap_len < 2; ) g2 = A2.heap[++A2.heap_len] = n2 < 2 ? ++n2 : 0, e2[2 * g2] = 1, A2.depth[g2] = 0, A2.opt_len--, s2 && (A2.static_len -= i2[2 * g2 + 1]);
    for (t2.max_code = n2, a2 = A2.heap_len >> 1; a2 >= 1; a2--) y(A2, e2, a2);
    g2 = E2;
    do {
      a2 = A2.heap[1], A2.heap[1] = A2.heap[A2.heap_len--], y(A2, e2, 1), h2 = A2.heap[1], A2.heap[--A2.heap_max] = a2, A2.heap[--A2.heap_max] = h2, e2[2 * g2] = e2[2 * a2] + e2[2 * h2], A2.depth[g2] = (A2.depth[a2] >= A2.depth[h2] ? A2.depth[a2] : A2.depth[h2]) + 1, e2[2 * a2 + 1] = e2[2 * h2 + 1] = g2, A2.heap[1] = g2++, y(A2, e2, 1);
    } while (A2.heap_len >= 2);
    A2.heap[--A2.heap_max] = A2.heap[1], ((A3, t3) => {
      const e3 = t3.dyn_tree, i3 = t3.max_code, s3 = t3.stat_desc.static_tree, E3 = t3.stat_desc.has_stree, a3 = t3.stat_desc.extra_bits, h3 = t3.stat_desc.extra_base, g3 = t3.stat_desc.max_length;
      let n3, o2, C2, B2, w2, c2, I2 = 0;
      for (B2 = 0; B2 <= r; B2++) A3.bl_count[B2] = 0;
      for (e3[2 * A3.heap[A3.heap_max] + 1] = 0, n3 = A3.heap_max + 1; n3 < 573; n3++) o2 = A3.heap[n3], B2 = e3[2 * e3[2 * o2 + 1] + 1] + 1, B2 > g3 && (B2 = g3, I2++), e3[2 * o2 + 1] = B2, o2 > i3 || (A3.bl_count[B2]++, w2 = 0, o2 >= h3 && (w2 = a3[o2 - h3]), c2 = e3[2 * o2], A3.opt_len += c2 * (B2 + w2), E3 && (A3.static_len += c2 * (s3[2 * o2 + 1] + w2)));
      if (0 !== I2) {
        do {
          for (B2 = g3 - 1; 0 === A3.bl_count[B2]; ) B2--;
          A3.bl_count[B2]--, A3.bl_count[B2 + 1] += 2, A3.bl_count[g3]--, I2 -= 2;
        } while (I2 > 0);
        for (B2 = g3; 0 !== B2; B2--) for (o2 = A3.bl_count[B2]; 0 !== o2; ) C2 = A3.heap[--n3], C2 > i3 || (e3[2 * C2 + 1] !== B2 && (A3.opt_len += (B2 - e3[2 * C2 + 1]) * e3[2 * C2], e3[2 * C2 + 1] = B2), o2--);
      }
    })(A2, t2), Y(e2, n2, A2.bl_count);
  };
  const p = (A2, t2, e2) => {
    let i2, s2, E2 = -1, a2 = t2[1], h2 = 0, g2 = 7, n2 = 4;
    for (0 === a2 && (g2 = 138, n2 = 3), t2[2 * (e2 + 1) + 1] = 65535, i2 = 0; i2 <= e2; i2++) s2 = a2, a2 = t2[2 * (i2 + 1) + 1], ++h2 < g2 && s2 === a2 || (h2 < n2 ? A2.bl_tree[2 * s2] += h2 : 0 !== s2 ? (s2 !== E2 && A2.bl_tree[2 * s2]++, A2.bl_tree[32]++) : h2 <= 10 ? A2.bl_tree[34]++ : A2.bl_tree[36]++, h2 = 0, E2 = s2, 0 === a2 ? (g2 = 138, n2 = 3) : s2 === a2 ? (g2 = 6, n2 = 3) : (g2 = 7, n2 = 4));
  };
  const J = (A2, t2, e2) => {
    let i2, s2, E2 = -1, a2 = t2[1], h2 = 0, g2 = 7, n2 = 4;
    for (0 === a2 && (g2 = 138, n2 = 3), i2 = 0; i2 <= e2; i2++) if (s2 = a2, a2 = t2[2 * (i2 + 1) + 1], !(++h2 < g2 && s2 === a2)) {
      if (h2 < n2) do {
        O(A2, s2, A2.bl_tree);
      } while (0 != --h2);
      else 0 !== s2 ? (s2 !== E2 && (O(A2, s2, A2.bl_tree), h2--), O(A2, 16, A2.bl_tree), P(A2, h2 - 3, 2)) : h2 <= 10 ? (O(A2, 17, A2.bl_tree), P(A2, h2 - 3, 3)) : (O(A2, 18, A2.bl_tree), P(A2, h2 - 11, 7));
      h2 = 0, E2 = s2, 0 === a2 ? (g2 = 138, n2 = 3) : s2 === a2 ? (g2 = 6, n2 = 3) : (g2 = 7, n2 = 4);
    }
  };
  let x = false;
  const L = (A2, t2, e2, i2) => {
    P(A2, 0 + (i2 ? 1 : 0), 3), H(A2), T(A2, e2), T(A2, ~e2), e2 && A2.pending_buf.set(A2.window.subarray(t2, t2 + e2), A2.pending), A2.pending += e2;
  };
  var m = (A2, t2, e2, i2) => {
    let s2, E2, a2 = 0;
    A2.level > 0 ? (2 === A2.strm.data_type && (A2.strm.data_type = ((A3) => {
      let t3, e3 = 4093624447;
      for (t3 = 0; t3 <= 31; t3++, e3 >>>= 1) if (1 & e3 && 0 !== A3.dyn_ltree[2 * t3]) return 0;
      if (0 !== A3.dyn_ltree[18] || 0 !== A3.dyn_ltree[20] || 0 !== A3.dyn_ltree[26]) return 1;
      for (t3 = 32; t3 < h; t3++) if (0 !== A3.dyn_ltree[2 * t3]) return 1;
      return 0;
    })(A2)), u(A2, A2.l_desc), u(A2, A2.d_desc), a2 = ((A3) => {
      let t3;
      for (p(A3, A3.dyn_ltree, A3.l_desc.max_code), p(A3, A3.dyn_dtree, A3.d_desc.max_code), u(A3, A3.bl_desc), t3 = 18; t3 >= 3 && 0 === A3.bl_tree[2 * w[t3] + 1]; t3--) ;
      return A3.opt_len += 3 * (t3 + 1) + 5 + 5 + 4, t3;
    })(A2), s2 = A2.opt_len + 3 + 7 >>> 3, E2 = A2.static_len + 3 + 7 >>> 3, E2 <= s2 && (s2 = E2)) : s2 = E2 = e2 + 5, e2 + 4 <= s2 && -1 !== t2 ? L(A2, t2, e2, i2) : 4 === A2.strategy || E2 === s2 ? (P(A2, 2 + (i2 ? 1 : 0), 3), K(A2, c, I)) : (P(A2, 4 + (i2 ? 1 : 0), 3), ((A3, t3, e3, i3) => {
      let s3;
      for (P(A3, t3 - 257, 5), P(A3, e3 - 1, 5), P(A3, i3 - 4, 4), s3 = 0; s3 < i3; s3++) P(A3, A3.bl_tree[2 * w[s3] + 1], 3);
      J(A3, A3.dyn_ltree, t3 - 1), J(A3, A3.dyn_dtree, e3 - 1);
    })(A2, A2.l_desc.max_code + 1, A2.d_desc.max_code + 1, a2 + 1), K(A2, A2.dyn_ltree, A2.dyn_dtree)), G(A2), i2 && H(A2);
  };
  var b = { _tr_init: (A2) => {
    x || ((() => {
      let A3, t2, e2, i2, s2;
      const E2 = new Array(16);
      for (e2 = 0, i2 = 0; i2 < 28; i2++) for (M[i2] = e2, A3 = 0; A3 < 1 << o[i2]; A3++) F[e2++] = i2;
      for (F[e2 - 1] = i2, s2 = 0, i2 = 0; i2 < 16; i2++) for (R[i2] = s2, A3 = 0; A3 < 1 << C[i2]; A3++) _[s2++] = i2;
      for (s2 >>= 7; i2 < n; i2++) for (R[i2] = s2 << 7, A3 = 0; A3 < 1 << C[i2] - 7; A3++) _[256 + s2++] = i2;
      for (t2 = 0; t2 <= r; t2++) E2[t2] = 0;
      for (A3 = 0; A3 <= 143; ) c[2 * A3 + 1] = 8, A3++, E2[8]++;
      for (; A3 <= 255; ) c[2 * A3 + 1] = 9, A3++, E2[9]++;
      for (; A3 <= 279; ) c[2 * A3 + 1] = 7, A3++, E2[7]++;
      for (; A3 <= 287; ) c[2 * A3 + 1] = 8, A3++, E2[8]++;
      for (Y(c, 287, E2), A3 = 0; A3 < n; A3++) I[2 * A3 + 1] = 5, I[2 * A3] = f(A3, 5);
      D = new l(c, o, 257, g, r), S = new l(I, C, 0, n, r), Q = new l(new Array(0), B, 0, 19, 7);
    })(), x = true), A2.l_desc = new U(A2.dyn_ltree, D), A2.d_desc = new U(A2.dyn_dtree, S), A2.bl_desc = new U(A2.bl_tree, Q), A2.bi_buf = 0, A2.bi_valid = 0, G(A2);
  }, _tr_stored_block: L, _tr_flush_block: m, _tr_tally: (A2, t2, e2) => (A2.pending_buf[A2.sym_buf + A2.sym_next++] = t2, A2.pending_buf[A2.sym_buf + A2.sym_next++] = t2 >> 8, A2.pending_buf[A2.sym_buf + A2.sym_next++] = e2, 0 === t2 ? A2.dyn_ltree[2 * e2]++ : (A2.matches++, t2--, A2.dyn_ltree[2 * (F[e2] + h + 1)]++, A2.dyn_dtree[2 * d(t2)]++), A2.sym_next === A2.sym_end), _tr_align: (A2) => {
    P(A2, 2, 3), O(A2, 256, c), ((A3) => {
      16 === A3.bi_valid ? (T(A3, A3.bi_buf), A3.bi_buf = 0, A3.bi_valid = 0) : A3.bi_valid >= 8 && (A3.pending_buf[A3.pending++] = 255 & A3.bi_buf, A3.bi_buf >>= 8, A3.bi_valid -= 8);
    })(A2);
  } };
  var W = (A2, t2, e2, i2) => {
    let s2 = 65535 & A2, E2 = A2 >>> 16 & 65535, a2 = 0;
    for (; 0 !== e2; ) {
      a2 = e2 > 2e3 ? 2e3 : e2, e2 -= a2;
      do {
        s2 = s2 + t2[i2++] | 0, E2 = E2 + s2 | 0;
      } while (--a2);
      s2 %= 65521, E2 %= 65521;
    }
    return s2 | E2 << 16;
  };
  const N = new Uint32Array((() => {
    let A2, t2 = [];
    for (var e2 = 0; e2 < 256; e2++) {
      A2 = e2;
      for (var i2 = 0; i2 < 8; i2++) A2 = 1 & A2 ? 3988292384 ^ A2 >>> 1 : A2 >>> 1;
      t2[e2] = A2;
    }
    return t2;
  })());
  var z = (A2, t2, e2, i2) => {
    const s2 = N, E2 = i2 + e2;
    A2 ^= -1;
    for (let e3 = i2; e3 < E2; e3++) A2 = A2 >>> 8 ^ s2[255 & (A2 ^ t2[e3])];
    return ~A2;
  };
  var j = { 2: "need dictionary", 1: "stream end", 0: "", "-1": "file error", "-2": "stream error", "-3": "data error", "-4": "insufficient memory", "-5": "buffer error", "-6": "incompatible version" };
  var v = { Z_NO_FLUSH: 0, Z_PARTIAL_FLUSH: 1, Z_SYNC_FLUSH: 2, Z_FULL_FLUSH: 3, Z_FINISH: 4, Z_BLOCK: 5, Z_TREES: 6, Z_OK: 0, Z_STREAM_END: 1, Z_NEED_DICT: 2, Z_ERRNO: -1, Z_STREAM_ERROR: -2, Z_DATA_ERROR: -3, Z_MEM_ERROR: -4, Z_BUF_ERROR: -5, Z_NO_COMPRESSION: 0, Z_BEST_SPEED: 1, Z_BEST_COMPRESSION: 9, Z_DEFAULT_COMPRESSION: -1, Z_FILTERED: 1, Z_HUFFMAN_ONLY: 2, Z_RLE: 3, Z_FIXED: 4, Z_DEFAULT_STRATEGY: 0, Z_BINARY: 0, Z_TEXT: 1, Z_UNKNOWN: 2, Z_DEFLATED: 8 };
  const { _tr_init: q, _tr_stored_block: X, _tr_flush_block: Z, _tr_tally: V, _tr_align: $ } = b;
  const { Z_NO_FLUSH: AA, Z_PARTIAL_FLUSH: tA, Z_FULL_FLUSH: eA, Z_FINISH: iA, Z_BLOCK: sA, Z_OK: EA, Z_STREAM_END: aA, Z_STREAM_ERROR: hA, Z_DATA_ERROR: gA, Z_BUF_ERROR: nA, Z_DEFAULT_COMPRESSION: rA, Z_FILTERED: oA, Z_HUFFMAN_ONLY: CA, Z_RLE: BA, Z_FIXED: wA, Z_DEFAULT_STRATEGY: cA, Z_UNKNOWN: IA, Z_DEFLATED: _A } = v;
  const FA = 258;
  const MA = 262;
  const RA = 42;
  const lA = 113;
  const DA = 666;
  const SA = (A2, t2) => (A2.msg = j[t2], t2);
  const QA = (A2) => 2 * A2 - (A2 > 4 ? 9 : 0);
  const UA = (A2) => {
    let t2 = A2.length;
    for (; --t2 >= 0; ) A2[t2] = 0;
  };
  const dA = (A2) => {
    let t2, e2, i2, s2 = A2.w_size;
    t2 = A2.hash_size, i2 = t2;
    do {
      e2 = A2.head[--i2], A2.head[i2] = e2 >= s2 ? e2 - s2 : 0;
    } while (--t2);
    t2 = s2, i2 = t2;
    do {
      e2 = A2.prev[--i2], A2.prev[i2] = e2 >= s2 ? e2 - s2 : 0;
    } while (--t2);
  };
  let TA = (A2, t2, e2) => (t2 << A2.hash_shift ^ e2) & A2.hash_mask;
  const PA = (A2) => {
    const t2 = A2.state;
    let e2 = t2.pending;
    e2 > A2.avail_out && (e2 = A2.avail_out), 0 !== e2 && (A2.output.set(t2.pending_buf.subarray(t2.pending_out, t2.pending_out + e2), A2.next_out), A2.next_out += e2, t2.pending_out += e2, A2.total_out += e2, A2.avail_out -= e2, t2.pending -= e2, 0 === t2.pending && (t2.pending_out = 0));
  };
  const OA = (A2, t2) => {
    Z(A2, A2.block_start >= 0 ? A2.block_start : -1, A2.strstart - A2.block_start, t2), A2.block_start = A2.strstart, PA(A2.strm);
  };
  const fA = (A2, t2) => {
    A2.pending_buf[A2.pending++] = t2;
  };
  const YA = (A2, t2) => {
    A2.pending_buf[A2.pending++] = t2 >>> 8 & 255, A2.pending_buf[A2.pending++] = 255 & t2;
  };
  const GA = (A2, t2, e2, i2) => {
    let s2 = A2.avail_in;
    return s2 > i2 && (s2 = i2), 0 === s2 ? 0 : (A2.avail_in -= s2, t2.set(A2.input.subarray(A2.next_in, A2.next_in + s2), e2), 1 === A2.state.wrap ? A2.adler = W(A2.adler, t2, s2, e2) : 2 === A2.state.wrap && (A2.adler = z(A2.adler, t2, s2, e2)), A2.next_in += s2, A2.total_in += s2, s2);
  };
  const HA = (A2, t2) => {
    let e2, i2, s2 = A2.max_chain_length, E2 = A2.strstart, a2 = A2.prev_length, h2 = A2.nice_match;
    const g2 = A2.strstart > A2.w_size - MA ? A2.strstart - (A2.w_size - MA) : 0, n2 = A2.window, r2 = A2.w_mask, o2 = A2.prev, C2 = A2.strstart + FA;
    let B2 = n2[E2 + a2 - 1], w2 = n2[E2 + a2];
    A2.prev_length >= A2.good_match && (s2 >>= 2), h2 > A2.lookahead && (h2 = A2.lookahead);
    do {
      if (e2 = t2, n2[e2 + a2] === w2 && n2[e2 + a2 - 1] === B2 && n2[e2] === n2[E2] && n2[++e2] === n2[E2 + 1]) {
        E2 += 2, e2++;
        do {
        } while (n2[++E2] === n2[++e2] && n2[++E2] === n2[++e2] && n2[++E2] === n2[++e2] && n2[++E2] === n2[++e2] && n2[++E2] === n2[++e2] && n2[++E2] === n2[++e2] && n2[++E2] === n2[++e2] && n2[++E2] === n2[++e2] && E2 < C2);
        if (i2 = FA - (C2 - E2), E2 = C2 - FA, i2 > a2) {
          if (A2.match_start = t2, a2 = i2, i2 >= h2) break;
          B2 = n2[E2 + a2 - 1], w2 = n2[E2 + a2];
        }
      }
    } while ((t2 = o2[t2 & r2]) > g2 && 0 != --s2);
    return a2 <= A2.lookahead ? a2 : A2.lookahead;
  };
  const kA = (A2) => {
    const t2 = A2.w_size;
    let e2, i2, s2;
    do {
      if (i2 = A2.window_size - A2.lookahead - A2.strstart, A2.strstart >= t2 + (t2 - MA) && (A2.window.set(A2.window.subarray(t2, t2 + t2 - i2), 0), A2.match_start -= t2, A2.strstart -= t2, A2.block_start -= t2, A2.insert > A2.strstart && (A2.insert = A2.strstart), dA(A2), i2 += t2), 0 === A2.strm.avail_in) break;
      if (e2 = GA(A2.strm, A2.window, A2.strstart + A2.lookahead, i2), A2.lookahead += e2, A2.lookahead + A2.insert >= 3) for (s2 = A2.strstart - A2.insert, A2.ins_h = A2.window[s2], A2.ins_h = TA(A2, A2.ins_h, A2.window[s2 + 1]); A2.insert && (A2.ins_h = TA(A2, A2.ins_h, A2.window[s2 + 3 - 1]), A2.prev[s2 & A2.w_mask] = A2.head[A2.ins_h], A2.head[A2.ins_h] = s2, s2++, A2.insert--, !(A2.lookahead + A2.insert < 3)); ) ;
    } while (A2.lookahead < MA && 0 !== A2.strm.avail_in);
  };
  const yA = (A2, t2) => {
    let e2, i2, s2, E2 = A2.pending_buf_size - 5 > A2.w_size ? A2.w_size : A2.pending_buf_size - 5, a2 = 0, h2 = A2.strm.avail_in;
    do {
      if (e2 = 65535, s2 = A2.bi_valid + 42 >> 3, A2.strm.avail_out < s2) break;
      if (s2 = A2.strm.avail_out - s2, i2 = A2.strstart - A2.block_start, e2 > i2 + A2.strm.avail_in && (e2 = i2 + A2.strm.avail_in), e2 > s2 && (e2 = s2), e2 < E2 && (0 === e2 && t2 !== iA || t2 === AA || e2 !== i2 + A2.strm.avail_in)) break;
      a2 = t2 === iA && e2 === i2 + A2.strm.avail_in ? 1 : 0, X(A2, 0, 0, a2), A2.pending_buf[A2.pending - 4] = e2, A2.pending_buf[A2.pending - 3] = e2 >> 8, A2.pending_buf[A2.pending - 2] = ~e2, A2.pending_buf[A2.pending - 1] = ~e2 >> 8, PA(A2.strm), i2 && (i2 > e2 && (i2 = e2), A2.strm.output.set(A2.window.subarray(A2.block_start, A2.block_start + i2), A2.strm.next_out), A2.strm.next_out += i2, A2.strm.avail_out -= i2, A2.strm.total_out += i2, A2.block_start += i2, e2 -= i2), e2 && (GA(A2.strm, A2.strm.output, A2.strm.next_out, e2), A2.strm.next_out += e2, A2.strm.avail_out -= e2, A2.strm.total_out += e2);
    } while (0 === a2);
    return h2 -= A2.strm.avail_in, h2 && (h2 >= A2.w_size ? (A2.matches = 2, A2.window.set(A2.strm.input.subarray(A2.strm.next_in - A2.w_size, A2.strm.next_in), 0), A2.strstart = A2.w_size, A2.insert = A2.strstart) : (A2.window_size - A2.strstart <= h2 && (A2.strstart -= A2.w_size, A2.window.set(A2.window.subarray(A2.w_size, A2.w_size + A2.strstart), 0), A2.matches < 2 && A2.matches++, A2.insert > A2.strstart && (A2.insert = A2.strstart)), A2.window.set(A2.strm.input.subarray(A2.strm.next_in - h2, A2.strm.next_in), A2.strstart), A2.strstart += h2, A2.insert += h2 > A2.w_size - A2.insert ? A2.w_size - A2.insert : h2), A2.block_start = A2.strstart), A2.high_water < A2.strstart && (A2.high_water = A2.strstart), a2 ? 4 : t2 !== AA && t2 !== iA && 0 === A2.strm.avail_in && A2.strstart === A2.block_start ? 2 : (s2 = A2.window_size - A2.strstart, A2.strm.avail_in > s2 && A2.block_start >= A2.w_size && (A2.block_start -= A2.w_size, A2.strstart -= A2.w_size, A2.window.set(A2.window.subarray(A2.w_size, A2.w_size + A2.strstart), 0), A2.matches < 2 && A2.matches++, s2 += A2.w_size, A2.insert > A2.strstart && (A2.insert = A2.strstart)), s2 > A2.strm.avail_in && (s2 = A2.strm.avail_in), s2 && (GA(A2.strm, A2.window, A2.strstart, s2), A2.strstart += s2, A2.insert += s2 > A2.w_size - A2.insert ? A2.w_size - A2.insert : s2), A2.high_water < A2.strstart && (A2.high_water = A2.strstart), s2 = A2.bi_valid + 42 >> 3, s2 = A2.pending_buf_size - s2 > 65535 ? 65535 : A2.pending_buf_size - s2, E2 = s2 > A2.w_size ? A2.w_size : s2, i2 = A2.strstart - A2.block_start, (i2 >= E2 || (i2 || t2 === iA) && t2 !== AA && 0 === A2.strm.avail_in && i2 <= s2) && (e2 = i2 > s2 ? s2 : i2, a2 = t2 === iA && 0 === A2.strm.avail_in && e2 === i2 ? 1 : 0, X(A2, A2.block_start, e2, a2), A2.block_start += e2, PA(A2.strm)), a2 ? 3 : 1);
  };
  const KA = (A2, t2) => {
    let e2, i2;
    for (; ; ) {
      if (A2.lookahead < MA) {
        if (kA(A2), A2.lookahead < MA && t2 === AA) return 1;
        if (0 === A2.lookahead) break;
      }
      if (e2 = 0, A2.lookahead >= 3 && (A2.ins_h = TA(A2, A2.ins_h, A2.window[A2.strstart + 3 - 1]), e2 = A2.prev[A2.strstart & A2.w_mask] = A2.head[A2.ins_h], A2.head[A2.ins_h] = A2.strstart), 0 !== e2 && A2.strstart - e2 <= A2.w_size - MA && (A2.match_length = HA(A2, e2)), A2.match_length >= 3) if (i2 = V(A2, A2.strstart - A2.match_start, A2.match_length - 3), A2.lookahead -= A2.match_length, A2.match_length <= A2.max_lazy_match && A2.lookahead >= 3) {
        A2.match_length--;
        do {
          A2.strstart++, A2.ins_h = TA(A2, A2.ins_h, A2.window[A2.strstart + 3 - 1]), e2 = A2.prev[A2.strstart & A2.w_mask] = A2.head[A2.ins_h], A2.head[A2.ins_h] = A2.strstart;
        } while (0 != --A2.match_length);
        A2.strstart++;
      } else A2.strstart += A2.match_length, A2.match_length = 0, A2.ins_h = A2.window[A2.strstart], A2.ins_h = TA(A2, A2.ins_h, A2.window[A2.strstart + 1]);
      else i2 = V(A2, 0, A2.window[A2.strstart]), A2.lookahead--, A2.strstart++;
      if (i2 && (OA(A2, false), 0 === A2.strm.avail_out)) return 1;
    }
    return A2.insert = A2.strstart < 2 ? A2.strstart : 2, t2 === iA ? (OA(A2, true), 0 === A2.strm.avail_out ? 3 : 4) : A2.sym_next && (OA(A2, false), 0 === A2.strm.avail_out) ? 1 : 2;
  };
  const uA = (A2, t2) => {
    let e2, i2, s2;
    for (; ; ) {
      if (A2.lookahead < MA) {
        if (kA(A2), A2.lookahead < MA && t2 === AA) return 1;
        if (0 === A2.lookahead) break;
      }
      if (e2 = 0, A2.lookahead >= 3 && (A2.ins_h = TA(A2, A2.ins_h, A2.window[A2.strstart + 3 - 1]), e2 = A2.prev[A2.strstart & A2.w_mask] = A2.head[A2.ins_h], A2.head[A2.ins_h] = A2.strstart), A2.prev_length = A2.match_length, A2.prev_match = A2.match_start, A2.match_length = 2, 0 !== e2 && A2.prev_length < A2.max_lazy_match && A2.strstart - e2 <= A2.w_size - MA && (A2.match_length = HA(A2, e2), A2.match_length <= 5 && (A2.strategy === oA || 3 === A2.match_length && A2.strstart - A2.match_start > 4096) && (A2.match_length = 2)), A2.prev_length >= 3 && A2.match_length <= A2.prev_length) {
        s2 = A2.strstart + A2.lookahead - 3, i2 = V(A2, A2.strstart - 1 - A2.prev_match, A2.prev_length - 3), A2.lookahead -= A2.prev_length - 1, A2.prev_length -= 2;
        do {
          ++A2.strstart <= s2 && (A2.ins_h = TA(A2, A2.ins_h, A2.window[A2.strstart + 3 - 1]), e2 = A2.prev[A2.strstart & A2.w_mask] = A2.head[A2.ins_h], A2.head[A2.ins_h] = A2.strstart);
        } while (0 != --A2.prev_length);
        if (A2.match_available = 0, A2.match_length = 2, A2.strstart++, i2 && (OA(A2, false), 0 === A2.strm.avail_out)) return 1;
      } else if (A2.match_available) {
        if (i2 = V(A2, 0, A2.window[A2.strstart - 1]), i2 && OA(A2, false), A2.strstart++, A2.lookahead--, 0 === A2.strm.avail_out) return 1;
      } else A2.match_available = 1, A2.strstart++, A2.lookahead--;
    }
    return A2.match_available && (i2 = V(A2, 0, A2.window[A2.strstart - 1]), A2.match_available = 0), A2.insert = A2.strstart < 2 ? A2.strstart : 2, t2 === iA ? (OA(A2, true), 0 === A2.strm.avail_out ? 3 : 4) : A2.sym_next && (OA(A2, false), 0 === A2.strm.avail_out) ? 1 : 2;
  };
  function pA(A2, t2, e2, i2, s2) {
    this.good_length = A2, this.max_lazy = t2, this.nice_length = e2, this.max_chain = i2, this.func = s2;
  }
  const JA = [new pA(0, 0, 0, 0, yA), new pA(4, 4, 8, 4, KA), new pA(4, 5, 16, 8, KA), new pA(4, 6, 32, 32, KA), new pA(4, 4, 16, 16, uA), new pA(8, 16, 32, 32, uA), new pA(8, 16, 128, 128, uA), new pA(8, 32, 128, 256, uA), new pA(32, 128, 258, 1024, uA), new pA(32, 258, 258, 4096, uA)];
  function xA() {
    this.strm = null, this.status = 0, this.pending_buf = null, this.pending_buf_size = 0, this.pending_out = 0, this.pending = 0, this.wrap = 0, this.gzhead = null, this.gzindex = 0, this.method = _A, this.last_flush = -1, this.w_size = 0, this.w_bits = 0, this.w_mask = 0, this.window = null, this.window_size = 0, this.prev = null, this.head = null, this.ins_h = 0, this.hash_size = 0, this.hash_bits = 0, this.hash_mask = 0, this.hash_shift = 0, this.block_start = 0, this.match_length = 0, this.prev_match = 0, this.match_available = 0, this.strstart = 0, this.match_start = 0, this.lookahead = 0, this.prev_length = 0, this.max_chain_length = 0, this.max_lazy_match = 0, this.level = 0, this.strategy = 0, this.good_match = 0, this.nice_match = 0, this.dyn_ltree = new Uint16Array(1146), this.dyn_dtree = new Uint16Array(122), this.bl_tree = new Uint16Array(78), UA(this.dyn_ltree), UA(this.dyn_dtree), UA(this.bl_tree), this.l_desc = null, this.d_desc = null, this.bl_desc = null, this.bl_count = new Uint16Array(16), this.heap = new Uint16Array(573), UA(this.heap), this.heap_len = 0, this.heap_max = 0, this.depth = new Uint16Array(573), UA(this.depth), this.sym_buf = 0, this.lit_bufsize = 0, this.sym_next = 0, this.sym_end = 0, this.opt_len = 0, this.static_len = 0, this.matches = 0, this.insert = 0, this.bi_buf = 0, this.bi_valid = 0;
  }
  const LA = (A2) => {
    if (!A2) return 1;
    const t2 = A2.state;
    return !t2 || t2.strm !== A2 || t2.status !== RA && 57 !== t2.status && 69 !== t2.status && 73 !== t2.status && 91 !== t2.status && 103 !== t2.status && t2.status !== lA && t2.status !== DA ? 1 : 0;
  };
  const mA = (A2) => {
    if (LA(A2)) return SA(A2, hA);
    A2.total_in = A2.total_out = 0, A2.data_type = IA;
    const t2 = A2.state;
    return t2.pending = 0, t2.pending_out = 0, t2.wrap < 0 && (t2.wrap = -t2.wrap), t2.status = 2 === t2.wrap ? 57 : t2.wrap ? RA : lA, A2.adler = 2 === t2.wrap ? 0 : 1, t2.last_flush = -2, q(t2), EA;
  };
  const bA = (A2) => {
    const t2 = mA(A2);
    var e2;
    return t2 === EA && ((e2 = A2.state).window_size = 2 * e2.w_size, UA(e2.head), e2.max_lazy_match = JA[e2.level].max_lazy, e2.good_match = JA[e2.level].good_length, e2.nice_match = JA[e2.level].nice_length, e2.max_chain_length = JA[e2.level].max_chain, e2.strstart = 0, e2.block_start = 0, e2.lookahead = 0, e2.insert = 0, e2.match_length = e2.prev_length = 2, e2.match_available = 0, e2.ins_h = 0), t2;
  };
  const WA = (A2, t2, e2, i2, s2, E2) => {
    if (!A2) return hA;
    let a2 = 1;
    if (t2 === rA && (t2 = 6), i2 < 0 ? (a2 = 0, i2 = -i2) : i2 > 15 && (a2 = 2, i2 -= 16), s2 < 1 || s2 > 9 || e2 !== _A || i2 < 8 || i2 > 15 || t2 < 0 || t2 > 9 || E2 < 0 || E2 > wA || 8 === i2 && 1 !== a2) return SA(A2, hA);
    8 === i2 && (i2 = 9);
    const h2 = new xA();
    return A2.state = h2, h2.strm = A2, h2.status = RA, h2.wrap = a2, h2.gzhead = null, h2.w_bits = i2, h2.w_size = 1 << h2.w_bits, h2.w_mask = h2.w_size - 1, h2.hash_bits = s2 + 7, h2.hash_size = 1 << h2.hash_bits, h2.hash_mask = h2.hash_size - 1, h2.hash_shift = ~~((h2.hash_bits + 3 - 1) / 3), h2.window = new Uint8Array(2 * h2.w_size), h2.head = new Uint16Array(h2.hash_size), h2.prev = new Uint16Array(h2.w_size), h2.lit_bufsize = 1 << s2 + 6, h2.pending_buf_size = 4 * h2.lit_bufsize, h2.pending_buf = new Uint8Array(h2.pending_buf_size), h2.sym_buf = h2.lit_bufsize, h2.sym_end = 3 * (h2.lit_bufsize - 1), h2.level = t2, h2.strategy = E2, h2.method = e2, bA(A2);
  };
  var NA = { deflateInit: (A2, t2) => WA(A2, t2, _A, 15, 8, cA), deflateInit2: WA, deflateReset: bA, deflateResetKeep: mA, deflateSetHeader: (A2, t2) => LA(A2) || 2 !== A2.state.wrap ? hA : (A2.state.gzhead = t2, EA), deflate: (A2, t2) => {
    if (LA(A2) || t2 > sA || t2 < 0) return A2 ? SA(A2, hA) : hA;
    const e2 = A2.state;
    if (!A2.output || 0 !== A2.avail_in && !A2.input || e2.status === DA && t2 !== iA) return SA(A2, 0 === A2.avail_out ? nA : hA);
    const i2 = e2.last_flush;
    if (e2.last_flush = t2, 0 !== e2.pending) {
      if (PA(A2), 0 === A2.avail_out) return e2.last_flush = -1, EA;
    } else if (0 === A2.avail_in && QA(t2) <= QA(i2) && t2 !== iA) return SA(A2, nA);
    if (e2.status === DA && 0 !== A2.avail_in) return SA(A2, nA);
    if (e2.status === RA && 0 === e2.wrap && (e2.status = lA), e2.status === RA) {
      let t3 = _A + (e2.w_bits - 8 << 4) << 8, i3 = -1;
      if (i3 = e2.strategy >= CA || e2.level < 2 ? 0 : e2.level < 6 ? 1 : 6 === e2.level ? 2 : 3, t3 |= i3 << 6, 0 !== e2.strstart && (t3 |= 32), t3 += 31 - t3 % 31, YA(e2, t3), 0 !== e2.strstart && (YA(e2, A2.adler >>> 16), YA(e2, 65535 & A2.adler)), A2.adler = 1, e2.status = lA, PA(A2), 0 !== e2.pending) return e2.last_flush = -1, EA;
    }
    if (57 === e2.status) {
      if (A2.adler = 0, fA(e2, 31), fA(e2, 139), fA(e2, 8), e2.gzhead) fA(e2, (e2.gzhead.text ? 1 : 0) + (e2.gzhead.hcrc ? 2 : 0) + (e2.gzhead.extra ? 4 : 0) + (e2.gzhead.name ? 8 : 0) + (e2.gzhead.comment ? 16 : 0)), fA(e2, 255 & e2.gzhead.time), fA(e2, e2.gzhead.time >> 8 & 255), fA(e2, e2.gzhead.time >> 16 & 255), fA(e2, e2.gzhead.time >> 24 & 255), fA(e2, 9 === e2.level ? 2 : e2.strategy >= CA || e2.level < 2 ? 4 : 0), fA(e2, 255 & e2.gzhead.os), e2.gzhead.extra && e2.gzhead.extra.length && (fA(e2, 255 & e2.gzhead.extra.length), fA(e2, e2.gzhead.extra.length >> 8 & 255)), e2.gzhead.hcrc && (A2.adler = z(A2.adler, e2.pending_buf, e2.pending, 0)), e2.gzindex = 0, e2.status = 69;
      else if (fA(e2, 0), fA(e2, 0), fA(e2, 0), fA(e2, 0), fA(e2, 0), fA(e2, 9 === e2.level ? 2 : e2.strategy >= CA || e2.level < 2 ? 4 : 0), fA(e2, 3), e2.status = lA, PA(A2), 0 !== e2.pending) return e2.last_flush = -1, EA;
    }
    if (69 === e2.status) {
      if (e2.gzhead.extra) {
        let t3 = e2.pending, i3 = (65535 & e2.gzhead.extra.length) - e2.gzindex;
        for (; e2.pending + i3 > e2.pending_buf_size; ) {
          let s3 = e2.pending_buf_size - e2.pending;
          if (e2.pending_buf.set(e2.gzhead.extra.subarray(e2.gzindex, e2.gzindex + s3), e2.pending), e2.pending = e2.pending_buf_size, e2.gzhead.hcrc && e2.pending > t3 && (A2.adler = z(A2.adler, e2.pending_buf, e2.pending - t3, t3)), e2.gzindex += s3, PA(A2), 0 !== e2.pending) return e2.last_flush = -1, EA;
          t3 = 0, i3 -= s3;
        }
        let s2 = new Uint8Array(e2.gzhead.extra);
        e2.pending_buf.set(s2.subarray(e2.gzindex, e2.gzindex + i3), e2.pending), e2.pending += i3, e2.gzhead.hcrc && e2.pending > t3 && (A2.adler = z(A2.adler, e2.pending_buf, e2.pending - t3, t3)), e2.gzindex = 0;
      }
      e2.status = 73;
    }
    if (73 === e2.status) {
      if (e2.gzhead.name) {
        let t3, i3 = e2.pending;
        do {
          if (e2.pending === e2.pending_buf_size) {
            if (e2.gzhead.hcrc && e2.pending > i3 && (A2.adler = z(A2.adler, e2.pending_buf, e2.pending - i3, i3)), PA(A2), 0 !== e2.pending) return e2.last_flush = -1, EA;
            i3 = 0;
          }
          t3 = e2.gzindex < e2.gzhead.name.length ? 255 & e2.gzhead.name.charCodeAt(e2.gzindex++) : 0, fA(e2, t3);
        } while (0 !== t3);
        e2.gzhead.hcrc && e2.pending > i3 && (A2.adler = z(A2.adler, e2.pending_buf, e2.pending - i3, i3)), e2.gzindex = 0;
      }
      e2.status = 91;
    }
    if (91 === e2.status) {
      if (e2.gzhead.comment) {
        let t3, i3 = e2.pending;
        do {
          if (e2.pending === e2.pending_buf_size) {
            if (e2.gzhead.hcrc && e2.pending > i3 && (A2.adler = z(A2.adler, e2.pending_buf, e2.pending - i3, i3)), PA(A2), 0 !== e2.pending) return e2.last_flush = -1, EA;
            i3 = 0;
          }
          t3 = e2.gzindex < e2.gzhead.comment.length ? 255 & e2.gzhead.comment.charCodeAt(e2.gzindex++) : 0, fA(e2, t3);
        } while (0 !== t3);
        e2.gzhead.hcrc && e2.pending > i3 && (A2.adler = z(A2.adler, e2.pending_buf, e2.pending - i3, i3));
      }
      e2.status = 103;
    }
    if (103 === e2.status) {
      if (e2.gzhead.hcrc) {
        if (e2.pending + 2 > e2.pending_buf_size && (PA(A2), 0 !== e2.pending)) return e2.last_flush = -1, EA;
        fA(e2, 255 & A2.adler), fA(e2, A2.adler >> 8 & 255), A2.adler = 0;
      }
      if (e2.status = lA, PA(A2), 0 !== e2.pending) return e2.last_flush = -1, EA;
    }
    if (0 !== A2.avail_in || 0 !== e2.lookahead || t2 !== AA && e2.status !== DA) {
      let i3 = 0 === e2.level ? yA(e2, t2) : e2.strategy === CA ? ((A3, t3) => {
        let e3;
        for (; ; ) {
          if (0 === A3.lookahead && (kA(A3), 0 === A3.lookahead)) {
            if (t3 === AA) return 1;
            break;
          }
          if (A3.match_length = 0, e3 = V(A3, 0, A3.window[A3.strstart]), A3.lookahead--, A3.strstart++, e3 && (OA(A3, false), 0 === A3.strm.avail_out)) return 1;
        }
        return A3.insert = 0, t3 === iA ? (OA(A3, true), 0 === A3.strm.avail_out ? 3 : 4) : A3.sym_next && (OA(A3, false), 0 === A3.strm.avail_out) ? 1 : 2;
      })(e2, t2) : e2.strategy === BA ? ((A3, t3) => {
        let e3, i4, s2, E2;
        const a2 = A3.window;
        for (; ; ) {
          if (A3.lookahead <= FA) {
            if (kA(A3), A3.lookahead <= FA && t3 === AA) return 1;
            if (0 === A3.lookahead) break;
          }
          if (A3.match_length = 0, A3.lookahead >= 3 && A3.strstart > 0 && (s2 = A3.strstart - 1, i4 = a2[s2], i4 === a2[++s2] && i4 === a2[++s2] && i4 === a2[++s2])) {
            E2 = A3.strstart + FA;
            do {
            } while (i4 === a2[++s2] && i4 === a2[++s2] && i4 === a2[++s2] && i4 === a2[++s2] && i4 === a2[++s2] && i4 === a2[++s2] && i4 === a2[++s2] && i4 === a2[++s2] && s2 < E2);
            A3.match_length = FA - (E2 - s2), A3.match_length > A3.lookahead && (A3.match_length = A3.lookahead);
          }
          if (A3.match_length >= 3 ? (e3 = V(A3, 1, A3.match_length - 3), A3.lookahead -= A3.match_length, A3.strstart += A3.match_length, A3.match_length = 0) : (e3 = V(A3, 0, A3.window[A3.strstart]), A3.lookahead--, A3.strstart++), e3 && (OA(A3, false), 0 === A3.strm.avail_out)) return 1;
        }
        return A3.insert = 0, t3 === iA ? (OA(A3, true), 0 === A3.strm.avail_out ? 3 : 4) : A3.sym_next && (OA(A3, false), 0 === A3.strm.avail_out) ? 1 : 2;
      })(e2, t2) : JA[e2.level].func(e2, t2);
      if (3 !== i3 && 4 !== i3 || (e2.status = DA), 1 === i3 || 3 === i3) return 0 === A2.avail_out && (e2.last_flush = -1), EA;
      if (2 === i3 && (t2 === tA ? $(e2) : t2 !== sA && (X(e2, 0, 0, false), t2 === eA && (UA(e2.head), 0 === e2.lookahead && (e2.strstart = 0, e2.block_start = 0, e2.insert = 0))), PA(A2), 0 === A2.avail_out)) return e2.last_flush = -1, EA;
    }
    return t2 !== iA ? EA : e2.wrap <= 0 ? aA : (2 === e2.wrap ? (fA(e2, 255 & A2.adler), fA(e2, A2.adler >> 8 & 255), fA(e2, A2.adler >> 16 & 255), fA(e2, A2.adler >> 24 & 255), fA(e2, 255 & A2.total_in), fA(e2, A2.total_in >> 8 & 255), fA(e2, A2.total_in >> 16 & 255), fA(e2, A2.total_in >> 24 & 255)) : (YA(e2, A2.adler >>> 16), YA(e2, 65535 & A2.adler)), PA(A2), e2.wrap > 0 && (e2.wrap = -e2.wrap), 0 !== e2.pending ? EA : aA);
  }, deflateEnd: (A2) => {
    if (LA(A2)) return hA;
    const t2 = A2.state.status;
    return A2.state = null, t2 === lA ? SA(A2, gA) : EA;
  }, deflateSetDictionary: (A2, t2) => {
    let e2 = t2.length;
    if (LA(A2)) return hA;
    const i2 = A2.state, s2 = i2.wrap;
    if (2 === s2 || 1 === s2 && i2.status !== RA || i2.lookahead) return hA;
    if (1 === s2 && (A2.adler = W(A2.adler, t2, e2, 0)), i2.wrap = 0, e2 >= i2.w_size) {
      0 === s2 && (UA(i2.head), i2.strstart = 0, i2.block_start = 0, i2.insert = 0);
      let A3 = new Uint8Array(i2.w_size);
      A3.set(t2.subarray(e2 - i2.w_size, e2), 0), t2 = A3, e2 = i2.w_size;
    }
    const E2 = A2.avail_in, a2 = A2.next_in, h2 = A2.input;
    for (A2.avail_in = e2, A2.next_in = 0, A2.input = t2, kA(i2); i2.lookahead >= 3; ) {
      let A3 = i2.strstart, t3 = i2.lookahead - 2;
      do {
        i2.ins_h = TA(i2, i2.ins_h, i2.window[A3 + 3 - 1]), i2.prev[A3 & i2.w_mask] = i2.head[i2.ins_h], i2.head[i2.ins_h] = A3, A3++;
      } while (--t3);
      i2.strstart = A3, i2.lookahead = 2, kA(i2);
    }
    return i2.strstart += i2.lookahead, i2.block_start = i2.strstart, i2.insert = i2.lookahead, i2.lookahead = 0, i2.match_length = i2.prev_length = 2, i2.match_available = 0, A2.next_in = a2, A2.input = h2, A2.avail_in = E2, i2.wrap = s2, EA;
  }, deflateInfo: "pako deflate (from Nodeca project)" };
  const zA = (A2, t2) => Object.prototype.hasOwnProperty.call(A2, t2);
  var jA = function(A2) {
    const t2 = Array.prototype.slice.call(arguments, 1);
    for (; t2.length; ) {
      const e2 = t2.shift();
      if (e2) {
        if ("object" != typeof e2) throw new TypeError(e2 + "must be non-object");
        for (const t3 in e2) zA(e2, t3) && (A2[t3] = e2[t3]);
      }
    }
    return A2;
  };
  var vA = (A2) => {
    let t2 = 0;
    for (let e3 = 0, i2 = A2.length; e3 < i2; e3++) t2 += A2[e3].length;
    const e2 = new Uint8Array(t2);
    for (let t3 = 0, i2 = 0, s2 = A2.length; t3 < s2; t3++) {
      let s3 = A2[t3];
      e2.set(s3, i2), i2 += s3.length;
    }
    return e2;
  };
  let qA = true;
  try {
    String.fromCharCode.apply(null, new Uint8Array(1));
  } catch (A2) {
    qA = false;
  }
  const XA = new Uint8Array(256);
  for (let A2 = 0; A2 < 256; A2++) XA[A2] = A2 >= 252 ? 6 : A2 >= 248 ? 5 : A2 >= 240 ? 4 : A2 >= 224 ? 3 : A2 >= 192 ? 2 : 1;
  XA[254] = XA[254] = 1;
  var ZA = (A2) => {
    if ("function" == typeof TextEncoder && TextEncoder.prototype.encode) return new TextEncoder().encode(A2);
    let t2, e2, i2, s2, E2, a2 = A2.length, h2 = 0;
    for (s2 = 0; s2 < a2; s2++) e2 = A2.charCodeAt(s2), 55296 == (64512 & e2) && s2 + 1 < a2 && (i2 = A2.charCodeAt(s2 + 1), 56320 == (64512 & i2) && (e2 = 65536 + (e2 - 55296 << 10) + (i2 - 56320), s2++)), h2 += e2 < 128 ? 1 : e2 < 2048 ? 2 : e2 < 65536 ? 3 : 4;
    for (t2 = new Uint8Array(h2), E2 = 0, s2 = 0; E2 < h2; s2++) e2 = A2.charCodeAt(s2), 55296 == (64512 & e2) && s2 + 1 < a2 && (i2 = A2.charCodeAt(s2 + 1), 56320 == (64512 & i2) && (e2 = 65536 + (e2 - 55296 << 10) + (i2 - 56320), s2++)), e2 < 128 ? t2[E2++] = e2 : e2 < 2048 ? (t2[E2++] = 192 | e2 >>> 6, t2[E2++] = 128 | 63 & e2) : e2 < 65536 ? (t2[E2++] = 224 | e2 >>> 12, t2[E2++] = 128 | e2 >>> 6 & 63, t2[E2++] = 128 | 63 & e2) : (t2[E2++] = 240 | e2 >>> 18, t2[E2++] = 128 | e2 >>> 12 & 63, t2[E2++] = 128 | e2 >>> 6 & 63, t2[E2++] = 128 | 63 & e2);
    return t2;
  };
  var VA = (A2, t2) => {
    const e2 = t2 || A2.length;
    if ("function" == typeof TextDecoder && TextDecoder.prototype.decode) return new TextDecoder().decode(A2.subarray(0, t2));
    let i2, s2;
    const E2 = new Array(2 * e2);
    for (s2 = 0, i2 = 0; i2 < e2; ) {
      let t3 = A2[i2++];
      if (t3 < 128) {
        E2[s2++] = t3;
        continue;
      }
      let a2 = XA[t3];
      if (a2 > 4) E2[s2++] = 65533, i2 += a2 - 1;
      else {
        for (t3 &= 2 === a2 ? 31 : 3 === a2 ? 15 : 7; a2 > 1 && i2 < e2; ) t3 = t3 << 6 | 63 & A2[i2++], a2--;
        a2 > 1 ? E2[s2++] = 65533 : t3 < 65536 ? E2[s2++] = t3 : (t3 -= 65536, E2[s2++] = 55296 | t3 >> 10 & 1023, E2[s2++] = 56320 | 1023 & t3);
      }
    }
    return ((A3, t3) => {
      if (t3 < 65534 && A3.subarray && qA) return String.fromCharCode.apply(null, A3.length === t3 ? A3 : A3.subarray(0, t3));
      let e3 = "";
      for (let i3 = 0; i3 < t3; i3++) e3 += String.fromCharCode(A3[i3]);
      return e3;
    })(E2, s2);
  };
  var $A = (A2, t2) => {
    (t2 = t2 || A2.length) > A2.length && (t2 = A2.length);
    let e2 = t2 - 1;
    for (; e2 >= 0 && 128 == (192 & A2[e2]); ) e2--;
    return e2 < 0 || 0 === e2 ? t2 : e2 + XA[A2[e2]] > t2 ? e2 : t2;
  };
  var At = function() {
    this.input = null, this.next_in = 0, this.avail_in = 0, this.total_in = 0, this.output = null, this.next_out = 0, this.avail_out = 0, this.total_out = 0, this.msg = "", this.state = null, this.data_type = 2, this.adler = 0;
  };
  const tt = Object.prototype.toString;
  const { Z_NO_FLUSH: et, Z_SYNC_FLUSH: it, Z_FULL_FLUSH: st, Z_FINISH: Et, Z_OK: at, Z_STREAM_END: ht, Z_DEFAULT_COMPRESSION: gt, Z_DEFAULT_STRATEGY: nt, Z_DEFLATED: rt } = v;
  function ot(A2) {
    this.options = jA({ level: gt, method: rt, chunkSize: 16384, windowBits: 15, memLevel: 8, strategy: nt }, A2 || {});
    let t2 = this.options;
    t2.raw && t2.windowBits > 0 ? t2.windowBits = -t2.windowBits : t2.gzip && t2.windowBits > 0 && t2.windowBits < 16 && (t2.windowBits += 16), this.err = 0, this.msg = "", this.ended = false, this.chunks = [], this.strm = new At(), this.strm.avail_out = 0;
    let e2 = NA.deflateInit2(this.strm, t2.level, t2.method, t2.windowBits, t2.memLevel, t2.strategy);
    if (e2 !== at) throw new Error(j[e2]);
    if (t2.header && NA.deflateSetHeader(this.strm, t2.header), t2.dictionary) {
      let A3;
      if (A3 = "string" == typeof t2.dictionary ? ZA(t2.dictionary) : "[object ArrayBuffer]" === tt.call(t2.dictionary) ? new Uint8Array(t2.dictionary) : t2.dictionary, e2 = NA.deflateSetDictionary(this.strm, A3), e2 !== at) throw new Error(j[e2]);
      this._dict_set = true;
    }
  }
  function Ct(A2, t2) {
    const e2 = new ot(t2);
    if (e2.push(A2, true), e2.err) throw e2.msg || j[e2.err];
    return e2.result;
  }
  ot.prototype.push = function(A2, t2) {
    const e2 = this.strm, i2 = this.options.chunkSize;
    let s2, E2;
    if (this.ended) return false;
    for (E2 = t2 === ~~t2 ? t2 : true === t2 ? Et : et, "string" == typeof A2 ? e2.input = ZA(A2) : "[object ArrayBuffer]" === tt.call(A2) ? e2.input = new Uint8Array(A2) : e2.input = A2, e2.next_in = 0, e2.avail_in = e2.input.length; ; ) if (0 === e2.avail_out && (e2.output = new Uint8Array(i2), e2.next_out = 0, e2.avail_out = i2), (E2 === it || E2 === st) && e2.avail_out <= 6) this.onData(e2.output.subarray(0, e2.next_out)), e2.avail_out = 0;
    else {
      if (s2 = NA.deflate(e2, E2), s2 === ht) return e2.next_out > 0 && this.onData(e2.output.subarray(0, e2.next_out)), s2 = NA.deflateEnd(this.strm), this.onEnd(s2), this.ended = true, s2 === at;
      if (0 !== e2.avail_out) {
        if (E2 > 0 && e2.next_out > 0) this.onData(e2.output.subarray(0, e2.next_out)), e2.avail_out = 0;
        else if (0 === e2.avail_in) break;
      } else this.onData(e2.output);
    }
    return true;
  }, ot.prototype.onData = function(A2) {
    this.chunks.push(A2);
  }, ot.prototype.onEnd = function(A2) {
    A2 === at && (this.result = vA(this.chunks)), this.chunks = [], this.err = A2, this.msg = this.strm.msg;
  };
  var Bt = { Deflate: ot, deflate: Ct, deflateRaw: function(A2, t2) {
    return (t2 = t2 || {}).raw = true, Ct(A2, t2);
  }, gzip: function(A2, t2) {
    return (t2 = t2 || {}).gzip = true, Ct(A2, t2);
  }, constants: v };
  const wt = 16209;
  var ct = function(A2, t2) {
    let e2, i2, s2, E2, a2, h2, g2, n2, r2, o2, C2, B2, w2, c2, I2, _2, F2, M2, R2, l2, D2, S2, Q2, U2;
    const d2 = A2.state;
    e2 = A2.next_in, Q2 = A2.input, i2 = e2 + (A2.avail_in - 5), s2 = A2.next_out, U2 = A2.output, E2 = s2 - (t2 - A2.avail_out), a2 = s2 + (A2.avail_out - 257), h2 = d2.dmax, g2 = d2.wsize, n2 = d2.whave, r2 = d2.wnext, o2 = d2.window, C2 = d2.hold, B2 = d2.bits, w2 = d2.lencode, c2 = d2.distcode, I2 = (1 << d2.lenbits) - 1, _2 = (1 << d2.distbits) - 1;
    A: do {
      B2 < 15 && (C2 += Q2[e2++] << B2, B2 += 8, C2 += Q2[e2++] << B2, B2 += 8), F2 = w2[C2 & I2];
      t: for (; ; ) {
        if (M2 = F2 >>> 24, C2 >>>= M2, B2 -= M2, M2 = F2 >>> 16 & 255, 0 === M2) U2[s2++] = 65535 & F2;
        else {
          if (!(16 & M2)) {
            if (64 & M2) {
              if (32 & M2) {
                d2.mode = 16191;
                break A;
              }
              A2.msg = "invalid literal/length code", d2.mode = wt;
              break A;
            }
            F2 = w2[(65535 & F2) + (C2 & (1 << M2) - 1)];
            continue t;
          }
          for (R2 = 65535 & F2, M2 &= 15, M2 && (B2 < M2 && (C2 += Q2[e2++] << B2, B2 += 8), R2 += C2 & (1 << M2) - 1, C2 >>>= M2, B2 -= M2), B2 < 15 && (C2 += Q2[e2++] << B2, B2 += 8, C2 += Q2[e2++] << B2, B2 += 8), F2 = c2[C2 & _2]; ; ) {
            if (M2 = F2 >>> 24, C2 >>>= M2, B2 -= M2, M2 = F2 >>> 16 & 255, 16 & M2) {
              if (l2 = 65535 & F2, M2 &= 15, B2 < M2 && (C2 += Q2[e2++] << B2, B2 += 8, B2 < M2 && (C2 += Q2[e2++] << B2, B2 += 8)), l2 += C2 & (1 << M2) - 1, l2 > h2) {
                A2.msg = "invalid distance too far back", d2.mode = wt;
                break A;
              }
              if (C2 >>>= M2, B2 -= M2, M2 = s2 - E2, l2 > M2) {
                if (M2 = l2 - M2, M2 > n2 && d2.sane) {
                  A2.msg = "invalid distance too far back", d2.mode = wt;
                  break A;
                }
                if (D2 = 0, S2 = o2, 0 === r2) {
                  if (D2 += g2 - M2, M2 < R2) {
                    R2 -= M2;
                    do {
                      U2[s2++] = o2[D2++];
                    } while (--M2);
                    D2 = s2 - l2, S2 = U2;
                  }
                } else if (r2 < M2) {
                  if (D2 += g2 + r2 - M2, M2 -= r2, M2 < R2) {
                    R2 -= M2;
                    do {
                      U2[s2++] = o2[D2++];
                    } while (--M2);
                    if (D2 = 0, r2 < R2) {
                      M2 = r2, R2 -= M2;
                      do {
                        U2[s2++] = o2[D2++];
                      } while (--M2);
                      D2 = s2 - l2, S2 = U2;
                    }
                  }
                } else if (D2 += r2 - M2, M2 < R2) {
                  R2 -= M2;
                  do {
                    U2[s2++] = o2[D2++];
                  } while (--M2);
                  D2 = s2 - l2, S2 = U2;
                }
                for (; R2 > 2; ) U2[s2++] = S2[D2++], U2[s2++] = S2[D2++], U2[s2++] = S2[D2++], R2 -= 3;
                R2 && (U2[s2++] = S2[D2++], R2 > 1 && (U2[s2++] = S2[D2++]));
              } else {
                D2 = s2 - l2;
                do {
                  U2[s2++] = U2[D2++], U2[s2++] = U2[D2++], U2[s2++] = U2[D2++], R2 -= 3;
                } while (R2 > 2);
                R2 && (U2[s2++] = U2[D2++], R2 > 1 && (U2[s2++] = U2[D2++]));
              }
              break;
            }
            if (64 & M2) {
              A2.msg = "invalid distance code", d2.mode = wt;
              break A;
            }
            F2 = c2[(65535 & F2) + (C2 & (1 << M2) - 1)];
          }
        }
        break;
      }
    } while (e2 < i2 && s2 < a2);
    R2 = B2 >> 3, e2 -= R2, B2 -= R2 << 3, C2 &= (1 << B2) - 1, A2.next_in = e2, A2.next_out = s2, A2.avail_in = e2 < i2 ? i2 - e2 + 5 : 5 - (e2 - i2), A2.avail_out = s2 < a2 ? a2 - s2 + 257 : 257 - (s2 - a2), d2.hold = C2, d2.bits = B2;
  };
  const It = 15;
  const _t = new Uint16Array([3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258, 0, 0]);
  const Ft = new Uint8Array([16, 16, 16, 16, 16, 16, 16, 16, 17, 17, 17, 17, 18, 18, 18, 18, 19, 19, 19, 19, 20, 20, 20, 20, 21, 21, 21, 21, 16, 72, 78]);
  const Mt = new Uint16Array([1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577, 0, 0]);
  const Rt = new Uint8Array([16, 16, 16, 16, 17, 17, 18, 18, 19, 19, 20, 20, 21, 21, 22, 22, 23, 23, 24, 24, 25, 25, 26, 26, 27, 27, 28, 28, 29, 29, 64, 64]);
  var lt = (A2, t2, e2, i2, s2, E2, a2, h2) => {
    const g2 = h2.bits;
    let n2, r2, o2, C2, B2, w2, c2 = 0, I2 = 0, _2 = 0, F2 = 0, M2 = 0, R2 = 0, l2 = 0, D2 = 0, S2 = 0, Q2 = 0, U2 = null;
    const d2 = new Uint16Array(16), T2 = new Uint16Array(16);
    let P2, O2, f2, Y2 = null;
    for (c2 = 0; c2 <= It; c2++) d2[c2] = 0;
    for (I2 = 0; I2 < i2; I2++) d2[t2[e2 + I2]]++;
    for (M2 = g2, F2 = It; F2 >= 1 && 0 === d2[F2]; F2--) ;
    if (M2 > F2 && (M2 = F2), 0 === F2) return s2[E2++] = 20971520, s2[E2++] = 20971520, h2.bits = 1, 0;
    for (_2 = 1; _2 < F2 && 0 === d2[_2]; _2++) ;
    for (M2 < _2 && (M2 = _2), D2 = 1, c2 = 1; c2 <= It; c2++) if (D2 <<= 1, D2 -= d2[c2], D2 < 0) return -1;
    if (D2 > 0 && (0 === A2 || 1 !== F2)) return -1;
    for (T2[1] = 0, c2 = 1; c2 < It; c2++) T2[c2 + 1] = T2[c2] + d2[c2];
    for (I2 = 0; I2 < i2; I2++) 0 !== t2[e2 + I2] && (a2[T2[t2[e2 + I2]]++] = I2);
    if (0 === A2 ? (U2 = Y2 = a2, w2 = 20) : 1 === A2 ? (U2 = _t, Y2 = Ft, w2 = 257) : (U2 = Mt, Y2 = Rt, w2 = 0), Q2 = 0, I2 = 0, c2 = _2, B2 = E2, R2 = M2, l2 = 0, o2 = -1, S2 = 1 << M2, C2 = S2 - 1, 1 === A2 && S2 > 852 || 2 === A2 && S2 > 592) return 1;
    for (; ; ) {
      P2 = c2 - l2, a2[I2] + 1 < w2 ? (O2 = 0, f2 = a2[I2]) : a2[I2] >= w2 ? (O2 = Y2[a2[I2] - w2], f2 = U2[a2[I2] - w2]) : (O2 = 96, f2 = 0), n2 = 1 << c2 - l2, r2 = 1 << R2, _2 = r2;
      do {
        r2 -= n2, s2[B2 + (Q2 >> l2) + r2] = P2 << 24 | O2 << 16 | f2;
      } while (0 !== r2);
      for (n2 = 1 << c2 - 1; Q2 & n2; ) n2 >>= 1;
      if (0 !== n2 ? (Q2 &= n2 - 1, Q2 += n2) : Q2 = 0, I2++, 0 == --d2[c2]) {
        if (c2 === F2) break;
        c2 = t2[e2 + a2[I2]];
      }
      if (c2 > M2 && (Q2 & C2) !== o2) {
        for (0 === l2 && (l2 = M2), B2 += _2, R2 = c2 - l2, D2 = 1 << R2; R2 + l2 < F2 && (D2 -= d2[R2 + l2], !(D2 <= 0)); ) R2++, D2 <<= 1;
        if (S2 += 1 << R2, 1 === A2 && S2 > 852 || 2 === A2 && S2 > 592) return 1;
        o2 = Q2 & C2, s2[o2] = M2 << 24 | R2 << 16 | B2 - E2;
      }
    }
    return 0 !== Q2 && (s2[B2 + Q2] = c2 - l2 << 24 | 64 << 16), h2.bits = M2, 0;
  };
  const { Z_FINISH: Dt, Z_BLOCK: St, Z_TREES: Qt, Z_OK: Ut, Z_STREAM_END: dt, Z_NEED_DICT: Tt, Z_STREAM_ERROR: Pt, Z_DATA_ERROR: Ot, Z_MEM_ERROR: ft, Z_BUF_ERROR: Yt, Z_DEFLATED: Gt } = v;
  const Ht = 16180;
  const kt = 16190;
  const yt = 16191;
  const Kt = 16192;
  const ut = 16194;
  const pt = 16199;
  const Jt = 16200;
  const xt = 16206;
  const Lt = 16209;
  const mt = (A2) => (A2 >>> 24 & 255) + (A2 >>> 8 & 65280) + ((65280 & A2) << 8) + ((255 & A2) << 24);
  function bt() {
    this.strm = null, this.mode = 0, this.last = false, this.wrap = 0, this.havedict = false, this.flags = 0, this.dmax = 0, this.check = 0, this.total = 0, this.head = null, this.wbits = 0, this.wsize = 0, this.whave = 0, this.wnext = 0, this.window = null, this.hold = 0, this.bits = 0, this.length = 0, this.offset = 0, this.extra = 0, this.lencode = null, this.distcode = null, this.lenbits = 0, this.distbits = 0, this.ncode = 0, this.nlen = 0, this.ndist = 0, this.have = 0, this.next = null, this.lens = new Uint16Array(320), this.work = new Uint16Array(288), this.lendyn = null, this.distdyn = null, this.sane = 0, this.back = 0, this.was = 0;
  }
  const Wt = (A2) => {
    if (!A2) return 1;
    const t2 = A2.state;
    return !t2 || t2.strm !== A2 || t2.mode < Ht || t2.mode > 16211 ? 1 : 0;
  };
  const Nt = (A2) => {
    if (Wt(A2)) return Pt;
    const t2 = A2.state;
    return A2.total_in = A2.total_out = t2.total = 0, A2.msg = "", t2.wrap && (A2.adler = 1 & t2.wrap), t2.mode = Ht, t2.last = 0, t2.havedict = 0, t2.flags = -1, t2.dmax = 32768, t2.head = null, t2.hold = 0, t2.bits = 0, t2.lencode = t2.lendyn = new Int32Array(852), t2.distcode = t2.distdyn = new Int32Array(592), t2.sane = 1, t2.back = -1, Ut;
  };
  const zt = (A2) => {
    if (Wt(A2)) return Pt;
    const t2 = A2.state;
    return t2.wsize = 0, t2.whave = 0, t2.wnext = 0, Nt(A2);
  };
  const jt = (A2, t2) => {
    let e2;
    if (Wt(A2)) return Pt;
    const i2 = A2.state;
    return t2 < 0 ? (e2 = 0, t2 = -t2) : (e2 = 5 + (t2 >> 4), t2 < 48 && (t2 &= 15)), t2 && (t2 < 8 || t2 > 15) ? Pt : (null !== i2.window && i2.wbits !== t2 && (i2.window = null), i2.wrap = e2, i2.wbits = t2, zt(A2));
  };
  const vt = (A2, t2) => {
    if (!A2) return Pt;
    const e2 = new bt();
    A2.state = e2, e2.strm = A2, e2.window = null, e2.mode = Ht;
    const i2 = jt(A2, t2);
    return i2 !== Ut && (A2.state = null), i2;
  };
  let qt;
  let Xt;
  let Zt = true;
  const Vt = (A2) => {
    if (Zt) {
      qt = new Int32Array(512), Xt = new Int32Array(32);
      let t2 = 0;
      for (; t2 < 144; ) A2.lens[t2++] = 8;
      for (; t2 < 256; ) A2.lens[t2++] = 9;
      for (; t2 < 280; ) A2.lens[t2++] = 7;
      for (; t2 < 288; ) A2.lens[t2++] = 8;
      for (lt(1, A2.lens, 0, 288, qt, 0, A2.work, { bits: 9 }), t2 = 0; t2 < 32; ) A2.lens[t2++] = 5;
      lt(2, A2.lens, 0, 32, Xt, 0, A2.work, { bits: 5 }), Zt = false;
    }
    A2.lencode = qt, A2.lenbits = 9, A2.distcode = Xt, A2.distbits = 5;
  };
  const $t = (A2, t2, e2, i2) => {
    let s2;
    const E2 = A2.state;
    return null === E2.window && (E2.wsize = 1 << E2.wbits, E2.wnext = 0, E2.whave = 0, E2.window = new Uint8Array(E2.wsize)), i2 >= E2.wsize ? (E2.window.set(t2.subarray(e2 - E2.wsize, e2), 0), E2.wnext = 0, E2.whave = E2.wsize) : (s2 = E2.wsize - E2.wnext, s2 > i2 && (s2 = i2), E2.window.set(t2.subarray(e2 - i2, e2 - i2 + s2), E2.wnext), (i2 -= s2) ? (E2.window.set(t2.subarray(e2 - i2, e2), 0), E2.wnext = i2, E2.whave = E2.wsize) : (E2.wnext += s2, E2.wnext === E2.wsize && (E2.wnext = 0), E2.whave < E2.wsize && (E2.whave += s2))), 0;
  };
  var Ae = { inflateReset: zt, inflateReset2: jt, inflateResetKeep: Nt, inflateInit: (A2) => vt(A2, 15), inflateInit2: vt, inflate: (A2, t2) => {
    let e2, i2, s2, E2, a2, h2, g2, n2, r2, o2, C2, B2, w2, c2, I2, _2, F2, M2, R2, l2, D2, S2, Q2 = 0;
    const U2 = new Uint8Array(4);
    let d2, T2;
    const P2 = new Uint8Array([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
    if (Wt(A2) || !A2.output || !A2.input && 0 !== A2.avail_in) return Pt;
    e2 = A2.state, e2.mode === yt && (e2.mode = Kt), a2 = A2.next_out, s2 = A2.output, g2 = A2.avail_out, E2 = A2.next_in, i2 = A2.input, h2 = A2.avail_in, n2 = e2.hold, r2 = e2.bits, o2 = h2, C2 = g2, S2 = Ut;
    A: for (; ; ) switch (e2.mode) {
      case Ht:
        if (0 === e2.wrap) {
          e2.mode = Kt;
          break;
        }
        for (; r2 < 16; ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        if (2 & e2.wrap && 35615 === n2) {
          0 === e2.wbits && (e2.wbits = 15), e2.check = 0, U2[0] = 255 & n2, U2[1] = n2 >>> 8 & 255, e2.check = z(e2.check, U2, 2, 0), n2 = 0, r2 = 0, e2.mode = 16181;
          break;
        }
        if (e2.head && (e2.head.done = false), !(1 & e2.wrap) || (((255 & n2) << 8) + (n2 >> 8)) % 31) {
          A2.msg = "incorrect header check", e2.mode = Lt;
          break;
        }
        if ((15 & n2) !== Gt) {
          A2.msg = "unknown compression method", e2.mode = Lt;
          break;
        }
        if (n2 >>>= 4, r2 -= 4, D2 = 8 + (15 & n2), 0 === e2.wbits && (e2.wbits = D2), D2 > 15 || D2 > e2.wbits) {
          A2.msg = "invalid window size", e2.mode = Lt;
          break;
        }
        e2.dmax = 1 << e2.wbits, e2.flags = 0, A2.adler = e2.check = 1, e2.mode = 512 & n2 ? 16189 : yt, n2 = 0, r2 = 0;
        break;
      case 16181:
        for (; r2 < 16; ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        if (e2.flags = n2, (255 & e2.flags) !== Gt) {
          A2.msg = "unknown compression method", e2.mode = Lt;
          break;
        }
        if (57344 & e2.flags) {
          A2.msg = "unknown header flags set", e2.mode = Lt;
          break;
        }
        e2.head && (e2.head.text = n2 >> 8 & 1), 512 & e2.flags && 4 & e2.wrap && (U2[0] = 255 & n2, U2[1] = n2 >>> 8 & 255, e2.check = z(e2.check, U2, 2, 0)), n2 = 0, r2 = 0, e2.mode = 16182;
      case 16182:
        for (; r2 < 32; ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        e2.head && (e2.head.time = n2), 512 & e2.flags && 4 & e2.wrap && (U2[0] = 255 & n2, U2[1] = n2 >>> 8 & 255, U2[2] = n2 >>> 16 & 255, U2[3] = n2 >>> 24 & 255, e2.check = z(e2.check, U2, 4, 0)), n2 = 0, r2 = 0, e2.mode = 16183;
      case 16183:
        for (; r2 < 16; ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        e2.head && (e2.head.xflags = 255 & n2, e2.head.os = n2 >> 8), 512 & e2.flags && 4 & e2.wrap && (U2[0] = 255 & n2, U2[1] = n2 >>> 8 & 255, e2.check = z(e2.check, U2, 2, 0)), n2 = 0, r2 = 0, e2.mode = 16184;
      case 16184:
        if (1024 & e2.flags) {
          for (; r2 < 16; ) {
            if (0 === h2) break A;
            h2--, n2 += i2[E2++] << r2, r2 += 8;
          }
          e2.length = n2, e2.head && (e2.head.extra_len = n2), 512 & e2.flags && 4 & e2.wrap && (U2[0] = 255 & n2, U2[1] = n2 >>> 8 & 255, e2.check = z(e2.check, U2, 2, 0)), n2 = 0, r2 = 0;
        } else e2.head && (e2.head.extra = null);
        e2.mode = 16185;
      case 16185:
        if (1024 & e2.flags && (B2 = e2.length, B2 > h2 && (B2 = h2), B2 && (e2.head && (D2 = e2.head.extra_len - e2.length, e2.head.extra || (e2.head.extra = new Uint8Array(e2.head.extra_len)), e2.head.extra.set(i2.subarray(E2, E2 + B2), D2)), 512 & e2.flags && 4 & e2.wrap && (e2.check = z(e2.check, i2, B2, E2)), h2 -= B2, E2 += B2, e2.length -= B2), e2.length)) break A;
        e2.length = 0, e2.mode = 16186;
      case 16186:
        if (2048 & e2.flags) {
          if (0 === h2) break A;
          B2 = 0;
          do {
            D2 = i2[E2 + B2++], e2.head && D2 && e2.length < 65536 && (e2.head.name += String.fromCharCode(D2));
          } while (D2 && B2 < h2);
          if (512 & e2.flags && 4 & e2.wrap && (e2.check = z(e2.check, i2, B2, E2)), h2 -= B2, E2 += B2, D2) break A;
        } else e2.head && (e2.head.name = null);
        e2.length = 0, e2.mode = 16187;
      case 16187:
        if (4096 & e2.flags) {
          if (0 === h2) break A;
          B2 = 0;
          do {
            D2 = i2[E2 + B2++], e2.head && D2 && e2.length < 65536 && (e2.head.comment += String.fromCharCode(D2));
          } while (D2 && B2 < h2);
          if (512 & e2.flags && 4 & e2.wrap && (e2.check = z(e2.check, i2, B2, E2)), h2 -= B2, E2 += B2, D2) break A;
        } else e2.head && (e2.head.comment = null);
        e2.mode = 16188;
      case 16188:
        if (512 & e2.flags) {
          for (; r2 < 16; ) {
            if (0 === h2) break A;
            h2--, n2 += i2[E2++] << r2, r2 += 8;
          }
          if (4 & e2.wrap && n2 !== (65535 & e2.check)) {
            A2.msg = "header crc mismatch", e2.mode = Lt;
            break;
          }
          n2 = 0, r2 = 0;
        }
        e2.head && (e2.head.hcrc = e2.flags >> 9 & 1, e2.head.done = true), A2.adler = e2.check = 0, e2.mode = yt;
        break;
      case 16189:
        for (; r2 < 32; ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        A2.adler = e2.check = mt(n2), n2 = 0, r2 = 0, e2.mode = kt;
      case kt:
        if (0 === e2.havedict) return A2.next_out = a2, A2.avail_out = g2, A2.next_in = E2, A2.avail_in = h2, e2.hold = n2, e2.bits = r2, Tt;
        A2.adler = e2.check = 1, e2.mode = yt;
      case yt:
        if (t2 === St || t2 === Qt) break A;
      case Kt:
        if (e2.last) {
          n2 >>>= 7 & r2, r2 -= 7 & r2, e2.mode = xt;
          break;
        }
        for (; r2 < 3; ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        switch (e2.last = 1 & n2, n2 >>>= 1, r2 -= 1, 3 & n2) {
          case 0:
            e2.mode = 16193;
            break;
          case 1:
            if (Vt(e2), e2.mode = pt, t2 === Qt) {
              n2 >>>= 2, r2 -= 2;
              break A;
            }
            break;
          case 2:
            e2.mode = 16196;
            break;
          case 3:
            A2.msg = "invalid block type", e2.mode = Lt;
        }
        n2 >>>= 2, r2 -= 2;
        break;
      case 16193:
        for (n2 >>>= 7 & r2, r2 -= 7 & r2; r2 < 32; ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        if ((65535 & n2) != (n2 >>> 16 ^ 65535)) {
          A2.msg = "invalid stored block lengths", e2.mode = Lt;
          break;
        }
        if (e2.length = 65535 & n2, n2 = 0, r2 = 0, e2.mode = ut, t2 === Qt) break A;
      case ut:
        e2.mode = 16195;
      case 16195:
        if (B2 = e2.length, B2) {
          if (B2 > h2 && (B2 = h2), B2 > g2 && (B2 = g2), 0 === B2) break A;
          s2.set(i2.subarray(E2, E2 + B2), a2), h2 -= B2, E2 += B2, g2 -= B2, a2 += B2, e2.length -= B2;
          break;
        }
        e2.mode = yt;
        break;
      case 16196:
        for (; r2 < 14; ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        if (e2.nlen = 257 + (31 & n2), n2 >>>= 5, r2 -= 5, e2.ndist = 1 + (31 & n2), n2 >>>= 5, r2 -= 5, e2.ncode = 4 + (15 & n2), n2 >>>= 4, r2 -= 4, e2.nlen > 286 || e2.ndist > 30) {
          A2.msg = "too many length or distance symbols", e2.mode = Lt;
          break;
        }
        e2.have = 0, e2.mode = 16197;
      case 16197:
        for (; e2.have < e2.ncode; ) {
          for (; r2 < 3; ) {
            if (0 === h2) break A;
            h2--, n2 += i2[E2++] << r2, r2 += 8;
          }
          e2.lens[P2[e2.have++]] = 7 & n2, n2 >>>= 3, r2 -= 3;
        }
        for (; e2.have < 19; ) e2.lens[P2[e2.have++]] = 0;
        if (e2.lencode = e2.lendyn, e2.lenbits = 7, d2 = { bits: e2.lenbits }, S2 = lt(0, e2.lens, 0, 19, e2.lencode, 0, e2.work, d2), e2.lenbits = d2.bits, S2) {
          A2.msg = "invalid code lengths set", e2.mode = Lt;
          break;
        }
        e2.have = 0, e2.mode = 16198;
      case 16198:
        for (; e2.have < e2.nlen + e2.ndist; ) {
          for (; Q2 = e2.lencode[n2 & (1 << e2.lenbits) - 1], I2 = Q2 >>> 24, _2 = Q2 >>> 16 & 255, F2 = 65535 & Q2, !(I2 <= r2); ) {
            if (0 === h2) break A;
            h2--, n2 += i2[E2++] << r2, r2 += 8;
          }
          if (F2 < 16) n2 >>>= I2, r2 -= I2, e2.lens[e2.have++] = F2;
          else {
            if (16 === F2) {
              for (T2 = I2 + 2; r2 < T2; ) {
                if (0 === h2) break A;
                h2--, n2 += i2[E2++] << r2, r2 += 8;
              }
              if (n2 >>>= I2, r2 -= I2, 0 === e2.have) {
                A2.msg = "invalid bit length repeat", e2.mode = Lt;
                break;
              }
              D2 = e2.lens[e2.have - 1], B2 = 3 + (3 & n2), n2 >>>= 2, r2 -= 2;
            } else if (17 === F2) {
              for (T2 = I2 + 3; r2 < T2; ) {
                if (0 === h2) break A;
                h2--, n2 += i2[E2++] << r2, r2 += 8;
              }
              n2 >>>= I2, r2 -= I2, D2 = 0, B2 = 3 + (7 & n2), n2 >>>= 3, r2 -= 3;
            } else {
              for (T2 = I2 + 7; r2 < T2; ) {
                if (0 === h2) break A;
                h2--, n2 += i2[E2++] << r2, r2 += 8;
              }
              n2 >>>= I2, r2 -= I2, D2 = 0, B2 = 11 + (127 & n2), n2 >>>= 7, r2 -= 7;
            }
            if (e2.have + B2 > e2.nlen + e2.ndist) {
              A2.msg = "invalid bit length repeat", e2.mode = Lt;
              break;
            }
            for (; B2--; ) e2.lens[e2.have++] = D2;
          }
        }
        if (e2.mode === Lt) break;
        if (0 === e2.lens[256]) {
          A2.msg = "invalid code -- missing end-of-block", e2.mode = Lt;
          break;
        }
        if (e2.lenbits = 9, d2 = { bits: e2.lenbits }, S2 = lt(1, e2.lens, 0, e2.nlen, e2.lencode, 0, e2.work, d2), e2.lenbits = d2.bits, S2) {
          A2.msg = "invalid literal/lengths set", e2.mode = Lt;
          break;
        }
        if (e2.distbits = 6, e2.distcode = e2.distdyn, d2 = { bits: e2.distbits }, S2 = lt(2, e2.lens, e2.nlen, e2.ndist, e2.distcode, 0, e2.work, d2), e2.distbits = d2.bits, S2) {
          A2.msg = "invalid distances set", e2.mode = Lt;
          break;
        }
        if (e2.mode = pt, t2 === Qt) break A;
      case pt:
        e2.mode = Jt;
      case Jt:
        if (h2 >= 6 && g2 >= 258) {
          A2.next_out = a2, A2.avail_out = g2, A2.next_in = E2, A2.avail_in = h2, e2.hold = n2, e2.bits = r2, ct(A2, C2), a2 = A2.next_out, s2 = A2.output, g2 = A2.avail_out, E2 = A2.next_in, i2 = A2.input, h2 = A2.avail_in, n2 = e2.hold, r2 = e2.bits, e2.mode === yt && (e2.back = -1);
          break;
        }
        for (e2.back = 0; Q2 = e2.lencode[n2 & (1 << e2.lenbits) - 1], I2 = Q2 >>> 24, _2 = Q2 >>> 16 & 255, F2 = 65535 & Q2, !(I2 <= r2); ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        if (_2 && !(240 & _2)) {
          for (M2 = I2, R2 = _2, l2 = F2; Q2 = e2.lencode[l2 + ((n2 & (1 << M2 + R2) - 1) >> M2)], I2 = Q2 >>> 24, _2 = Q2 >>> 16 & 255, F2 = 65535 & Q2, !(M2 + I2 <= r2); ) {
            if (0 === h2) break A;
            h2--, n2 += i2[E2++] << r2, r2 += 8;
          }
          n2 >>>= M2, r2 -= M2, e2.back += M2;
        }
        if (n2 >>>= I2, r2 -= I2, e2.back += I2, e2.length = F2, 0 === _2) {
          e2.mode = 16205;
          break;
        }
        if (32 & _2) {
          e2.back = -1, e2.mode = yt;
          break;
        }
        if (64 & _2) {
          A2.msg = "invalid literal/length code", e2.mode = Lt;
          break;
        }
        e2.extra = 15 & _2, e2.mode = 16201;
      case 16201:
        if (e2.extra) {
          for (T2 = e2.extra; r2 < T2; ) {
            if (0 === h2) break A;
            h2--, n2 += i2[E2++] << r2, r2 += 8;
          }
          e2.length += n2 & (1 << e2.extra) - 1, n2 >>>= e2.extra, r2 -= e2.extra, e2.back += e2.extra;
        }
        e2.was = e2.length, e2.mode = 16202;
      case 16202:
        for (; Q2 = e2.distcode[n2 & (1 << e2.distbits) - 1], I2 = Q2 >>> 24, _2 = Q2 >>> 16 & 255, F2 = 65535 & Q2, !(I2 <= r2); ) {
          if (0 === h2) break A;
          h2--, n2 += i2[E2++] << r2, r2 += 8;
        }
        if (!(240 & _2)) {
          for (M2 = I2, R2 = _2, l2 = F2; Q2 = e2.distcode[l2 + ((n2 & (1 << M2 + R2) - 1) >> M2)], I2 = Q2 >>> 24, _2 = Q2 >>> 16 & 255, F2 = 65535 & Q2, !(M2 + I2 <= r2); ) {
            if (0 === h2) break A;
            h2--, n2 += i2[E2++] << r2, r2 += 8;
          }
          n2 >>>= M2, r2 -= M2, e2.back += M2;
        }
        if (n2 >>>= I2, r2 -= I2, e2.back += I2, 64 & _2) {
          A2.msg = "invalid distance code", e2.mode = Lt;
          break;
        }
        e2.offset = F2, e2.extra = 15 & _2, e2.mode = 16203;
      case 16203:
        if (e2.extra) {
          for (T2 = e2.extra; r2 < T2; ) {
            if (0 === h2) break A;
            h2--, n2 += i2[E2++] << r2, r2 += 8;
          }
          e2.offset += n2 & (1 << e2.extra) - 1, n2 >>>= e2.extra, r2 -= e2.extra, e2.back += e2.extra;
        }
        if (e2.offset > e2.dmax) {
          A2.msg = "invalid distance too far back", e2.mode = Lt;
          break;
        }
        e2.mode = 16204;
      case 16204:
        if (0 === g2) break A;
        if (B2 = C2 - g2, e2.offset > B2) {
          if (B2 = e2.offset - B2, B2 > e2.whave && e2.sane) {
            A2.msg = "invalid distance too far back", e2.mode = Lt;
            break;
          }
          B2 > e2.wnext ? (B2 -= e2.wnext, w2 = e2.wsize - B2) : w2 = e2.wnext - B2, B2 > e2.length && (B2 = e2.length), c2 = e2.window;
        } else c2 = s2, w2 = a2 - e2.offset, B2 = e2.length;
        B2 > g2 && (B2 = g2), g2 -= B2, e2.length -= B2;
        do {
          s2[a2++] = c2[w2++];
        } while (--B2);
        0 === e2.length && (e2.mode = Jt);
        break;
      case 16205:
        if (0 === g2) break A;
        s2[a2++] = e2.length, g2--, e2.mode = Jt;
        break;
      case xt:
        if (e2.wrap) {
          for (; r2 < 32; ) {
            if (0 === h2) break A;
            h2--, n2 |= i2[E2++] << r2, r2 += 8;
          }
          if (C2 -= g2, A2.total_out += C2, e2.total += C2, 4 & e2.wrap && C2 && (A2.adler = e2.check = e2.flags ? z(e2.check, s2, C2, a2 - C2) : W(e2.check, s2, C2, a2 - C2)), C2 = g2, 4 & e2.wrap && (e2.flags ? n2 : mt(n2)) !== e2.check) {
            A2.msg = "incorrect data check", e2.mode = Lt;
            break;
          }
          n2 = 0, r2 = 0;
        }
        e2.mode = 16207;
      case 16207:
        if (e2.wrap && e2.flags) {
          for (; r2 < 32; ) {
            if (0 === h2) break A;
            h2--, n2 += i2[E2++] << r2, r2 += 8;
          }
          if (4 & e2.wrap && n2 !== (4294967295 & e2.total)) {
            A2.msg = "incorrect length check", e2.mode = Lt;
            break;
          }
          n2 = 0, r2 = 0;
        }
        e2.mode = 16208;
      case 16208:
        S2 = dt;
        break A;
      case Lt:
        S2 = Ot;
        break A;
      case 16210:
        return ft;
      default:
        return Pt;
    }
    return A2.next_out = a2, A2.avail_out = g2, A2.next_in = E2, A2.avail_in = h2, e2.hold = n2, e2.bits = r2, (e2.wsize || C2 !== A2.avail_out && e2.mode < Lt && (e2.mode < xt || t2 !== Dt)) && $t(A2, A2.output, A2.next_out, C2 - A2.avail_out), o2 -= A2.avail_in, C2 -= A2.avail_out, A2.total_in += o2, A2.total_out += C2, e2.total += C2, 4 & e2.wrap && C2 && (A2.adler = e2.check = e2.flags ? z(e2.check, s2, C2, A2.next_out - C2) : W(e2.check, s2, C2, A2.next_out - C2)), A2.data_type = e2.bits + (e2.last ? 64 : 0) + (e2.mode === yt ? 128 : 0) + (e2.mode === pt || e2.mode === ut ? 256 : 0), (0 === o2 && 0 === C2 || t2 === Dt) && S2 === Ut && (S2 = Yt), S2;
  }, inflateEnd: (A2) => {
    if (Wt(A2)) return Pt;
    let t2 = A2.state;
    return t2.window && (t2.window = null), A2.state = null, Ut;
  }, inflateGetHeader: (A2, t2) => {
    if (Wt(A2)) return Pt;
    const e2 = A2.state;
    return 2 & e2.wrap ? (e2.head = t2, t2.done = false, Ut) : Pt;
  }, inflateSetDictionary: (A2, t2) => {
    const e2 = t2.length;
    let i2, s2, E2;
    return Wt(A2) ? Pt : (i2 = A2.state, 0 !== i2.wrap && i2.mode !== kt ? Pt : i2.mode === kt && (s2 = 1, s2 = W(s2, t2, e2, 0), s2 !== i2.check) ? Ot : (E2 = $t(A2, t2, e2, e2), E2 ? (i2.mode = 16210, ft) : (i2.havedict = 1, Ut)));
  }, inflateInfo: "pako inflate (from Nodeca project)" };
  var te = function() {
    this.text = 0, this.time = 0, this.xflags = 0, this.os = 0, this.extra = null, this.extra_len = 0, this.name = "", this.comment = "", this.hcrc = 0, this.done = false;
  };
  const ee = Object.prototype.toString;
  const { Z_NO_FLUSH: ie, Z_FINISH: se, Z_OK: Ee, Z_STREAM_END: ae, Z_NEED_DICT: he, Z_STREAM_ERROR: ge, Z_DATA_ERROR: ne, Z_MEM_ERROR: re } = v;
  function oe(A2) {
    this.options = jA({ chunkSize: 65536, windowBits: 15, to: "" }, A2 || {});
    const t2 = this.options;
    t2.raw && t2.windowBits >= 0 && t2.windowBits < 16 && (t2.windowBits = -t2.windowBits, 0 === t2.windowBits && (t2.windowBits = -15)), !(t2.windowBits >= 0 && t2.windowBits < 16) || A2 && A2.windowBits || (t2.windowBits += 32), t2.windowBits > 15 && t2.windowBits < 48 && (15 & t2.windowBits || (t2.windowBits |= 15)), this.err = 0, this.msg = "", this.ended = false, this.chunks = [], this.strm = new At(), this.strm.avail_out = 0;
    let e2 = Ae.inflateInit2(this.strm, t2.windowBits);
    if (e2 !== Ee) throw new Error(j[e2]);
    if (this.header = new te(), Ae.inflateGetHeader(this.strm, this.header), t2.dictionary && ("string" == typeof t2.dictionary ? t2.dictionary = ZA(t2.dictionary) : "[object ArrayBuffer]" === ee.call(t2.dictionary) && (t2.dictionary = new Uint8Array(t2.dictionary)), t2.raw && (e2 = Ae.inflateSetDictionary(this.strm, t2.dictionary), e2 !== Ee))) throw new Error(j[e2]);
  }
  function Ce(A2, t2) {
    const e2 = new oe(t2);
    if (e2.push(A2), e2.err) throw e2.msg || j[e2.err];
    return e2.result;
  }
  oe.prototype.push = function(A2, t2) {
    const e2 = this.strm, i2 = this.options.chunkSize, s2 = this.options.dictionary;
    let E2, a2, h2;
    if (this.ended) return false;
    for (a2 = t2 === ~~t2 ? t2 : true === t2 ? se : ie, "[object ArrayBuffer]" === ee.call(A2) ? e2.input = new Uint8Array(A2) : e2.input = A2, e2.next_in = 0, e2.avail_in = e2.input.length; ; ) {
      for (0 === e2.avail_out && (e2.output = new Uint8Array(i2), e2.next_out = 0, e2.avail_out = i2), E2 = Ae.inflate(e2, a2), E2 === he && s2 && (E2 = Ae.inflateSetDictionary(e2, s2), E2 === Ee ? E2 = Ae.inflate(e2, a2) : E2 === ne && (E2 = he)); e2.avail_in > 0 && E2 === ae && e2.state.wrap > 0 && 0 !== A2[e2.next_in]; ) Ae.inflateReset(e2), E2 = Ae.inflate(e2, a2);
      switch (E2) {
        case ge:
        case ne:
        case he:
        case re:
          return this.onEnd(E2), this.ended = true, false;
      }
      if (h2 = e2.avail_out, e2.next_out && (0 === e2.avail_out || E2 === ae)) if ("string" === this.options.to) {
        let A3 = $A(e2.output, e2.next_out), t3 = e2.next_out - A3, s3 = VA(e2.output, A3);
        e2.next_out = t3, e2.avail_out = i2 - t3, t3 && e2.output.set(e2.output.subarray(A3, A3 + t3), 0), this.onData(s3);
      } else this.onData(e2.output.length === e2.next_out ? e2.output : e2.output.subarray(0, e2.next_out));
      if (E2 !== Ee || 0 !== h2) {
        if (E2 === ae) return E2 = Ae.inflateEnd(this.strm), this.onEnd(E2), this.ended = true, true;
        if (0 === e2.avail_in) break;
      }
    }
    return true;
  }, oe.prototype.onData = function(A2) {
    this.chunks.push(A2);
  }, oe.prototype.onEnd = function(A2) {
    A2 === Ee && ("string" === this.options.to ? this.result = this.chunks.join("") : this.result = vA(this.chunks)), this.chunks = [], this.err = A2, this.msg = this.strm.msg;
  };
  var Be = { Inflate: oe, inflate: Ce, inflateRaw: function(A2, t2) {
    return (t2 = t2 || {}).raw = true, Ce(A2, t2);
  }, ungzip: Ce, constants: v };
  const { Deflate: we, deflate: ce, deflateRaw: Ie, gzip: _e } = Bt;
  const { Inflate: Fe, inflate: Me, inflateRaw: Re, ungzip: le } = Be;
  var De = ce;
  var Se = Fe;
  function Qe(A2, t2, e2 = 255) {
    const i2 = A2.length % t2;
    if (0 !== i2) {
      const s2 = new Uint8Array(t2 - i2).fill(e2), E2 = new Uint8Array(A2.length + s2.length);
      return E2.set(A2), E2.set(s2, A2.length), E2;
    }
    return A2;
  }
  function Ue(A2, t2 = 239) {
    for (let e2 = 0; e2 < A2.length; e2++) t2 ^= A2[e2];
    return t2;
  }
  function de(A2) {
    const t2 = new Uint8Array(A2.length);
    for (let e2 = 0; e2 < A2.length; e2++) t2[e2] = A2.charCodeAt(e2);
    return t2;
  }
  function Te(A2) {
    return new Promise((t2) => setTimeout(t2, A2));
  }
  class Pe {
    constructor(A2, t2 = false, e2 = true) {
      this.device = A2, this.tracing = t2, this.slipReaderEnabled = false, this.baudrate = 0, this.traceLog = "", this.lastTraceTime = Date.now(), this.buffer = new Uint8Array(0), this.onDeviceLostCallback = null, this.SLIP_END = 192, this.SLIP_ESC = 219, this.SLIP_ESC_END = 220, this.SLIP_ESC_ESC = 221, this._DTR_state = false, this.slipReaderEnabled = e2;
    }
    setDeviceLostCallback(A2) {
      this.onDeviceLostCallback = A2;
    }
    updateDevice(A2) {
      this.device = A2, this.trace("Device reference updated");
    }
    getInfo() {
      const A2 = this.device.getInfo();
      return A2.usbVendorId && A2.usbProductId ? `WebSerial VendorID 0x${A2.usbVendorId.toString(16)} ProductID 0x${A2.usbProductId.toString(16)}` : "";
    }
    getVid() {
      return this.device.getInfo().usbVendorId;
    }
    getPid() {
      return this.device.getInfo().usbProductId;
    }
    trace(A2) {
      const t2 = `${`TRACE ${(Date.now() - this.lastTraceTime).toFixed(3)}`} ${A2}`;
      console.log(t2), this.traceLog += t2 + "\n";
    }
    async returnTrace() {
      try {
        await navigator.clipboard.writeText(this.traceLog), console.log("Text copied to clipboard!");
      } catch (A2) {
        console.error("Failed to copy text:", A2);
      }
    }
    hexify(A2) {
      return Array.from(A2).map((A3) => A3.toString(16).padStart(2, "0")).join("").padEnd(16, " ");
    }
    hexConvert(A2, t2 = true) {
      if (t2 && A2.length > 16) {
        let t3 = "", e2 = A2;
        for (; e2.length > 0; ) {
          const A3 = e2.slice(0, 16), i2 = String.fromCharCode(...A3).split("").map((A4) => " " === A4 || A4 >= " " && A4 <= "~" && "  " !== A4 ? A4 : ".").join("");
          e2 = e2.slice(16), t3 += `
    ${this.hexify(A3.slice(0, 8))} ${this.hexify(A3.slice(8))} | ${i2}`;
        }
        return t3;
      }
      return this.hexify(A2);
    }
    slipWriter(A2) {
      const t2 = [];
      t2.push(192);
      for (let e2 = 0; e2 < A2.length; e2++) 219 === A2[e2] ? t2.push(219, 221) : 192 === A2[e2] ? t2.push(219, 220) : t2.push(A2[e2]);
      return t2.push(192), new Uint8Array(t2);
    }
    async write(A2) {
      const t2 = this.slipWriter(A2);
      if (this.device.writable) {
        const A3 = this.device.writable.getWriter();
        this.tracing && this.trace(`Write ${t2.length} bytes: ${this.hexConvert(t2)}`), await A3.write(t2), A3.releaseLock();
      }
    }
    appendArray(A2, t2) {
      const e2 = new Uint8Array(A2.length + t2.length);
      return e2.set(A2), e2.set(t2, A2.length), e2;
    }
    async readLoop() {
      for (var A2; this.device.readable; ) {
        this.reader = null === (A2 = this.device.readable) || void 0 === A2 ? void 0 : A2.getReader();
        try {
          const { value: A3, done: t2 } = await this.reader.read();
          if (t2) {
            this.trace("Serial port done");
            break;
          }
          if (A3 && A3.length) {
            const t3 = Uint8Array.from(A3);
            this.buffer = this.appendArray(this.buffer, t3);
          }
        } catch (A3) {
          if (A3 instanceof Error) {
            if (["BufferOverrunError", "FramingError", "BreakError", "ParityError"].includes(A3.name)) {
              this.trace(`Recoverable serial port error: ${A3.message}`);
              continue;
            }
            this.trace(`Unrecoverable serial port error: ${A3.message}`);
            break;
          }
          if (A3 instanceof DOMException) {
            this.onDeviceLostCallback ? this.onDeviceLostCallback() : this.trace(`Unrecoverable serial port error: ${A3.message}`);
            break;
          }
          this.trace(`Unrecoverable serial port error: ${A3}`);
          break;
        } finally {
          this.reader.releaseLock();
        }
      }
      this.trace("readLoop exited");
    }
    flushInput() {
      this.buffer = new Uint8Array(0);
    }
    async drainInput(A2 = 100, t2 = 400) {
      const e2 = Date.now() + t2;
      let i2 = -1;
      for (; Date.now() < e2 && this.buffer.length !== i2; ) i2 = this.buffer.length, await Te(A2);
      this.tracing && this.trace(`Drained ${this.buffer.length} bytes from serial buffer`), this.flushInput();
    }
    async flushOutput() {
      try {
        if (this.device.writable) {
          const A2 = this.device.writable.getWriter();
          await A2.close(), A2.releaseLock();
        }
      } catch (A2) {
        this.trace(`Error while flushing output: ${A2}`);
      }
    }
    inWaiting() {
      return this.buffer.length;
    }
    peek() {
      return this.buffer;
    }
    detectPanicHandler(A2) {
      const t2 = new TextDecoder("utf-8").decode(A2), e2 = t2.match(/G?uru Meditation Error: (?:Core \d panic'ed \(([a-zA-Z ]*)\))?/) || t2.match(/F?atal exception \(\d+\): (?:([a-zA-Z ]*)?.*epc)?/);
      if (e2) {
        const A3 = e2[1] || e2[2];
        throw new Error("Guru Meditation Error detected" + (A3 ? ` (${A3})` : ""));
      }
    }
    async read(t2) {
      let e2 = null, i2 = false, s2 = null;
      for (; ; ) {
        const E2 = Date.now();
        for (s2 = new Uint8Array(0); Date.now() - E2 < t2; ) {
          if (this.buffer.length > 0) {
            s2 = this.buffer, this.buffer = new Uint8Array(0);
            break;
          }
          await Te(1);
        }
        if (!s2 || 0 === s2.length) {
          const t3 = null === e2 ? "Serial data stream stopped: Possible serial noise or corruption." : "No serial data received.";
          throw this.tracing && this.trace(t3), new A(t3);
        }
        this.tracing && this.trace(`Read ${s2.length} bytes: ${this.hexConvert(s2)}`);
        for (let t3 = 0; t3 < s2.length; t3++) {
          const E3 = s2[t3];
          if (null === e2) {
            if (E3 !== this.SLIP_END) {
              this.tracing && this.trace(`Read invalid data: ${this.hexConvert(s2)}`);
              const t4 = this.buffer;
              throw this.tracing && this.trace(`Remaining data in serial buffer: ${this.hexConvert(t4)}`), this.detectPanicHandler(new Uint8Array([...s2, ...t4 || []])), new A(`Invalid head of packet (0x${E3.toString(16)}): Possible serial noise or corruption.`);
            }
            e2 = new Uint8Array(0);
          } else if (i2) if (i2 = false, E3 === this.SLIP_ESC_END) e2 = this.appendArray(e2, new Uint8Array([this.SLIP_END]));
          else {
            if (E3 !== this.SLIP_ESC_ESC) {
              this.tracing && this.trace(`Read invalid data: ${this.hexConvert(s2)}`);
              const t4 = this.buffer;
              throw this.tracing && this.trace(`Remaining data in serial buffer: ${this.hexConvert(t4)}`), this.detectPanicHandler(new Uint8Array([...s2, ...t4 || []])), new A(`Invalid SLIP escape (0xdb, 0x${E3.toString(16)})`);
            }
            e2 = this.appendArray(e2, new Uint8Array([this.SLIP_ESC]));
          }
          else if (E3 === this.SLIP_ESC) i2 = true;
          else {
            if (E3 === this.SLIP_END) {
              if (this.tracing && this.trace(`Received full packet: ${this.hexConvert(e2)}`), t3 + 1 < s2.length) {
                const A2 = s2.slice(t3 + 1);
                this.buffer = this.appendArray(A2, this.buffer);
              }
              return e2;
            }
            e2 = this.appendArray(e2, new Uint8Array([E3]));
          }
        }
      }
    }
    async rawRead(A2, t2) {
      let e2;
      try {
        if (!this.device.readable) return;
        for (e2 = this.device.readable.getReader(), this.reader = e2; !t2(); ) {
          const { value: t3, done: i2 } = await e2.read();
          if (i2 || !t3) break;
          this.tracing && this.trace(`Read ${t3.length} bytes: ${this.hexConvert(t3)}`), A2(t3);
        }
      } catch (A3) {
        this.trace(`Error reading from serial port: ${A3}`), A3 instanceof Error && "NetworkError" === A3.name && A3.message.includes("device has been lost") && (this.trace("Device lost detected (NetworkError)"), this.onDeviceLostCallback && this.onDeviceLostCallback());
      } finally {
        null == e2 || e2.releaseLock(), this.reader === e2 && (this.reader = void 0);
      }
    }
    async setRTS(A2) {
      await this.device.setSignals({ requestToSend: A2 }), await this.setDTR(this._DTR_state);
    }
    async setDTR(A2) {
      this._DTR_state = A2, await this.device.setSignals({ dataTerminalReady: A2 });
    }
    async setSignals(A2, t2, e2) {
      A2 && (this._DTR_state = A2), await this.device.setSignals({ dataTerminalReady: A2, requestToSend: t2, break: e2 });
    }
    async connect(A2 = 115200, t2 = {}) {
      await this.device.open({ baudRate: A2, dataBits: null == t2 ? void 0 : t2.dataBits, stopBits: null == t2 ? void 0 : t2.stopBits, bufferSize: null == t2 ? void 0 : t2.bufferSize, parity: null == t2 ? void 0 : t2.parity, flowControl: null == t2 ? void 0 : t2.flowControl }), this.baudrate = A2;
    }
    async changeBaudrate(A2, t2 = {}) {
      const e2 = this.device;
      return "function" == typeof e2.setBaudRate ? (this.tracing && this.trace(`Changing host baud rate to ${A2} in place`), await e2.setBaudRate(A2), this.baudrate = A2, false) : (this.tracing && this.trace(`Reopening serial port at ${A2} baud`), await this.disconnect(), await Te(50), await this.connect(A2, t2), await Te(50), this.readLoop(), true);
    }
    async waitForUnlock(A2) {
      for (; this.device.readable && this.device.readable.locked || this.device.writable && this.device.writable.locked; ) await Te(A2);
    }
    async disconnect() {
      var A2, t2;
      (null === (A2 = this.device.readable) || void 0 === A2 ? void 0 : A2.locked) && await (null === (t2 = this.reader) || void 0 === t2 ? void 0 : t2.cancel()), await this.waitForUnlock(400), await this.device.close(), this.reader = void 0;
    }
  }
  function Oe(A2) {
    return new Promise((t2) => setTimeout(t2, A2));
  }
  class fe {
    constructor(A2, t2) {
      this.resetDelay = t2, this.transport = A2;
    }
    async reset() {
      await this.transport.setSignals(false, true), await Oe(100), await this.transport.setSignals(true, false), await Oe(this.resetDelay), await this.transport.setSignals(false, false);
    }
  }
  class Ye {
    constructor(A2) {
      this.transport = A2;
    }
    async reset() {
      await this.transport.setRTS(false), await this.transport.setDTR(false), await Oe(100), await this.transport.setDTR(true), await this.transport.setRTS(false), await Oe(100), await this.transport.setRTS(true), await this.transport.setDTR(false), await this.transport.setRTS(true), await Oe(100), await this.transport.setRTS(false), await this.transport.setDTR(false);
    }
  }
  class Ge {
    constructor(A2, t2 = false) {
      this.transport = A2, this.usingUsbOtg = t2, this.transport = A2;
    }
    async reset() {
      this.usingUsbOtg ? (await Oe(200), await this.transport.setRTS(false), await Oe(200)) : (await Oe(100), await this.transport.setRTS(false));
    }
  }
  function He(A2) {
    const t2 = ["D", "R", "W"], e2 = A2.split("|");
    for (const A3 of e2) {
      const e3 = A3[0], i2 = A3.slice(1);
      if (!t2.includes(e3)) return false;
      if ("D" === e3 || "R" === e3) {
        if ("0" !== i2 && "1" !== i2) return false;
      } else if ("W" === e3) {
        const A4 = parseInt(i2);
        if (isNaN(A4) || A4 <= 0) return false;
      }
    }
    return true;
  }
  class ke {
    constructor(A2, t2) {
      this.transport = A2, this.sequenceString = t2, this.transport = A2;
    }
    async reset() {
      const A2 = { D: async (A3) => await this.transport.setDTR(A3), R: async (A3) => await this.transport.setRTS(A3), W: async (A3) => await Oe(A3) };
      try {
        if (!He(this.sequenceString)) return;
        const t2 = this.sequenceString.split("|");
        for (const e2 of t2) {
          const t3 = e2[0], i2 = e2.slice(1);
          "W" === t3 ? await A2.W(Number(i2)) : "D" !== t3 && "R" !== t3 || await A2[t3]("1" === i2);
        }
      } catch (A3) {
        throw new Error("Invalid custom reset sequence");
      }
    }
  }
  async function ye(A2, t2) {
    let e2;
    switch (A2) {
      case "ESP32":
        e2 = await Promise.resolve().then(function() {
          return vi;
        });
        break;
      case "ESP32-C2":
        e2 = await Promise.resolve().then(function() {
          return es;
        });
        break;
      case "ESP32-C3":
        e2 = await Promise.resolve().then(function() {
          return rs;
        });
        break;
      case "ESP32-C5":
        e2 = await Promise.resolve().then(function() {
          return Fs;
        });
        break;
      case "ESP32-C6":
        e2 = await Promise.resolve().then(function() {
          return ds;
        });
        break;
      case "ESP32-C61":
        e2 = await Promise.resolve().then(function() {
          return ks;
        });
        break;
      case "ESP32-H2":
        e2 = await Promise.resolve().then(function() {
          return ms;
        });
        break;
      case "ESP32-H4":
        e2 = await Promise.resolve().then(function() {
          return Xs;
        });
        break;
      case "ESP32-H21":
      case "ESP32-E22":
        break;
      case "ESP32-P4":
        e2 = t2 && t2 < 300 ? await Promise.resolve().then(function() {
          return sE;
        }) : await Promise.resolve().then(function() {
          return CE;
        });
        break;
      case "ESP32-S2":
        e2 = await Promise.resolve().then(function() {
          return RE;
        });
        break;
      case "ESP32-S3":
        e2 = await Promise.resolve().then(function() {
          return OE;
        });
        break;
      case "ESP32-S31":
        e2 = await Promise.resolve().then(function() {
          return uE;
        });
        break;
      case "ESP8266":
        e2 = await Promise.resolve().then(function() {
          return NE;
        });
    }
    if (e2) {
      const A3 = "default" in e2 ? e2.default : e2;
      return { bss_start: A3.bss_start, data: A3.data, data_start: A3.data_start, entry: A3.entry, text: A3.text, text_start: A3.text_start, decodedData: Ke(A3.data), decodedText: Ke(A3.text) };
    }
  }
  function Ke(A2) {
    const t2 = atob(A2).split("").map(function(A3) {
      return A3.charCodeAt(0);
    });
    return new Uint8Array(t2);
  }
  class ue {
    constructor() {
      this.FLASH_SIZES = { "1MB": 0, "2MB": 16, "4MB": 32, "8MB": 48, "16MB": 64, "32MB": 80, "64MB": 96, "128MB": 112 }, this.FLASH_FREQUENCY = { "80m": 15, "40m": 0, "26m": 1, "20m": 2 }, this.USES_MAGIC_VALUE = false;
    }
    getEraseSize(A2, t2) {
      return t2;
    }
  }
  class pe extends ue {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP8266", this.USES_MAGIC_VALUE = true, this.CHIP_DETECT_MAGIC_VALUE = [4293968129], this.EFUSE_RD_REG_BASE = 1072693328, this.UART_CLKDIV_REG = 1610612756, this.UART_CLKDIV_MASK = 1048575, this.XTAL_CLK_DIVIDER = 2, this.FLASH_WRITE_SIZE = 16384, this.BOOTLOADER_FLASH_OFFSET = 0, this.UART_DATE_REG_ADDR = 0, this.FLASH_SIZES = { "512KB": 0, "256KB": 16, "1MB": 32, "2MB": 48, "4MB": 64, "2MB-c1": 80, "4MB-c1": 96, "8MB": 128, "16MB": 144 }, this.FLASH_FREQUENCY = { "80m": 15, "40m": 0, "26m": 1, "20m": 2 }, this.MEMORY_MAP = [[1072693248, 1072693264, "DPORT"], [1073643520, 1073741824, "DRAM"], [1074790400, 1074823168, "IRAM"], [1075843088, 1076760592, "IROM"]], this.SPI_REG_BASE = 1610613248, this.SPI_USR_OFFS = 28, this.SPI_USR1_OFFS = 32, this.SPI_USR2_OFFS = 36, this.SPI_MOSI_DLEN_OFFS = 0, this.SPI_MISO_DLEN_OFFS = 0, this.SPI_W0_OFFS = 64, this.getChipFeatures = async (A2) => {
        const t2 = ["WiFi"];
        return "ESP8285" == await this.getChipDescription(A2) && t2.push("Embedded Flash"), t2;
      };
    }
    async readEfuse(A2, t2) {
      const e2 = this.EFUSE_RD_REG_BASE + 4 * t2;
      return A2.debug("Read efuse " + e2), await A2.readReg(e2);
    }
    async getChipDescription(A2) {
      const t2 = await this.readEfuse(A2, 2);
      return !!(16 & await this.readEfuse(A2, 0) | 65536 & t2) ? "ESP8285" : "ESP8266EX";
    }
    async getCrystalFreq(A2) {
      const t2 = await A2.readReg(this.UART_CLKDIV_REG) & this.UART_CLKDIV_MASK, e2 = A2.transport.baudrate * t2 / 1e6 / this.XTAL_CLK_DIVIDER;
      let i2;
      return i2 = e2 > 33 ? 40 : 26, Math.abs(i2 - e2) > 1 && A2.info("WARNING: Detected crystal freq " + e2 + "MHz is quite different to normalized freq " + i2 + "MHz. Unsupported crystal in use?"), i2;
    }
    _d2h(A2) {
      const t2 = (+A2).toString(16);
      return 1 === t2.length ? "0" + t2 : t2;
    }
    async readMac(A2) {
      let t2 = await this.readEfuse(A2, 0);
      t2 >>>= 0;
      let e2 = await this.readEfuse(A2, 1);
      e2 >>>= 0;
      let i2 = await this.readEfuse(A2, 3);
      i2 >>>= 0;
      const s2 = new Uint8Array(6);
      return 0 != i2 ? (s2[0] = i2 >> 16 & 255, s2[1] = i2 >> 8 & 255, s2[2] = 255 & i2) : e2 >> 16 & 255 ? 1 == (e2 >> 16 & 255) ? (s2[0] = 172, s2[1] = 208, s2[2] = 116) : A2.error("Unknown OUI") : (s2[0] = 24, s2[1] = 254, s2[2] = 52), s2[3] = e2 >> 8 & 255, s2[4] = 255 & e2, s2[5] = t2 >> 24 & 255, this._d2h(s2[0]) + ":" + this._d2h(s2[1]) + ":" + this._d2h(s2[2]) + ":" + this._d2h(s2[3]) + ":" + this._d2h(s2[4]) + ":" + this._d2h(s2[5]);
    }
    getEraseSize(A2, t2) {
      return t2;
    }
  }
  pe.IROM_MAP_START = 1075838976, pe.IROM_MAP_END = 1076887552;
  var Je = Object.freeze({ __proto__: null, ESP8266ROM: pe });
  const xe = 233;
  function Le(A2, t2) {
    return A2 + (t2 - 1 - A2 % t2);
  }
  function me(A2, t2) {
    return A2[t2] | A2[t2 + 1] << 8 | A2[t2 + 2] << 16 | A2[t2 + 3] << 24;
  }
  class be {
    constructor(A2, t2, e2 = null, i2 = 0) {
      this.addr = A2, this.data = t2, this.fileOffs = e2, this.flags = i2, this.includeInChecksum = true, 0 !== this.addr && this.padToAlignment(4);
    }
    copyWithNewAddr(A2) {
      return new be(A2, this.data, 0);
    }
    splitImage(A2) {
      const t2 = new be(this.addr, this.data.slice(0, A2), 0);
      return this.data = this.data.slice(A2), this.addr += A2, this.fileOffs = null, t2;
    }
    toString() {
      let A2 = `len 0x${this.data.length.toString(16).padStart(5, "0")} load 0x${this.addr.toString(16).padStart(8, "0")}`;
      return null !== this.fileOffs && (A2 += ` file_offs 0x${this.fileOffs.toString(16).padStart(8, "0")}`), A2;
    }
    getMemoryType(A2) {
      return A2.ROM_LOADER.MEMORY_MAP.filter((A3) => A3[0] <= this.addr && this.addr < A3[1]).map((A3) => A3[2]);
    }
    padToAlignment(A2) {
      this.data = Qe(this.data, A2, 0);
    }
  }
  class We extends be {
    constructor(A2, t2, e2, i2) {
      super(t2, e2, null, i2), this.name = A2;
    }
    toString() {
      return `${this.name} ${super.toString()}`;
    }
  }
  class Ne {
    constructor(A2) {
      this.SEG_HEADER_LEN = 8, this.SHA256_DIGEST_LEN = 32, this.ELF_FLAG_WRITE = 1, this.ELF_FLAG_READ = 2, this.ELF_FLAG_EXEC = 4, this.segments = [], this.entrypoint = 0, this.elfSha256 = null, this.elfSha256Offset = 0, this.padToSize = 0, this.flashMode = 0, this.flashSizeFreq = 0, this.checksum = 0, this.datalength = 0, this.IROM_ALIGN = 0, this.MMU_PAGE_SIZE_CONF = [], this.ROM_LOADER = A2;
    }
    loadCommonHeader(t2, e2, i2) {
      const s2 = t2[e2], E2 = t2[e2 + 1];
      if (this.flashMode = t2[e2 + 2], this.flashSizeFreq = t2[e2 + 3], this.entrypoint = me(t2, e2 + 4), s2 !== i2) throw new A(`Invalid firmware image magic=0x${s2.toString(16)}`);
      return E2;
    }
    verify() {
      if (this.segments.length > 16) throw new A(`Invalid segment count ${this.segments.length} (max 16). Usually this indicates a linker script problem.`);
    }
    loadSegment(t2, e2, i2 = false) {
      const s2 = e2, E2 = me(t2, e2), a2 = me(t2, e2 + 4);
      this.warnIfUnusualSegment(E2, a2, i2);
      const h2 = t2.slice(e2 + 8, e2 + 8 + a2);
      if (h2.length < a2) throw new A(`End of file reading segment 0x${E2.toString(16)}, length ${a2} (actual length ${h2.length})`);
      const g2 = new be(E2, h2, s2);
      return this.segments.push(g2), g2;
    }
    warnIfUnusualSegment(A2, t2, e2) {
      e2 || (A2 > 1075838976 || A2 < 1073610752 || t2 > 65536) && console.warn(`WARNING: Suspicious segment 0x${A2.toString(16)}, length ${t2}`);
    }
    maybePatchSegmentData(t2, e2) {
      const i2 = t2.length;
      if (this.elfSha256Offset >= e2 && this.elfSha256Offset < e2 + i2) {
        const s2 = this.elfSha256Offset - e2;
        if (s2 < this.SEG_HEADER_LEN || s2 + this.SHA256_DIGEST_LEN > i2) throw new A(`Cannot place SHA256 digest on segment boundary(elf_sha256_offset=${this.elfSha256Offset}, file_pos=${e2}, segment_size=${i2})`);
        const E2 = s2 - this.SEG_HEADER_LEN;
        if (!t2.slice(E2, E2 + this.SHA256_DIGEST_LEN).every((A2) => 0 === A2)) throw new A(`Contents of segment at SHA256 digest offset 0x${this.elfSha256Offset.toString(16)} are not all zero. Refusing to overwrite.`);
        if (!this.elfSha256 || this.elfSha256.length !== this.SHA256_DIGEST_LEN) throw new A("ELF SHA256 digest is not properly initialized");
        const a2 = t2.slice(0, E2), h2 = t2.slice(E2 + this.SHA256_DIGEST_LEN), g2 = a2.length + this.elfSha256.length + h2.length, n2 = new Uint8Array(g2);
        return n2.set(a2, 0), n2.set(this.elfSha256, a2.length), n2.set(h2, a2.length + this.elfSha256.length), n2;
      }
      return t2;
    }
    saveSegment(A2, t2, e2, i2 = null) {
      const s2 = this.maybePatchSegmentData(e2.data, t2), E2 = new DataView(A2.buffer, t2);
      return E2.setUint32(0, e2.addr, true), E2.setUint32(4, s2.length, true), A2.set(s2, t2 + 8), null !== i2 ? Ue(s2, i2) : 0;
    }
    saveFlashSegment(A2, t2, e2, i2 = null) {
      if ("ESP32" === this.ROM_LOADER.CHIP_NAME) {
        const A3 = (t2 + e2.data.length + this.SEG_HEADER_LEN) % this.IROM_ALIGN;
        if (A3 < 36) {
          const t3 = new Uint8Array(e2.data.length + (36 - A3));
          t3.set(e2.data), t3.fill(0, e2.data.length), e2.data = t3;
        }
      }
      return this.saveSegment(A2, t2, e2, i2);
    }
    readChecksum(A2, t2) {
      return A2[Le(t2, 16)];
    }
    calculateChecksum() {
      let A2 = 239;
      for (const t2 of this.segments) t2.includeInChecksum && (A2 = Ue(t2.data, A2));
      return A2;
    }
    appendChecksum(A2, t2, e2) {
      A2[Le(t2, 16)] = e2;
    }
    writeCommonHeader(A2, t2, e2) {
      A2[t2] = xe, A2[t2 + 1] = e2, A2[t2 + 2] = this.flashMode, A2[t2 + 3] = this.flashSizeFreq;
      new DataView(A2.buffer, t2 + 4).setUint32(0, this.entrypoint, true);
    }
    isIromAddr(A2) {
      return pe.IROM_MAP_START <= A2 && A2 < pe.IROM_MAP_END;
    }
    getIromSegment() {
      const t2 = this.segments.filter((A2) => this.isIromAddr(A2.addr));
      if (t2.length > 0) {
        if (1 !== t2.length) throw new A(`Found ${t2.length} segments that could be irom0. Bad ELF file?`);
        return t2[0];
      }
      return null;
    }
    getNonIromSegments() {
      const A2 = this.getIromSegment();
      return this.segments.filter((t2) => t2 !== A2);
    }
    sortSegments() {
      this.segments.length && this.segments.sort((A2, t2) => A2.addr - t2.addr);
    }
    mergeAdjacentSegments() {
      if (!this.segments.length) return;
      const A2 = [];
      for (let t2 = this.segments.length - 1; t2 > 0; t2--) {
        const e2 = this.segments[t2 - 1], i2 = this.segments[t2];
        if (e2.getMemoryType(this).join(",") === i2.getMemoryType(this).join(",") && e2.includeInChecksum === i2.includeInChecksum && i2.addr === e2.addr + e2.data.length && (i2.flags & this.ELF_FLAG_EXEC) == (e2.flags & this.ELF_FLAG_EXEC)) {
          const A3 = new Uint8Array(e2.data.length + i2.data.length);
          A3.set(e2.data), A3.set(i2.data, e2.data.length), e2.data = A3;
        } else A2.unshift(i2);
      }
      A2.unshift(this.segments[0]), this.segments = A2;
    }
    setMmuPageSize(t2) {
      if (this.MMU_PAGE_SIZE_CONF || t2 === this.IROM_ALIGN) {
        if (this.MMU_PAGE_SIZE_CONF && !this.MMU_PAGE_SIZE_CONF.includes(t2)) {
          const e2 = this.MMU_PAGE_SIZE_CONF.map((A2) => A2 / 1024 + "KB").join(", ");
          throw new A(`${t2} bytes is not a valid ${this.ROM_LOADER.CHIP_NAME} page size, select from ${e2}.`);
        }
        this.IROM_ALIGN = t2;
      } else console.warn(`WARNING: Changing MMU page size is not supported on ${this.ROM_LOADER.CHIP_NAME}! ` + (0 !== this.IROM_ALIGN ? `Defaulting to ${this.IROM_ALIGN / 1024}KB.` : ""));
    }
  }
  class ze extends Ne {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2), this.securePad = null, this.flashMode = 0, this.flashSizeFreq = 0, this.version = 1, this.WP_PIN_DISABLED = 238, this.wpPin = this.WP_PIN_DISABLED, this.clkDrv = 0, this.qDrv = 0, this.dDrv = 0, this.csDrv = 0, this.hdDrv = 0, this.wpDrv = 0, this.chipId = 0, this.minRev = 0, this.minRevFull = 0, this.maxRevFull = 0, this.storedDigest = null, this.calcDigest = null, this.dataLength = 0, this.IROM_ALIGN = 65536, this.ROM_LOADER = A2, this.appendDigest = e2, this.ramOnlyHeader = i2, null !== t2 && this.loadFromFile(t2);
    }
    async loadFromFile(A2) {
      const t2 = A2 instanceof Uint8Array ? A2 : de(A2);
      let e2 = 0;
      const i2 = this.loadCommonHeader(t2, e2, xe);
      e2 += 8, this.loadExtendedHeader(t2, e2), e2 += 16;
      for (let A3 = 0; A3 < i2; A3++) {
        e2 += 8 + this.loadSegment(t2, e2).data.length;
      }
      if (this.checksum = this.readChecksum(t2, e2), e2 = Le(e2, 16), this.appendDigest) {
        const A3 = e2;
        this.storedDigest = t2.slice(e2, e2 + this.SHA256_DIGEST_LEN);
        const i3 = await crypto.subtle.digest("SHA-256", t2.slice(0, A3));
        this.calcDigest = new Uint8Array(i3), this.dataLength = A3 - 0;
      }
      this.verify();
    }
    isFlashAddr(A2) {
      return this.ROM_LOADER.IROM_MAP_START <= A2 && A2 < this.ROM_LOADER.IROM_MAP_END || this.ROM_LOADER.DROM_MAP_START <= A2 && A2 < this.ROM_LOADER.DROM_MAP_END;
    }
    async save() {
      let t2 = 0;
      const e2 = new Uint8Array(1048576);
      let i2 = 0;
      this.writeCommonHeader(e2, i2, this.segments.length), i2 += 8, this.saveExtendedHeader(e2, i2), i2 += 16;
      let s2 = 239;
      const E2 = this.segments.filter((A2) => this.isFlashAddr(A2.addr)).sort((A2, t3) => A2.addr - t3.addr), a2 = this.segments.filter((A2) => !this.isFlashAddr(A2.addr)).sort((A2, t3) => A2.addr - t3.addr);
      for (let A2 = 0; A2 < E2.length; A2++) {
        const t3 = E2[A2];
        if (t3 instanceof We && ".flash.appdesc" === t3.name) {
          E2.splice(A2, 1), E2.unshift(t3);
          break;
        }
      }
      for (let A2 = 0; A2 < a2.length; A2++) {
        const t3 = a2[A2];
        if (t3 instanceof We && ".dram0.bootdesc" === t3.name) {
          a2.splice(A2, 1), a2.unshift(t3);
          break;
        }
      }
      if (E2.length > 0) {
        let t3 = E2[0].addr;
        for (const e3 of E2.slice(1)) {
          if (Math.floor(e3.addr / this.IROM_ALIGN) === Math.floor(t3 / this.IROM_ALIGN)) throw new A(`Segment loaded at 0x${e3.addr.toString(16)} lands in same 64KB flash mapping as segment loaded at 0x${t3.toString(16)}. Can't generate binary. Suggest changing linker script or ELF to merge sections.`);
          t3 = e3.addr;
        }
      }
      if (this.ramOnlyHeader) {
        for (const A2 of a2) s2 = this.saveSegment(e2, i2, A2, s2), i2 += 8 + A2.data.length, t2++;
        this.appendChecksum(e2, i2, s2), i2 = Le(i2, 16);
        for (const A2 of E2.reverse()) {
          let E3 = this.getAlignmentDataNeeded(A2, i2);
          if (E3 > 0) {
            E3 < this.ROM_LOADER.BOOTLOADER_FLASH_OFFSET - this.SEG_HEADER_LEN && (E3 += this.IROM_ALIGN), E3 -= this.ROM_LOADER.BOOTLOADER_FLASH_OFFSET;
            const A3 = new be(0, new Uint8Array(E3).fill(0), i2);
            s2 = this.saveSegment(e2, i2, A3, s2), i2 += 8 + E3, t2++;
          }
          this.saveFlashSegment(e2, i2, A2), i2 += 8 + A2.data.length, t2++;
        }
      } else {
        for (; E2.length > 0; ) {
          const A2 = E2[0], h3 = this.getAlignmentDataNeeded(A2, i2);
          if (h3 > 0) {
            if (a2.length > 0 && h3 > this.SEG_HEADER_LEN) {
              const A3 = a2[0].splitImage(h3);
              0 === a2[0].data.length && a2.shift(), s2 = this.saveSegment(e2, i2, A3, s2);
            } else {
              const A3 = new be(0, new Uint8Array(h3).fill(0), i2);
              s2 = this.saveSegment(e2, i2, A3, s2);
            }
            i2 += 8 + h3, t2++;
          } else {
            if ((i2 + 8) % this.IROM_ALIGN != A2.addr % this.IROM_ALIGN) throw new Error("Flash segment alignment mismatch");
            s2 = this.saveFlashSegment(e2, i2, A2, s2), E2.shift(), i2 += 8 + A2.data.length, t2++;
          }
        }
        for (const A2 of a2) s2 = this.saveSegment(e2, i2, A2, s2), i2 += 8 + A2.data.length, t2++;
      }
      if (this.securePad) {
        if (!this.appendDigest) throw new Error("secure_pad only applies if a SHA-256 digest is also appended to the image");
        const A2 = (i2 + this.SEG_HEADER_LEN) % this.IROM_ALIGN, E3 = 16;
        let a3 = 0;
        "1" === this.securePad ? a3 = 112 : "2" === this.securePad && (a3 = 32);
        const h3 = (this.IROM_ALIGN - A2 - E3 - a3) % this.IROM_ALIGN, g2 = new be(0, new Uint8Array(h3).fill(0), i2);
        s2 = this.saveSegment(e2, i2, g2, s2), i2 += 8 + h3, t2++;
      }
      this.ramOnlyHeader || (this.appendChecksum(e2, i2, s2), i2 = Le(i2, 16));
      const h2 = i2;
      if (this.ramOnlyHeader ? e2[1] = a2.length : e2[1] = t2, this.appendDigest) {
        const A2 = await crypto.subtle.digest("SHA-256", e2.slice(0, h2)), t3 = new Uint8Array(A2);
        e2.set(t3, h2), i2 += 32;
      }
      if (this.padToSize && i2 % this.padToSize != 0) {
        const A2 = this.padToSize - i2 % this.padToSize, t3 = new Uint8Array(A2);
        t3.fill(255), e2.set(t3, i2), i2 += A2;
      }
      return e2;
    }
    loadExtendedHeader(A2, t2) {
      const e2 = new DataView(A2.buffer, t2);
      this.wpPin = e2.getUint8(0);
      const i2 = e2.getUint8(1);
      [this.clkDrv, this.qDrv] = this.splitByte(i2);
      const s2 = e2.getUint8(2);
      [this.dDrv, this.csDrv] = this.splitByte(s2);
      const E2 = e2.getUint8(3);
      [this.hdDrv, this.wpDrv] = this.splitByte(E2), this.chipId = e2.getUint8(4), void 0 !== this.ROM_LOADER.IMAGE_CHIP_ID && this.chipId !== this.ROM_LOADER.IMAGE_CHIP_ID && console.warn(`Unexpected chip id in image. Expected ${this.ROM_LOADER.IMAGE_CHIP_ID} but value was ${this.chipId}. Is this image for a different chip model?`), this.minRev = e2.getUint8(5), this.minRevFull = e2.getUint16(6, true), this.maxRevFull = e2.getUint16(8, true);
      const a2 = e2.getUint8(15);
      if (0 !== a2 && 1 !== a2) throw new Error(`Invalid value for append_digest field (0x${a2.toString(16)}). Should be 0 or 1.`);
      this.appendDigest = 1 === a2;
    }
    saveExtendedHeader(A2, t2) {
      var e2;
      const i2 = new ArrayBuffer(16), s2 = new DataView(i2);
      s2.setUint8(0, this.wpPin), s2.setUint8(1, this.joinByte(this.clkDrv, this.qDrv)), s2.setUint8(2, this.joinByte(this.dDrv, this.csDrv)), s2.setUint8(3, this.joinByte(this.hdDrv, this.wpDrv)), s2.setUint8(4, null !== (e2 = this.ROM_LOADER.IMAGE_CHIP_ID) && void 0 !== e2 ? e2 : 0), s2.setUint8(5, this.minRev), s2.setUint16(6, this.minRevFull, true), s2.setUint16(8, this.maxRevFull, true);
      for (let A3 = 9; A3 < 15; A3++) s2.setUint8(A3, 0);
      s2.setUint8(15, this.appendDigest ? 1 : 0), A2.set(new Uint8Array(i2), t2);
    }
    splitByte(A2) {
      return [15 & A2, A2 >> 4 & 15];
    }
    joinByte(A2, t2) {
      return 15 & A2 | (15 & t2) << 4;
    }
    getAlignmentDataNeeded(A2, t2) {
      const e2 = A2.addr % this.IROM_ALIGN - this.SEG_HEADER_LEN;
      let i2 = this.IROM_ALIGN - t2 % this.IROM_ALIGN + e2;
      return 0 === i2 || i2 === this.IROM_ALIGN ? 0 : (i2 -= this.SEG_HEADER_LEN, i2 < 0 && (i2 += this.IROM_ALIGN), i2);
    }
  }
  class je extends Ne {
    constructor(A2, t2 = null) {
      super(A2), this.version = 1, this.ROM_LOADER = A2, this.flashMode = 0, this.flashSizeFreq = 0, null !== t2 && this.loadFromFile(t2);
    }
    loadFromFile(A2) {
      const t2 = A2 instanceof Uint8Array ? A2 : de(A2);
      let e2 = 0;
      const i2 = this.loadCommonHeader(t2, e2, xe);
      e2 += 8;
      for (let A3 = 0; A3 < i2; A3++) {
        e2 += 8 + this.loadSegment(t2, e2).data.length;
      }
      this.checksum = this.readChecksum(t2, e2), this.verify();
    }
    defaultOutputName(A2) {
      return A2 + "-";
    }
  }
  class ve extends Ne {
    constructor(A2, t2 = null) {
      super(A2), this.version = 2, this.ROM_LOADER = A2, this.flashMode = 0, this.flashSizeFreq = 0, null !== t2 && this.loadFromFile(t2);
    }
    async loadFromFile(A2) {
      const t2 = A2 instanceof Uint8Array ? A2 : de(A2);
      let e2 = 0;
      const i2 = this.loadCommonHeader(t2, e2, ve.IMAGE_V2_MAGIC);
      e2 += 8, i2 !== ve.IMAGE_V2_SEGMENT && console.warn(`Warning: V2 header has unexpected "segment" count ${i2} (usually 4)`);
      const s2 = this.flashMode, E2 = this.flashSizeFreq, a2 = this.entrypoint, h2 = this.loadSegment(t2, e2, true);
      h2.addr = 0, h2.includeInChecksum = false, e2 += 8 + h2.data.length;
      const g2 = this.loadCommonHeader(t2, e2, xe);
      e2 += 8, s2 !== this.flashMode && console.warn(`WARNING: Flash mode value in first header (0x${s2.toString(16)}) disagrees with second (0x${this.flashMode.toString(16)}). Using second value.`), E2 !== this.flashSizeFreq && console.warn(`WARNING: Flash size/freq value in first header (0x${E2.toString(16)}) disagrees with second (0x${this.flashSizeFreq.toString(16)}). Using second value.`), a2 !== this.entrypoint && console.warn(`WARNING: Entrypoint address in first header (0x${a2.toString(16)}) disagrees with second header (0x${this.entrypoint.toString(16)}). Using second value.`);
      for (let A3 = 0; A3 < g2; A3++) {
        e2 += 8 + this.loadSegment(t2, e2).data.length;
      }
      this.checksum = this.readChecksum(t2, e2), this.verify();
    }
    defaultOutputName(A2) {
      const t2 = this.getIromSegment();
      let e2 = 0;
      null !== t2 && (e2 = t2.addr - pe.IROM_MAP_START);
      return `${A2.replace(/\.[^/.]+$/, "")}-0x${(-4096 & e2).toString(16).padStart(5, "0")}.bin`;
    }
  }
  ve.IMAGE_V2_MAGIC = 234, ve.IMAGE_V2_SEGMENT = 4;
  class qe extends ze {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.ROM_LOADER = A2;
    }
  }
  class Xe extends ze {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.ROM_LOADER = A2;
    }
  }
  class Ze extends ze {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.ROM_LOADER = A2;
    }
  }
  class Ve extends ze {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.MMU_PAGE_SIZE_CONF = [16384, 32768, 65536], this.ROM_LOADER = A2;
    }
  }
  class $e extends ze {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.MMU_PAGE_SIZE_CONF = [8192, 16384, 32768, 65536], this.ROM_LOADER = A2;
    }
  }
  class Ai extends $e {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.ROM_LOADER = A2;
    }
  }
  class ti extends ze {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.ROM_LOADER = A2;
    }
  }
  class ei extends ze {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.ROM_LOADER = A2;
    }
  }
  class ii extends $e {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.ROM_LOADER = A2;
    }
  }
  class si extends $e {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.ROM_LOADER = A2;
    }
  }
  class Ei extends ze {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.MMU_PAGE_SIZE_CONF = [8192, 16384, 32768, 65536], this.ROM_LOADER = A2;
    }
  }
  class ai extends ti {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.MMU_PAGE_SIZE_CONF = [32768, 65536, 131072, 262144], this.ROM_LOADER = A2;
    }
  }
  class hi extends ze {
    constructor(A2, t2 = null, e2 = true, i2 = false) {
      super(A2, t2, e2, i2), this.ROM_LOADER = A2;
    }
  }
  async function gi(t2, e2) {
    const i2 = e2 instanceof Uint8Array ? e2 : de(e2), s2 = t2.CHIP_NAME.toLowerCase().replace(/[-()]/g, "");
    let E2;
    if ("esp8266" !== s2) switch (s2) {
      case "esp32":
        E2 = ze;
        break;
      case "esp32s2":
        E2 = qe;
        break;
      case "esp32s3":
        E2 = Xe;
        break;
      case "esp32s31":
        E2 = ai;
        break;
      case "esp32c3":
        E2 = Ze;
        break;
      case "esp32c2":
        E2 = Ve;
        break;
      case "esp32c6":
        E2 = $e;
        break;
      case "esp32c61":
        E2 = Ai;
        break;
      case "esp32c5":
        E2 = ti;
        break;
      case "esp32e22":
        E2 = hi;
        break;
      case "esp32h2":
        E2 = ii;
        break;
      case "esp32h21":
        E2 = si;
        break;
      case "esp32h4":
        E2 = Ei;
        break;
      case "esp32p4":
        E2 = ei;
        break;
      default:
        throw new A(`Unsupported chip name: ${s2}`);
    }
    else {
      const t3 = i2[0];
      if (t3 === xe) E2 = je;
      else {
        if (t3 !== ve.IMAGE_V2_MAGIC) throw new A(`Invalid image magic number: ${t3}`);
        E2 = ve;
      }
    }
    const a2 = new E2(t2), h2 = a2;
    if ("function" == typeof h2.loadFromFile) {
      const A2 = h2.loadFromFile(i2);
      A2 instanceof Promise && await A2;
    }
    return a2;
  }
  class ni extends ue {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32", this.IMAGE_CHIP_ID = 0, this.USES_MAGIC_VALUE = true, this.EFUSE_RD_REG_BASE = 1073061888, this.DR_REG_SYSCON_BASE = 1073111040, this.UART_CLKDIV_REG = 1072955412, this.UART_CLKDIV_MASK = 1048575, this.UART_DATE_REG_ADDR = 1610612856, this.XTAL_CLK_DIVIDER = 1, this.IROM_MAP_START = 1074593792, this.IROM_MAP_END = 1077936128, this.DROM_MAP_START = 1061158912, this.DROM_MAP_END = 1065353216, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1061158912, 1065353216, "DROM"], [1065353216, 1069547520, "EXTRAM_DATA"], [1073217536, 1073225728, "RTC_DRAM"], [1073283072, 1073741824, "BYTE_ACCESSIBLE"], [1073405952, 1073741824, "DRAM"], [1073610752, 1073741820, "DIRAM_DRAM"], [1073741824, 1074200576, "IROM"], [1074200576, 1074233344, "CACHE_PRO"], [1074233344, 1074266112, "CACHE_APP"], [1074266112, 1074397184, "IRAM"], [1074397184, 1074528252, "DIRAM_IRAM"], [1074528256, 1074536448, "RTC_IRAM"], [1074593792, 1077936128, "IROM"], [1342177280, 1342185472, "RTC_DATA"]], this.FLASH_SIZES = { "1MB": 0, "2MB": 16, "4MB": 32, "8MB": 48, "16MB": 64, "32MB": 80, "64MB": 96, "128MB": 112 }, this.FLASH_FREQUENCY = { "80m": 15, "40m": 0, "26m": 1, "20m": 2 }, this.FLASH_WRITE_SIZE = 1024, this.BOOTLOADER_FLASH_OFFSET = 4096, this.SPI_REG_BASE = 1072963584, this.SPI_USR_OFFS = 28, this.SPI_USR1_OFFS = 32, this.SPI_USR2_OFFS = 36, this.SPI_W0_OFFS = 128, this.SPI_MOSI_DLEN_OFFS = 40, this.SPI_MISO_DLEN_OFFS = 44;
    }
    async readEfuse(A2, t2) {
      const e2 = this.EFUSE_RD_REG_BASE + 4 * t2;
      return A2.debug("Read efuse " + e2), await A2.readReg(e2);
    }
    async getPkgVersion(A2) {
      const t2 = await this.readEfuse(A2, 3);
      let e2 = t2 >> 9 & 7;
      return e2 += (t2 >> 2 & 1) << 3, e2;
    }
    async getChipRevision(A2) {
      const t2 = await this.readEfuse(A2, 3), e2 = await this.readEfuse(A2, 5), i2 = await A2.readReg(this.DR_REG_SYSCON_BASE + 124);
      return 0 != (t2 >> 15 & 1) ? 0 != (e2 >> 20 & 1) ? 0 != (i2 >> 31 & 1) ? 3 : 2 : 1 : 0;
    }
    async getChipDescription(A2) {
      const t2 = ["ESP32-D0WDQ6", "ESP32-D0WD", "ESP32-D2WD", "", "ESP32-U4WDH", "ESP32-PICO-D4", "ESP32-PICO-V3-02"];
      let e2 = "";
      const i2 = await this.getPkgVersion(A2), s2 = await this.getChipRevision(A2), E2 = 3 == s2;
      return 0 != (1 & await this.readEfuse(A2, 3)) && (t2[0] = "ESP32-S0WDQ6", t2[1] = "ESP32-S0WD"), E2 && (t2[5] = "ESP32-PICO-V3"), e2 = i2 >= 0 && i2 <= 6 ? t2[i2] : "Unknown ESP32", !E2 || 0 !== i2 && 1 !== i2 || (e2 += "-V3"), e2 + " (revision " + s2 + ")";
    }
    async getChipFeatures(A2) {
      const t2 = ["Wi-Fi"], e2 = await this.readEfuse(A2, 3);
      0 === (2 & e2) && t2.push(" BT");
      0 !== (1 & e2) ? t2.push(" Single Core") : t2.push(" Dual Core");
      if (0 !== (8192 & e2)) {
        0 !== (4096 & e2) ? t2.push(" 160MHz") : t2.push(" 240MHz");
      }
      const i2 = await this.getPkgVersion(A2);
      -1 !== [2, 4, 5, 6].indexOf(i2) && t2.push(" Embedded Flash"), 6 === i2 && t2.push(" Embedded PSRAM");
      0 !== (await this.readEfuse(A2, 4) >> 8 & 31) && t2.push(" VRef calibration in efuse");
      0 !== (e2 >> 14 & 1) && t2.push(" BLK3 partially reserved");
      const s2 = 3 & await this.readEfuse(A2, 6);
      return t2.push(" Coding Scheme " + ["None", "3/4", "Repeat (UNSUPPORTED)", "Invalid"][s2]), t2;
    }
    async getCrystalFreq(A2) {
      const t2 = await A2.readReg(this.UART_CLKDIV_REG) & this.UART_CLKDIV_MASK, e2 = A2.transport.baudrate * t2 / 1e6 / this.XTAL_CLK_DIVIDER;
      let i2;
      return i2 = e2 > 33 ? 40 : 26, Math.abs(i2 - e2) > 1 && A2.info("WARNING: Unsupported crystal in use"), i2;
    }
    _d2h(A2) {
      const t2 = (+A2).toString(16);
      return 1 === t2.length ? "0" + t2 : t2;
    }
    async readMac(A2) {
      let t2 = await this.readEfuse(A2, 1);
      t2 >>>= 0;
      let e2 = await this.readEfuse(A2, 2);
      e2 >>>= 0;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
  }
  var ri = Object.freeze({ __proto__: null, ESP32ROM: ni });
  class oi extends ni {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-C3", this.IMAGE_CHIP_ID = 5, this.USES_MAGIC_VALUE = false, this.EFUSE_BASE = 1610647552, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.UART_CLKDIV_REG = 1072955412, this.UART_CLKDIV_MASK = 1048575, this.UART_DATE_REG_ADDR = 1610612860, this.FLASH_WRITE_SIZE = 1024, this.BOOTLOADER_FLASH_OFFSET = 0, this.SPI_REG_BASE = 1610620928, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.IROM_MAP_START = 1107296256, this.IROM_MAP_END = 1115684864, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1006632960, 1015021568, "DROM"], [1070071808, 1070465024, "DRAM"], [1070104576, 1070596096, "BYTE_ACCESSIBLE"], [1072693248, 1072824320, "DROM_MASK"], [1073741824, 1074135040, "IROM_MASK"], [1107296256, 1115684864, "IROM"], [1077395456, 1077805056, "IRAM"], [1342177280, 1342185472, "RTC_IRAM"], [1342177280, 1342185472, "RTC_DRAM"], [1611653120, 1611661312, "MEM_INTERNAL2"]];
    }
    async getPkgVersion(A2) {
      const t2 = this.EFUSE_BASE + 68 + 12;
      return await A2.readReg(t2) >> 21 & 7;
    }
    async getChipRevision(A2) {
      const t2 = this.EFUSE_BASE + 68 + 12;
      return (await A2.readReg(t2) & 7 << 18) >> 18;
    }
    async getMinorChipVersion(A2) {
      const t2 = this.EFUSE_BASE + 68 + 20, e2 = await A2.readReg(t2) >> 23 & 1, i2 = this.EFUSE_BASE + 68 + 12;
      return (e2 << 3) + (await A2.readReg(i2) >> 18 & 7);
    }
    async getMajorChipVersion(A2) {
      const t2 = this.EFUSE_BASE + 68 + 20;
      return await A2.readReg(t2) >> 24 & 3;
    }
    async getChipDescription(A2) {
      const t2 = await this.getPkgVersion(A2), e2 = await this.getMajorChipVersion(A2), i2 = await this.getMinorChipVersion(A2);
      return `${{ 0: "ESP32-C3 (QFN32)", 1: "ESP8685 (QFN28)", 2: "ESP32-C3 AZ (QFN32)", 3: "ESP8686 (QFN24)" }[t2] || "Unknown ESP32-C3"} (revision v${e2}.${i2})`;
    }
    async getFlashCap(A2) {
      const t2 = this.EFUSE_BASE + 68 + 12;
      return await A2.readReg(t2) >> 27 & 7;
    }
    async getFlashVendor(A2) {
      const t2 = this.EFUSE_BASE + 68 + 16;
      return { 1: "XMC", 2: "GD", 3: "FM", 4: "TT", 5: "ZBIT" }[7 & await A2.readReg(t2)] || "";
    }
    async getChipFeatures(A2) {
      const t2 = ["Wi-Fi", "BLE"], e2 = await this.getFlashCap(A2), i2 = await this.getFlashVendor(A2), s2 = { 0: null, 1: "Embedded Flash 4MB", 2: "Embedded Flash 2MB", 3: "Embedded Flash 1MB", 4: "Embedded Flash 8MB" }[e2], E2 = void 0 !== s2 ? s2 : "Unknown Embedded Flash";
      return null !== s2 && t2.push(`${E2} (${i2})`), t2;
    }
    async getCrystalFreq(A2) {
      return 40;
    }
    _d2h(A2) {
      const t2 = (+A2).toString(16);
      return 1 === t2.length ? "0" + t2 : t2;
    }
    async readMac(A2) {
      let t2 = await A2.readReg(this.MAC_EFUSE_REG);
      t2 >>>= 0;
      let e2 = await A2.readReg(this.MAC_EFUSE_REG + 4);
      e2 = e2 >>> 0 & 65535;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
    getEraseSize(A2, t2) {
      return t2;
    }
  }
  var Ci = Object.freeze({ __proto__: null, ESP32C3ROM: oi });
  class Bi extends oi {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-C2", this.IMAGE_CHIP_ID = 12, this.EFUSE_BASE = 1610647552, this.MAC_EFUSE_REG = this.EFUSE_BASE + 64, this.UART_CLKDIV_REG = 1610612756, this.UART_CLKDIV_MASK = 1048575, this.UART_DATE_REG_ADDR = 1610612860, this.XTAL_CLK_DIVIDER = 1, this.FLASH_WRITE_SIZE = 1024, this.BOOTLOADER_FLASH_OFFSET = 0, this.SPI_REG_BASE = 1610620928, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.IROM_MAP_START = 1107296256, this.IROM_MAP_END = 1111490560, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1006632960, 1010827264, "DROM"], [1070202880, 1070465024, "DRAM"], [1070104576, 1070596096, "BYTE_ACCESSIBLE"], [1072693248, 1073020928, "DROM_MASK"], [1073741824, 1074331648, "IROM_MASK"], [1107296256, 1111490560, "IROM"], [1077395456, 1077673984, "IRAM"]];
    }
    async getPkgVersion(A2) {
      const t2 = this.EFUSE_BASE + 64 + 4;
      return await A2.readReg(t2) >> 22 & 7;
    }
    async getChipRevision(A2) {
      const t2 = this.EFUSE_BASE + 64 + 4;
      return (await A2.readReg(t2) & 3 << 20) >> 20;
    }
    async getChipDescription(A2) {
      let t2;
      const e2 = await this.getPkgVersion(A2);
      t2 = 0 === e2 || 1 === e2 ? "ESP32-C2" : "unknown ESP32-C2";
      return t2 += " (revision " + await this.getChipRevision(A2) + ")", t2;
    }
    async getChipFeatures(A2) {
      return ["Wi-Fi", "BLE"];
    }
    async getCrystalFreq(A2) {
      const t2 = await A2.readReg(this.UART_CLKDIV_REG) & this.UART_CLKDIV_MASK, e2 = A2.transport.baudrate * t2 / 1e6 / this.XTAL_CLK_DIVIDER;
      let i2;
      return i2 = e2 > 33 ? 40 : 26, Math.abs(i2 - e2) > 1 && A2.info("WARNING: Unsupported crystal in use"), i2;
    }
    async changeBaudRate(A2) {
      26 === await this.getCrystalFreq(A2) && A2.changeBaud();
    }
    _d2h(A2) {
      const t2 = (+A2).toString(16);
      return 1 === t2.length ? "0" + t2 : t2;
    }
    async readMac(A2) {
      let t2 = await A2.readReg(this.MAC_EFUSE_REG);
      t2 >>>= 0;
      let e2 = await A2.readReg(this.MAC_EFUSE_REG + 4);
      e2 = e2 >>> 0 & 65535;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
    getEraseSize(A2, t2) {
      return t2;
    }
  }
  var wi = Object.freeze({ __proto__: null, ESP32C2ROM: Bi });
  class ci extends oi {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-C6", this.IMAGE_CHIP_ID = 13, this.EFUSE_BASE = 1611335680, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.UART_CLKDIV_REG = 1072955412, this.UART_CLKDIV_MASK = 1048575, this.UART_DATE_REG_ADDR = 1610612860, this.FLASH_WRITE_SIZE = 1024, this.BOOTLOADER_FLASH_OFFSET = 0, this.SPI_REG_BASE = 1610625024, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.IROM_MAP_START = 1107296256, this.IROM_MAP_END = 1115684864, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1107296256, 1124073472, "DROM"], [1082130432, 1082654720, "DRAM"], [1082130432, 1082654720, "BYTE_ACCESSIBLE"], [1074048e3, 1074069504, "DROM_MASK"], [1073741824, 1074048e3, "IROM_MASK"], [1107296256, 1124073472, "IROM"], [1082130432, 1082654720, "IRAM"], [1342177280, 1342193664, "RTC_IRAM"], [1342177280, 1342193664, "RTC_DRAM"], [1611653120, 1611661312, "MEM_INTERNAL2"]];
    }
    async getPkgVersion(A2) {
      const t2 = this.EFUSE_BASE + 68 + 12;
      return await A2.readReg(t2) >> 21 & 7;
    }
    async getChipRevision(A2) {
      const t2 = this.EFUSE_BASE + 68 + 12;
      return (await A2.readReg(t2) & 7 << 18) >> 18;
    }
    async getChipDescription(A2) {
      let t2;
      t2 = 0 === await this.getPkgVersion(A2) ? "ESP32-C6" : "unknown ESP32-C6";
      return t2 += " (revision " + await this.getChipRevision(A2) + ")", t2;
    }
    async getChipFeatures(A2) {
      return ["Wi-Fi 6", "BT 5", "IEEE802.15.4"];
    }
    async getCrystalFreq(A2) {
      return 40;
    }
    _d2h(A2) {
      const t2 = (+A2).toString(16);
      return 1 === t2.length ? "0" + t2 : t2;
    }
    async readMac(A2) {
      let t2 = await A2.readReg(this.MAC_EFUSE_REG);
      t2 >>>= 0;
      let e2 = await A2.readReg(this.MAC_EFUSE_REG + 4);
      e2 = e2 >>> 0 & 65535;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
    getEraseSize(A2, t2) {
      return t2;
    }
  }
  var Ii = Object.freeze({ __proto__: null, ESP32C6ROM: ci });
  class _i extends ci {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-C5", this.IMAGE_CHIP_ID = 23, this.BOOTLOADER_FLASH_OFFSET = 8192, this.EFUSE_BASE = 1611352064, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.UART_CLKDIV_REG = 1610612756, this.EFUSE_RD_REG_BASE = this.EFUSE_BASE + 48, this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_REG = this.EFUSE_BASE + 52, this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_SHIFT = 10, this.FORCE_USE_KEY_MANAGER_VAL_XTS_AES_KEY = 2, this.EFUSE_PURPOSE_KEY0_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY0_SHIFT = 22, this.EFUSE_PURPOSE_KEY1_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY1_SHIFT = 27, this.EFUSE_PURPOSE_KEY2_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY2_SHIFT = 0, this.EFUSE_PURPOSE_KEY3_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY3_SHIFT = 5, this.EFUSE_PURPOSE_KEY4_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY4_SHIFT = 10, this.EFUSE_PURPOSE_KEY5_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY5_SHIFT = 15, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT_REG = this.EFUSE_RD_REG_BASE, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT = 1 << 20, this.EFUSE_SPI_BOOT_CRYPT_CNT_REG = this.EFUSE_BASE + 52, this.EFUSE_SPI_BOOT_CRYPT_CNT_MASK = 7 << 16, this.EFUSE_SECURE_BOOT_EN_REG = this.EFUSE_BASE + 56, this.EFUSE_SECURE_BOOT_EN_MASK = 1 << 25, this.IROM_MAP_START = 1107296256, this.IROM_MAP_END = 1140850688, this.DROM_MAP_START = 1107296256, this.DROM_MAP_END = 1140850688, this.PCR_SYSCLK_CONF_REG = 1611227408, this.PCR_SYSCLK_XTAL_FREQ_V = 127 << 24, this.PCR_SYSCLK_XTAL_FREQ_S = 24, this.XTAL_CLK_DIVIDER = 1, this.UARTDEV_BUF_NO = 1082520852, this.CHIP_DETECT_MAGIC_VALUE = [285294703, 1675706479, 1607549039, 820080751], this.FLASH_FREQUENCY = { "80m": 15, "40m": 0, "20m": 2 }, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1107296256, 1140850688, "DROM"], [1082130432, 1082523648, "DRAM"], [1082130432, 1082523648, "BYTE_ACCESSIBLE"], [1073979392, 1074003968, "DROM_MASK"], [1073741824, 1073979392, "IROM_MASK"], [1107296256, 1140850688, "IROM"], [1082130432, 1082523648, "IRAM"], [1342177280, 1342193664, "RTC_IRAM"], [1342177280, 1342193664, "RTC_DRAM"], [1611653120, 1611661312, "MEM_INTERNAL2"]], this.UF2_FAMILY_ID = 4145808195, this.EFUSE_MAX_KEY = 5, this.PURPOSE_VAL_XTS_AES128_KEY = 4, this.KEY_PURPOSES = { 0: "USER/EMPTY", 1: "ECDSA_KEY", 4: "XTS_AES_128_KEY", 5: "HMAC_DOWN_ALL", 6: "HMAC_DOWN_JTAG", 7: "HMAC_DOWN_DIGITAL_SIGNATURE", 8: "HMAC_UP", 9: "SECURE_BOOT_DIGEST0", 10: "SECURE_BOOT_DIGEST1", 11: "SECURE_BOOT_DIGEST2", 12: "KM_INIT_KEY", 15: "XTS_AES_128_PSRAM_KEY", 16: "ECDSA_KEY_P192", 17: "ECDSA_KEY_P384_L", 18: "ECDSA_KEY_P384_H" };
    }
    async getPkgVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 8) >> 26 & 7;
    }
    async getMinorChipVersion(A2) {
      return 15 & await A2.readReg(this.EFUSE_BLOCK1_ADDR + 8);
    }
    async getMajorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 8) >> 4 & 3;
    }
    async getChipDescription(A2) {
      let t2;
      t2 = 0 === await this.getPkgVersion(A2) ? "ESP32-C5" : "unknown ESP32-C5";
      return `${t2} (revision v${await this.getMajorChipVersion(A2)}.${await this.getMinorChipVersion(A2)})`;
    }
    async getChipFeatures(A2) {
      return ["Wi-Fi 6 (dual-band)", "BT 5 (LE)", "IEEE802.15.4", "Single Core + LP Core", "240MHz"];
    }
    async getCrystalFreq(A2) {
      const t2 = await A2.readReg(this.UART_CLKDIV_REG) & this.UART_CLKDIV_MASK, e2 = A2.transport.baudrate * t2 / 1e6 / this.XTAL_CLK_DIVIDER;
      let i2;
      return i2 = e2 > 45 ? 48 : e2 > 33 ? 40 : 26, Math.abs(i2 - e2) > 1 && A2.info("WARNING: Unsupported crystal in use"), i2;
    }
    async getCrystalFreqRomExpect(A2) {
      return (await A2.readReg(this.PCR_SYSCLK_CONF_REG) & this.PCR_SYSCLK_XTAL_FREQ_V) >> this.PCR_SYSCLK_XTAL_FREQ_S;
    }
    async getKeyBlockPurpose(A2, t2) {
      if (t2 < 0 || t2 > this.EFUSE_MAX_KEY) throw new Error(`Valid key block numbers must be in range 0-${this.EFUSE_MAX_KEY}`);
      const e2 = [[this.EFUSE_PURPOSE_KEY0_REG, this.EFUSE_PURPOSE_KEY0_SHIFT], [this.EFUSE_PURPOSE_KEY1_REG, this.EFUSE_PURPOSE_KEY1_SHIFT], [this.EFUSE_PURPOSE_KEY2_REG, this.EFUSE_PURPOSE_KEY2_SHIFT], [this.EFUSE_PURPOSE_KEY3_REG, this.EFUSE_PURPOSE_KEY3_SHIFT], [this.EFUSE_PURPOSE_KEY4_REG, this.EFUSE_PURPOSE_KEY4_SHIFT], [this.EFUSE_PURPOSE_KEY5_REG, this.EFUSE_PURPOSE_KEY5_SHIFT]], [i2, s2] = e2[t2];
      return await A2.readReg(i2) >> s2 & 31;
    }
    async isFlashEncryptionKeyValid(A2) {
      const t2 = [];
      for (let e2 = 0; e2 <= this.EFUSE_MAX_KEY; e2++) {
        const i2 = await this.getKeyBlockPurpose(A2, e2);
        t2.push(i2);
      }
      if (t2.some((A3) => A3 === this.PURPOSE_VAL_XTS_AES128_KEY)) return true;
      return !!(await A2.readReg(this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_REG) >> this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_SHIFT & this.FORCE_USE_KEY_MANAGER_VAL_XTS_AES_KEY);
    }
    checkSpiConnection(A2, t2) {
      if (!t2.every((A3) => A3 >= 0 && A3 <= 28)) throw new Error("SPI Pin numbers must be in the range 0-28.");
      t2.some((A3) => 13 === A3 || 14 === A3) && A2.info("GPIO pins 13 and 14 are used by USB-Serial/JTAG, consider using other pins for SPI flash connection.");
    }
    async usesUsbJtagSerial(A2) {
      const t2 = this.UARTDEV_BUF_NO;
      return 3 === (255 & await A2.readReg(t2));
    }
    async watchdogReset(A2) {
      throw A2.info("Hard resetting with a watchdog..."), new Error("watchdogReset not yet implemented for ESP32-C5");
    }
    async changeBaud(A2) {
      if (A2.secureDownloadMode) A2.info("Baud rate change is not supported in secure download mode. Keeping 115200 baud.");
      else {
        if (!A2.IS_STUB) {
          const t2 = await this.getCrystalFreqRomExpect(A2), e2 = await this.getCrystalFreq(A2);
          A2.info(`ROM expects crystal freq: ${t2} MHz, detected ${e2} MHz.`), (48 === e2 && 40 === t2 || 40 === e2 && 48 === t2) && A2.info("Crystal frequency mismatch detected. Baud rate adjustment may be needed but is not fully implemented in this version.");
        }
        await A2.changeBaud();
      }
    }
  }
  var Fi = Object.freeze({ __proto__: null, ESP32C5ROM: _i });
  class Mi extends ci {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-C61", this.IMAGE_CHIP_ID = 20, this.CHIP_DETECT_MAGIC_VALUE = [871374959, 606167151], this.UART_DATE_REG_ADDR = 1610612860, this.EFUSE_BASE = 1611352064, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.EFUSE_RD_REG_BASE = this.EFUSE_BASE + 48, this.EFUSE_PURPOSE_KEY0_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY0_SHIFT = 0, this.EFUSE_PURPOSE_KEY1_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY1_SHIFT = 4, this.EFUSE_PURPOSE_KEY2_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY2_SHIFT = 8, this.EFUSE_PURPOSE_KEY3_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY3_SHIFT = 12, this.EFUSE_PURPOSE_KEY4_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY4_SHIFT = 16, this.EFUSE_PURPOSE_KEY5_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY5_SHIFT = 20, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT_REG = this.EFUSE_RD_REG_BASE, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT = 16384, this.EFUSE_SPI_BOOT_CRYPT_CNT_REG = this.EFUSE_BASE + 48, this.EFUSE_SPI_BOOT_CRYPT_CNT_MASK = 7 << 23, this.EFUSE_SECURE_BOOT_EN_REG = this.EFUSE_BASE + 52, this.EFUSE_SECURE_BOOT_EN_MASK = 1 << 26, this.FLASH_FREQUENCY = { "80m": 15, "40m": 0, "20m": 2 }, this.IROM_MAP_START = 1107296256, this.IROM_MAP_END = 1115684864, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1098907648, 1107296256, "DROM"], [1082130432, 1082523648, "DRAM"], [1082130432, 1082523648, "BYTE_ACCESSIBLE"], [1074048e3, 1074069504, "DROM_MASK"], [1073741824, 1074048e3, "IROM_MASK"], [1090519040, 1098907648, "IROM"], [1082130432, 1082523648, "IRAM"], [1342177280, 1342193664, "RTC_IRAM"], [1342177280, 1342193664, "RTC_DRAM"], [1611653120, 1611661312, "MEM_INTERNAL2"]], this.UF2_FAMILY_ID = 2010665156, this.EFUSE_MAX_KEY = 5, this.KEY_PURPOSES = { 0: "USER/EMPTY", 1: "ECDSA_KEY", 2: "XTS_AES_256_KEY_1", 3: "XTS_AES_256_KEY_2", 4: "XTS_AES_128_KEY", 5: "HMAC_DOWN_ALL", 6: "HMAC_DOWN_JTAG", 7: "HMAC_DOWN_DIGITAL_SIGNATURE", 8: "HMAC_UP", 9: "SECURE_BOOT_DIGEST0", 10: "SECURE_BOOT_DIGEST1", 11: "SECURE_BOOT_DIGEST2", 12: "KM_INIT_KEY", 13: "XTS_AES_256_KEY_1_PSRAM", 14: "XTS_AES_256_KEY_2_PSRAM", 15: "XTS_AES_128_KEY_PSRAM" };
    }
    async getPkgVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 8) >> 26 & 7;
    }
    async getMinorChipVersion(A2) {
      return 15 & await A2.readReg(this.EFUSE_BLOCK1_ADDR + 8);
    }
    async getMajorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 8) >> 4 & 3;
    }
    async getChipDescription(A2) {
      let t2;
      t2 = 0 === await this.getPkgVersion(A2) ? "ESP32-C61" : "unknown ESP32-C61";
      return `${t2} (revision v${await this.getMajorChipVersion(A2)}.${await this.getMinorChipVersion(A2)})`;
    }
    async getChipFeatures(A2) {
      return ["WiFi 6", "BT 5"];
    }
    async readMac(A2) {
      let t2 = await A2.readReg(this.MAC_EFUSE_REG);
      t2 >>>= 0;
      let e2 = await A2.readReg(this.MAC_EFUSE_REG + 4);
      e2 = e2 >>> 0 & 65535;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
  }
  var Ri = Object.freeze({ __proto__: null, ESP32C61ROM: Mi });
  class li extends ci {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-H2", this.IMAGE_CHIP_ID = 16, this.EFUSE_BASE = 1611335680, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.UART_CLKDIV_REG = 1072955412, this.UART_CLKDIV_MASK = 1048575, this.UART_DATE_REG_ADDR = 1610612860, this.FLASH_WRITE_SIZE = 1024, this.BOOTLOADER_FLASH_OFFSET = 0, this.SPI_REG_BASE = 1610625024, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.USB_RAM_BLOCK = 2048, this.UARTDEV_BUF_NO_USB = 3, this.UARTDEV_BUF_NO = 1070526796, this.IROM_MAP_START = 1107296256, this.IROM_MAP_END = 1115684864, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1107296256, 1124073472, "DROM"], [1082130432, 1082654720, "DRAM"], [1082130432, 1082654720, "BYTE_ACCESSIBLE"], [1074048e3, 1074069504, "DROM_MASK"], [1073741824, 1074048e3, "IROM_MASK"], [1107296256, 1124073472, "IROM"], [1082130432, 1082654720, "IRAM"], [1342177280, 1342193664, "RTC_IRAM"], [1342177280, 1342193664, "RTC_DRAM"], [1611653120, 1611661312, "MEM_INTERNAL2"]];
    }
    async getPkgVersion(A2) {
      return 7 & await A2.readReg(this.EFUSE_BLOCK1_ADDR + 16);
    }
    async getMinorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 18 & 7;
    }
    async getMajorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 21 & 3;
    }
    async getChipDescription(A2) {
      let t2;
      t2 = 0 === await this.getPkgVersion(A2) ? "ESP32-H2" : "unknown ESP32-H2";
      return `${t2} (revision v${await this.getMajorChipVersion(A2)}.${await this.getMinorChipVersion(A2)})`;
    }
    async getChipFeatures(A2) {
      return ["BT 5 (LE)", "IEEE802.15.4", "Single Core", "96MHz"];
    }
    async getCrystalFreq(A2) {
      return 32;
    }
    _d2h(A2) {
      const t2 = (+A2).toString(16);
      return 1 === t2.length ? "0" + t2 : t2;
    }
    async postConnect(A2) {
      const t2 = 255 & await A2.readReg(this.UARTDEV_BUF_NO);
      A2.debug("In _post_connect " + t2), t2 == this.UARTDEV_BUF_NO_USB && (A2.ESP_RAM_BLOCK = this.USB_RAM_BLOCK);
    }
    async usesUsbJtagSerial(A2) {
      return (255 & await A2.readReg(this.UARTDEV_BUF_NO)) === this.UARTDEV_BUF_NO_USB;
    }
    async readMac(A2) {
      let t2 = await A2.readReg(this.MAC_EFUSE_REG);
      t2 >>>= 0;
      let e2 = await A2.readReg(this.MAC_EFUSE_REG + 4);
      e2 = e2 >>> 0 & 65535;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
    getEraseSize(A2, t2) {
      return t2;
    }
  }
  var Di = Object.freeze({ __proto__: null, ESP32H2ROM: li });
  class Si extends ni {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-P4", this.IMAGE_CHIP_ID = 18, this.IROM_MAP_START = 1073741824, this.IROM_MAP_END = 1275068416, this.DROM_MAP_START = 1073741824, this.DROM_MAP_END = 1275068416, this.BOOTLOADER_FLASH_OFFSET = 8192, this.CHIP_DETECT_MAGIC_VALUE = [0, 182303440], this.UART_DATE_REG_ADDR = 1343004812, this.EFUSE_BASE = 1343410176, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.SPI_REG_BASE = 1342754816, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.SPI_ADDR_REG_MSB = false, this.USES_MAGIC_VALUE = false, this.EFUSE_RD_REG_BASE = this.EFUSE_BASE + 48, this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_REG = this.EFUSE_BASE + 52, this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_SHIFT = 9, this.FORCE_USE_KEY_MANAGER_VAL_XTS_AES_KEY = 2, this.EFUSE_PURPOSE_KEY0_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY0_SHIFT = 24, this.EFUSE_PURPOSE_KEY1_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY1_SHIFT = 28, this.EFUSE_PURPOSE_KEY2_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY2_SHIFT = 0, this.EFUSE_PURPOSE_KEY3_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY3_SHIFT = 4, this.EFUSE_PURPOSE_KEY4_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY4_SHIFT = 8, this.EFUSE_PURPOSE_KEY5_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY5_SHIFT = 12, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT_REG = this.EFUSE_RD_REG_BASE, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT = 1 << 20, this.EFUSE_RD_REPEAT_DATA1_REG = this.EFUSE_BASE + 52, this.EFUSE_SPI_BOOT_CRYPT_CNT_REG = this.EFUSE_RD_REPEAT_DATA1_REG, this.EFUSE_SPI_BOOT_CRYPT_CNT_MASK = 7 << 18, this.EFUSE_DOWNLOAD_MODE_XPD_ON_MASK = 65536, this.EFUSE_SECURE_BOOT_EN_REG = this.EFUSE_BASE + 56, this.EFUSE_SECURE_BOOT_EN_MASK = 1 << 20, this.PURPOSE_VAL_XTS_AES256_KEY_1 = 2, this.PURPOSE_VAL_XTS_AES256_KEY_2 = 3, this.PURPOSE_VAL_XTS_AES128_KEY = 4, this.SUPPORTS_ENCRYPTED_FLASH = true, this.FLASH_ENCRYPTED_WRITE_ALIGN = 16, this.USB_RAM_BLOCK = 2048, this.GPIO_STRAP_REG = 1343094840, this.GPIO_STRAP_SPI_BOOT_MASK = 8, this.RTC_CNTL_OPTION1_REG = 1343291400, this.RTC_CNTL_FORCE_DOWNLOAD_BOOT_MASK = 4, this.DR_REG_LPAON_BASE = 1343291392, this.DR_REG_PMU_BASE = this.DR_REG_LPAON_BASE + 20480, this.DR_REG_LP_SYS_BASE = this.DR_REG_LPAON_BASE + 0, this.LP_SYSTEM_REG_ANA_XPD_PAD_GROUP_REG = this.DR_REG_LP_SYS_BASE + 268, this.PMU_EXT_LDO_P0_0P1A_ANA_REG = this.DR_REG_PMU_BASE + 444, this.PMU_ANA_0P1A_EN_CUR_LIM_0 = 1 << 27, this.PMU_EXT_LDO_P0_0P1A_REG = this.DR_REG_PMU_BASE + 440, this.PMU_0P1A_TARGET0_0 = 255 << 23, this.PMU_0P1A_FORCE_TIEH_SEL_0 = 128, this.PMU_DATE_REG = this.DR_REG_PMU_BASE + 1020, this.PMU_DATE_FLASH_FORCE_ON = 3, this.UARTDEV_BUF_NO_USB_OTG = 5, this.UARTDEV_BUF_NO_USB_JTAG_SERIAL = 6, this.DR_REG_LP_WDT_BASE = 1343315968, this.RTC_CNTL_WDTCONFIG0_REG = this.DR_REG_LP_WDT_BASE + 0, this.RTC_CNTL_WDTCONFIG1_REG = this.DR_REG_LP_WDT_BASE + 4, this.RTC_CNTL_WDTWPROTECT_REG = this.DR_REG_LP_WDT_BASE + 24, this.RTC_CNTL_WDT_WKEY = 1356348065, this.RTC_CNTL_SWD_CONF_REG = this.DR_REG_LP_WDT_BASE + 28, this.RTC_CNTL_SWD_AUTO_FEED_EN = 1 << 18, this.RTC_CNTL_SWD_WPROTECT_REG = this.DR_REG_LP_WDT_BASE + 32, this.RTC_CNTL_SWD_WKEY = 1356348065, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1073741824, 1275068416, "DROM"], [1341128704, 1341784064, "DRAM"], [1341128704, 1341784064, "BYTE_ACCESSIBLE"], [1337982976, 1338114048, "DROM_MASK"], [1337982976, 1338114048, "IROM_MASK"], [1073741824, 1275068416, "IROM"], [1341128704, 1341784064, "IRAM"], [1343258624, 1343291392, "RTC_IRAM"], [1343258624, 1343291392, "RTC_DRAM"], [1611653120, 1611661312, "MEM_INTERNAL2"]], this.UF2_FAMILY_ID = 1026592404, this.EFUSE_MAX_KEY = 5, this.KEY_PURPOSES = { 0: "USER/EMPTY", 1: "ECDSA_KEY", 2: "XTS_AES_256_KEY_1", 3: "XTS_AES_256_KEY_2", 4: "XTS_AES_128_KEY", 5: "HMAC_DOWN_ALL", 6: "HMAC_DOWN_JTAG", 7: "HMAC_DOWN_DIGITAL_SIGNATURE", 8: "HMAC_UP", 9: "SECURE_BOOT_DIGEST0", 10: "SECURE_BOOT_DIGEST1", 11: "SECURE_BOOT_DIGEST2", 12: "KM_INIT_KEY" };
    }
    async getPkgVersion(A2) {
      const t2 = this.EFUSE_BLOCK1_ADDR + 8;
      return await A2.readReg(t2) >> 20 & 7;
    }
    async getMinorChipVersion(A2) {
      const t2 = this.EFUSE_BLOCK1_ADDR + 8;
      return 15 & await A2.readReg(t2);
    }
    async getMajorChipVersion(A2) {
      const t2 = this.EFUSE_BLOCK1_ADDR + 8, e2 = await A2.readReg(t2);
      return (e2 >> 23 & 1) << 2 | e2 >> 4 & 3;
    }
    async getChipRevision(A2) {
      return 100 * await this.getMajorChipVersion(A2) + await this.getMinorChipVersion(A2);
    }
    async getStubJsonPath(A2) {
      return await this.getChipRevision(A2) < 300 ? "./targets/stub_flasher/esp32p4-rev1.json" : "./targets/stub_flasher/esp32p4.json";
    }
    async getChipDescription(A2) {
      return `${{ 0: "ESP32-P4" }[await this.getPkgVersion(A2)] || "Unknown ESP32-P4"} (revision v${await this.getMajorChipVersion(A2)}.${await this.getMinorChipVersion(A2)})`;
    }
    async getChipFeatures(A2) {
      return ["High-Performance MCU"];
    }
    async getCrystalFreq(A2) {
      return 40;
    }
    async getFlashVoltage(A2) {
    }
    async overrideVddsdio(A2) {
      A2.debug("VDD_SDIO overrides are not supported for ESP32-P4");
    }
    async readMac(A2) {
      let t2 = await A2.readReg(this.MAC_EFUSE_REG);
      t2 >>>= 0;
      let e2 = await A2.readReg(this.MAC_EFUSE_REG + 4);
      e2 = e2 >>> 0 & 65535;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
    async getFlashCryptConfig(A2) {
    }
    async getSecureBootEnabled(A2) {
      return !!(await A2.readReg(this.EFUSE_SECURE_BOOT_EN_REG) & this.EFUSE_SECURE_BOOT_EN_MASK);
    }
    async getUartdevBufNo(A2) {
      return (await this.getChipRevision(A2) < 300 ? 1341390512 : 1341914800) + 24;
    }
    async usesUsbOtg(A2) {
      const t2 = await this.getUartdevBufNo(A2);
      return (255 & await A2.readReg(t2)) === this.UARTDEV_BUF_NO_USB_OTG;
    }
    async usesUsbJtagSerial(A2) {
      if (A2.secureDownloadMode) return false;
      const t2 = await this.getUartdevBufNo(A2);
      return (255 & await A2.readReg(t2)) === this.UARTDEV_BUF_NO_USB_JTAG_SERIAL;
    }
    async getKeyBlockPurpose(A2, t2) {
      if (t2 < 0 || t2 > this.EFUSE_MAX_KEY) return void A2.debug(`Valid key block numbers must be in range 0-${this.EFUSE_MAX_KEY}`);
      const e2 = [[this.EFUSE_PURPOSE_KEY0_REG, this.EFUSE_PURPOSE_KEY0_SHIFT], [this.EFUSE_PURPOSE_KEY1_REG, this.EFUSE_PURPOSE_KEY1_SHIFT], [this.EFUSE_PURPOSE_KEY2_REG, this.EFUSE_PURPOSE_KEY2_SHIFT], [this.EFUSE_PURPOSE_KEY3_REG, this.EFUSE_PURPOSE_KEY3_SHIFT], [this.EFUSE_PURPOSE_KEY4_REG, this.EFUSE_PURPOSE_KEY4_SHIFT], [this.EFUSE_PURPOSE_KEY5_REG, this.EFUSE_PURPOSE_KEY5_SHIFT]], [i2, s2] = e2[t2];
      return await A2.readReg(i2) >> s2 & 15;
    }
    async isFlashEncryptionKeyValid(A2) {
      const t2 = [];
      for (let e2 = 0; e2 <= this.EFUSE_MAX_KEY; e2++) {
        const i2 = await this.getKeyBlockPurpose(A2, e2);
        t2.push(i2);
      }
      if (t2.some((A3) => A3 === this.PURPOSE_VAL_XTS_AES128_KEY)) return true;
      if (t2.some((A3) => A3 === this.PURPOSE_VAL_XTS_AES256_KEY_1) && t2.some((A3) => A3 === this.PURPOSE_VAL_XTS_AES256_KEY_2)) return true;
      return !!(await A2.readReg(this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_REG) >> this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_SHIFT & this.FORCE_USE_KEY_MANAGER_VAL_XTS_AES_KEY);
    }
    async postConnect(A2) {
      await A2.usesUsbOtg() && (A2.ESP_RAM_BLOCK = this.USB_RAM_BLOCK), A2.IS_STUB || await this.disableWatchdogs(A2), A2.secureDownloadMode || await this.powerOnFlash(A2);
    }
    async disableWatchdogs(A2) {
      if (await this.usesUsbJtagSerial(A2)) {
        await A2.writeReg(this.RTC_CNTL_WDTWPROTECT_REG, this.RTC_CNTL_WDT_WKEY), await A2.writeReg(this.RTC_CNTL_WDTCONFIG0_REG, 0), await A2.writeReg(this.RTC_CNTL_WDTWPROTECT_REG, 0), await A2.writeReg(this.RTC_CNTL_SWD_WPROTECT_REG, this.RTC_CNTL_SWD_WKEY);
        const t2 = await A2.readReg(this.RTC_CNTL_SWD_CONF_REG);
        await A2.writeReg(this.RTC_CNTL_SWD_CONF_REG, t2 | this.RTC_CNTL_SWD_AUTO_FEED_EN), await A2.writeReg(this.RTC_CNTL_SWD_WPROTECT_REG, 0);
      }
    }
    checkSpiConnection(A2, t2) {
      if (!t2.every((A3) => A3 >= 0 && A3 <= 54)) throw new Error("SPI Pin numbers must be in the range 0-54.");
      t2.some((A3) => 24 === A3 || 25 === A3) && A2.debug("GPIO pins 24 and 25 are used by USB-Serial/JTAG, consider using other pins for SPI flash connection.");
    }
    async watchdogReset(A2) {
      A2.info("Hard resetting with a watchdog..."), await A2.writeReg(this.RTC_CNTL_WDTWPROTECT_REG, this.RTC_CNTL_WDT_WKEY), await A2.writeReg(this.RTC_CNTL_WDTCONFIG1_REG, 2e3), await A2.writeReg(this.RTC_CNTL_WDTCONFIG0_REG, -805306110), await A2.writeReg(this.RTC_CNTL_WDTWPROTECT_REG, 0), await new Promise((A3) => setTimeout(A3, 500));
    }
    async powerOnFlash(A2) {
      if (A2.secureDownloadMode) throw new Error("Powering on flash in secure download mode is not allowed.");
      const t2 = await this.getChipRevision(A2);
      if (301 !== t2 && 302 !== t2) return;
      if (302 === t2) {
        if (await A2.readReg(this.EFUSE_RD_REPEAT_DATA1_REG) & this.EFUSE_DOWNLOAD_MODE_XPD_ON_MASK) {
          const t3 = await A2.readReg(this.PMU_DATE_REG);
          return void ((t3 & this.PMU_DATE_FLASH_FORCE_ON) === this.PMU_DATE_FLASH_FORCE_ON && await A2.writeReg(this.PMU_DATE_REG, t3 & ~this.PMU_DATE_FLASH_FORCE_ON));
        }
      }
      await A2.writeReg(this.LP_SYSTEM_REG_ANA_XPD_PAD_GROUP_REG, 1), await new Promise((A3) => setTimeout(A3, 10));
      let e2 = await A2.readReg(this.PMU_EXT_LDO_P0_0P1A_ANA_REG);
      await A2.writeReg(this.PMU_EXT_LDO_P0_0P1A_ANA_REG, e2 | this.PMU_ANA_0P1A_EN_CUR_LIM_0), e2 = await A2.readReg(this.PMU_EXT_LDO_P0_0P1A_REG), await A2.writeReg(this.PMU_EXT_LDO_P0_0P1A_REG, e2 | this.PMU_0P1A_FORCE_TIEH_SEL_0), e2 = await A2.readReg(this.PMU_DATE_REG), await A2.writeReg(this.PMU_DATE_REG, e2 | this.PMU_DATE_FLASH_FORCE_ON), await new Promise((A3) => setTimeout(A3, 1)), e2 = await A2.readReg(this.PMU_EXT_LDO_P0_0P1A_ANA_REG), await A2.writeReg(this.PMU_EXT_LDO_P0_0P1A_ANA_REG, e2 & ~this.PMU_ANA_0P1A_EN_CUR_LIM_0), e2 = await A2.readReg(this.PMU_EXT_LDO_P0_0P1A_REG), await A2.writeReg(this.PMU_EXT_LDO_P0_0P1A_REG, e2 & ~this.PMU_0P1A_TARGET0_0), e2 = await A2.readReg(this.PMU_EXT_LDO_P0_0P1A_REG), await A2.writeReg(this.PMU_EXT_LDO_P0_0P1A_REG, 128 | e2), e2 = await A2.readReg(this.PMU_EXT_LDO_P0_0P1A_REG), await A2.writeReg(this.PMU_EXT_LDO_P0_0P1A_REG, e2 & ~this.PMU_0P1A_FORCE_TIEH_SEL_0), await new Promise((A3) => setTimeout(A3, 2));
    }
  }
  var Qi = Object.freeze({ __proto__: null, ESP32P4ROM: Si });
  class Ui extends ni {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-S2", this.IMAGE_CHIP_ID = 2, this.IROM_MAP_START = 1074266112, this.IROM_MAP_END = 1085800448, this.DROM_MAP_START = 1056964608, this.DROM_MAP_END = 1061093376, this.CHIP_DETECT_MAGIC_VALUE = [1990], this.SPI_REG_BASE = 1061167104, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.SPI_ADDR_REG_MSB = false, this.MAC_EFUSE_REG = 1061265476, this.UART_CLKDIV_REG = 1061158932, this.SUPPORTS_ENCRYPTED_FLASH = true, this.FLASH_ENCRYPTED_WRITE_ALIGN = 16, this.EFUSE_BASE = 1061265408, this.EFUSE_RD_REG_BASE = this.EFUSE_BASE + 48, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.EFUSE_BLOCK2_ADDR = this.EFUSE_BASE + 92, this.EFUSE_PURPOSE_KEY0_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY0_SHIFT = 24, this.EFUSE_PURPOSE_KEY1_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY1_SHIFT = 28, this.EFUSE_PURPOSE_KEY2_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY2_SHIFT = 0, this.EFUSE_PURPOSE_KEY3_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY3_SHIFT = 4, this.EFUSE_PURPOSE_KEY4_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY4_SHIFT = 8, this.EFUSE_PURPOSE_KEY5_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY5_SHIFT = 12, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT_REG = this.EFUSE_RD_REG_BASE, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT = 1 << 19, this.EFUSE_SPI_BOOT_CRYPT_CNT_REG = this.EFUSE_BASE + 52, this.EFUSE_SPI_BOOT_CRYPT_CNT_MASK = 7 << 18, this.EFUSE_SECURE_BOOT_EN_REG = this.EFUSE_BASE + 56, this.EFUSE_SECURE_BOOT_EN_MASK = 1 << 20, this.EFUSE_RD_REPEAT_DATA3_REG = this.EFUSE_BASE + 60, this.EFUSE_RD_REPEAT_DATA3_REG_FLASH_TYPE_MASK = 512, this.PURPOSE_VAL_XTS_AES256_KEY_1 = 2, this.PURPOSE_VAL_XTS_AES256_KEY_2 = 3, this.PURPOSE_VAL_XTS_AES128_KEY = 4, this.UARTDEV_BUF_NO = 1073741076, this.UARTDEV_BUF_NO_USB_OTG = 2, this.USB_RAM_BLOCK = 2048, this.GPIO_STRAP_REG = 1061175352, this.GPIO_STRAP_SPI_BOOT_MASK = 8, this.GPIO_STRAP_VDDSPI_MASK = 16, this.RTC_CNTL_OPTION1_REG = 1061191976, this.RTC_CNTL_FORCE_DOWNLOAD_BOOT_MASK = 1, this.RTCCNTL_BASE_REG = 1061191680, this.RTC_CNTL_WDTCONFIG0_REG = this.RTCCNTL_BASE_REG + 148, this.RTC_CNTL_WDTCONFIG1_REG = this.RTCCNTL_BASE_REG + 152, this.RTC_CNTL_WDTWPROTECT_REG = this.RTCCNTL_BASE_REG + 172, this.RTC_CNTL_WDT_WKEY = 1356348065, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1056964608, 1073217536, "DROM"], [1062207488, 1073217536, "EXTRAM_DATA"], [1073340416, 1073348608, "RTC_DRAM"], [1073340416, 1073741824, "BYTE_ACCESSIBLE"], [1073340416, 1074208768, "MEM_INTERNAL"], [1073414144, 1073741824, "DRAM"], [1073741824, 1073848576, "IROM_MASK"], [1073872896, 1074200576, "IRAM"], [1074200576, 1074208768, "RTC_IRAM"], [1074266112, 1082130432, "IROM"], [1342177280, 1342185472, "RTC_DATA"]], this.EFUSE_VDD_SPI_REG = this.EFUSE_BASE + 52, this.VDD_SPI_XPD = 16, this.VDD_SPI_TIEH = 32, this.VDD_SPI_FORCE = 64, this.UF2_FAMILY_ID = 3218951918, this.EFUSE_MAX_KEY = 5, this.KEY_PURPOSES = { 0: "USER/EMPTY", 1: "RESERVED", 2: "XTS_AES_256_KEY_1", 3: "XTS_AES_256_KEY_2", 4: "XTS_AES_128_KEY", 5: "HMAC_DOWN_ALL", 6: "HMAC_DOWN_JTAG", 7: "HMAC_DOWN_DIGITAL_SIGNATURE", 8: "HMAC_UP", 9: "SECURE_BOOT_DIGEST0", 10: "SECURE_BOOT_DIGEST1", 11: "SECURE_BOOT_DIGEST2" }, this.UART_CLKDIV_MASK = 1048575, this.UART_DATE_REG_ADDR = 1610612856, this.FLASH_WRITE_SIZE = 1024, this.BOOTLOADER_FLASH_OFFSET = 4096;
    }
    async getPkgVersion(A2) {
      const t2 = this.EFUSE_BLOCK1_ADDR + 16;
      return 15 & await A2.readReg(t2);
    }
    async getMinorChipVersion(A2) {
      return ((await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 20 & 1) << 3) + (await A2.readReg(this.EFUSE_BLOCK1_ADDR + 16) >> 4 & 7);
    }
    async getMajorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 18 & 3;
    }
    async getFlashVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 21 & 15;
    }
    async getChipDescription(A2) {
      const t2 = await this.getFlashCap(A2) + 100 * await this.getPsramCap(A2), e2 = await this.getMajorChipVersion(A2), i2 = await this.getMinorChipVersion(A2);
      return `${{ 0: "ESP32-S2", 1: "ESP32-S2FH2", 2: "ESP32-S2FH4", 102: "ESP32-S2FNR2", 100: "ESP32-S2R2" }[t2] || "unknown ESP32-S2"} (revision v${e2}.${i2})`;
    }
    async getFlashCap(A2) {
      return await this.getFlashVersion(A2);
    }
    async getPsramVersion(A2) {
      const t2 = this.EFUSE_BLOCK1_ADDR + 12;
      return await A2.readReg(t2) >> 28 & 15;
    }
    async getPsramCap(A2) {
      return await this.getPsramVersion(A2);
    }
    async getBlock2Version(A2) {
      const t2 = this.EFUSE_BLOCK2_ADDR + 16;
      return await A2.readReg(t2) >> 4 & 7;
    }
    async getChipFeatures(A2) {
      const t2 = ["Wi-Fi"], e2 = { 0: "No Embedded Flash", 1: "Embedded Flash 2MB", 2: "Embedded Flash 4MB" }[await this.getFlashCap(A2)] || "Unknown Embedded Flash";
      t2.push(e2);
      const i2 = { 0: "No Embedded Flash", 1: "Embedded PSRAM 2MB", 2: "Embedded PSRAM 4MB" }[await this.getPsramCap(A2)] || "Unknown Embedded PSRAM";
      t2.push(i2);
      const s2 = { 0: "No calibration in BLK2 of efuse", 1: "ADC and temperature sensor calibration in BLK2 of efuse V1", 2: "ADC and temperature sensor calibration in BLK2 of efuse V2" }[await this.getBlock2Version(A2)] || "Unknown Calibration in BLK2";
      return t2.push(s2), t2;
    }
    async getCrystalFreq(A2) {
      return 40;
    }
    _d2h(A2) {
      const t2 = (+A2).toString(16);
      return 1 === t2.length ? "0" + t2 : t2;
    }
    async readMac(A2) {
      let t2 = await A2.readReg(this.MAC_EFUSE_REG);
      t2 >>>= 0;
      let e2 = await A2.readReg(this.MAC_EFUSE_REG + 4);
      e2 = e2 >>> 0 & 65535;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
    getEraseSize(A2, t2) {
      return t2;
    }
    async usingUsbOtg(A2) {
      return (255 & await A2.readReg(this.UARTDEV_BUF_NO)) === this.UARTDEV_BUF_NO_USB_OTG;
    }
    async postConnect(A2) {
      await A2.usesUsbOtg() && (A2.ESP_RAM_BLOCK = this.USB_RAM_BLOCK);
    }
  }
  var di = Object.freeze({ __proto__: null, ESP32S2ROM: Ui });
  class Ti extends ni {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-S3", this.IMAGE_CHIP_ID = 9, this.USES_MAGIC_VALUE = false, this.EFUSE_BASE = 1610641408, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.EFUSE_BLOCK2_ADDR = this.EFUSE_BASE + 92, this.UART_CLKDIV_REG = 1610612756, this.UART_CLKDIV_MASK = 1048575, this.UART_DATE_REG_ADDR = 1610612864, this.FLASH_WRITE_SIZE = 1024, this.BOOTLOADER_FLASH_OFFSET = 0, this.SPI_REG_BASE = 1610620928, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.USB_RAM_BLOCK = 2048, this.UARTDEV_BUF_NO_USB = 3, this.UARTDEV_BUF_NO = 1070526796, this.IROM_MAP_START = 1107296256, this.IROM_MAP_END = 1140850688, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1006632960, 1023410176, "DROM"], [1023410176, 1040187392, "EXTRAM_DATA"], [1611653120, 1611661312, "RTC_DRAM"], [1070104576, 1070596096, "BYTE_ACCESSIBLE"], [1070104576, 1077813248, "MEM_INTERNAL"], [1070104576, 1070596096, "DRAM"], [1073741824, 1073848576, "IROM_MASK"], [1077346304, 1077805056, "IRAM"], [1611653120, 1611661312, "RTC_IRAM"], [1107296256, 1115684864, "IROM"], [1342177280, 1342185472, "RTC_DATA"]];
    }
    async getChipDescription(A2) {
      const t2 = await this.getMajorChipVersion(A2), e2 = await this.getMinorChipVersion(A2);
      return `${{ 0: "ESP32-S3 (QFN56)", 1: "ESP32-S3-PICO-1 (LGA56)" }[await this.getPkgVersion(A2)] || "unknown ESP32-S3"} (revision v${t2}.${e2})`;
    }
    async getPkgVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 21 & 7;
    }
    async getRawMinorChipVersion(A2) {
      return ((await A2.readReg(this.EFUSE_BLOCK1_ADDR + 20) >> 23 & 1) << 3) + (await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 18 & 7);
    }
    async getMinorChipVersion(A2) {
      const t2 = await this.getRawMinorChipVersion(A2);
      return await this.isEco0(A2, t2) ? 0 : this.getRawMinorChipVersion(A2);
    }
    async getRawMajorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 20) >> 24 & 3;
    }
    async getMajorChipVersion(A2) {
      const t2 = await this.getRawMinorChipVersion(A2);
      return await this.isEco0(A2, t2) ? 0 : this.getRawMajorChipVersion(A2);
    }
    async getBlkVersionMajor(A2) {
      return 3 & await A2.readReg(this.EFUSE_BLOCK2_ADDR + 16);
    }
    async getBlkVersionMinor(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 24 & 7;
    }
    async isEco0(A2, t2) {
      return !(7 & t2) && 1 === await this.getBlkVersionMajor(A2) && 1 === await this.getBlkVersionMinor(A2);
    }
    async getFlashCap(A2) {
      const t2 = this.EFUSE_BASE + 68 + 12;
      return await A2.readReg(t2) >> 27 & 7;
    }
    async getFlashVendor(A2) {
      const t2 = this.EFUSE_BASE + 68 + 16;
      return { 1: "XMC", 2: "GD", 3: "FM", 4: "TT", 5: "BY" }[7 & await A2.readReg(t2)] || "";
    }
    async getPsramCap(A2) {
      const t2 = this.EFUSE_BASE + 68 + 16;
      return await A2.readReg(t2) >> 3 & 3;
    }
    async getPsramVendor(A2) {
      const t2 = this.EFUSE_BASE + 68 + 16;
      return { 1: "AP_3v3", 2: "AP_1v8" }[await A2.readReg(t2) >> 7 & 3] || "";
    }
    async getChipFeatures(A2) {
      const t2 = ["Wi-Fi", "BLE"], e2 = await this.getFlashCap(A2), i2 = await this.getFlashVendor(A2), s2 = { 0: null, 1: "Embedded Flash 8MB", 2: "Embedded Flash 4MB" }[e2], E2 = void 0 !== s2 ? s2 : "Unknown Embedded Flash";
      null !== s2 && t2.push(`${E2} (${i2})`);
      const a2 = await this.getPsramCap(A2), h2 = await this.getPsramVendor(A2), g2 = { 0: null, 1: "Embedded PSRAM 8MB", 2: "Embedded PSRAM 2MB" }[a2], n2 = void 0 !== g2 ? g2 : "Unknown Embedded PSRAM";
      return null !== g2 && t2.push(`${n2} (${h2})`), t2;
    }
    async getCrystalFreq(A2) {
      return 40;
    }
    _d2h(A2) {
      const t2 = (+A2).toString(16);
      return 1 === t2.length ? "0" + t2 : t2;
    }
    async postConnect(A2) {
      await A2.usesUsbOtg() && (A2.ESP_RAM_BLOCK = this.USB_RAM_BLOCK);
    }
    async usesUsbJtagSerial(A2) {
      return (255 & await A2.readReg(this.UARTDEV_BUF_NO)) === this.UARTDEV_BUF_NO_USB;
    }
    async readMac(A2) {
      let t2 = await A2.readReg(this.MAC_EFUSE_REG);
      t2 >>>= 0;
      let e2 = await A2.readReg(this.MAC_EFUSE_REG + 4);
      e2 = e2 >>> 0 & 65535;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
    getEraseSize(A2, t2) {
      return t2;
    }
  }
  var Pi = Object.freeze({ __proto__: null, ESP32S3ROM: Ti });
  const Oi = { esp8266: new pe(), esp32: new ni(), esp32s2: new Ui(), esp32s3: new Ti(), esp32s31: new class extends _i {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-S31", this.IMAGE_CHIP_ID = 32, this.USES_MAGIC_VALUE = false, this.IROM_MAP_START = 1073741824, this.IROM_MAP_END = 1409286144, this.DROM_MAP_START = 1073741824, this.DROM_MAP_END = 1409286144, this.BOOTLOADER_FLASH_OFFSET = 8192, this.UART_DATE_REG_ADDR = 540582028, this.UART_CLKDIV_REG = 540581908, this.EFUSE_BASE = 544296960, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 80, this.MAC_EFUSE_REG = this.EFUSE_BASE + 80, this.SPI_REG_BASE = 542117888, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.SPI_ADDR_REG_MSB = false, this.EFUSE_RD_REG_BASE = this.EFUSE_BASE + 48, this.EFUSE_PURPOSE_KEY0_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY0_SHIFT = 0, this.EFUSE_PURPOSE_KEY1_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY1_SHIFT = 5, this.EFUSE_PURPOSE_KEY2_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY2_SHIFT = 10, this.EFUSE_PURPOSE_KEY3_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY3_SHIFT = 15, this.EFUSE_PURPOSE_KEY4_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY4_SHIFT = 20, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT_REG = this.EFUSE_RD_REG_BASE, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT = 1 << 20, this.EFUSE_SPI_BOOT_CRYPT_CNT_REG = this.EFUSE_BASE + 52, this.EFUSE_SPI_BOOT_CRYPT_CNT_MASK = 7 << 21, this.EFUSE_SECURE_BOOT_EN_REG = this.EFUSE_BASE + 60, this.EFUSE_SECURE_BOOT_EN_MASK = 4, this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_REG = this.EFUSE_BASE + 52, this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_SHIFT = 12, this.FORCE_USE_KEY_MANAGER_VAL_XTS_AES_KEY = 2, this.PURPOSE_VAL_XTS_AES256_KEY_1 = 2, this.PURPOSE_VAL_XTS_AES256_KEY_2 = 3, this.PURPOSE_VAL_XTS_AES128_KEY = 4, this.FLASH_ENCRYPTED_WRITE_ALIGN = 16, this.USB_RAM_BLOCK = 2048, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1073741824, 1409286144, "DROM"], [788529152, 789053440, "DRAM"], [788529152, 789053440, "BYTE_ACCESSIBLE"], [796917760, 797245440, "DROM_MASK"], [796917760, 797245440, "IROM_MASK"], [1073741824, 1409286144, "IROM"], [788529152, 789053440, "IRAM"], [771751936, 771784704, "RTC_IRAM"], [771751936, 771784704, "RTC_DRAM"]], this.UF2_FAMILY_ID = 822212545, this.EFUSE_MAX_KEY = 4, this.KEY_PURPOSES = { 0: "USER/EMPTY", 1: "ECDSA_KEY", 2: "XTS_AES_256_KEY_1", 3: "XTS_AES_256_KEY_2", 4: "XTS_AES_128_KEY", 5: "HMAC_DOWN_ALL", 6: "HMAC_DOWN_JTAG", 7: "HMAC_DOWN_DIGITAL_SIGNATURE", 8: "HMAC_UP", 9: "SECURE_BOOT_DIGEST0", 10: "SECURE_BOOT_DIGEST1", 11: "SECURE_BOOT_DIGEST2", 12: "KM_INIT_KEY", 13: "XTS_AES_256_PSRAM_KEY_1", 14: "XTS_AES_256_PSRAM_KEY_2", 15: "XTS_AES_128_PSRAM_KEY", 16: "ECDSA_KEY_P192", 17: "ECDSA_KEY_P384_L", 18: "ECDSA_KEY_P384_H", 19: "SDC_KEY_DIGEST" };
    }
    async getPkgVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 16) >> 6 & 3;
    }
    async getMinorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 18 & 15;
    }
    async getMajorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 22 & 3;
    }
    async getChipRevision(A2) {
      return 100 * await this.getMajorChipVersion(A2) + await this.getMinorChipVersion(A2);
    }
    async getChipDescription(A2) {
      return `${0 === await this.getPkgVersion(A2) ? "ESP32-S31" : "unknown ESP32-S31"} (revision v${await this.getMajorChipVersion(A2)}.${await this.getMinorChipVersion(A2)})`;
    }
    async getChipFeatures(A2) {
      return ["Wi-Fi 6", "BT 5.4 (LE)", "IEEE802.15.4", "Dual Core + LP Core", "300MHz"];
    }
    async getCrystalFreq(A2) {
      return 40;
    }
    async getKeyBlockPurpose(A2, t2) {
      if (t2 < 0 || t2 > this.EFUSE_MAX_KEY) throw new Error(`Valid key block numbers must be in range 0-${this.EFUSE_MAX_KEY}`);
      const e2 = [[this.EFUSE_PURPOSE_KEY0_REG, this.EFUSE_PURPOSE_KEY0_SHIFT], [this.EFUSE_PURPOSE_KEY1_REG, this.EFUSE_PURPOSE_KEY1_SHIFT], [this.EFUSE_PURPOSE_KEY2_REG, this.EFUSE_PURPOSE_KEY2_SHIFT], [this.EFUSE_PURPOSE_KEY3_REG, this.EFUSE_PURPOSE_KEY3_SHIFT], [this.EFUSE_PURPOSE_KEY4_REG, this.EFUSE_PURPOSE_KEY4_SHIFT]], [i2, s2] = e2[t2];
      return await A2.readReg(i2) >> s2 & 31;
    }
    async isFlashEncryptionKeyValid(A2) {
      const t2 = [];
      for (let e2 = 0; e2 <= this.EFUSE_MAX_KEY; e2++) t2.push(await this.getKeyBlockPurpose(A2, e2));
      if (t2.some((A3) => A3 === this.PURPOSE_VAL_XTS_AES128_KEY)) return true;
      if (t2.some((A3) => A3 === this.PURPOSE_VAL_XTS_AES256_KEY_1) && t2.some((A3) => A3 === this.PURPOSE_VAL_XTS_AES256_KEY_2)) return true;
      return !!(await A2.readReg(this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_REG) >> this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_SHIFT & this.FORCE_USE_KEY_MANAGER_VAL_XTS_AES_KEY);
    }
    checkSpiConnection(A2, t2) {
      if (!t2.every((A3) => A3 >= 0 && A3 <= 60)) throw new Error("SPI Pin numbers must be in the range 0-60.");
      t2.some((A3) => 33 === A3 || 34 === A3) && A2.info("GPIO pins 33 and 34 are used by USB-Serial/JTAG, consider using other pins for SPI flash connection.");
    }
    async postConnect(A2) {
      await A2.usesUsbOtg() && (A2.ESP_RAM_BLOCK = this.USB_RAM_BLOCK);
    }
    async changeBaud(A2) {
      await A2.changeBaud();
    }
  }(), esp32c3: new oi(), esp32c2: new Bi(), esp32c6: new ci(), esp32c61: new Mi(), esp32c5: new _i(), esp32e22: new class extends ni {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-E22", this.IMAGE_CHIP_ID = 31, this.USES_MAGIC_VALUE = false, this.IROM_MAP_START = 1006632960, this.IROM_MAP_END = 1073741824, this.DROM_MAP_START = 1006632960, this.DROM_MAP_END = 1073741824, this.BOOTLOADER_FLASH_OFFSET = 0, this.UART_DATE_REG_ADDR = 3272614028, this.UART_CLKDIV_REG = 3272613908, this.EFUSE_BASE = 3288367104, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.SPI_REG_BASE = 3271569408, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.SPI_ADDR_REG_MSB = false, this.EFUSE_RD_REG_BASE = this.EFUSE_BASE + 48, this.EFUSE_PURPOSE_KEY0_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY0_SHIFT = 24, this.EFUSE_PURPOSE_KEY1_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY1_SHIFT = 28, this.EFUSE_PURPOSE_KEY2_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY2_SHIFT = 0, this.EFUSE_PURPOSE_KEY3_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY3_SHIFT = 4, this.EFUSE_PURPOSE_KEY4_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY4_SHIFT = 8, this.EFUSE_PURPOSE_KEY5_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY5_SHIFT = 12, this.EFUSE_SECURE_BOOT_EN_REG = this.EFUSE_BASE + 56, this.EFUSE_SECURE_BOOT_EN_MASK = 1 << 20, this.PURPOSE_VAL_XTS_AES256_KEY_1 = 2, this.PURPOSE_VAL_XTS_AES256_KEY_2 = 3, this.PURPOSE_VAL_XTS_AES128_KEY = 4, this.FLASH_ENCRYPTED_WRITE_ALIGN = 16, this.USB_RAM_BLOCK = 2048, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1006632960, 1073741824, "DROM"], [822083584, 824180736, "DRAM"], [822083584, 824180736, "BYTE_ACCESSIBLE"], [805306368, 806486016, "DROM_MASK"], [805306368, 806486016, "IROM_MASK"], [1006632960, 1073741824, "IROM"], [821952512, 824180736, "IRAM"], [3221225472, 3221258240, "RTC_IRAM"], [3221225472, 3221258240, "RTC_DRAM"]], this.EFUSE_MAX_KEY = 5, this.KEY_PURPOSES = { 0: "USER/EMPTY", 1: "ECDSA_KEY", 2: "XTS_AES_256_KEY_1", 3: "XTS_AES_256_KEY_2", 4: "XTS_AES_128_KEY", 5: "HMAC_DOWN_ALL", 6: "HMAC_DOWN_JTAG", 7: "HMAC_DOWN_DIGITAL_SIGNATURE", 8: "HMAC_UP", 9: "SECURE_BOOT_DIGEST0", 10: "SECURE_BOOT_DIGEST1", 11: "SECURE_BOOT_DIGEST2", 12: "KM_INIT_KEY" };
    }
    async getPkgVersion(A2) {
      return 0;
    }
    async getMinorChipVersion(A2) {
      return 0;
    }
    async getMajorChipVersion(A2) {
      return 0;
    }
    async getChipRevision(A2) {
      return 100 * await this.getMajorChipVersion(A2) + await this.getMinorChipVersion(A2);
    }
    async getChipDescription(A2) {
      return `${0 === await this.getPkgVersion(A2) ? "ESP32-E22" : "unknown ESP32-E22"} (revision v${await this.getMajorChipVersion(A2)}.${await this.getMinorChipVersion(A2)})`;
    }
    async getChipFeatures(A2) {
      return ["Wi-Fi 6E (tri-band, 2x2 MU-MIMO)", "BT 5.4 (LE) + Classic", "Dual Core", "500MHz"];
    }
    async readMac(A2) {
      let t2 = await A2.readReg(this.MAC_EFUSE_REG);
      t2 >>>= 0;
      let e2 = await A2.readReg(this.MAC_EFUSE_REG + 4);
      e2 = e2 >>> 0 & 65535;
      const i2 = new Uint8Array(6);
      return i2[0] = e2 >> 8 & 255, i2[1] = 255 & e2, i2[2] = t2 >> 24 & 255, i2[3] = t2 >> 16 & 255, i2[4] = t2 >> 8 & 255, i2[5] = 255 & t2, this._d2h(i2[0]) + ":" + this._d2h(i2[1]) + ":" + this._d2h(i2[2]) + ":" + this._d2h(i2[3]) + ":" + this._d2h(i2[4]) + ":" + this._d2h(i2[5]);
    }
    async getKeyBlockPurpose(A2, t2) {
      if (t2 < 0 || t2 > this.EFUSE_MAX_KEY) throw new Error(`Valid key block numbers must be in range 0-${this.EFUSE_MAX_KEY}`);
      const e2 = [[this.EFUSE_PURPOSE_KEY0_REG, this.EFUSE_PURPOSE_KEY0_SHIFT], [this.EFUSE_PURPOSE_KEY1_REG, this.EFUSE_PURPOSE_KEY1_SHIFT], [this.EFUSE_PURPOSE_KEY2_REG, this.EFUSE_PURPOSE_KEY2_SHIFT], [this.EFUSE_PURPOSE_KEY3_REG, this.EFUSE_PURPOSE_KEY3_SHIFT], [this.EFUSE_PURPOSE_KEY4_REG, this.EFUSE_PURPOSE_KEY4_SHIFT], [this.EFUSE_PURPOSE_KEY5_REG, this.EFUSE_PURPOSE_KEY5_SHIFT]], [i2, s2] = e2[t2];
      return await A2.readReg(i2) >> s2 & 15;
    }
    checkSpiConnection(A2, t2) {
      if (!t2.every((A3) => A3 >= 0 && A3 <= 52)) throw new Error("SPI Pin numbers must be in the range 0-52.");
      t2.some((A3) => 18 === A3 || 19 === A3) && A2.info("GPIO pins 18 and 19 are used by USB-OTG, consider using other pins for SPI flash connection.");
    }
    async postConnect(A2) {
      await A2.usesUsbOtg() && (A2.ESP_RAM_BLOCK = this.USB_RAM_BLOCK);
    }
  }(), esp32h2: new li(), esp32h21: new class extends li {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-H21", this.IMAGE_CHIP_ID = 25, this.USES_MAGIC_VALUE = false, this.UF2_FAMILY_ID = 3067936943, this.DR_REG_LP_WDT_BASE = 1611340800, this.RTC_CNTL_WDTCONFIG0_REG = this.DR_REG_LP_WDT_BASE + 0, this.RTC_CNTL_WDTWPROTECT_REG = this.DR_REG_LP_WDT_BASE + 28, this.RTC_CNTL_SWD_CONF_REG = this.DR_REG_LP_WDT_BASE + 32, this.RTC_CNTL_SWD_AUTO_FEED_EN = 1 << 18, this.RTC_CNTL_SWD_WPROTECT_REG = this.DR_REG_LP_WDT_BASE + 36, this.RTC_CNTL_SWD_WKEY = 1356348065, this.EFUSE_BASE = 1611350016, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.EFUSE_RD_REG_BASE = this.EFUSE_BASE + 48, this.EFUSE_PURPOSE_KEY0_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY0_SHIFT = 24, this.EFUSE_PURPOSE_KEY1_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY1_SHIFT = 28, this.EFUSE_PURPOSE_KEY2_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY2_SHIFT = 0, this.EFUSE_PURPOSE_KEY3_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY3_SHIFT = 4, this.EFUSE_PURPOSE_KEY4_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY4_SHIFT = 8, this.EFUSE_PURPOSE_KEY5_REG = this.EFUSE_BASE + 56, this.EFUSE_PURPOSE_KEY5_SHIFT = 12, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT_REG = this.EFUSE_RD_REG_BASE, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT = 1 << 20, this.EFUSE_SPI_BOOT_CRYPT_CNT_REG = this.EFUSE_BASE + 52, this.EFUSE_SPI_BOOT_CRYPT_CNT_MASK = 7 << 18, this.EFUSE_SECURE_BOOT_EN_REG = this.EFUSE_BASE + 56, this.EFUSE_SECURE_BOOT_EN_MASK = 1 << 20, this.KEY_PURPOSES = { 0: "USER/EMPTY", 1: "ECDSA_KEY", 2: "RESERVED", 4: "XTS_AES_128_KEY", 5: "HMAC_DOWN_ALL", 6: "HMAC_DOWN_JTAG", 7: "HMAC_DOWN_DIGITAL_SIGNATURE", 8: "HMAC_UP", 9: "SECURE_BOOT_DIGEST0", 10: "SECURE_BOOT_DIGEST1", 11: "SECURE_BOOT_DIGEST2" };
    }
    async getPkgVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 20) >> 11 & 7;
    }
    async getMinorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 20) >> 4 & 15;
    }
    async getMajorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 20) >> 8 & 3;
    }
    async getChipRevision(A2) {
      return 100 * await this.getMajorChipVersion(A2) + await this.getMinorChipVersion(A2);
    }
    async getChipDescription(A2) {
      return `${0 === await this.getPkgVersion(A2) ? "ESP32-H21" : "Unknown ESP32-H21"} (revision v${await this.getMajorChipVersion(A2)}.${await this.getMinorChipVersion(A2)})`;
    }
    async getChipFeatures(A2) {
      return ["BT 5 (LE)", "IEEE802.15.4", "Single Core", "96MHz"];
    }
    async getCrystalFreq(A2) {
      return 32;
    }
    checkSpiConnection(A2, t2) {
      if (!t2.every((A3) => A3 >= 0 && A3 <= 27)) throw new Error("SPI Pin numbers must be in the range 0-27.");
      t2.some((A3) => 26 === A3 || 27 === A3) && A2.info("GPIO pins 26 and 27 are used by USB-Serial/JTAG, consider using other pins for SPI flash connection.");
    }
  }(), esp32p4: new Si(), esp32h4: new class extends oi {
    constructor() {
      super(...arguments), this.CHIP_NAME = "ESP32-H4", this.IMAGE_CHIP_ID = 28, this.USES_MAGIC_VALUE = false, this.IROM_MAP_START = 1107296256, this.IROM_MAP_END = 1115684864, this.DROM_MAP_START = 1115684864, this.DROM_MAP_END = 1124073472, this.BOOTLOADER_FLASH_OFFSET = 8192, this.SPI_REG_BASE = 1611239424, this.SPI_USR_OFFS = 24, this.SPI_USR1_OFFS = 28, this.SPI_USR2_OFFS = 32, this.SPI_MOSI_DLEN_OFFS = 36, this.SPI_MISO_DLEN_OFFS = 40, this.SPI_W0_OFFS = 88, this.UART_DATE_REG_ADDR = 1610686588, this.EFUSE_BASE = 1611339776, this.EFUSE_BLOCK1_ADDR = this.EFUSE_BASE + 68, this.MAC_EFUSE_REG = this.EFUSE_BASE + 68, this.EFUSE_RD_REG_BASE = this.EFUSE_BASE + 48, this.EFUSE_PURPOSE_KEY0_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY0_SHIFT = 0, this.EFUSE_PURPOSE_KEY1_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY1_SHIFT = 5, this.EFUSE_PURPOSE_KEY2_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY2_SHIFT = 10, this.EFUSE_PURPOSE_KEY3_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY3_SHIFT = 15, this.EFUSE_PURPOSE_KEY4_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY4_SHIFT = 20, this.EFUSE_PURPOSE_KEY5_REG = this.EFUSE_BASE + 52, this.EFUSE_PURPOSE_KEY5_SHIFT = 25, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT_REG = this.EFUSE_RD_REG_BASE, this.EFUSE_DIS_DOWNLOAD_MANUAL_ENCRYPT = 16384, this.EFUSE_SPI_BOOT_CRYPT_CNT_REG = this.EFUSE_BASE + 48, this.EFUSE_SPI_BOOT_CRYPT_CNT_MASK = 7 << 23, this.EFUSE_SECURE_BOOT_EN_REG = this.EFUSE_BASE + 56, this.EFUSE_SECURE_BOOT_EN_MASK = 32, this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_REG = this.EFUSE_BASE + 56, this.EFUSE_FORCE_USE_KEY_MANAGER_KEY_SHIFT = 19, this.FORCE_USE_KEY_MANAGER_VAL_XTS_AES_KEY = 2, this.PURPOSE_VAL_XTS_AES256_KEY_1 = 2, this.PURPOSE_VAL_XTS_AES256_KEY_2 = 3, this.PURPOSE_VAL_XTS_AES128_KEY = 4, this.FLASH_ENCRYPTED_WRITE_ALIGN = 16, this.FLASH_FREQUENCY = { "48m": 15, "24m": 0, "16m": 1, "12m": 2 }, this.MEMORY_MAP = [[0, 65536, "PADDING"], [1107296256, 1140850688, "DROM"], [1082195968, 1082523648, "DRAM"], [1082195968, 1082523648, "BYTE_ACCESSIBLE"], [1073741824, 1074069504, "DROM_MASK"], [1073741824, 1074069504, "IROM_MASK"], [1107296256, 1140850688, "IROM"], [1082195968, 1082523648, "IRAM"], [1342177280, 1342193664, "RTC_IRAM"], [1342177280, 1342193664, "RTC_DRAM"], [1610612736, 1611661312, "MEM_INTERNAL2"]], this.UF2_FAMILY_ID = 2651564682, this.EFUSE_MAX_KEY = 5, this.KEY_PURPOSES = { 0: "USER/EMPTY", 1: "ECDSA_KEY", 2: "XTS_AES_256_KEY_FLASH_1", 3: "XTS_AES_256_KEY_FLASH_2", 4: "XTS_AES_128_KEY", 5: "HMAC_DOWN_ALL", 6: "HMAC_DOWN_JTAG", 7: "HMAC_DOWN_DIGITAL_SIGNATURE", 8: "HMAC_UP", 9: "SECURE_BOOT_DIGEST0", 10: "SECURE_BOOT_DIGEST1", 11: "SECURE_BOOT_DIGEST2", 12: "KM_INIT_KEY", 13: "XTS_AES_256_KEY_PSRAM_1", 14: "XTS_AES_256_KEY_PSRAM_2", 15: "XTS_AES_128_KEY_PSRAM", 16: "ECDSA_KEY_P192", 17: "ECDSA_KEY_P384_L", 18: "ECDSA_KEY_P384_H" };
    }
    async getPkgVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 16) >> 12 & 7;
    }
    async getMinorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 18 & 15;
    }
    async getMajorChipVersion(A2) {
      return await A2.readReg(this.EFUSE_BLOCK1_ADDR + 12) >> 22 & 3;
    }
    async getChipRevision(A2) {
      return 100 * await this.getMajorChipVersion(A2) + await this.getMinorChipVersion(A2);
    }
    async getChipDescription(A2) {
      return `${0 === await this.getPkgVersion(A2) ? "ESP32-H4 (QFN40)" : "Unknown ESP32-H4"} (revision v${await this.getMajorChipVersion(A2)}.${await this.getMinorChipVersion(A2)})`;
    }
    async getChipFeatures(A2) {
      return ["BT 5 (LE)", "IEEE802.15.4", "Dual Core", "96MHz"];
    }
    async getCrystalFreq(A2) {
      return 32;
    }
    async getKeyBlockPurpose(A2, t2) {
      if (t2 < 0 || t2 > this.EFUSE_MAX_KEY) throw new Error(`Valid key block numbers must be in range 0-${this.EFUSE_MAX_KEY}`);
      const e2 = [[this.EFUSE_PURPOSE_KEY0_REG, this.EFUSE_PURPOSE_KEY0_SHIFT], [this.EFUSE_PURPOSE_KEY1_REG, this.EFUSE_PURPOSE_KEY1_SHIFT], [this.EFUSE_PURPOSE_KEY2_REG, this.EFUSE_PURPOSE_KEY2_SHIFT], [this.EFUSE_PURPOSE_KEY3_REG, this.EFUSE_PURPOSE_KEY3_SHIFT], [this.EFUSE_PURPOSE_KEY4_REG, this.EFUSE_PURPOSE_KEY4_SHIFT], [this.EFUSE_PURPOSE_KEY5_REG, this.EFUSE_PURPOSE_KEY5_SHIFT]], [i2, s2] = e2[t2];
      return await A2.readReg(i2) >> s2 & 31;
    }
    checkSpiConnection(A2, t2) {
      if (!t2.every((A3) => A3 >= 0 && A3 <= 39)) throw new Error("SPI Pin numbers must be in the range 0-39.");
      t2.some((A3) => 13 === A3 || 14 === A3) && A2.info("GPIO pins 13 and 14 are used by USB-Serial/JTAG, consider using other pins for SPI flash connection.");
    }
  }() };
  const fi = Object.values(Oi);
  const Yi = { SECURE_BOOT_EN: 1, SECURE_BOOT_AGGRESSIVE_REVOKE: 2, SECURE_DOWNLOAD_ENABLE: 4, SECURE_BOOT_KEY_REVOKE0: 8, SECURE_BOOT_KEY_REVOKE1: 16, SECURE_BOOT_KEY_REVOKE2: 32, SOFT_DIS_JTAG: 64, HARD_DIS_JTAG: 128, DIS_USB: 256, DIS_DOWNLOAD_DCACHE: 512, DIS_DOWNLOAD_ICACHE: 1024 };
  function Gi(A2) {
    const t2 = {};
    for (const e2 of Object.keys(Yi)) t2[e2] = !!(A2 & Yi[e2]);
    return t2;
  }
  const Hi = 12346;
  const ki = 4097;
  class yi {
    constructor(A2) {
      var t2, e2, i2, s2, E2, a2, h2, g2;
      this.ESP_RAM_BLOCK = 6144, this.ESP_FLASH_BEGIN = 2, this.ESP_FLASH_DATA = 3, this.ESP_FLASH_END = 4, this.ESP_MEM_BEGIN = 5, this.ESP_MEM_END = 6, this.ESP_MEM_DATA = 7, this.ESP_WRITE_REG = 9, this.ESP_READ_REG = 10, this.ESP_SPI_ATTACH = 13, this.ESP_CHANGE_BAUDRATE = 15, this.ESP_FLASH_DEFL_BEGIN = 16, this.ESP_FLASH_DEFL_DATA = 17, this.ESP_FLASH_DEFL_END = 18, this.ESP_SPI_FLASH_MD5 = 19, this.ESP_GET_SECURITY_INFO = 20, this.ESP_ERASE_FLASH = 208, this.ESP_ERASE_REGION = 209, this.ESP_READ_FLASH = 210, this.ESP_RUN_USER_CODE = 211, this.ESP_IMAGE_MAGIC = 233, this.ESP_CHECKSUM_MAGIC = 239, this.ROM_INVALID_RECV_MSG = 5, this.DEFAULT_TIMEOUT = 3e3, this.ERASE_REGION_TIMEOUT_PER_MB = 3e4, this.ERASE_WRITE_TIMEOUT_PER_MB = 4e4, this.MD5_TIMEOUT_PER_MB = 8e3, this.CHIP_ERASE_TIMEOUT = 12e4, this.FLASH_READ_TIMEOUT = 1e5, this.MAX_TIMEOUT = 2 * this.CHIP_ERASE_TIMEOUT, this.WRITE_BLOCK_ATTEMPTS = 3, this.WRITE_BLOCK_RETRY_DELAY_MS = 150, this.SPI_ADDR_REG_MSB = true, this.CHIP_DETECT_MAGIC_REG_ADDR = 1073745920, this.DETECTED_FLASH_SIZES = { 18: "256KB", 19: "512KB", 20: "1MB", 21: "2MB", 22: "4MB", 23: "8MB", 24: "16MB", 25: "32MB", 26: "64MB", 27: "128MB", 28: "256MB", 32: "64MB", 33: "128MB", 34: "256MB", 50: "256KB", 51: "512KB", 52: "1MB", 53: "2MB", 54: "4MB", 55: "8MB", 56: "16MB", 57: "32MB", 58: "64MB" }, this.secureDownloadMode = false, this.securityInfoCache = null, this.romBaudrate = 115200, this.debugLogging = false, this.syncStubDetected = false, this.IS_STUB = false, this.FLASH_WRITE_SIZE = 16384, this.transport = A2.transport, this.baudrate = A2.baudrate, void 0 !== A2.romBaudrate && (this.romBaudrate = A2.romBaudrate), this.resetConstructors = { classicReset: (A3, t3) => new fe(A3, t3), customReset: (A3, t3) => new ke(A3, t3), hardReset: (A3, t3) => new Ge(A3, t3), usbJTAGSerialReset: (A3) => new Ye(A3) }, A2.serialOptions && (this.serialOptions = A2.serialOptions), A2.terminal && (this.terminal = A2.terminal, this.terminal.clean()), void 0 !== A2.debugLogging && (this.debugLogging = A2.debugLogging), A2.port && (this.transport = new Pe(A2.port)), void 0 !== A2.enableTracing && (this.transport.tracing = A2.enableTracing), (null === (t2 = A2.resetConstructors) || void 0 === t2 ? void 0 : t2.classicReset) && (this.resetConstructors.classicReset = null === (e2 = A2.resetConstructors) || void 0 === e2 ? void 0 : e2.classicReset), (null === (i2 = A2.resetConstructors) || void 0 === i2 ? void 0 : i2.customReset) && (this.resetConstructors.customReset = null === (s2 = A2.resetConstructors) || void 0 === s2 ? void 0 : s2.customReset), (null === (E2 = A2.resetConstructors) || void 0 === E2 ? void 0 : E2.hardReset) && (this.resetConstructors.hardReset = null === (a2 = A2.resetConstructors) || void 0 === a2 ? void 0 : a2.hardReset), (null === (h2 = A2.resetConstructors) || void 0 === h2 ? void 0 : h2.usbJTAGSerialReset) && (this.resetConstructors.usbJTAGSerialReset = null === (g2 = A2.resetConstructors) || void 0 === g2 ? void 0 : g2.usbJTAGSerialReset), this.info("esptool.js"), this.info("Serial port " + this.transport.getInfo());
    }
    write(A2, t2 = true) {
      this.terminal ? t2 ? this.terminal.writeLine(A2) : this.terminal.write(A2) : console.log(A2);
    }
    error(A2, t2 = true) {
      this.write(`Error: ${A2}`, t2);
    }
    info(A2, t2 = true) {
      this.write(A2, t2);
    }
    debug(A2, t2 = true) {
      this.debugLogging && this.write(`Debug: ${A2}`, t2);
    }
    _shortToBytearray(A2) {
      return new Uint8Array([255 & A2, A2 >> 8 & 255]);
    }
    _intToByteArray(A2) {
      return new Uint8Array([255 & A2, A2 >> 8 & 255, A2 >> 16 & 255, A2 >> 24 & 255]);
    }
    _byteArrayToInt(A2, t2, e2, i2) {
      return A2 | t2 << 8 | e2 << 16 | i2 << 24;
    }
    _appendArray(A2, t2) {
      const e2 = new Uint8Array(A2.length + t2.length);
      return e2.set(A2, 0), e2.set(t2, A2.length), e2;
    }
    async readPacket(t2 = null, i2 = this.DEFAULT_TIMEOUT) {
      for (let A2 = 0; A2 < 100; A2++) {
        const A3 = await this.transport.read(i2);
        if (!A3 || A3.length < 8) continue;
        const s2 = A3[0];
        if (1 !== s2) continue;
        const E2 = A3[1], a2 = this._byteArrayToInt(A3[4], A3[5], A3[6], A3[7]), h2 = A3.slice(8);
        if (1 == s2) {
          if (null == t2 || E2 == t2) return [a2, h2];
          if (0 != h2[0] && h2[1] == this.ROM_INVALID_RECV_MSG) throw await this.transport.drainInput(), new e();
        }
      }
      throw new A("invalid response");
    }
    async command(A2 = null, t2 = new Uint8Array(0), e2 = 0, i2 = true, s2 = this.DEFAULT_TIMEOUT) {
      if (null != A2) {
        this.transport.flushInput(), this.transport.tracing && this.transport.trace(`command op:0x${A2.toString(16).padStart(2, "0")} data len=${t2.length} wait_response=${i2 ? 1 : 0} timeout=${(s2 / 1e3).toFixed(3)} data=${this.transport.hexConvert(t2)}`);
        const E2 = new Uint8Array(8 + t2.length);
        let a2;
        for (E2[0] = 0, E2[1] = A2, E2[2] = this._shortToBytearray(t2.length)[0], E2[3] = this._shortToBytearray(t2.length)[1], E2[4] = this._intToByteArray(e2)[0], E2[5] = this._intToByteArray(e2)[1], E2[6] = this._intToByteArray(e2)[2], E2[7] = this._intToByteArray(e2)[3], a2 = 0; a2 < t2.length; a2++) E2[8 + a2] = t2[a2];
        await this.transport.write(E2);
      }
      return i2 ? this.readPacket(A2, s2) : [0, new Uint8Array(0)];
    }
    async readReg(A2, t2 = this.DEFAULT_TIMEOUT) {
      this.debug(`Read Register:${this.toHex(A2)}`);
      const e2 = this._intToByteArray(A2), i2 = await this.command(this.ESP_READ_REG, e2, void 0, void 0, t2);
      return this.debug(`Read Register Value:${i2[0]}`), i2[0];
    }
    async writeReg(A2, t2, e2 = 4294967295, i2 = 0, s2 = 0) {
      let E2 = this._appendArray(this._intToByteArray(A2), this._intToByteArray(t2));
      E2 = this._appendArray(E2, this._intToByteArray(e2)), E2 = this._appendArray(E2, this._intToByteArray(i2)), s2 > 0 && (E2 = this._appendArray(E2, this._intToByteArray(this.chip.UART_DATE_REG_ADDR)), E2 = this._appendArray(E2, this._intToByteArray(0)), E2 = this._appendArray(E2, this._intToByteArray(0)), E2 = this._appendArray(E2, this._intToByteArray(s2))), await this.checkCommand("write target memory", this.ESP_WRITE_REG, E2);
    }
    async sync() {
      this.debug("Sync");
      const A2 = new Uint8Array(36);
      let t2;
      for (A2[0] = 7, A2[1] = 7, A2[2] = 18, A2[3] = 32, t2 = 0; t2 < 32; t2++) A2[4 + t2] = 85;
      try {
        let t3 = await this.command(8, A2, void 0, void 0, 100);
        this.syncStubDetected = 0 === t3[0];
        for (let A3 = 0; A3 < 7; A3++) t3 = await this.readPacket(8, 100), this.syncStubDetected = this.syncStubDetected && 0 === t3[0];
        return t3;
      } catch (A3) {
        throw this.debug("Sync err " + A3), A3;
      }
    }
    async _connectAttempt(A2 = "default_reset", t2) {
      this.debug("_connect_attempt " + A2), t2 && await t2.reset();
      const e2 = this.transport.peek(), i2 = Array.from(e2, (A3) => String.fromCharCode(A3)).join("").match(/boot:(0x[0-9a-fA-F]+)([\s\S]*?waiting for download)?/);
      let s2 = false, E2 = "", a2 = false;
      i2 && (s2 = true, E2 = i2[1], a2 = !!i2[2]), this.debug(`bootMode:${E2} downloadMode:${a2}`);
      let h2 = "";
      for (let A3 = 0; A3 < 5; A3++) try {
        this.debug(`Sync connect attempt ${A3}`), this.transport.flushInput();
        const t3 = await this.sync();
        return this.debug(t3[0].toString()), "success";
      } catch (A4) {
        this.debug(`Error at sync ${A4}`), h2 = A4 instanceof Error ? A4.message : "string" == typeof A4 ? A4 : JSON.stringify(A4);
      }
      return s2 && (h2 = `Wrong boot mode detected (${E2}).
        This chip needs to be in download mode.`, a2 && (h2 = "Download mode successfully detected, but getting no sync reply:\n           The serial TX path seems to be down.")), h2;
    }
    isUsbJtagSerialPort() {
      return this.transport.getVid() === Hi && this.transport.getPid() === ki;
    }
    async usesUsbOtg() {
      const A2 = this.transport.getVid(), t2 = this.transport.getPid();
      return A2 === Hi && null != this.chip.IMAGE_CHIP_ID && t2 === this.chip.IMAGE_CHIP_ID || (A2 !== Hi || t2 !== ki) && ((void 0 === A2 || A2 === Hi) && ("function" == typeof this.chip.usesUsbOtg ? await this.chip.usesUsbOtg(this) : "function" == typeof this.chip.usingUsbOtg && await this.chip.usingUsbOtg(this)));
    }
    async applyUsbFlashWriteSize() {
      const A2 = this.chip.USB_RAM_BLOCK;
      A2 && await this.usesUsbOtg() && (this.FLASH_WRITE_SIZE = A2, this.debug(`Using USB_RAM_BLOCK (0x${A2.toString(16)}) for FLASH_WRITE_SIZE (USB-OTG)`));
    }
    constructResetSequence(A2) {
      if ("no_reset" === A2) return [];
      if ("usb_reset" === A2 || this.isUsbJtagSerialPort()) {
        if (this.resetConstructors.usbJTAGSerialReset) return this.debug("using USB JTAG Serial Reset"), [this.resetConstructors.usbJTAGSerialReset(this.transport)];
      } else {
        const A3 = 50, t2 = A3 + 500;
        if (this.resetConstructors.classicReset) return this.debug("using Classic Serial Reset"), [this.resetConstructors.classicReset(this.transport, A3), this.resetConstructors.classicReset(this.transport, t2)];
      }
      return [];
    }
    async openAndSync(t2, e2) {
      let i2;
      this.securityInfoCache = null, this.info("Connecting...", false), await this.transport.connect(this.romBaudrate, this.serialOptions), this.transport.readLoop();
      const s2 = this.constructResetSequence(t2);
      for (let A2 = 0; A2 < e2; A2++) {
        const e3 = s2.length > 0 ? s2[A2 % s2.length] : null;
        if (i2 = await this._connectAttempt(t2, e3), "success" === i2) break;
      }
      if ("success" !== i2) throw new A("Failed to connect with the device");
      this.debug("Connect attempt successful."), this.info("\n\r", false);
    }
    async connect(t2 = "default_reset", e2 = 7, E2 = true) {
      if (await this.openAndSync(t2, e2), E2) {
        this.info("Detecting chip type... ");
        try {
          this.applyDetectedChip(await this.identifyChip());
        } catch (E3) {
          if (E3 instanceof i || E3 instanceof s) throw E3;
          if (!(E3 instanceof A)) throw E3;
          this.info(" Autodetection failed, trying again..."), await this.transport.disconnect(), await this.openAndSync(t2, e2), this.info("Detecting chip type... "), this.applyDetectedChip(await this.identifyChipByMagic());
        }
      }
    }
    async identifyChip() {
      try {
        const A2 = await this.getChipId(), t2 = this.romFromChipId(A2);
        if (null === t2) throw new i(A2);
        return await this.readSecureDownloadMode(), t2;
      } catch (A2) {
        if (A2 instanceof i) throw A2;
        if (!(A2 instanceof e || A2 instanceof E)) throw A2;
        this.debug("GET_SECURITY_INFO not supported, falling back to magic value");
      }
      return this.identifyChipByMagic();
    }
    romFromChipId(A2) {
      for (const t2 of fi) if (!t2.USES_MAGIC_VALUE && A2 === t2.IMAGE_CHIP_ID) return t2;
      return null;
    }
    async readSecureDownloadMode() {
      const A2 = await this.getSecurityInfo();
      return this.secureDownloadMode = A2.parsedFlags.SECURE_DOWNLOAD_ENABLE, this.secureDownloadMode;
    }
    async identifyChipByMagic() {
      try {
        return await this.chipFromMagicValue();
      } catch (A2) {
        if (A2 instanceof e) return await this.readSecureDownloadMode(), Oi.esp32s2;
        throw A2;
      }
    }
    applyDetectedChip(A2) {
      this.chip = A2, void 0 !== A2.SPI_ADDR_REG_MSB && (this.SPI_ADDR_REG_MSB = A2.SPI_ADDR_REG_MSB);
    }
    async chipFromMagicValue() {
      const A2 = await this.readReg(this.CHIP_DETECT_MAGIC_REG_ADDR) >>> 0;
      this.debug("Chip Magic " + A2.toString(16));
      const t2 = await async function(A3) {
        switch (A3) {
          case 15736195: {
            const { ESP32ROM: A4 } = await Promise.resolve().then(function() {
              return ri;
            });
            return new A4();
          }
          case 203546735:
          case 1867591791:
          case 2084675695: {
            const { ESP32C2ROM: A4 } = await Promise.resolve().then(function() {
              return wi;
            });
            return new A4();
          }
          case 1763790959:
          case 456216687:
          case 1216438383:
          case 1130455151: {
            const { ESP32C3ROM: A4 } = await Promise.resolve().then(function() {
              return Ci;
            });
            return new A4();
          }
          case 752910447: {
            const { ESP32C6ROM: A4 } = await Promise.resolve().then(function() {
              return Ii;
            });
            return new A4();
          }
          case 606167151:
          case 871374959:
          case 1333878895: {
            const { ESP32C61ROM: A4 } = await Promise.resolve().then(function() {
              return Ri;
            });
            return new A4();
          }
          case 285294703:
          case 1675706479:
          case 1607549039:
          case 820080751: {
            const { ESP32C5ROM: A4 } = await Promise.resolve().then(function() {
              return Fi;
            });
            return new A4();
          }
          case 3619110528:
          case 2548236392: {
            const { ESP32H2ROM: A4 } = await Promise.resolve().then(function() {
              return Di;
            });
            return new A4();
          }
          case 9: {
            const { ESP32S3ROM: A4 } = await Promise.resolve().then(function() {
              return Pi;
            });
            return new A4();
          }
          case 1990: {
            const { ESP32S2ROM: A4 } = await Promise.resolve().then(function() {
              return di;
            });
            return new A4();
          }
          case 4293968129: {
            const { ESP8266ROM: A4 } = await Promise.resolve().then(function() {
              return Je;
            });
            return new A4();
          }
          case 0:
          case 182303440:
          case 117676761: {
            const { ESP32P4ROM: A4 } = await Promise.resolve().then(function() {
              return Qi;
            });
            return new A4();
          }
          default:
            return null;
        }
      }(A2);
      if (null === t2) throw new s(A2);
      return t2;
    }
    async getSecurityInfo(A2 = true) {
      if (A2 && null !== this.securityInfoCache) return this.securityInfoCache;
      let t2, i2 = false;
      try {
        t2 = await this.checkCommand("get security info", this.ESP_GET_SECURITY_INFO, new Uint8Array(0), 0, 20);
      } catch (A3) {
        if (A3 instanceof e) throw A3;
        t2 = await this.checkCommand("get security info", this.ESP_GET_SECURITY_INFO, new Uint8Array(0), 0, 12), i2 = true;
      }
      const s2 = this._byteArrayToInt(t2[0], t2[1], t2[2], t2[3]) >>> 0, E2 = { flags: s2, flashCryptCnt: t2[4], keyPurposes: Array.from(t2.slice(5, 12)), chipId: i2 ? null : this._byteArrayToInt(t2[12], t2[13], t2[14], t2[15]) >>> 0, apiVersion: i2 ? null : this._byteArrayToInt(t2[16], t2[17], t2[18], t2[19]) >>> 0, parsedFlags: Gi(s2) };
      return this.securityInfoCache = E2, E2;
    }
    async getChipId() {
      const A2 = (await this.getSecurityInfo()).chipId;
      if (null === A2) throw new E();
      return this.debug("get_chip_id " + A2.toString(16)), A2;
    }
    async detectChip(A2 = "default_reset", t2 = 7) {
      await this.connect(A2, t2, true), null != this.chip ? this.info(this.chip.CHIP_NAME) : this.info("unknown chip! detectchip has failed.");
    }
    async checkCommand(t2 = "", e2 = null, i2 = new Uint8Array(0), s2 = 0, E2 = 0, a2 = this.DEFAULT_TIMEOUT) {
      this.debug("check_command " + t2);
      const h2 = await this.command(e2, i2, s2, void 0, a2);
      if (h2 && h2[1] && h2[1].length < E2 + 2) {
        const e3 = h2[1].slice(0, 2);
        throw 0 !== e3[0] ? new A(`Failed to ${t2} failed with status ${e3}`) : new A(`Failed to ${t2}.
 Only got ${h2[1].length} bytes of data.`);
      }
      const g2 = h2[1].slice(E2, E2 + 2);
      if (0 !== g2[0]) throw new A(`Failed to ${t2} failed with status ${g2}`);
      return E2 > 0 ? h2[1].slice(0, E2) : h2[0];
    }
    async memBegin(t2, e2, i2, s2) {
      if (this.IS_STUB) {
        const e3 = s2, i3 = s2 + t2, E3 = this.chip.getChipRevision ? await this.chip.getChipRevision(this) : void 0, a2 = await ye(this.chip.CHIP_NAME, E3);
        if (a2) {
          const t3 = [[a2.bss_start || a2.data_start, a2.data_start + a2.decodedData.length], [a2.text_start, a2.text_start + a2.decodedText.length]];
          for (const [s3, E4] of t3) if (e3 < E4 && i3 > s3) throw new A(`Software loader is resident at 0x${s3.toString(16).padStart(8, "0")}-0x${E4.toString(16).padStart(8, "0")}.
            Can't load binary at overlapping address range 0x${e3.toString(16).padStart(8, "0")}-0x${i3.toString(16).padStart(8, "0")}.
            Either change binary loading address, or use the no-stub option to disable the software loader.`);
        }
      }
      this.debug("mem_begin " + t2 + " " + e2 + " " + i2 + " " + s2.toString(16));
      let E2 = this._appendArray(this._intToByteArray(t2), this._intToByteArray(e2));
      E2 = this._appendArray(E2, this._intToByteArray(i2)), E2 = this._appendArray(E2, this._intToByteArray(s2)), await this.checkCommand("enter RAM download mode", this.ESP_MEM_BEGIN, E2);
    }
    checksum(A2, t2 = this.ESP_CHECKSUM_MAGIC) {
      for (let e2 = 0; e2 < A2.length; e2++) t2 ^= A2[e2];
      return t2;
    }
    async memBlock(A2, t2) {
      let e2 = this._appendArray(this._intToByteArray(A2.length), this._intToByteArray(t2));
      e2 = this._appendArray(e2, this._intToByteArray(0)), e2 = this._appendArray(e2, this._intToByteArray(0)), e2 = this._appendArray(e2, A2);
      const i2 = this.checksum(A2);
      await this.checkCommand("write to target RAM", this.ESP_MEM_DATA, e2, i2);
    }
    async memFinish(A2) {
      const t2 = 0 === A2 ? 1 : 0, e2 = this._appendArray(this._intToByteArray(t2), this._intToByteArray(A2));
      await this.checkCommand("leave RAM download mode", this.ESP_MEM_END, e2, void 0, void 0, 200);
    }
    async flashSpiAttach(A2) {
      const t2 = this._intToByteArray(A2);
      await this.checkCommand("configure SPI flash pins", this.ESP_SPI_ATTACH, t2);
    }
    timeoutPerMb(A2, t2) {
      const e2 = A2 * (t2 / 1e6);
      return e2 < 3e3 ? 3e3 : e2;
    }
    async flashBegin(A2, t2) {
      const e2 = Math.floor((A2 + this.FLASH_WRITE_SIZE - 1) / this.FLASH_WRITE_SIZE), i2 = this.chip.getEraseSize(t2, A2), s2 = /* @__PURE__ */ new Date(), E2 = s2.getTime();
      let a2 = 3e3;
      0 == this.IS_STUB && (a2 = this.timeoutPerMb(this.ERASE_REGION_TIMEOUT_PER_MB, A2)), this.debug("flash begin " + i2 + " " + e2 + " " + this.FLASH_WRITE_SIZE + " " + t2 + " " + A2);
      let h2 = this._appendArray(this._intToByteArray(i2), this._intToByteArray(e2));
      h2 = this._appendArray(h2, this._intToByteArray(this.FLASH_WRITE_SIZE)), h2 = this._appendArray(h2, this._intToByteArray(t2)), 0 == this.IS_STUB && (h2 = this._appendArray(h2, this._intToByteArray(0))), await this.checkCommand("enter Flash download mode", this.ESP_FLASH_BEGIN, h2, void 0, void 0, a2);
      const g2 = s2.getTime();
      return 0 != A2 && 0 == this.IS_STUB && this.info("Took " + (g2 - E2) / 1e3 + "." + (g2 - E2) % 1e3 + "s to erase flash block"), e2;
    }
    async flashDeflBegin(A2, t2, e2) {
      const i2 = Math.floor((t2 + this.FLASH_WRITE_SIZE - 1) / this.FLASH_WRITE_SIZE), s2 = Math.floor((A2 + this.FLASH_WRITE_SIZE - 1) / this.FLASH_WRITE_SIZE), E2 = /* @__PURE__ */ new Date(), a2 = E2.getTime();
      let h2, g2;
      this.IS_STUB ? (h2 = A2, g2 = this.DEFAULT_TIMEOUT) : (h2 = s2 * this.FLASH_WRITE_SIZE, g2 = this.timeoutPerMb(this.ERASE_REGION_TIMEOUT_PER_MB, h2)), this.info("Compressed " + A2 + " bytes to " + t2 + "...");
      let n2 = this._appendArray(this._intToByteArray(h2), this._intToByteArray(i2));
      n2 = this._appendArray(n2, this._intToByteArray(this.FLASH_WRITE_SIZE)), n2 = this._appendArray(n2, this._intToByteArray(e2)), "ESP32-S2" !== this.chip.CHIP_NAME && "ESP32-S3" !== this.chip.CHIP_NAME && "ESP32-C3" !== this.chip.CHIP_NAME && "ESP32-C2" !== this.chip.CHIP_NAME || false !== this.IS_STUB || (n2 = this._appendArray(n2, this._intToByteArray(0))), await this.checkCommand("enter compressed flash mode", this.ESP_FLASH_DEFL_BEGIN, n2, void 0, void 0, g2);
      const r2 = E2.getTime();
      return 0 != A2 && false === this.IS_STUB && this.info("Took " + (r2 - a2) / 1e3 + "." + (r2 - a2) % 1e3 + "s to erase flash block"), i2;
    }
    async flashBlock(A2, t2, e2) {
      let i2 = this._appendArray(this._intToByteArray(A2.length), this._intToByteArray(t2));
      i2 = this._appendArray(i2, this._intToByteArray(0)), i2 = this._appendArray(i2, this._intToByteArray(0)), i2 = this._appendArray(i2, A2);
      const s2 = this.checksum(A2);
      for (let A3 = this.WRITE_BLOCK_ATTEMPTS - 1; A3 >= 0; A3--) try {
        return void await this.checkCommand("write to target Flash after seq " + t2, this.ESP_FLASH_DATA, i2, s2, void 0, e2);
      } catch (e3) {
        if (0 === A3) throw e3;
        this.debug(`Block ${t2} write failed (${e3}), retrying with ${A3} attempts left...`), await Te(this.WRITE_BLOCK_RETRY_DELAY_MS);
      }
    }
    async flashDeflBlock(A2, t2, e2) {
      let i2 = this._appendArray(this._intToByteArray(A2.length), this._intToByteArray(t2));
      i2 = this._appendArray(i2, this._intToByteArray(0)), i2 = this._appendArray(i2, this._intToByteArray(0)), i2 = this._appendArray(i2, A2);
      const s2 = this.checksum(A2);
      this.debug(`flash_defl_block ${Array.from(A2.slice(0, 2)).map((A3) => A3.toString(16)).join(" ")}`);
      for (let A3 = this.WRITE_BLOCK_ATTEMPTS - 1; A3 >= 0; A3--) try {
        return void await this.checkCommand("write compressed data to flash after seq " + t2, this.ESP_FLASH_DEFL_DATA, i2, s2, void 0, e2);
      } catch (e3) {
        if (0 === A3) throw e3;
        this.debug(`Compressed block ${t2} write failed (${e3}), retrying with ${A3} attempts left...`), await Te(this.WRITE_BLOCK_RETRY_DELAY_MS);
      }
    }
    async flashFinish(A2 = false, t2 = this.DEFAULT_TIMEOUT) {
      const e2 = A2 ? 0 : 1, i2 = this._intToByteArray(e2);
      await this.checkCommand("leave Flash mode", this.ESP_FLASH_END, i2, void 0, void 0, t2);
    }
    async flashDeflFinish(A2 = false, t2 = this.DEFAULT_TIMEOUT) {
      const e2 = A2 ? 0 : 1, i2 = this._intToByteArray(e2);
      await this.checkCommand("leave compressed flash mode", this.ESP_FLASH_DEFL_END, i2, void 0, void 0, t2);
    }
    async runSpiflashCommand(t2, e2, i2, s2 = null, E2 = 0, a2 = 0) {
      const h2 = 1 << 30, g2 = this.chip.SPI_REG_BASE, n2 = g2 + 0, r2 = g2 + 4, o2 = g2 + this.chip.SPI_USR_OFFS, C2 = g2 + this.chip.SPI_USR1_OFFS, B2 = g2 + this.chip.SPI_USR2_OFFS, w2 = g2 + this.chip.SPI_W0_OFFS;
      let c2;
      c2 = null != this.chip.SPI_MOSI_DLEN_OFFS ? async (A2, t3) => {
        const e3 = g2 + this.chip.SPI_MOSI_DLEN_OFFS, i3 = g2 + this.chip.SPI_MISO_DLEN_OFFS;
        A2 > 0 && await this.writeReg(e3, A2 - 1), t3 > 0 && await this.writeReg(i3, t3 - 1);
        let s3 = 0;
        a2 > 0 && (s3 |= a2 - 1), E2 > 0 && (s3 |= E2 - 1 << _2), s3 && await this.writeReg(C2, s3);
      } : async (A2, t3) => {
        const e3 = C2;
        let i3 = (0 === t3 ? 0 : t3 - 1) << 8 | (0 === A2 ? 0 : A2 - 1) << 17;
        a2 > 0 && (i3 |= a2 - 1), E2 > 0 && (i3 |= E2 - 1 << _2), await this.writeReg(e3, i3);
      };
      const I2 = 1 << 18, _2 = 26;
      if (i2 > 32) throw new A("Reading more than 32 bits back from a SPI flash operation is unsupported");
      if (e2.length > 64) throw new A("Writing more than 64 bytes of data with one SPI command is unsupported");
      const F2 = 8 * e2.length, M2 = await this.readReg(o2), R2 = await this.readReg(B2);
      let l2 = 1 << 31;
      i2 > 0 && (l2 |= 268435456), F2 > 0 && (l2 |= 134217728), E2 > 0 && (l2 |= h2), a2 > 0 && (l2 |= 536870912), await c2(F2, i2), await this.writeReg(o2, l2);
      let D2, S2 = 7 << 28 | t2;
      if (await this.writeReg(B2, S2), s2 && E2 > 0 && (this.SPI_ADDR_REG_MSB && (s2 <<= 32 - E2), await this.writeReg(r2, s2)), 0 == F2) await this.writeReg(w2, 0);
      else {
        e2 = Qe(e2, 4, 0);
        const A2 = [];
        for (let t4 = 0; t4 < e2.length; t4 += 4) A2.push((e2[t4] | e2[t4 + 1] << 8 | e2[t4 + 2] << 16 | e2[t4 + 3] << 24) >>> 0);
        let t3 = w2;
        for (const e3 of A2) await this.writeReg(t3, e3), t3 += 4;
      }
      for (await this.writeReg(n2, I2), D2 = 0; D2 < 10 && (S2 = await this.readReg(n2) & I2, 0 != S2); D2++) ;
      if (10 === D2) throw new A("SPI command did not complete in time");
      const Q2 = await this.readReg(w2);
      return await this.writeReg(o2, M2), await this.writeReg(B2, R2), Q2;
    }
    async readFlashId() {
      const A2 = new Uint8Array(0);
      return await this.runSpiflashCommand(159, A2, 24);
    }
    async eraseFlash() {
      this.info("Erasing flash (this may take a while)...");
      let A2 = /* @__PURE__ */ new Date();
      const t2 = A2.getTime(), e2 = await this.checkCommand("erase flash", this.ESP_ERASE_FLASH, void 0, void 0, void 0, this.CHIP_ERASE_TIMEOUT);
      A2 = /* @__PURE__ */ new Date();
      const i2 = A2.getTime();
      return this.info("Chip erase completed successfully in " + (i2 - t2) / 1e3 + "s"), e2;
    }
    toHex(A2) {
      return Array.prototype.map.call(A2, (A3) => ("00" + A3.toString(16)).slice(-2)).join("");
    }
    async flashMd5sum(A2, t2) {
      const e2 = this.timeoutPerMb(this.MD5_TIMEOUT_PER_MB, t2);
      let i2 = this._appendArray(this._intToByteArray(A2), this._intToByteArray(t2));
      i2 = this._appendArray(i2, this._intToByteArray(0)), i2 = this._appendArray(i2, this._intToByteArray(0));
      const s2 = this.IS_STUB ? 16 : 32, E2 = await this.checkCommand("calculate md5sum", this.ESP_SPI_FLASH_MD5, i2, void 0, s2, e2);
      return this.toHex(E2);
    }
    async readFlash(t2, e2, i2 = null) {
      let s2 = this._appendArray(this._intToByteArray(t2), this._intToByteArray(e2));
      s2 = this._appendArray(s2, this._intToByteArray(4096)), s2 = this._appendArray(s2, this._intToByteArray(1024));
      const E2 = await this.checkCommand("read flash", this.ESP_READ_FLASH, s2);
      if (0 != E2) throw new A("Failed to read memory: " + E2);
      let a2 = new Uint8Array(0);
      for (; a2.length < e2; ) {
        const t3 = await this.transport.read(this.FLASH_READ_TIMEOUT);
        if (!(t3 instanceof Uint8Array)) throw new A("Failed to read memory: " + t3);
        t3.length > 0 && (a2 = this._appendArray(a2, t3), await this.transport.write(this._intToByteArray(a2.length)), i2 && i2(t3, a2.length, e2));
      }
      return a2;
    }
    async runStub() {
      if (this.syncStubDetected) return this.info("Stub is already running. No upload is necessary."), this.IS_STUB = true, await this.applyUsbFlashWriteSize(), this.chip;
      if (this.secureDownloadMode) return this.info("Stub flasher is not supported in Secure Download Mode, it has been disabled."), this.chip;
      const t2 = this.chip.getChipRevision ? await this.chip.getChipRevision(this) : void 0, e2 = await ye(this.chip.CHIP_NAME, t2);
      if (void 0 === e2) return this.info(`Stub flasher is not yet supported on ${this.chip.CHIP_NAME}, it has been disabled.`), this.chip;
      this.info("Uploading stub...");
      const i2 = [e2.decodedText, e2.decodedData];
      for (let A2 = 0; A2 < i2.length; A2++) if (i2[A2]) {
        const t3 = 0 === A2 ? e2.text_start : e2.data_start, s3 = i2[A2].length, E3 = Math.floor((s3 + this.ESP_RAM_BLOCK - 1) / this.ESP_RAM_BLOCK);
        await this.memBegin(s3, E3, this.ESP_RAM_BLOCK, t3);
        for (let t4 = 0; t4 < E3; t4++) {
          const e3 = t4 * this.ESP_RAM_BLOCK, s4 = e3 + this.ESP_RAM_BLOCK;
          await this.memBlock(i2[A2].slice(e3, s4), t4);
        }
      }
      this.info("Running stub..."), await this.memFinish(e2.entry);
      const s2 = await this.transport.read(this.DEFAULT_TIMEOUT), E2 = String.fromCharCode(...s2);
      if ("OHAI" !== E2) throw new A(`Failed to start stub. Unexpected response ${E2}`);
      return this.info("Stub running..."), this.IS_STUB = true, await this.applyUsbFlashWriteSize(), this.chip;
    }
    async isResponsive(A2 = 2) {
      for (let t2 = 0; t2 < A2; t2++) try {
        return await this.readReg(this.CHIP_DETECT_MAGIC_REG_ADDR, 500), true;
      } catch (A3) {
        this.debug(`Responsiveness probe failed: ${A3}`), this.transport.flushInput();
      }
      return false;
    }
    async changeBaud() {
      if (this.secureDownloadMode) return void this.info("Baud rate change is not supported in secure download mode. Keeping 115200 baud.");
      this.info("Changing baudrate to " + this.baudrate);
      const A2 = this.IS_STUB ? this.romBaudrate : 0, t2 = this._appendArray(this._intToByteArray(this.baudrate), this._intToByteArray(A2));
      await this.command(this.ESP_CHANGE_BAUDRATE, t2), this.info("Changed"), this.info("If the chip does not respond to any further commands, consider using a lower baud rate."), await Te(50), this.securityInfoCache = null;
      let e2, i2 = false;
      try {
        i2 = await this.transport.changeBaudrate(this.baudrate, this.serialOptions);
      } catch (A3) {
        e2 = A3, this.debug(`Host baud-rate change failed: ${A3}`);
      }
      await this.transport.drainInput(), !e2 && await this.isResponsive() || (e2 ? this.info(`Unable to use ${this.baudrate} baud. Continuing at ${this.romBaudrate} baud.`) : i2 ? this.info(`The board reset while the serial port was reopened. Continuing at ${this.romBaudrate} baud.`) : this.info(`The board stopped responding after changing baud rate. Continuing at ${this.romBaudrate} baud.`), await this.transport.disconnect(), await Te(50), this.baudrate = this.romBaudrate, this.IS_STUB = false, await this.connect("default_reset", 7, false), await this.runStub());
    }
    async main(t2 = "default_reset") {
      let e2;
      if (await this.detectChip(t2), this.secureDownloadMode) this.info("WARNING: Connected chip is in Secure Download Mode. Register reads (chip description, features, MAC) are not supported."), e2 = this.chip.CHIP_NAME, this.info("Chip is " + e2);
      else {
        if (e2 = await this.chip.getChipDescription(this), this.chip.getChipRevision) {
          const A2 = await this.chip.getChipRevision(this);
          this.info("Chip Revision: " + A2);
        }
        this.info("Chip is " + e2), this.info("Features: " + await this.chip.getChipFeatures(this)), this.info("Crystal is " + await this.chip.getCrystalFreq(this) + "MHz"), this.info("MAC: " + await this.chip.readMac(this)), await this.chip.readMac(this), void 0 !== this.chip.postConnect && await this.chip.postConnect(this);
      }
      if (await this.runStub(), this.romBaudrate !== this.baudrate && await this.changeBaud(), !this.secureDownloadMode) try {
        const A2 = await this.readFlashId();
        this.info("Flash ID: " + A2.toString(16)), 16777215 !== A2 && 0 !== A2 || this.info("WARNING: Failed to communicate with the flash chip,\nread/write operations will fail.\nTry checking the chip connections or removing\nany other hardware connected to IOs.");
      } catch (t3) {
        throw new A("Unable to verify flash chip connection " + t3);
      }
      return e2;
    }
    flashSizeBytes(A2) {
      let t2 = -1;
      return this.transport.trace(`Flash size string ${A2}`), -1 !== A2.toString().indexOf("KB") ? t2 = 1024 * parseInt(A2.toString().slice(0, A2.toString().indexOf("KB"))) : -1 !== A2.toString().indexOf("MB") && (t2 = 1024 * parseInt(A2.toString().slice(0, A2.toString().indexOf("MB"))) * 1024), this.transport.trace(`Flash size in bytes ${t2}`), t2;
    }
    parseFlashSizeArg(t2) {
      if (void 0 === this.chip.FLASH_SIZES[t2]) throw new A("Flash size " + t2 + " is not supported by this chip type. Supported sizes: " + this.chip.FLASH_SIZES);
      return this.chip.FLASH_SIZES[t2];
    }
    async _updateImageFlashParams(A2, t2, e2 = "keep", i2 = "keep", s2 = "keep") {
      if (this.debug(`_update_image_flash_params ${s2} ${e2} ${i2}`), A2.length < 8) return A2;
      if (t2 != this.chip.BOOTLOADER_FLASH_OFFSET) return A2;
      if ("keep" === s2 && "keep" === e2 && "keep" === i2) return this.info("Not changing the image"), A2;
      const E2 = A2[0];
      let a2 = A2[2];
      const h2 = A2[3];
      if (E2 !== this.ESP_IMAGE_MAGIC) return this.info("Warning: Image file at 0x" + t2.toString(16) + " doesn't look like an image file, so not changing any flash settings."), A2;
      try {
        (await gi(this.chip, A2)).verify();
      } catch (e3) {
        return this.debug(`Warning: Image file at 0x${t2.toString(16)} is not a valid ${this.chip.CHIP_NAME} image, so not changing any flash settings.`), A2;
      }
      const g2 = "ESP8266" !== this.chip.CHIP_NAME && 49 === A2[23];
      if ("keep" !== e2) {
        a2 = { qio: 0, qout: 1, dio: 2, dout: 3 }[e2];
      }
      let n2 = 15 & h2;
      if ("keep" !== i2) {
        n2 = { "40m": 0, "26m": 1, "20m": 2, "80m": 15 }[i2];
      }
      let r2 = 240 & h2;
      "keep" !== s2 && (r2 = this.parseFlashSizeArg(s2));
      const o2 = a2 << 8 | n2 + r2;
      this.info("Flash params set to " + o2.toString(16));
      const C2 = new Uint8Array(A2);
      if (A2[2] !== a2 && (C2[2] = a2), A2[3] !== n2 + r2 && (C2[3] = n2 + r2), g2) {
        const A3 = await gi(this.chip, C2), t3 = C2.slice(0, A3.datalength), e3 = C2.slice(A3.datalength + A3.SHA256_DIGEST_LEN), i3 = await crypto.subtle.digest("SHA-256", e3), s3 = new Uint8Array(i3), E3 = new Uint8Array(t3.length + s3.length + e3.length);
        E3.set(t3, 0), E3.set(s3, t3.length), E3.set(e3, t3.length + s3.length);
        const a3 = E3.slice(A3.datalength, A3.datalength + A3.SHA256_DIGEST_LEN);
        return this.transport.hexify(s3) === this.transport.hexify(a3) ? this.info("SHA digest in image updated") : this.info(`WARNING: SHA recalculation for binary failed!
	Expected calculated SHA: ${this.transport.hexify(s3)}
	SHA stored in binary:    ${this.transport.hexify(a3)}`), E3;
      }
      return C2;
    }
    async writeFlash(t2) {
      this.debug("EspLoader program");
      for (let e3 = 0; e3 < t2.fileArray.length; e3++) if (!(t2.fileArray[e3].data instanceof Uint8Array)) throw new A(`File ${e3 + 1} data must be a Uint8Array`);
      let e2, i2, s2 = t2.flashSize;
      if ("detect" === t2.flashSize) {
        this.info("Configuring flash size...");
        const t3 = await this.detectFlashSize();
        if (!t3) throw new A("Could not auto-detect Flash size. Set flash size explicitly or check the flash connection.");
        this.info("Detected flash size set to " + t3), s2 = t3;
      }
      if ("keep" !== s2) {
        const e3 = this.flashSizeBytes(s2);
        if (e3 < 0) throw new A(`Invalid flash size: ${s2}`);
        for (let i3 = 0; i3 < t2.fileArray.length; i3++) if (t2.fileArray[i3].data.length + t2.fileArray[i3].address > e3) throw new A(`File ${i3 + 1} doesn't fit in the available flash`);
      }
      true === this.IS_STUB && true === t2.eraseAll && await this.eraseFlash();
      for (let E2 = 0; E2 < t2.fileArray.length; E2++) {
        if (this.debug("Data Length " + t2.fileArray[E2].data.length), e2 = t2.fileArray[E2].data, this.debug("Image Length " + e2.length), 0 === e2.length) {
          this.debug("Warning: File is empty");
          continue;
        }
        e2 = Qe(e2, 4), i2 = t2.fileArray[E2].address, e2 = await this._updateImageFlashParams(e2, i2, t2.flashMode, t2.flashFreq, s2);
        let a2 = null;
        t2.calculateMD5Hash && (a2 = t2.calculateMD5Hash(e2), this.debug("Image MD5 " + a2));
        const h2 = e2.length;
        let g2;
        if (t2.compress) {
          e2 = De(e2, { level: 9 }), g2 = await this.flashDeflBegin(h2, e2.length, i2);
        } else g2 = await this.flashBegin(h2, i2);
        let n2 = 0, r2 = 0;
        const o2 = e2.length;
        t2.reportProgress && t2.reportProgress(E2, 0, o2);
        let C2 = /* @__PURE__ */ new Date();
        const B2 = C2.getTime();
        let w2 = 5e3;
        const c2 = new Se({ chunkSize: 1 });
        let I2 = 0;
        c2.onData = function(A2) {
          I2 += A2.byteLength;
        };
        let _2 = 0;
        for (; _2 < e2.length; ) {
          this.debug("Write loop " + i2 + " " + n2 + " " + g2), this.info("Writing at 0x" + (i2 + (t2.compress ? I2 : r2)).toString(16) + "... (" + Math.floor(100 * (n2 + 1) / g2) + "%)");
          const A2 = Math.min(this.FLASH_WRITE_SIZE, e2.length - _2), s3 = e2.slice(_2, _2 + A2), a3 = _2 + A2 >= e2.length;
          if (t2.compress) {
            const A3 = I2;
            c2.push(s3, a3);
            const t3 = I2 - A3;
            let e3 = 3e3;
            this.timeoutPerMb(this.ERASE_WRITE_TIMEOUT_PER_MB, t3) > 3e3 && (e3 = this.timeoutPerMb(this.ERASE_WRITE_TIMEOUT_PER_MB, t3)), false === this.IS_STUB && (w2 = e3), await this.flashDeflBlock(s3, n2, w2), this.IS_STUB && (w2 = e3);
          } else {
            let A3 = s3;
            s3.length < this.FLASH_WRITE_SIZE && (A3 = new Uint8Array(this.FLASH_WRITE_SIZE).fill(255), A3.set(s3));
            let t3 = 3e3;
            this.timeoutPerMb(this.ERASE_WRITE_TIMEOUT_PER_MB, A3.length) > 3e3 && (t3 = this.timeoutPerMb(this.ERASE_WRITE_TIMEOUT_PER_MB, A3.length)), false === this.IS_STUB && (w2 = t3), await this.flashBlock(A3, n2, w2), this.IS_STUB && (w2 = t3);
          }
          r2 += s3.length, _2 += A2, n2++, t2.reportProgress && t2.reportProgress(E2, r2, o2);
        }
        this.IS_STUB && (t2.compress ? await this.flashDeflFinish(false, w2) : await this.flashFinish(false, w2)), C2 = /* @__PURE__ */ new Date();
        const F2 = C2.getTime() - B2;
        if (t2.compress ? this.info("Wrote " + h2 + " bytes (" + r2 + " compressed) at 0x" + i2.toString(16) + " in " + F2 / 1e3 + " seconds.") : this.info("Wrote " + r2 + " bytes at 0x" + i2.toString(16) + " in " + F2 / 1e3 + " seconds."), a2) {
          this.info("File  md5: " + a2);
          const t3 = await this.flashMd5sum(i2, h2);
          if (this.info("Flash md5: " + t3), new String(t3).valueOf() != new String(a2).valueOf()) throw new A("MD5 of file does not match data in flash!");
          this.info("Hash of data verified.");
        }
      }
      this.info("Leaving...");
    }
    async flashId() {
      this.debug("flash_id");
      const A2 = await this.readFlashId();
      this.info("Manufacturer: " + (255 & A2).toString(16));
      const t2 = A2 >> 16 & 255;
      this.info("Device: " + (A2 >> 8 & 255).toString(16) + t2.toString(16)), this.info("Detected flash size: " + this.DETECTED_FLASH_SIZES[t2]);
    }
    async detectFlashSize() {
      this.debug("detectFlashSize");
      const A2 = await this.readFlashId() >> 16 & 255, t2 = this.DETECTED_FLASH_SIZES[A2];
      if (t2) return this.info("Auto-detected Flash size: " + t2), t2;
      this.info("Could not auto-detect Flash size");
    }
    async softReset(t2) {
      if (this.IS_STUB) {
        if ("ESP8266" != this.chip.CHIP_NAME) throw new A("Soft resetting is currently only supported on ESP8266");
        t2 ? (await this.flashBegin(0, 0), await this.flashFinish(true)) : await this.command(this.ESP_RUN_USER_CODE, void 0, void 0, false);
      } else {
        if (t2) return;
        await this.flashBegin(0, 0), await this.flashFinish(false);
      }
    }
    async after(A2 = "hard_reset", t2, e2) {
      switch (A2) {
        case "hard_reset":
          if (this.resetConstructors.hardReset) {
            this.info("Hard resetting via RTS pin...");
            const A3 = null != t2 ? t2 : await this.usesUsbOtg(), e3 = this.resetConstructors.hardReset(this.transport, A3);
            await e3.reset();
          }
          break;
        case "soft_reset":
          this.info("Soft resetting..."), await this.softReset(false);
          break;
        case "no_reset_stub":
          this.info("Staying in flasher stub.");
          break;
        case "custom_reset":
          if (e2 || this.info("Custom reset sequence not provided, doing nothing."), this.resetConstructors.customReset || this.info("Custom reset constructor not available, doing nothing."), this.resetConstructors.customReset && e2) {
            this.info("Custom resetting using sequence " + e2);
            const A3 = this.resetConstructors.customReset(this.transport, e2);
            await A3.reset();
          }
          break;
        default:
          this.info("Staying in bootloader."), this.IS_STUB && this.softReset(true);
      }
    }
  }
  const Ki = 4096;
  function ui(t2, e2) {
    if (!t2.startsWith(":")) throw new A(`Intel HEX line ${e2} does not start with ':'`);
    const i2 = t2.slice(1);
    if (i2.length < 10 || i2.length % 2 != 0 || !/^[0-9A-Fa-f]+$/.test(i2)) throw new A(`Intel HEX line ${e2} is not a valid record`);
    const s2 = new Uint8Array(i2.length / 2);
    for (let A2 = 0; A2 < s2.length; A2++) s2[A2] = parseInt(i2.slice(2 * A2, 2 * A2 + 2), 16);
    const E2 = s2[0];
    if (s2.length !== E2 + 5) throw new A(`Intel HEX line ${e2} length does not match the record`);
    let a2 = 0;
    for (let A2 = 0; A2 < s2.length; A2++) a2 = a2 + s2[A2] & 255;
    if (0 !== a2) throw new A(`Intel HEX checksum mismatch at line ${e2}`);
    return { type: s2[3], offset: s2[1] << 8 | s2[2], data: s2.slice(4, 4 + E2) };
  }
  function pi(t2) {
    const e2 = ("string" == typeof t2 ? t2 : new TextDecoder().decode(t2)).split(/\r\n|\n|\r/), i2 = [];
    let s2 = null, E2 = 0, a2 = false;
    const h2 = (A2, t3) => {
      if (0 === t3.length) return;
      if (s2) {
        for (let e4 = 0; e4 < t3.length; e4++) s2.set(A2 + e4, t3[e4]);
        return;
      }
      const e3 = i2[i2.length - 1];
      if (!e3) return void i2.push({ address: A2, parts: [t3], length: t3.length });
      const E3 = e3.address + e3.length;
      if (A2 === E3) return e3.parts.push(t3), void (e3.length += t3.length);
      if (A2 > E3) return void i2.push({ address: A2, parts: [t3], length: t3.length });
      const a3 = (() => {
        if (s2) return s2;
        const A3 = /* @__PURE__ */ new Map();
        for (const t4 of i2) {
          let e4 = t4.address;
          for (const i3 of t4.parts) {
            for (let t5 = 0; t5 < i3.length; t5++) A3.set(e4 + t5, i3[t5]);
            e4 += i3.length;
          }
        }
        return i2.length = 0, s2 = A3, A3;
      })();
      for (let e4 = 0; e4 < t3.length; e4++) a3.set(A2 + e4, t3[e4]);
    };
    for (let t3 = 0; t3 < e2.length; t3++) {
      const i3 = e2[t3].trim();
      if (0 === i3.length) continue;
      if (a2) throw new A(`Intel HEX data after end-of-file record at line ${t3 + 1}`);
      const s3 = ui(i3, t3 + 1);
      switch (s3.type) {
        case 0:
          h2(E2 + s3.offset, s3.data);
          break;
        case 1:
          a2 = true;
          break;
        case 2:
          if (2 !== s3.data.length) throw new A(`Intel HEX extended segment address at line ${t3 + 1} must be 2 bytes`);
          E2 = (s3.data[0] << 8 | s3.data[1]) << 4;
          break;
        case 3:
        case 5:
          break;
        case 4:
          if (2 !== s3.data.length) throw new A(`Intel HEX extended linear address at line ${t3 + 1} must be 2 bytes`);
          E2 = (s3.data[0] << 8 | s3.data[1]) << 16;
          break;
        default:
          throw new A(`Intel HEX unsupported record type 0x${s3.type.toString(16)} at line ${t3 + 1}`);
      }
    }
    const g2 = s2 ? function(t3) {
      if (0 === t3.size) return [];
      const e3 = Array.from(t3.keys()).sort((A2, t4) => A2 - t4), i3 = [];
      let s3 = e3[0], E3 = e3[0];
      const a3 = (e4, s4) => {
        const E4 = new Uint8Array(s4 - e4 + 1);
        for (let i4 = 0; i4 < E4.length; i4++) {
          const s5 = t3.get(e4 + i4);
          if (void 0 === s5) throw new A(`Intel HEX internal error: missing byte at 0x${(e4 + i4).toString(16)}`);
          E4[i4] = s5;
        }
        i3.push({ address: e4, data: E4 });
      };
      for (let A2 = 1; A2 < e3.length; A2++) {
        const t4 = e3[A2];
        t4 !== E3 + 1 && (a3(s3, E3), s3 = t4), E3 = t4;
      }
      return a3(s3, E3), i3;
    }(s2) : function(A2) {
      return A2.map((A3) => {
        const t3 = new Uint8Array(A3.length);
        let e3 = 0;
        for (const i3 of A3.parts) t3.set(i3, e3), e3 += i3.length;
        return { address: A3.address, data: t3 };
      });
    }(i2);
    return function(t3) {
      let e3 = 0;
      for (const i3 of t3) {
        const t4 = -4096 & i3.address, s3 = (i3.address + i3.data.length + Ki - 1 & -4096) - 1;
        if (t4 < e3) throw new A(`Detected overlap at address: 0x${i3.address.toString(16)} (regions share a 4096 byte flash sector)`);
        e3 = s3;
      }
    }(g2), g2;
  }
  function Ji(A2, t2) {
    if ("ok" !== A2.status) throw new Error(`CH340 ${t2} failed: ${A2.status}`);
  }
  class xi {
    constructor(A2) {
      this.usbDevice = A2, this.readable = null, this.writable = null, this.interfaceNumber = null, this.endpointIn = null, this.endpointOut = null, this.currentDtr = false, this.currentRts = false, this.controlQueue = Promise.resolve(), this.readLoopRunning = false;
    }
    static async requestPort() {
      if (!navigator.usb) throw new Error("WebUSB is not available in this browser");
      const A2 = await navigator.usb.requestDevice({ filters: [{ vendorId: 6790 }] });
      if (21971 === A2.productId) throw new Error("CH343 is a CDC device; use the Web Serial API instead of WebUSBSerialPort");
      return new xi(A2);
    }
    getInfo() {
      return { usbVendorId: this.usbDevice.vendorId, usbProductId: this.usbDevice.productId };
    }
    async open(A2 = {}) {
      var t2;
      const e2 = null !== (t2 = A2.baudRate) && void 0 !== t2 ? t2 : 115200;
      if (this.usbDevice.opened && await this.close(), await this.usbDevice.open(), this.usbDevice.configuration && 1 === this.usbDevice.configuration.configurationValue || await this.usbDevice.selectConfiguration(1), this.claimBulkInterface(), null === this.interfaceNumber || null === this.endpointIn || null === this.endpointOut) throw new Error("No CH340 vendor bulk IN/OUT interface found");
      try {
        await this.usbDevice.claimInterface(this.interfaceNumber);
      } catch (A3) {
        throw new Error(`Unable to claim the CH340 USB interface. On desktop OS the kernel driver often owns the device. ${A3}`);
      }
      await this.vendorOut(161, 0, 0), await this.setBaudRate(e2), await this.setSignals({ dataTerminalReady: false, requestToSend: false }), this.createStreams();
    }
    async setBaudRate(A2) {
      let t2 = Math.floor(1532620800 / A2), e2 = 3;
      for (; t2 > 65520 && e2 > 0; ) t2 >>= 3, e2--;
      if (t2 > 65520) throw new Error(`Baudrate ${A2} is not supported by CH340`);
      t2 = 65536 - t2;
      const i2 = 65280 & t2 | e2, s2 = 255 & t2;
      await this.vendorOut(154, 4882, i2), await this.vendorOut(154, 3884, s2), await Te(50);
    }
    async setSignals(A2) {
      void 0 !== A2.dataTerminalReady && (this.currentDtr = A2.dataTerminalReady), void 0 !== A2.requestToSend && (this.currentRts = A2.requestToSend);
      const t2 = 65535 & ~((this.currentDtr ? 32 : 0) | (this.currentRts ? 64 : 0));
      await this.vendorOut(164, t2, 0);
    }
    async close() {
      if (this.readLoopRunning = false, this.readable = null, this.writable = null, this.usbDevice.opened) {
        if (null !== this.interfaceNumber) try {
          await this.usbDevice.releaseInterface(this.interfaceNumber);
        } catch {
        }
        await this.usbDevice.close();
      }
      this.interfaceNumber = null, this.endpointIn = null, this.endpointOut = null;
    }
    asSerialPort() {
      return this;
    }
    claimBulkInterface() {
      const A2 = this.usbDevice.configuration;
      if (!A2) throw new Error("USB device has no configuration");
      for (const t2 of A2.interfaces) for (const A3 of t2.alternates) {
        if (255 !== A3.interfaceClass) continue;
        let e2 = null, i2 = null;
        for (const t3 of A3.endpoints) "bulk" === t3.type && "in" === t3.direction ? e2 = t3.endpointNumber : "bulk" === t3.type && "out" === t3.direction && (i2 = t3.endpointNumber);
        if (null !== e2 && null !== i2) return this.interfaceNumber = t2.interfaceNumber, this.endpointIn = e2, void (this.endpointOut = i2);
      }
    }
    async vendorOut(A2, t2, e2) {
      const i2 = this.controlQueue.then(async () => {
        if (!this.usbDevice.opened) throw new Error("CH340 device is not open");
        Ji(await this.usbDevice.controlTransferOut({ requestType: "vendor", recipient: "device", request: A2, value: t2, index: e2 }), `control request 0x${A2.toString(16)}`);
      });
      this.controlQueue = i2.then(() => {
      }, () => {
      }), await i2;
    }
    createStreams() {
      const A2 = this.endpointIn, t2 = this.endpointOut;
      if (null === A2 || null === t2) throw new Error("CH340 bulk endpoints are not configured");
      this.readLoopRunning = true, this.readable = new ReadableStream({ pull: async (t3) => {
        for (; this.readLoopRunning && this.usbDevice.opened; ) try {
          const e2 = await this.usbDevice.transferIn(A2, 64);
          if ("stall" === e2.status) {
            await this.usbDevice.clearHalt("in", A2);
            continue;
          }
          if ("ok" === e2.status && e2.data && e2.data.byteLength > 0) return void t3.enqueue(new Uint8Array(e2.data.buffer, e2.data.byteOffset, e2.data.byteLength));
        } catch (A3) {
          if (!this.readLoopRunning || !this.usbDevice.opened) return;
          throw A3;
        }
      }, cancel: () => {
        this.readLoopRunning = false;
      } }), this.writable = new WritableStream({ write: async (A3) => {
        if (!this.usbDevice.opened) throw new Error("CH340 device is not open");
        Ji(await this.usbDevice.transferOut(t2, A3), "bulk OUT");
      } });
    }
  }
  const Li = 1074434092;
  const mi = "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";
  const bi = 1074429952;
  const Wi = "AMD8PzyHCkBPSEFJAAAAAD2UCkBClApArpQKQLiUCkBnlQpA+pQKQAWUCkCllQpAIJYKQJmWCkCdmApASpYKQJ2YCkD+lgpAI5cKQDSXCkCulApAkZcKQKeXCkAUhQpALIIKQLCCCkCQhApAkIQKQJCECkCQhApAkIQKQJCECkCQhApAkIQKQJCECkCQhApAkIQKQJCECkCQhApAkIQKQJCECkCQhApAkIQKQJCECkCQhApAkIQKQJCECkCQhApAkIQKQJCECkCQhApAkIQKQJCECkA=";
  const Ni = 1073605996;
  const zi = 1073528832;
  var ji = { entry: Li, text: mi, text_start: bi, data: Wi, data_start: Ni, bss_start: zi };
  var vi = Object.freeze({ __proto__: null, bss_start: zi, data: Wi, data_start: Ni, default: ji, entry: Li, text: mi, text_start: bi });
  const qi = 1077415824;
  const Xi = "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";
  const Zi = 1077411840;
  const Vi = "+gU4QDxAyj9eEjhAahI4QLoSOEDMEjhAxhM4QEQTOEA2EjhACBQ4QI4UOEDmFDhA7BE4QKIUOEDsEThAYBU4QHAVOEB0FThAuhI4QMIVOEDcFThArAM4QFQBOECcAThAPgM4QD4DOEA+AzhAPgM4QD4DOEA+AzhAPgM4QD4DOEA+AzhAPgM4QD4DOEA+AzhAPgM4QD4DOEA+AzhAPgM4QD4DOEA+AzhAPgM4QD4DOEA+AzhAPgM4QD4DOEA+AzhAPgM4QD4DOEA+AzhA";
  const $i = 1070296428;
  const As = 1070219264;
  var ts = { entry: qi, text: Xi, text_start: Zi, data: Vi, data_start: $i, bss_start: As };
  var es = Object.freeze({ __proto__: null, bss_start: As, data: Vi, data_start: $i, default: ts, entry: qi, text: Xi, text_start: Zi });
  const is = 1077415578;
  const ss = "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";
  const Es = 1077411840;
  const as = "wgY4QDhAyD+GEjhAkBI4QOASOEDyEjhA7BM4QGoTOEBeEjhALhQ4QLQUOEAMFThAFBI4QMgUOEAUEjhAhhU4QJYVOECaFThA4BI4QOgVOEACFjhA1gM4QFABOECYAThAOgM4QDoDOEA6AzhAOgM4QDoDOEA6AzhAOgM4QDoDOEA6AzhAOgM4QDoDOEA6AzhAOgM4QDoDOEA6AzhAOgM4QDoDOEA6AzhAOgM4QDoDOEA6AzhAOgM4QDoDOEA6AzhAOgM4QDoDOEA6AzhA";
  const hs = 1070165352;
  const gs = 1070088192;
  var ns = { entry: is, text: ss, text_start: Es, data: as, data_start: hs, bss_start: gs };
  var rs = Object.freeze({ __proto__: null, bss_start: gs, data: as, data_start: hs, default: ns, entry: is, text: ss, text_start: Es });
  const os = 1082136018;
  const Cs = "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";
  const Bs = 1082130432;
  const ws = "2AeAQNwBhEDcGoBA6BqAQDobgEBOG4BAXhyAQNIbgEC0GoBAohyAQCodgECCHYBAXhqAQD4dgEBeGoBA/h2AQA4egEASHoBAOhuAQGIegEB+HoBAFAWAQFABgEAgCYBA1gOAQFABgECYAYBAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BA";
  const cs = 1082470156;
  const Is = 1082392576;
  var _s = { entry: os, text: Cs, text_start: Bs, data: ws, data_start: cs, bss_start: Is };
  var Fs = Object.freeze({ __proto__: null, bss_start: Is, data: ws, data_start: cs, default: _s, entry: os, text: Cs, text_start: Bs });
  const Ms = 1082134972;
  const Rs = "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";
  const ls = 1082130432;
  const Ds = "4AeAQNwBhEB2FoBAghaAQNQWgEDoFoBA+BeAQGwXgEBOFoBAPBiAQMQYgEAcGYBA+BWAQNgYgED4FYBAmBmAQKgZgECsGYBA1BaAQPwZgEAYGoBAFAWAQFABgEAoCYBA1gOAQFABgECYAYBAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BA";
  const Ss = 1082470156;
  const Qs = 1082392576;
  var Us = { entry: Ms, text: Rs, text_start: ls, data: Ds, data_start: Ss, bss_start: Qs };
  var ds = Object.freeze({ __proto__: null, bss_start: Qs, data: Ds, data_start: Ss, default: Us, entry: Ms, text: Rs, text_start: ls });
  const Ts = 1082134832;
  const Ps = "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";
  const Os = 1082130432;
  const fs = "ugaAQDhAgEBCFYBATBWAQJwVgECuFYBAqBaAQCYWgEAaFYBA6haAQHAXgEDIF4BA0BSAQIQXgEDQFIBAQhiAQFIYgEBWGIBAnBWAQKQYgEC+GIBA1gOAQFABgECYAYBAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BA";
  const Ys = 1082223976;
  const Gs = 1082146816;
  var Hs = { entry: Ts, text: Ps, text_start: Os, data: fs, data_start: Ys, bss_start: Gs };
  var ks = Object.freeze({ __proto__: null, bss_start: Gs, data: fs, data_start: Ys, default: Hs, entry: Ts, text: Ps, text_start: Os });
  const ys = 1082134162;
  const Ks = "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";
  const us = 1082130432;
  const ps = "ugaAQDgAg0CSEoBAnBKAQOwSgED+EoBA+BOAQHYTgEBqEoBAOhSAQMAUgEAYFYBAIBKAQNQUgEAgEoBAkhWAQKIVgECmFYBA7BKAQPQVgEAOFoBA1gOAQFABgECYAYBAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BAOgOAQDoDgEA6A4BA";
  const Js = 1082404200;
  const xs = 1082327040;
  var Ls = { entry: ys, text: Ks, text_start: us, data: ps, data_start: Js, bss_start: xs };
  var ms = Object.freeze({ __proto__: null, bss_start: xs, data: ps, data_start: Js, default: Ls, entry: ys, text: Ks, text_start: us });
  const bs = 1082199698;
  const Ws = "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";
  const Ns = 1082195968;
  const zs = "ugaBQDgAg0CmEoFAsBKBQAATgUASE4FADBSBQIoTgUB+EoFAThSBQNQUgUAsFYFANBKBQOgUgUA0EoFAphWBQLYVgUC6FYFAABOBQAgWgUAiFoFA1gOBQFABgUCYAYFAOgOBQDoDgUA6A4FAOgOBQDoDgUA6A4FAOgOBQDoDgUA6A4FAOgOBQDoDgUA6A4FAOgOBQDoDgUA6A4FAOgOBQDoDgUA6A4FAOgOBQDoDgUA6A4FAOgOBQDoDgUA6A4FAOgOBQDoDgUA6A4FA";
  const js = 1082404200;
  const vs = 1082327040;
  var qs = { entry: bs, text: Ws, text_start: Ns, data: zs, data_start: js, bss_start: vs };
  var Xs = Object.freeze({ __proto__: null, bss_start: vs, data: zs, data_start: js, default: qs, entry: bs, text: Ws, text_start: Ns });
  const Zs = 1341199446;
  const Vs = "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";
  const $s = 1341194240;
  const AE = "KgfxT4gA9U9OG/FPWhvxT6ob8U+8G/FPwhzxTzYc8U8mG/FPBB3xT5Ad8U+2HfFP3BrxT6Qd8U/cGvFPMB7xT0Ae8U9EHvFPqhvxT5Ie8U+sHvFP0APxT0oB8U+SAfFPNAPxTzQD8U80A/FPNAPxTzQD8U80A/FPNAPxTzQD8U80A/FPNAPxTzQD8U80A/FPNAPxTzQD8U80A/FPNAPxTzQD8U80A/FPNAPxTzQD8U80A/FPNAPxTzQD8U80A/FPNAPxTzQD8U80A/FP";
  const tE = 1341533624;
  const eE = 1341456384;
  var iE = { entry: Zs, text: Vs, text_start: $s, data: AE, data_start: tE, bss_start: eE };
  var sE = Object.freeze({ __proto__: null, bss_start: eE, data: AE, data_start: tE, default: iE, entry: Zs, text: Vs, text_start: $s });
  const EE = 1341461590;
  const aE = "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";
  const hE = 1341456384;
  const gE = "Kgf1T4gA9k9OG/VPWhv1T6ob9U+8G/VPwhz1TzYc9U8mG/VPBB31T5Ad9U+2HfVP3Br1T6Qd9U/cGvVPMB71T0Ae9U9EHvVPqhv1T5Ie9U+sHvVP0AP1T0oB9U+SAfVPNAP1TzQD9U80A/VPNAP1TzQD9U80A/VPNAP1TzQD9U80A/VPNAP1TzQD9U80A/VPNAP1TzQD9U80A/VPNAP1TzQD9U80A/VPNAP1TzQD9U80A/VPNAP1TzQD9U80A/VPNAP1TzQD9U80A/VP";
  const nE = 1341599160;
  const rE = 1341521920;
  var oE = { entry: EE, text: aE, text_start: hE, data: gE, data_start: nE, bss_start: rE };
  var CE = Object.freeze({ __proto__: null, bss_start: rE, data: gE, data_start: nE, default: oE, entry: EE, text: aE, text_start: hE });
  const BE = 1073909924;
  const wE = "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";
  const cE = 1073905664;
  const IE = "QAD9P5SHAkBPSEFJAAAAAG2UAkBylAJA2pQCQOWUAkCglQJAMpUCQD2UAkDclQJAVJYCQL6WAkC5mAJAdpYCQLmYAkAelwJAP5cCQE6XAkDalAJAoJcCQLSXAkAMhQJAJIICQKiCAkCIhAJAiIQCQIiEAkCIhAJAiIQCQIiEAkCIhAJAiIQCQIiEAkCIhAJAiIQCQIiEAkCIhAJAiIQCQIiEAkCIhAJAiIQCQIiEAkCIhAJAiIQCQIiEAkCIhAJAiIQCQIiEAkCIhAJAiIQCQIiEAkA=";
  const _E = 1073622464;
  const FE = 1073545216;
  var ME = { entry: BE, text: wE, text_start: cE, data: IE, data_start: _E, bss_start: FE };
  var RE = Object.freeze({ __proto__: null, bss_start: FE, data: IE, data_start: _E, default: ME, entry: BE, text: wE, text_start: cE });
  const lE = 1077384484;
  const DE = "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";
  const SE = 1077379072;
  const QE = "QADKPxgYGBgQAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwiDdAT0hBSQAAAAA9mTdAQpk3QKqZN0C1mTdAc5o3QAKaN0ANmTdAqpo3QCibN0CSmzdAjZ03QEqbN0CNnTdA9ps3QBacN0AmnDdAqpk3QHqcN0CMnDdAOIU3QBSCN0CYgjdAeIQ3QHiEN0B4hDdAeIQ3QHiEN0B4hDdAeIQ3QHiEN0B4hDdAeIQ3QHiEN0B4hDdAeIQ3QHiEN0B4hDdAeIQ3QHiEN0B4hDdAeIQ3QHiEN0B4hDdAeIQ3QHiEN0B4hDdAeIQ3QHiEN0B4hDdA";
  const UE = 1070280128;
  const dE = 1070202880;
  const TE = { nand: { text: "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", text_start: 1077386912, bss_size: 10288, handlers: { "0xD5": 1728, "0xD6": 3056, "0xD7": 3160, "0xD8": 3336, "0xD9": 3416, "0xDA": 3468, "0xDE": 3648, "0xDB": 3752, "0xDC": 3788, "0xDD": 3864 } } };
  var PE = { entry: lE, text: DE, text_start: SE, data: QE, data_start: UE, bss_start: dE, plugin_first_opcode: 213, plugin_table_offset: 156, plugin_table_entries: 27, plugins: TE };
  var OE = Object.freeze({ __proto__: null, bss_start: dE, data: QE, data_start: UE, default: PE, entry: lE, plugin_first_opcode: 213, plugin_table_entries: 27, plugin_table_offset: 156, plugins: TE, text: DE, text_start: SE });
  const fE = 788537886;
  const YE = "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";
  const GE = 788533248;
  const HE = "FBcAL4igAC9CJwAvTicAL54nAC+wJwAvtigALyooAC8aJwAv+CgAL4QpAC+wKQAv0CYAL5gpAC/QJgAvKioALzoqAC8+KgAvnicAL4wqAC+mKgAv0BMAL0oRAC+SEQAvNBMALzQTAC80EwAvNBMALzQTAC80EwAvNBMALzQTAC80EwAvNBMALzQTAC80EwAvNBMALzQTAC80EwAvNBMALzQTAC80EwAvNBMALzQTAC80EwAvNBMALzQTAC80EwAvNBMALzQTAC80EwAv";
  const kE = 788647352;
  const yE = 788570112;
  var KE = { entry: fE, text: YE, text_start: GE, data: HE, data_start: kE, bss_start: yE };
  var uE = Object.freeze({ __proto__: null, bss_start: yE, data: HE, data_start: kE, default: KE, entry: fE, text: YE, text_start: GE });
  const pE = 1074840836;
  const JE = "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";
  const xE = 1074840832;
  const LE = "RM0QQCyB/j8AAAAAAAAAAAAAAQAAEAAAAAEAAP//AAD/////A9cQQFHXEECE1xBAKdgQQDjnEECF2BBA3dgQQCzZEEA45xBAB9oQQHzaEEAs2xBAOOcQQDjnEEDV2xBAOOcQQJveEEBv3xBAsd8QQDjnEEA45xBAU+AQQDjnEEBL4RBA/eEQQE3jEEAb5BBA9eQQQDjnEEA45xBAOOcQQDjnEEAN5hBAOOcQQCTnEEDw3BBA8tcQQDjnEEAs2hBAb9kQQDjnEEC15hBA/+YQQDjnEEA45xBAOOcQQDjnEEA45xBAOOcQQDjnEEA45xBAndkQQNjZEEB25RBAWMwQQHzJEED0yBBAhMYQQITGEECExhBAhMYQQITGEECExhBAhMYQQITGEECExhBAhMYQQITGEECExhBAhMYQQITGEECExhBAhMYQQITGEECExhBAhMYQQITGEECExhBAhMYQQITGEECExhBAhMYQQITGEECExhBAAQAAAAIAAAADAAAABAAAAAUAAAAHAAAACQAAAA0AAAARAAAAGQAAACEAAAAxAAAAQQAAAGEAAACBAAAAwQAAAAEBAACBAQAAAQIAAAEDAAABBAAAAQYAAAEIAAABDAAAARAAAAEYAAABIAAAATAAAAFAAAABYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAEAAAACAAAAAgAAAAMAAAADAAAABAAAAAQAAAAFAAAABQAAAAYAAAAGAAAABwAAAAcAAAAIAAAACAAAAAkAAAAJAAAACgAAAAoAAAALAAAACwAAAAwAAAAMAAAADQAAAA0AAAAAAAAAAAAAAAMAAAAEAAAABQAAAAYAAAAHAAAACAAAAAkAAAAKAAAACwAAAA0AAAAPAAAAEQAAABMAAAAXAAAAGwAAAB8AAAAjAAAAKwAAADMAAAA7AAAAQwAAAFMAAABjAAAAcwAAAIMAAACjAAAAwwAAAOMAAAACAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAABAAAAAQAAAAEAAAACAAAAAgAAAAIAAAACAAAAAwAAAAMAAAADAAAAAwAAAAQAAAAEAAAABAAAAAQAAAAFAAAABQAAAAUAAAAFAAAAAAAAAAAAAAAAAAAAEBESAAgHCQYKBQsEDAMNAg4BDwABAQAAAQAAAAQAAAAFBQQAAgMHAAMDCwA=";
  const mE = 1073720940;
  const bE = 1073643776;
  var WE = { entry: pE, text: JE, text_start: xE, data: LE, data_start: mE, bss_start: bE };
  var NE = Object.freeze({ __proto__: null, bss_start: bE, data: LE, data_start: mE, default: WE, entry: pE, text: JE, text_start: xE });
  return __toCommonJS(bundle_exports);
})();
