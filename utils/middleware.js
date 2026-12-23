//morgan, unknownEndpoint
const logger = require("../utils/logger");
const jwt = require("jsonwebtoken");
const getTokenFrom = require("../utils/auth_helper.js");
const BooKApi = require("../models/books.js");

const requestLogger = (req, res, next) => {
  if (req.method === "GET" || req.method === "DELETE") {
    logger.info("-----------------");
    logger.info("Method", req.method);
    logger.info("Path", req.path);
    logger.info("-----------------");
  } else {
    logger.info("-----------------");
    logger.info("Method", req.method);
    logger.info("Path", req.path);
    logger.info("Body", req.body);
    logger.info("-----------------");
  }
  next();
};

const unknownEndPoint = (req, res) => {
  res.status(404).json({ error: "unknown endpoint" });
};

/*
check if they is a valid token object coming in
the token object looks like this
{
  username: 'david_dev',
  id: '6adb4f25a1353fba451ce911',
  iat: 1797583120
}
*/
const validToken = (req, res, next) => {
  const decodeToken = jwt.verify(getTokenFrom(req), process.env.SECRET);
  if (!decodeToken || typeof decodeToken === "string" || !decodeToken.id) {
    return res.status(401).json({ error: "token invalid" });
  }
  req.user = decodeToken;
  next();
};

//used async becuase i am waiting for the  book from the database that's why
const validBookCheck = async (req, res, next) => {
  try {
    const book = await BooKApi.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ error: "Book not found" });
    }
    req.book = book;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { unknownEndPoint, requestLogger, validToken, validBookCheck };
