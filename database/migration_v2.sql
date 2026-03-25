-- ============================================================
--  AUREA — Migration v2
-- ============================================================

-- Separar email_confirmed del badge is_verified
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_confirmed BOOLEAN DEFAULT FALSE;

-- Migrar datos existentes: los que ya tenían is_verified=TRUE ahora tienen email_confirmed=TRUE
UPDATE users SET email_confirmed = TRUE WHERE is_verified = TRUE;
-- Resetear is_verified para que solo sea el badge azul de admin
UPDATE users SET is_verified = FALSE;

-- Tabla de conversaciones (mensajes privados)
CREATE TABLE IF NOT EXISTS conversations (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversation_participants (
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id)         ON DELETE CASCADE,
  last_read_at    TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES users(id)         ON DELETE CASCADE,
  content         TEXT,
  media_url       TEXT,
  is_deleted      BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para mensajes
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_conv_participants      ON conversation_participants(user_id);

-- Notificación tipo message
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications ADD CONSTRAINT notifications_type_check CHECK (type IN (
  'like_post','like_comment','comment','reply',
  'follow','follow_request','follow_accepted',
  'mention','post_tag','verification_approved','verification_rejected','message'
));

-- Verificar que email_confirmed esté en auth queries
-- Actualizar tu propio user como admin y email_confirmed=TRUE
-- Ejecutar manualmente:  UPDATE users SET email_confirmed=TRUE, role='admin' WHERE username='tu_user';
