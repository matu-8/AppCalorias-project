// Configuración que usa sequelize-cli para correr las migraciones.
import 'dotenv/config';

export default {
  development: {
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    dialect: 'postgres',
    migrationStorageTableName: 'sequelize_migraciones',
  },
};
