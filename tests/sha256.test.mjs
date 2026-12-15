// Run with: node tests/sha256.test.mjs
import { sha256 } from "../src/core/sha256.js";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const vectors = {
  "": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "abc": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  "abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq": "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
};
for (const [msg, hex] of Object.entries(vectors)) assert.equal(sha256(msg), hex);
// random cross-check with Node's crypto, including multi-block messages
for (let i = 0; i < 500; i++) {
  const s = Math.random().toString(36).repeat(1 + (i % 9)) + i;
  assert.equal(sha256(s), createHash("sha256").update(s).digest("hex"));
}
console.log("sha256: all tests passed");
