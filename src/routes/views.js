import { Router } from 'express';

export const viewsRouter = Router();

viewsRouter.get('/ejs/dashboard', (req, res) => {
  res.render('dashboard.ejs', {
    title: 'Voyage EJS Dashboard',
    items: ['Express middleware', 'Prisma + MongoDB', 'Multer uploads', 'JWT + Passport', 'Socket.IO'],
    now: new Date().toISOString()
  });
});

viewsRouter.get('/hbs/profile', (req, res) => {
  res.render('profile', {
    title: 'Voyage HBS Profile',
    user: {
      name: req.user?.name || 'Guest',
      email: req.user?.email || 'guest@example.com'
    },
    authenticated: Boolean(req.user)
  });
});

