import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
  matchId: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true },
  teamA: { type: String, default: 'India' },
  teamB: { type: String, default: 'Australia' },
  status: { type: String, enum: ['live', 'completed'], default: 'live' },
  innings: { type: Number, default: 1 },
  runs: { type: Number, default: 0 },
  wickets: { type: Number, default: 0 },
  legalBalls: { type: Number, default: 0 },
  nextSeq: { type: Number, default: 0 }
}, { timestamps: true });

export const Match = mongoose.model('Match', matchSchema);
