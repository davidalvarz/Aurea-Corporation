const { query, transaction } = require('../config/database');
const { emitToUser }         = require('../config/socket');
const AppError               = require('../utils/AppError');

// ── Get or create DM conversation ─────────────────────────────
exports.getOrCreateConversation = async (req, res, next) => {
  try {
    const userId   = req.user.id;
    const { targetUserId } = req.params;
    if (userId === targetUserId) return next(new AppError("Can't message yourself.", 400));

    // Check if conversation exists
    const { rows } = await query(
      `SELECT c.id FROM conversations c
       JOIN conversation_participants cp1 ON cp1.conversation_id=c.id AND cp1.user_id=$1
       JOIN conversation_participants cp2 ON cp2.conversation_id=c.id AND cp2.user_id=$2
       LIMIT 1`,
      [userId, targetUserId]
    );

    let conversationId;
    if (rows.length) {
      conversationId = rows[0].id;
    } else {
      const result = await transaction(async (client) => {
        const { rows: conv } = await client.query(
          `INSERT INTO conversations DEFAULT VALUES RETURNING id`
        );
        const id = conv[0].id;
        await client.query(
          `INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1,$2),($1,$3)`,
          [id, userId, targetUserId]
        );
        return id;
      });
      conversationId = result;
    }

    res.json({ success: true, data: { conversationId } });
  } catch(err) { next(err); }
};

// ── List all conversations for user ───────────────────────────
exports.getConversations = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const { rows } = await query(
      `SELECT c.id,c.updated_at,
              u.id AS other_id, u.username, u.full_name, u.avatar_url, u.is_verified,
              m.content AS last_message, m.created_at AS last_message_at, m.sender_id AS last_sender_id,
              (SELECT COUNT(*) FROM messages msg
               WHERE msg.conversation_id=c.id
                 AND msg.sender_id != $1
                 AND msg.created_at > cp.last_read_at
                 AND msg.is_deleted=FALSE) AS unread_count
       FROM conversations c
       JOIN conversation_participants cp  ON cp.conversation_id=c.id  AND cp.user_id=$1
       JOIN conversation_participants cp2 ON cp2.conversation_id=c.id AND cp2.user_id != $1
       JOIN users u ON u.id=cp2.user_id
       LEFT JOIN LATERAL (
         SELECT content,created_at,sender_id FROM messages
         WHERE conversation_id=c.id AND is_deleted=FALSE
         ORDER BY created_at DESC LIMIT 1
       ) m ON TRUE
       ORDER BY COALESCE(m.created_at,c.created_at) DESC`,
      [userId]
    );

    res.json({ success: true, data: rows });
  } catch(err) { next(err); }
};

// ── Get messages in a conversation ─────────────────────────────
exports.getMessages = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { conversationId } = req.params;
    const { page=1, limit=30 } = req.query;
    const offset = (page-1)*limit;

    // Verify user is participant
    const { rows: auth } = await query(
      `SELECT 1 FROM conversation_participants WHERE conversation_id=$1 AND user_id=$2`,
      [conversationId, userId]
    );
    if (!auth.length) return next(new AppError('Not authorized.', 403));

    const { rows } = await query(
      `SELECT m.id,m.content,m.media_url,m.created_at,m.sender_id,m.is_deleted,
              u.username,u.avatar_url
       FROM messages m
       JOIN users u ON u.id=m.sender_id
       WHERE m.conversation_id=$1 AND m.is_deleted=FALSE
       ORDER BY m.created_at DESC
       LIMIT $2 OFFSET $3`,
      [conversationId, limit, offset]
    );

    // Mark as read
    await query(
      `UPDATE conversation_participants SET last_read_at=NOW()
       WHERE conversation_id=$1 AND user_id=$2`,
      [conversationId, userId]
    );

    res.json({ success: true, data: rows.reverse() });
  } catch(err) { next(err); }
};

// ── Send message ───────────────────────────────────────────────
exports.sendMessage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { conversationId } = req.params;
    const { content } = req.body;

    if (!content?.trim()) return next(new AppError('Message cannot be empty.', 400));

    const { rows: auth } = await query(
      `SELECT 1 FROM conversation_participants WHERE conversation_id=$1 AND user_id=$2`,
      [conversationId, userId]
    );
    if (!auth.length) return next(new AppError('Not authorized.', 403));

    const { rows } = await query(
      `INSERT INTO messages (conversation_id,sender_id,content) VALUES($1,$2,$3)
       RETURNING *`,
      [conversationId, userId, content.trim()]
    );
    const msg = rows[0];

    // Update conversation timestamp
    await query(`UPDATE conversations SET updated_at=NOW() WHERE id=$1`, [conversationId]);

    // Get full message with user info
    const { rows: full } = await query(
      `SELECT m.*,u.username,u.avatar_url FROM messages m
       JOIN users u ON u.id=m.sender_id WHERE m.id=$1`, [msg.id]
    );

    // Emit to other participant via socket
    const { rows: participants } = await query(
      `SELECT user_id FROM conversation_participants WHERE conversation_id=$1 AND user_id!=$2`,
      [conversationId, userId]
    );
    const io = req.app.get('io');
    if (io && participants.length) {
      emitToUser(io, participants[0].user_id, 'message:new', {
        conversationId,
        message: full[0],
      });
    }

    res.status(201).json({ success: true, data: full[0] });
  } catch(err) { next(err); }
};
