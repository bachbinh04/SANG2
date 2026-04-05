const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const pool = require('./db'); // Nhớ trỏ đúng đường dẫn file cấu hình Database của bạn
require('dotenv').config();

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
        // 1. Kiểm tra xem user này đã từng đăng nhập bằng Google chưa
        const [existingUsers] = await pool.query('SELECT * FROM users WHERE GoogleId = ?', [profile.id]);
        
        if (existingUsers.length > 0) {
            return done(null, existingUsers[0]);
        }

        // 2. Nếu chưa có, kiểm tra xem email này đã đăng ký bằng mật khẩu thường chưa
        const email = profile.emails[0].value;
        const [emailUsers] = await pool.query('SELECT * FROM users WHERE Email = ?', [email]);

        if (emailUsers.length > 0) {
            // Liên kết tài khoản Google vào tài khoản thường
            await pool.query('UPDATE users SET GoogleId = ? WHERE Email = ?', [profile.id, email]);
            const [updatedUser] = await pool.query('SELECT * FROM users WHERE Email = ?', [email]);
            return done(null, updatedUser[0]);
        }

        // 3. Nếu hoàn toàn mới -> Tạo tài khoản mới (Khớp với cột Name và PasswordHash)
        const newUser = {
            Name: profile.displayName,
            Email: email,
            GoogleId: profile.id,
            PasswordHash: '', // Mật khẩu rỗng vì dùng Google
            RoleId: 2 // Mặc định là user bình thường (Dựa theo bảng của bạn)
        };

        const [result] = await pool.query(
            'INSERT INTO users (Name, Email, GoogleId, PasswordHash, RoleId) VALUES (?, ?, ?, ?, ?)',
            [newUser.Name, newUser.Email, newUser.GoogleId, newUser.PasswordHash, newUser.RoleId]
        );
        
        newUser.UserId = result.insertId;
        return done(null, newUser);

    } catch (error) {
        return done(error, null);
    }
  }
));

passport.serializeUser((user, done) => {
    done(null, user);
});
passport.deserializeUser((user, done) => {
    done(null, user);
});