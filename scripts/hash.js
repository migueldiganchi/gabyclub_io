const { hashPassword } = require('../lib/auth');
const pw = process.argv[2];
if (!pw || pw.length < 8) { console.error('Uso: npm run hash -- "tu-contraseña" (mínimo 8 caracteres)'); process.exit(1); }
console.log('ADMIN_PASSWORD_HASH=' + hashPassword(pw));
