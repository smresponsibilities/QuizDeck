import assert from "node:assert/strict";
import crypto from "node:crypto";
import { syncBuiltinESMExports } from "node:module";
import { mock, test } from "node:test";

// uuid captures randomUUID when imported. Feed it distinct prefixes so a
// random collision in a six-character prefix cannot make the test flaky.
async function loadRoomUtils() {
  const uuids = [
    "ab12cd00-0000-4000-8000-000000000000",
    "23cdef00-0000-4000-8000-000000000000",
    "34defa00-0000-4000-8000-000000000000",
  ];
  const stub = mock.method(crypto, "randomUUID", () => uuids.shift());
  try {
    syncBuiltinESMExports();
    return await import("../utils/room.utils.js");
  } finally {
    stub.mock.restore();
    syncBuiltinESMExports();
  }
}

const { generateRoomId, validateRoomData } = await loadRoomUtils();

test("generateRoomId returns distinct six-character IDs on consecutive calls", () => {
  const ids = Array.from({ length: 3 }, () => generateRoomId());
  for (const id of ids) {
    assert.equal(typeof id, "string");
    assert.match(id, /^[A-Z0-9]{6}$/);
  }
  assert.deepEqual(ids, ["AB12CD", "23CDEF", "34DEFA"]);
});

test("validateRoomData accepts a named quiz with questions", () => {
  const data = { quizname: "Arithmetic", questions: [{ question: "2 + 2?" }] };
  assert.equal(validateRoomData(data), true);
});

for (const [reason, data] of [
  ["null", null],
  ["undefined", undefined],
  ["missing quizname", { questions: [{ question: "2 + 2?" }] }],
  ["empty quizname", { quizname: "", questions: [{ question: "2 + 2?" }] }],
  ["missing questions", { quizname: "Arithmetic" }],
]) {
  test(`validateRoomData rejects ${reason}`, () => {
    assert.throws(() => validateRoomData(data), { message: "Invalid quiz data" });
  });
}
