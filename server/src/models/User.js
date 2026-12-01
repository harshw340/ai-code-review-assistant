import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // bcrypt hash - excluded from queries by default, never returned in responses
    password: { type: String, required: true, select: false },
  },
  { timestamps: true }
);

// email already has a unique index from the field definition
export const User = mongoose.model('User', userSchema);
