require('dotenv').config();
const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const compression = require('compression');
const morgan      = require('morgan');
const path        = require('path');
const http        = require('http');
const { Server }  = require('socket.io');

const { connectDB }      = require('./config/database');
const { setupSocketIO }  = require('./config/socket');
const logger             = require('./utils/logger');
const { generalLimiter } = require('./middleware/rateLimiter');
const errorHandler       = require('./middleware/errorHandler');

const authRoutes         = require('./routes/auth');
const userRoutes         = require('./routes/users');
const postRoutes         = require('./routes/posts');
const feedRoutes         = require('./routes/feed');
const commentRoutes      = require('./routes/comments');
const likeRoutes         = require('./routes/likes');
const followerRoutes     = require('./routes/followers');
const notificationRoutes = require('./routes/notifications');
const storyRoutes        = require('./routes/stories');
const exploreRoutes      = require('./routes/explore');
const verificationRoutes = require('./routes/verification');
const saveRoutes         = require('./routes/saves');
const searchRoutes       = require('./routes/search');
const messageRoutes      = require('./routes/messages');
const adminRoutes        = require('./routes/admin');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', methods:['GET','POST'], credentials:true },
});

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy:'cross-origin' } }));
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true, methods:['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders:['Content-Type','Authorization'],
}));
app.use(compression());
app.use(express.json({ limit:'10mb' }));
app.use(express.urlencoded({ extended:true, limit:'10mb' }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined', { stream:{ write:(msg)=>logger.info(msg.trim()) } }));
}

app.use('/uploads', express.static(path.join(__dirname,'uploads')));
app.use('/api', generalLimiter);
app.get('/health', (req,res) => res.json({ status:'ok', timestamp:new Date().toISOString() }));

const API = '/api/v1';
app.use(`${API}/auth`,          authRoutes);
app.use(`${API}/users`,         userRoutes);
app.use(`${API}/posts`,         postRoutes);
app.use(`${API}/feed`,          feedRoutes);
app.use(`${API}/comments`,      commentRoutes);
app.use(`${API}/likes`,         likeRoutes);
app.use(`${API}/followers`,     followerRoutes);
app.use(`${API}/notifications`, notificationRoutes);
app.use(`${API}/stories`,       storyRoutes);
app.use(`${API}/explore`,       exploreRoutes);
app.use(`${API}/verification`,  verificationRoutes);
app.use(`${API}/saves`,         saveRoutes);
app.use(`${API}/search`,        searchRoutes);
app.use(`${API}/messages`,      messageRoutes);
app.use(`${API}/admin`,         adminRoutes);

setupSocketIO(io);
app.set('io', io);

app.use((req,res) => res.status(404).json({ success:false, message:'Route not found' }));
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
(async () => {
  try {
    await connectDB();
    server.listen(PORT, () => {
      logger.info(`🌟 Aurea server → http://localhost:${PORT}`);
    });
  } catch(err) {
    logger.error('Failed to start server:', err);
    process.exit(1);
  }
})();

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('unhandledRejection', (r) => logger.error('Unhandled:', r));
