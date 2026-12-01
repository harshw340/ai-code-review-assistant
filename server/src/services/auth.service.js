import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { ApiError, conflict, unauthorized } from '../utils/ApiError.js';
import { env } from '../config/env.js';

const SALT_ROUNDS = 10;

const signToken = (userId) =>
  jwt.sign({ sub: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

const toSafeUser = (user) => {
  const obj = user.toObject ? user.toObject() : user;
  delete obj.password;
  delete obj.__v;
  return obj;
};

export async function register({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) throw conflict('Email already registered');

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password: hash });
  return { token: signToken(user._id.toString()), user: toSafeUser(user) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password: do not leak which exists
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw unauthorized('Invalid email or password');
  }
  return { token: signToken(user._id.toString()), user: toSafeUser(user) };
}

export async function getMe(userId) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  return toSafeUser(user);
}
