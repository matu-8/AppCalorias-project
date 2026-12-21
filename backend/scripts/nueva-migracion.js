// Crea una migración vacía en formato ESM: pnpm db:migration:new crear-cuentas
import { writeFileSync } from 'node:fs';

const nombre = process.argv[2];
if (!nombre) {
  console.error('Falta el nombre. Uso: pnpm db:migration:new crear-cuentas');
  process.exit(1);
}

const marca = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const archivo = `src/db/migrations/${marca}-${nombre}.js`;

writeFileSync(
  archivo,
  `/** @type {import('sequelize-cli').Migration} */
export default {
  async up(queryInterface, Sequelize) {},

  async down(queryInterface, Sequelize) {},
};
`,
);
console.log(`Migración creada: ${archivo}`);
