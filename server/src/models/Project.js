import mongoose from 'mongoose';

export const LANGUAGES = ['javascript', 'python', 'java', 'cpp', 'c'];

const projectSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    defaultLanguage: { type: String, enum: LANGUAGES, default: 'javascript' },
  },
  { timestamps: true }
);

projectSchema.index({ userId: 1, createdAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
