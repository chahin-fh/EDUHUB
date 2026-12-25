// Tests des utilitaires partagés (sans base de données)
const { test } = require("node:test");
const assert = require("node:assert");

const {
  contains,
  parsePagination,
  slugify,
  uniqueSlug,
} = require("../utils/helpers");
const { clean } = require("../middleware/sanitize");

test("contains : les caractères spéciaux sont cherchés littéralement", () => {
  const regex = new RegExp(contains("c++ (").$regex, "i");
  assert.ok(regex.test("Cours de C++ (débutant)"));
  assert.ok(!regex.test("ccc"));
});

test("parsePagination : valeurs absurdes ramenées dans les bornes", () => {
  assert.deepStrictEqual(parsePagination({ page: "-3", limit: "abc" }, 12), {
    page: 1,
    limit: 12,
    skip: 0,
  });
  assert.strictEqual(parsePagination({ limit: "99999" }).limit, 100);
});

test("slugify : accents, C/C++/C# et arabe", () => {
  assert.strictEqual(slugify("Développement Web"), "developpement-web");
  const slugs = ["C", "C++", "C#"].map(slugify);
  assert.strictEqual(new Set(slugs).size, 3);
  assert.notStrictEqual(slugify("رياضيات"), "");
});

test("uniqueSlug : ajoute un suffixe si le slug est pris", async () => {
  const taken = new Set(["react", "react-2"]);
  const Model = { exists: async ({ slug }) => taken.has(slug) };
  assert.strictEqual(await uniqueSlug(Model, "React", "id"), "react-3");
});

test("sanitize : supprime les opérateurs Mongo, même imbriqués", () => {
  const body = { email: { $ne: null }, list: [{ $gt: 1, ok: 2 }], "a.b": 1 };
  assert.deepStrictEqual(clean(body), { email: {}, list: [{ ok: 2 }] });
});
