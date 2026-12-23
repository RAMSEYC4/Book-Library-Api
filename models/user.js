const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    minLength: 2,
    trim: true,
  },
  name: {
    type: String,
    require: true,
    unique: true,
    minLength: 2,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: true,
    minLength: 8,
    trim: true,
  },
  //1 user can have many books
  books: [
    {
      //where i store
      type: mongoose.Schema.Types.ObjectId,
      //where to find the real thing
      ref: "Book",
    },
  ],
});

userSchema.set("toJSON", {
  transform: (document, returnedObject) => {
    returnedObject.id = returnedObject._id.toString();
    delete returnedObject._id;
    delete returnedObject.__v;
    // the passwordHash should not be revealed
    delete returnedObject.passwordHash;
  },
});

const User = mongoose.model("User", userSchema);
module.exports = User;
