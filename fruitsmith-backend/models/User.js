const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  street: { type: String, required: true },
  city:   { type: String, required: true },
  state:  { type: String, required: true },
  zip:    { type: String, required: true },
  country:{ type: String, required: true }
}, { _id: false });

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  name: { type: String, default: '' },
  avatar: { type: String, default: '' },
  addresses: { type: [addressSchema], default: [] }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

module.exports = User;
