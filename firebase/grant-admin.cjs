// Concede acesso de administrador uma única vez usando uma credencial local.
// A chave de serviço deve ficar fora do site e nunca ser enviada a ninguém.
const { applicationDefault, initializeApp } = require('./functions/node_modules/firebase-admin/lib/app');
const { getAuth } = require('./functions/node_modules/firebase-admin/lib/auth');

const uid = process.argv[2];
if (!uid) {
  console.error('Uso: node grant-admin.cjs UID_DA_CONTA');
  process.exit(1);
}

initializeApp({
  credential: applicationDefault(),
  projectId: 'jppd-21838',
});

async function grantAdmin() {
  const auth = getAuth();
  const account = await auth.getUser(uid);
  if (!account.emailVerified) {
    throw new Error('O e-mail da conta ainda não foi confirmado.');
  }

  await auth.setCustomUserClaims(uid, {
    ...(account.customClaims || {}),
    admin: true,
  });

  console.log(`Permissão de administrador concedida para o UID ${uid}.`);
  console.log('Saia da conta no site e entre novamente para atualizar a permissão.');
}

grantAdmin().catch(error => {
  console.error(`Não foi possível conceder a permissão: ${error.message}`);
  process.exitCode = 1;
});
