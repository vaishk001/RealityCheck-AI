const mongoose = require('mongoose');

const AVATAR_COLORS = [
  'from-cyan-400 to-blue-500',
  'from-violet-400 to-fuchsia-500',
  'from-emerald-400 to-cyan-500',
  'from-amber-400 to-rose-500'
];

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: ['user', 'analyst', 'admin'],
      default: 'analyst'
    },
    avatarColor: {
      type: String,
      default: () => AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]
    },
    lastLoginAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('User', UserSchema);

