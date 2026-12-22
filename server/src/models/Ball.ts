import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema({
  matchId: { type: String, required: true, index: true },
  seq: { type: Number, required: true },
  innings: { type: Number, required: true },
  over: { type: Number, required: true },
  ballInOver: { type: Number, required: true },
  runs: { type: Number, required: true },
  batsmanRuns: { type: Number, required: true },
  extras: { type: Number, default: 0 },
  wicket: { type: Boolean, default: false },
  legal: { type: Boolean, default: true },
  kind: { type: String, required: true },
  commentary: { type: String, default: '' }
}, { timestamps: true });

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
export const Ball = mongoose.model('Ball', ballSchema);
