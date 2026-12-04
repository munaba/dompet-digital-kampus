const { Router } = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const prisma = require('../db');
const { jwtSecret } = require('../config');
const { HttpError } = require('../errors');
const { requireAuth } = require('../middleware/auth');

const router = Router();

const loginSchema = z.object({
  email: z.string().email('format email tidak valid'),
  password: z.string().min(1, 'wajib diisi'),
});

const publicUser = ({ id, name, email, role, balance }) => ({ id, name, email, role, balance });

router.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Email atau password salah');
  }
  const token = jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: '8h' });
  res.json({ token, user: publicUser(user) });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) throw new HttpError(404, 'Pengguna tidak ditemukan');
  res.json(publicUser(user));
});

module.exports = router;
