const mongoose = require('mongoose');

const curriculumSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    year: {
      type: String,
      required: true,
      enum: ['2024', '2025', '2026', 'AR23'],
    },
    category: {
      type: String,
      required: true,
      enum: ['Curriculums', 'Regulations'],
    },
    level: {
      type: String,
      required: true,
      enum: ['UG', 'PG'],
    },
    pdfUrl: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

curriculumSchema.index({ title: 'text' });

module.exports = mongoose.model('Curriculum', curriculumSchema);
