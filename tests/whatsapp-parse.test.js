// node --test tests/   (Ram, Jan 2: "send hi to my number" opened WhatsApp with no hi typed)
// Loads the chat's quick command reader straight from app/index.html, so the test checks the live code.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const html = fs.readFileSync(__dirname + "/../app/index.html", "utf8");
const from = html.indexOf("const KW = "), pc = html.indexOf("function parseCommand(seg)"), to = html.indexOf("\nfunction ", pc + 10);
const parseCommand = new Function("phoneAppName", html.slice(from, to) + "\nreturn parseCommand;")(x => x);

const cases = [
  ["send hi to my number on whatsapp", "Me", "", "hi"], ["send whatsapp hi to my number", "Me", "", "hi"],
  ["send hi to me on whatsapp", "Me", "", "hi"], ["Send WhatsApp hi to me", "Me", "", "hi"],
  ["send hi to myself on whatsapp", "Me", "", "hi"], ["send hi to my own number in whatsapp", "Me", "", "hi"],
  ["send hi on whatsapp to my number", "Me", "", "hi"], ["send whatsapp message hi to my number 9876543210", "Me", "9876543210", "hi"],
  ["send whatsapp message to 9876543210 hi", "", "9876543210", "hi"], ["whatsapp 9876543210 hi", "", "9876543210", "hi"],
  ["send whatsapp hi message to 9876543210", "", "9876543210", "hi"], ["message 9876543210 saying hi on whatsapp", "", "9876543210", "hi"],
  ["send hi to my wife on whatsapp", "wife", "", "hi"], ["send good morning to amma on whatsapp", "mom", "", "good morning"],
];
test("WhatsApp: who and the words come through, including messages to himself", () => {
  for (const [said, name, number, text] of cases) {
    const a = parseCommand(said) || {};
    assert.deepStrictEqual([a.type, a.name || "", a.number || "", a.text || ""], ["whatsapp", name, number, text], said);
  }
});
test("no words said: text stays empty, so the chat asks instead of opening an empty message", () => {
  assert.strictEqual((parseCommand("send whatsapp message to my number") || {}).text, "");
});
