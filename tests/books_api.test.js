//1. IMPORTS
const { test, after, beforeEach, describe } = require("node:test");
const mongoose = require("mongoose");
const assert = require("node:assert");
const bcrypt = require("bcrypt");
const supertest = require("supertest");
const app = require("../app");
const Books = require("../models/books");
const User = require("../models/user.js");
const { initialBooks, booksInDb } = require("./test_helper");
const Test = require("supertest/lib/test.js");
const api = supertest(app);

// ✅  passed test
// ❌  passed test

let token1; //testuser
let token2; //Ramseyboii

//2. SETUP: runs before EVERY test
beforeEach(async () => {
  await Books.deleteMany({});
  await User.deleteMany({});
  // create both users (same password, fine)
  const passwordHash = await bcrypt.hash("secret123", 10);
  const user1 = await new User({ username: "testuser", name: "Test", passwordHash }).save();
  const user2 = await new User({ username: "Ramseyboii", name: "ramsey", passwordHash }).save();
  // get a token for each
  const res1 = await api.post("/login").send({ username: "testuser", password: "secret123" });
  token1 = res1.body.token;
  const res2 = await api.post("/login").send({ username: "Ramseyboii", password: "secret123" });
  token2 = res2.body.token;
  //seed books owned by this user
  const books = initialBooks.map(({ id, ...b }) => ({ ...b, user: user1._id }));
  await Books.insertMany(books);
});


/*
==================================================================================================
happy paths test
==================================================================================================
*/

//TEST 1 books are returned in json format PASSED ✅
describe("GET /books  happy paths", () => {
  test("books are returned as json format", async () => {
    await api
      .get("/books")
      .expect(200)
      .expect("Content-Type", /application\/json/);
  });
});

//TEST 2 books are returned PASSED ✅
describe("Get /books  happy paths", () => {
  test("Get /books returned all books", async () => {
    const res = await api.get("/books")
      .expect(200)
      .expect("Content-Type", /json/);
    assert.strictEqual(res.body.length, initialBooks.length);
  });
});

//TEST 3 book is returned by id PASS ✅
describe("GET /books/:id  happy paths", () => {
  test("returns a single book by id", async () => {
    const books = await booksInDb();
    const bookToView = books[0];
    const res = await api.get(`/books/${bookToView.id}`)
      .expect(200)
      .expect("Content-Type", /json/);
    assert.strictEqual(res.body.title, bookToView.title);
    assert.strictEqual(res.body.id, bookToView.id);
  });
});

//TEST 4 Create: check both the response and the DB ✅
describe("POST /books  happy paths", () => {
  test("a valid book can be added", async () => {
    const newBook = {
      title: "clean code",
      author: "Ramsey boii",
      year: "2008",
      genre: "software only",
      read: "true"
    };
    await api
      .post("/books")
      .set("Authorization", `Bearer ${token1}`)
      .send(newBook)
      .expect(201)
      .expect("Content-Type", /json/);
    const booksAtEnd = await booksInDb();
    assert.strictEqual(booksAtEnd.length, initialBooks.length + 1);
    assert(booksAtEnd.map((b) => b.title).includes("clean code"));
  });
});

//TEST 5 Put replace the whole resource ✅
describe("PUT /books  happy paths", () => {
  test("replace the whole resource", async () => {
    const books = await booksInDb();
    const firstbook = books[0];
    const newBook = {
      title: "clean code",
      author: "Ramsey boii",
      year: "2008",
      genre: "software only",
      read: true
    };
    await api
      .put(`/books/${firstbook.id}`)
      .set("Authorization", `Bearer ${token1}`)
      .send(newBook)
      .expect(200)
      .expect("Content-Type", /json/);
    const updateBooks = await booksInDb();
    const firstUpdatedBook = updateBooks[0];
    assert.strictEqual(firstUpdatedBook.title, "clean code");
  });
});

//TEST 6 Patch updates a specific fleid in the books routes ✅
describe("Patch /books/:id  happy paths", () => {
  test("updates a specific fleid in the books routes", async () => {
    const books = await booksInDb();
    const firstbook = books[0];
    const newResource = { year: 2027 };
    await api
      .patch(`/books/${firstbook.id}`)
      .set("Authorization", `Bearer ${token1}`)
      .send(newResource)
      .expect(200)
      .expect("Content-Type", /json/);
    const updateBooks = await booksInDb();
    const firstUpdatedBook = updateBooks[0];
    assert.strictEqual(firstUpdatedBook.year, "2027");
  });
});

//TEST 7 Delete remove a book resource ✅
describe("DELETE books/:id  happy paths", () => {
  test("remove a book resource", async () => {
    const [booksToDelete] = await booksInDb();
    await api
      .delete(`/books/${booksToDelete.id}`)
      .set("Authorization", `Bearer ${token1}`)
      .expect(204);
    const booksAtEnd = await booksInDb();
    const ids = booksAtEnd.map((b) => b.id);
    assert.strictEqual(booksAtEnd.length, initialBooks.length - 1);
    assert(!ids.includes(booksToDelete.id));
  });
});

/*
==================================================================================================
Sad paths test
==================================================================================================
*/

//authorization a user without a token must not be able to edit their books
//TEST 8 replacing the whole document in test database
describe("PUT /books/:id Sad paths", () => {
  test("a user cannot edit their books without a token", async () => {
    const books = await booksInDb();
    const firstbook = books[0];
    const newBook = {
      title: "clean code",
      author: "Ramsey boii",
      year: "2008",
      genre: "software only",
      read: true
    };
    await api
      .put(`/books/${firstbook.id}`)
      .send(newBook)
      .expect(401)
      .expect("Content-Type", /json/);
    const updateBooks = await booksInDb();
    const firstUpdatedBook = updateBooks[0];
    assert.strictEqual(firstUpdatedBook.title, firstbook.title);
    assert.strictEqual(firstUpdatedBook.author, firstbook.author);
  });
});

//TEST 9 Nonexistent book ownership (403) ✅
describe("Delete /books/:id sad paths", () => {
  test("a user cannot delete another user's books", async () => {
    const [someonesBook] = await booksInDb();
    await api
      .delete(`/books/${someonesBook.id}`)
      .set("Authorization", `Bearer ${token2}`)
      .expect(403);
    const booksAtEnd = await booksInDb();
    assert.strictEqual(booksAtEnd.length, initialBooks.length); //nothing is deleted
  });
});

//TEST 10 bad request must give a 400
describe(" bad request must give a 400", () => {
  test("POST /books sad paths", async () => {
    const bookFields = ["title", "author", "year", "genre", "read"];
    const newBook = {
      author: "Ramsey boii",
      year: "2008",
      genre: "software only",
      read: true
    };
    const res = await api
      .post("/books")
      .set("Authorization", `Bearer ${token1}`)
      .send(newBook)
      .expect(400)
      .expect("Content-Type", /json/);
    // which required fields are NOT in newBook
    const missing = bookFields.filter((field) => !(field in newBook));
    // missing === ["title"]
    // assert the error mentions every missing field
    missing.forEach((field) => {
      assert.ok(
        res.body.error.includes(field),
        `expected error to mention "${field}", got: ${res.body.error}`
      );
    });
  });
});


//TEST 11 missing resource must give a 404 ✅
describe("PATCH /books/:id sad paths", () => {
  test("cannot update a new flied of an id that does not exsits", async () => {
    const books = await booksInDb();
    const firstBook = books[0];
    const randomId = "6b21276e018d9d67de25fafd";
    const newResource = { year: "2028" };
    await api
      .patch(`/books/${randomId}`)
      .set("Authorization", `Bearer ${token1}`)
      .send(newResource)
      .expect(404)
      .expect("Content-Type", /json/);
    const updateBooks = await booksInDb();
    const firstUpdatedBook = updateBooks[0];
    assert.strictEqual(firstUpdatedBook.year, firstBook.year);
  });
});

/*
==================================================================================================
Authorization tests (user A can't touch user B's data)
==================================================================================================
*/

//TEST 12 ✅
describe("DELETE /books/:id Authorization tests", () => {
  test("user A must not be able to delete user B's books", async () => {
    const books = await booksInDb();
    const book = books[0];
    await api
      .delete(`/books/${book.id}`)
      .set("Authorization", `Bearer ${token2}`)
      .expect(403);
    const booksAtEnd = await booksInDb();
    const ids = booksAtEnd.map((b) => b.id);
    assert.strictEqual(booksAtEnd.length, initialBooks.length);
    assert(ids.includes(book.id));
  });
});

//TEST 13 ✅
describe("PUT /books/:id Authorization tests", () => {
  test("user A tries to edit user B's book full edit ", async () => {
    const books = await booksInDb();
    const book = books[0];
    const newBook = {
      title: "clean code",
      author: "Ramsey boii",
      year: "2008",
      genre: "software only",
      read: true
    };
    await api
      .put(`/books/${book.id}`)
      .set("Authorization", `Bearer ${token2}`)
      .send(newBook)
      .expect(403)
      .expect("Content-Type", /json/);
    const booksAtEnd = await booksInDb();
    const firstUpdatedBook = booksAtEnd[0];
    assert.strictEqual(firstUpdatedBook.title, book.title);
    assert.strictEqual(firstUpdatedBook.author, book.author);
    assert.strictEqual(firstUpdatedBook.genre, book.genre);
  });
});

//TEST 14 ✅
describe("PATCH /books/:id Authorization tests", () => {
  test("user A tries to edit user B's book partial edit", async () => {
    const books = await booksInDb();
    const book = books[0];
    const newTitle = { title: "clean code" };
    await api
      .patch(`/books/${book.id}`)
      .set("Authorization", `Bearer ${token2}`)
      .send(newTitle)
      .expect(403)
      .expect("Content-Type", /json/);
    const booksAtEnd = await booksInDb();
    const firstUpdatedBook = booksAtEnd[0];
    assert.strictEqual(firstUpdatedBook.title, book.title);
  });
});

/*
==================================================================================================
Validation edge cases + fixing bugs tests expose:
==================================================================================================
*/

//TEST  15 ✅
describe("posting books with input that is white space must return 400", () => {
  test("POST /books Validation edge cases", async () => {
    const booksAtStart = await booksInDb();
    const newBook = {
      title: "   ",
      author: "     ",
      year: "2008",
      genre: "     ",
      read: "true"
    };
    await api
      .post("/books")
      .set("Authorization", `Bearer ${token1}`)
      .send(newBook)
      .expect(400)
      .expect("Content-TYpe", /json/);
    const booksAtEnd = await booksInDb();
    assert.strictEqual(booksAtEnd.length, booksAtStart.length);
  });
});


//Write more Validation edge cases and bug fixes later



after(async () => {
  await mongoose.connection.close();
});
