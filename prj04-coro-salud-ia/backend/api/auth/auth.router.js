import { Router } from 'express';
import { z } from 'zod';
import { User } from '../users/user.model.js';
import { requireAuth, signToken } from '../../middlewares/auth.js';
import { loginLimiter } from '../../middlewares/rateLimits.js';
import { validate } from '../../helpers/validate.js';
import { AppError, notFound } from '../../helpers/errors.js';

const LoginSchema = z.object({
  email: z.email('Correo inválido').toLowerCase(),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

const invalidCredentials = () =>
  new AppError(401, 'CREDENCIALES_INVALIDAS', 'Correo o contraseña incorrectos.', {
    suggestion: 'Verifica tus datos. Si olvidaste la contraseña, pide a un administrador que la restablezca.',
  });

const router = Router();

/** POST /api/auth/login — solo personal autorizado (los ciudadanos no tienen cuenta). */
router.post('/login', loginLimiter, validate(LoginSchema), async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Mismo mensaje si el usuario no existe o la clave es incorrecta (no revela cuentas).
  if (!user || user.status === false || !(await user.checkPassword(password))) throw invalidCredentials();
  user.lastLoginAt = new Date();
  await user.save();
  res.json({ ok: true, data: { token: signToken(user), user: user.toPublic() } });
});

/** GET /api/auth/me — datos del usuario de la sesión. */
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user || user.status === false) throw notFound('El usuario');
  res.json({ ok: true, data: user.toPublic() });
});

export default router;
