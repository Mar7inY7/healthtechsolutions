// Se lee al importar los modulos, antes de que ConfigModule cargue el .env
import 'dotenv/config';

if (!process.env.JWT_SECRET) {
  throw new Error('Falta JWT_SECRET en backend/.env (ver .env.example)');
}

export const jwtConstants = {
  secret: process.env.JWT_SECRET,
};
