const mongoose = require('mongoose');

const paperSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Subject title is required'],
      trim: true,
    },
    shortName: {
      type: String,
      trim: true,
      default: '',
    },
    subjectCode: {
      type: String,
      required: [true, 'Subject code is required'],
      trim: true,
      uppercase: true,
    },
    institution: {
      type: String,
      enum: ['AU', 'AEC'],
      default: 'AU',
      index: true,
    },
    program: {
      type: String,
      required: true,
      enum: ['B.Tech', 'M.Tech', 'MCA', 'MBA', 'MBA (Integrated)', 'BBA', 'BCA'],
      default: 'B.Tech',
    },
    branch: {
      type: String,
      required: true,
      enum: ['DS', 'CSE', 'ECE', 'EEE', 'ME', 'CE', 'AI&ML', 'IT', 'AGE', 'PT', 'MIN', 'COMMON'],
    },
    semester: {
      type: String,
      required: true,
      enum: ['1-1', '1-2', '2-1', '2-2', '3-1', '3-2', '4-1', '4-2'],
    },
    regulation: {
      type: String,
      required: true,
      enum: ['AUS24', 'AUS25', 'AUS26', 'AU24', 'AR23', 'AR20'],
    },
    type: {
      type: String,
      required: true,
      enum: ['Model Paper', 'PYQ - Regular', 'PYQ - Supplementary'],
    },
    examDate: {
      type: String,
      required: true,
      trim: true,
    },
    pdfUrl: {
      type: String,
      required: [true, 'PDF URL is required'],
      trim: true,
    },
    downloads: {
      type: Number,
      default: 0,
    },
    reportedBroken: {
      type: Boolean,
      default: false,
    },
    reports: [
      {
        reason: { type: String, trim: true },
        reportedAt: { type: Date, default: Date.now },
      },
    ],
  },
  {
    timestamps: true,
  }
);

paperSchema.index({ title: 'text', shortName: 'text', subjectCode: 'text' });

module.exports = mongoose.model('Paper', paperSchema);
