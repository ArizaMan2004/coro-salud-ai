import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { ROLES } from '../../middlewares/auth.js';

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    ambulatoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ambulatory',
      required() {
        return this.role === 'coordinador_ambulatorio';
      },
    },
    // Borrado lógico: un usuario desactivado queda con status=false y no puede iniciar sesión.
    status: { type: Boolean, default: true, index: true },
    lastLoginAt: Date,
  },
  { timestamps: true, collection: 'users' },
);

userSchema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await bcrypt.hash(plain, env.BCRYPT_ROUNDS);
};

userSchema.methods.checkPassword = function checkPassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.toPublic = function toPublic() {
  return {
    id: String(this._id),
    fullName: this.fullName,
    email: this.email,
    role: this.role,
    ambulatoryId: this.ambulatoryId ? String(this.ambulatoryId) : null,
    status: this.status !== false,
  };
};

export const User = mongoose.model('User', userSchema);
