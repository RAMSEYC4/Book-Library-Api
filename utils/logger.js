// centralize your logging so you can control it from one file

const info = (...params) => {
  if (process.env.NODE_ENV !== "test") {
    console.log(...params);
  }
};

const error = (...error) => {
  console.error(...error);
};

module.exports = { info, error };
