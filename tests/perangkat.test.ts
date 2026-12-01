import { test } from "node:test";
import assert from "node:assert/strict";
import { ringkasPerangkat } from "../src/lib/domain/perangkat.ts";

test("ringkas user-agent", () => {
  assert.equal(ringkasPerangkat("Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"), "Chrome · Android (HP)");
  assert.equal(ringkasPerangkat("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0"), "Edge · Windows (Komputer)");
  assert.equal(ringkasPerangkat("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1"), "Safari · iPhone/iPad (HP)");
  assert.equal(ringkasPerangkat(""), "Tidak diketahui");
});
