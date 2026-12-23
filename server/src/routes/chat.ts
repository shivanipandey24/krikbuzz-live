import { Router } from 'express';
import { z } from 'zod';
import { Chat } from '../models/Chat';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { User } from '../models/User';
import { moderateChatMessage } from '../services/gemini';

const router = Router();

const messageSchema = z.object({
  matchId: z.string().min(1),
  message: z.string().trim().min(1).max(300)
});

// Send a chat message after AI moderation.
router.post('/', requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const parsed = messageSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        message: 'Invalid chat message'
      });
    }

    const user = await User.findById(req.user!.id);

    if (!user) {
      return res.status(404).json({
        message: 'User not found'
      });
    }

    // Enforce a 5-second cooldown.
    const recentMessage = await Chat.findOne({
      userId: req.user!.id,
      createdAt: { $gt: new Date(Date.now() - 5000) }
    });

    if (recentMessage) {
      return res.status(429).json({
        message: 'Please wait 5 seconds before sending another message'
      });
    }

    // Ask Gemini to moderate the message.
    const allowed = await moderateChatMessage(parsed.data.message);

    if (!allowed) {
      return res.status(422).json({
        message: 'Your message was blocked by AI moderation'
      });
    }

    // Save only approved messages.
    const chat = await Chat.create({
      matchId: parsed.data.matchId,
      userId: user._id,
      userName: user.name,
      message: parsed.data.message
    });

    return res.status(201).json({
      message: 'Chat message sent successfully',
      chat
    });
  } catch (error) {
    console.error('Chat moderation error:', error);

    return res.status(503).json({
      message: 'Chat moderation is temporarily unavailable. Please try again.'
    });
  }
});

// Get the latest 50 messages for a match.
router.get('/:matchId', async (req, res, next) => {
  try {
    const chats = await Chat.find({
      matchId: req.params.matchId
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.json({
      chats: chats.reverse()
    });
  } catch (error) {
    next(error);
  }
});

export default router;