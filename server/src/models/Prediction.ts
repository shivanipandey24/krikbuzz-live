import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  matchId: {
    type: String,
    required: true,
    index: true
  },

  innings: {
    type: Number,
    required: true
  },

  over: {
    type: Number,
    required: true
  },

  predictedRuns: {
    type: Number,
    required: true,
    min: 0,
    max: 36
  },

  actualRuns: {
    type: Number,
    default: null
  },

  points: {
    type: Number,
    default: 0
  },

  status: {
    type: String,
    enum: ['pending', 'won', 'lost'],
    default: 'pending'
  }

}, { timestamps: true });

// One prediction per user per over.
predictionSchema.index(
  { userId: 1, matchId: 1, innings: 1, over: 1 },
  { unique: true }
);

export const Prediction = mongoose.model(
  'Prediction',
  predictionSchema
);