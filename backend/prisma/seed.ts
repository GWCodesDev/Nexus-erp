import { PrismaClient, RoleName } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const permissionsByRole: Record<RoleName, string[]> = {
  ADMIN: ['users.manage', 'customers.manage', 'products.manage', 'sales.manage', 'finance.manage', 'reports.view', 'audit.view'],
  MANAGER: ['customers.manage', 'products.manage', 'sales.manage', 'finance.manage', 'reports.view'],
  EMPLOYEE: ['customers.manage', 'products.manage', 'sales.manage'],
};

async function main() {
  const permissions = [...new Set(Object.values(permissionsByRole).flat())];
  for (const code of permissions) {
    await prisma.permission.upsert({
      where: { code },
      update: { description: code },
      create: { code, description: code },
    });
  }

  for (const name of Object.values(RoleName)) {
    const role = await prisma.role.upsert({ where: { name }, update: {}, create: { name } });
    const rolePermissions = await prisma.permission.findMany({ where: { code: { in: permissionsByRole[name] } } });
    await prisma.role.update({
      where: { id: role.id },
      data: { permissions: { set: rolePermissions.map(({ id }) => ({ id })) } },
    });
  }

  const admin = await prisma.role.findUniqueOrThrow({ where: { name: 'ADMIN' } });
  const adminEmail = (process.env.ADMIN_EMAIL ?? 'admin@nexuserp.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  // Sem ADMIN_PASSWORD o administrador não é criado nem alterado: nunca existe senha padrão.
  // Com ADMIN_PASSWORD, a senha passa a ser essa e as sessões antigas são encerradas.
  if (adminPassword) {
    const current = await prisma.user.findUnique({ where: { email: adminEmail } });
    const samePassword = current ? await bcrypt.compare(adminPassword, current.passwordHash) : false;
    const passwordHash = current && samePassword ? current.passwordHash : await bcrypt.hash(adminPassword, 12);

    const user = await prisma.user.upsert({
      where: { email: adminEmail },
      update: { active: true, roleId: admin.id, passwordHash },
      create: { name: 'Administrador Nexus', email: adminEmail, passwordHash, roleId: admin.id },
    });

    if (current && !samePassword) await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
    console.log(`Usuário administrador: ${adminEmail}`);
  } else {
    console.warn('ADMIN_PASSWORD não definida: o administrador não foi criado nem alterado.');
  }

  // Conta de visitante, pública de propósito: vê o sistema, mas não edita nem apaga (src/middlewares/auth.ts).
  const manager = await prisma.role.findUniqueOrThrow({ where: { name: 'MANAGER' } });
  const demoEmail = (process.env.DEMO_EMAIL ?? 'visitante@nexuserp.com').trim().toLowerCase();
  const demoHash = await bcrypt.hash(process.env.DEMO_PASSWORD ?? 'visitante123', 12);

  if (demoEmail === adminEmail) throw new Error('DEMO_EMAIL não pode ser igual a ADMIN_EMAIL.');

  await prisma.user.upsert({
    where: { email: demoEmail },
    update: { active: true, roleId: manager.id, passwordHash: demoHash },
    create: { name: 'Visitante', email: demoEmail, passwordHash: demoHash, roleId: manager.id },
  });

  console.log(`Seed concluído. Conta de visitante: ${demoEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
