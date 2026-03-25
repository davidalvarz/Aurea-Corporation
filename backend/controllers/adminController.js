const { query } = require('../config/database');
const { sendEmail, templates } = require('../utils/emailService');
const AppError = require('../utils/AppError');

// ── Dashboard stats ────────────────────────────────────────────
exports.getStats = async (req, res, next) => {
  try {
    const [users, posts, reports, verReqs] = await Promise.all([
      query(`SELECT COUNT(*) FROM users WHERE is_active=TRUE`),
      query(`SELECT COUNT(*) FROM posts WHERE is_deleted=FALSE`),
      query(`SELECT COUNT(*) FROM reports WHERE status='pending'`),
      query(`SELECT COUNT(*) FROM verification_requests WHERE status='pending'`),
    ]);
    const { rows: newUsers } = await query(
      `SELECT COUNT(*) FROM users WHERE created_at > NOW()-INTERVAL '7 days'`
    );
    const { rows: newPosts } = await query(
      `SELECT COUNT(*) FROM posts WHERE created_at > NOW()-INTERVAL '7 days' AND is_deleted=FALSE`
    );

    res.json({ success: true, data: {
      total_users:        +users.rows[0].count,
      total_posts:        +posts.rows[0].count,
      pending_reports:    +reports.rows[0].count,
      pending_verifications: +verReqs.rows[0].count,
      new_users_7d:       +newUsers[0].count,
      new_posts_7d:       +newPosts[0].count,
    }});
  } catch(err) { next(err); }
};

// ── List users ─────────────────────────────────────────────────
exports.getUsers = async (req, res, next) => {
  try {
    const { page=1, limit=20, search='' } = req.query;
    const offset = (page-1)*limit;
    const term   = `%${search.toLowerCase()}%`;

    const { rows } = await query(
      `SELECT u.id,u.username,u.email,u.full_name,u.avatar_url,u.is_verified,
              u.email_confirmed,u.is_active,u.role,u.created_at,
              COALESCE(s.posts_count,0) AS posts_count,
              COALESCE(s.followers_count,0) AS followers_count
       FROM users u
       LEFT JOIN user_stats s ON s.user_id=u.id
       WHERE (LOWER(u.username) LIKE $1 OR LOWER(u.email) LIKE $1 OR LOWER(u.full_name) LIKE $1)
       ORDER BY u.created_at DESC
       LIMIT $2 OFFSET $3`,
      [term, limit, offset]
    );

    const { rows: total } = await query(
      `SELECT COUNT(*) FROM users WHERE LOWER(username) LIKE $1 OR LOWER(email) LIKE $1`, [term]
    );

    res.json({ success: true, data: rows, total: +total[0].count });
  } catch(err) { next(err); }
};

// ── Toggle user active ─────────────────────────────────────────
exports.toggleUserActive = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (userId === req.user.id) return next(new AppError("Can't suspend yourself.", 400));

    const { rows } = await query(
      `UPDATE users SET is_active = NOT is_active WHERE id=$1 RETURNING id,username,is_active`,
      [userId]
    );
    if (!rows.length) return next(new AppError('User not found.', 404));
    res.json({ success: true, data: rows[0] });
  } catch(err) { next(err); }
};

// ── Change user role ───────────────────────────────────────────
exports.setUserRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role }   = req.body;
    if (!['user','moderator','admin'].includes(role))
      return next(new AppError('Invalid role.', 400));
    if (userId === req.user.id) return next(new AppError("Can't change your own role.", 400));

    const { rows } = await query(
      `UPDATE users SET role=$1 WHERE id=$2 RETURNING id,username,role`, [role, userId]
    );
    res.json({ success: true, data: rows[0] });
  } catch(err) { next(err); }
};

// ── List pending verification requests ─────────────────────────
exports.getPendingVerifications = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT vr.*,u.username,u.full_name,u.avatar_url,u.email,
              COALESCE(s.followers_count,0) AS followers_count
       FROM verification_requests vr
       JOIN users u ON u.id=vr.user_id
       LEFT JOIN user_stats s ON s.user_id=u.id
       WHERE vr.status='pending'
       ORDER BY vr.created_at ASC`
    );
    res.json({ success: true, data: rows });
  } catch(err) { next(err); }
};

// ── Review verification ────────────────────────────────────────
exports.reviewVerification = async (req, res, next) => {
  try {
    const { requestId }    = req.params;
    const { action, note } = req.body;

    const { rows } = await query(
      `UPDATE verification_requests SET status=$1,reviewed_by=$2,reviewed_at=NOW(),rejection_note=$3
       WHERE id=$4 RETURNING *`,
      [action==='approve'?'approved':'rejected', req.user.id, note||null, requestId]
    );
    if (!rows.length) return next(new AppError('Request not found.', 404));

    const { rows: userRows } = await query(
      `SELECT email,username FROM users WHERE id=$1`, [rows[0].user_id]
    );

    if (action === 'approve') {
      await query(`UPDATE users SET is_verified=TRUE WHERE id=$1`, [rows[0].user_id]);
      await sendEmail({ to: userRows[0].email, ...templates.verificationApproved(userRows[0].username) });
      await query(
        `INSERT INTO notifications (recipient_id,actor_id,type) VALUES($1,$1,'verification_approved')`,
        [rows[0].user_id]
      );
    } else {
      await sendEmail({ to: userRows[0].email, ...templates.verificationRejected(userRows[0].username, note) });
      await query(
        `INSERT INTO notifications (recipient_id,actor_id,type) VALUES($1,$1,'verification_rejected')`,
        [rows[0].user_id]
      );
    }

    res.json({ success: true, data: rows[0] });
  } catch(err) { next(err); }
};

// ── List reports ───────────────────────────────────────────────
exports.getReports = async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT r.*,
              u.username AS reporter_username,
              p.id AS post_id
       FROM reports r
       JOIN users u ON u.id=r.reporter_id
       LEFT JOIN posts p ON p.id=r.post_id
       WHERE r.status='pending'
       ORDER BY r.created_at DESC
       LIMIT 50`
    );
    res.json({ success: true, data: rows });
  } catch(err) { next(err); }
};

// ── Delete a post (admin) ──────────────────────────────────────
exports.deletePost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    await query(`UPDATE posts SET is_deleted=TRUE WHERE id=$1`, [postId]);
    res.json({ success: true, message: 'Post deleted.' });
  } catch(err) { next(err); }
};
