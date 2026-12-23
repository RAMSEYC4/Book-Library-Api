const Books = require("../models/books");

const initialBooks = [
  {
    title: "Nodejs servers",
    author: "ramsey",
    year: "2028",
    genre: "backend_dev and systems",
    read: false,
    id: "6adbdd4aa1353fba451ce912",
  },
  {
    title: "nodejs and express",
    author: "david",
    year: "2028",
    genre: "backend_dev and hardware",
    read: true,
    id: "6adc36894707fce8c77c97e2",
  },
  {
    title: "nodejs and express",
    author: "Peace",
    year: "2028",
    genre: "backend_dev and hardware",
    read: true,
    id: "6adf196b5023a0f0391f48c8",
  },
  {
    title: "nodejs and express",
    author: "Peace",
    year: "2028",
    genre: "backend_dev and hardware",
    read: true,
    id: "6adf196b5023a0f0391f48c8",
  },
];

const booksInDb = async () => {
  const books = await Books.find({});
  return books.map((b) => b.toJSON());
};

module.exports = { initialBooks, booksInDb };
