import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { prisma } from '../lib/prisma.js';
import { verifyPassword } from '../lib/crypto.js';

passport.use(
  new LocalStrategy({ usernameField: 'email', passwordField: 'password' }, async (email, password, done) => {
    try {
      const user = await prisma.user.findUnique({
        where: { email: String(email).toLowerCase().trim() }
      });
      if (!user) return done(null, false, { message: 'Invalid credentials' });
      const ok = await verifyPassword(password, user.passwordHash);
      if (!ok) return done(null, false, { message: 'Invalid credentials' });
      return done(null, { id: user.id, name: user.name, email: user.email, role: user.role });
    } catch (err) {
      return done(err);
    }
  })
);

passport.serializeUser((user, done) => done(null, user.id));

passport.deserializeUser(async (id, done) => {
  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return done(null, false);
    return done(null, { id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    return done(err);
  }
});

export { passport };
