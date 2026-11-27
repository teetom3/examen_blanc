const mongoose = require('mongoose');

/**
 * Utilisateur. Le mot de passe est stocké haché avec bcrypt, jamais en clair.
 */
const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
  },
  password: {
    type: String,
    required: true,
  },
});

// Ne jamais renvoyer le hash du mot de passe dans une réponse JSON
UserSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model('User', UserSchema);
