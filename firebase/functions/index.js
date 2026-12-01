const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { containsProhibitedTerm } = require("./moderation");

// Prepara o Firestore e define a região e os limites aceitos para cada jogo.
initializeApp();
const db = getFirestore();
const adminAuth = getAuth();
const REGION = "southamerica-east1";
const SCORE_LIMITS = { tetris: 1000000, memory: 1000, sequence: 100000 };

// Confere que a chamada veio de uma conta autenticada com e-mail confirmado.
function verifiedUser(request) {
  if (!request.auth)
    throw new HttpsError("unauthenticated", "Entre na sua conta.");
  if (request.auth.token.email_verified !== true) {
    throw new HttpsError(
      "permission-denied",
      "Confirme seu e-mail antes de continuar.",
    );
  }
  return request.auth.uid;
}

// Exige login para ações que não precisam da confirmação de e-mail.
function authenticatedUser(request) {
  if (!request.auth)
    throw new HttpsError("unauthenticated", "Entre na sua conta.");
  return request.auth.uid;
}

// Valida o formato e o tamanho do nome antes de salvar o perfil.
function cleanUsername(value) {
  if (typeof value !== "string")
    throw new HttpsError("invalid-argument", "Informe um nome de jogador.");
  const username = value.trim();
  if (!/^[\p{L}\p{N}_-]{3,20}$/u.test(username)) {
    throw new HttpsError(
      "invalid-argument",
      "Use de 3 a 20 letras, números, _ ou -.",
    );
  }
  if (containsProhibitedTerm(username)) {
    throw new HttpsError(
      "invalid-argument",
      "Esse nome contém um termo que não pode ser usado.",
    );
  }
  return username;
}

// Calcula a segunda-feira que identifica o período semanal do placar.
function currentWeekKey() {
  const monday = new Date();
  monday.setUTCHours(0, 0, 0, 0);
  const weekday = monday.getUTCDay() || 7;
  monday.setUTCDate(monday.getUTCDate() - weekday + 1);
  return monday.toISOString().slice(0, 10);
}

// Reserva o nome de jogador e atualiza o perfil numa transação única.
exports.claimUsername = onCall({ region: REGION }, async (request) => {
  const uid = authenticatedUser(request);
  const emailVerified = request.auth.token.email_verified === true;
  const username = cleanUsername(request.data?.username);
  const key = username.toLocaleLowerCase("pt-BR");
  const userRef = db.collection("users").doc(uid);
  const nameRef = db.collection("usernames").doc(key);

  await db.runTransaction(async (transaction) => {
    const [userDoc, nameDoc] = await Promise.all([
      transaction.get(userRef),
      transaction.get(nameRef),
    ]);
    if (nameDoc.exists && nameDoc.data().uid !== uid) {
      throw new HttpsError(
        "already-exists",
        "Esse nome de jogador já está sendo usado.",
      );
    }
    const oldKey = userDoc.exists ? userDoc.data().usernameKey : null;
    if (!emailVerified && oldKey && oldKey !== key) {
      throw new HttpsError(
        "permission-denied",
        "Confirme seu e-mail antes de mudar o nome.",
      );
    }
    if (oldKey && oldKey !== key)
      transaction.delete(db.collection("usernames").doc(oldKey));
    transaction.set(nameRef, { uid, username });
    transaction.set(
      userRef,
      { uid, username, usernameKey: key },
      { merge: true },
    );
  });
  return { username };
});

// Valida a pontuação e grava apenas recordes melhores nos placares.
exports.submitScore = onCall({ region: REGION }, async (request) => {
  const uid = verifiedUser(request);
  const { game, score } = request.data || {};
  if (!Object.hasOwn(SCORE_LIMITS, game))
    throw new HttpsError("invalid-argument", "Jogo inválido.");
  if (!Number.isSafeInteger(score) || score < 0 || score > SCORE_LIMITS[game]) {
    throw new HttpsError(
      "invalid-argument",
      "Pontuação inválida para este jogo.",
    );
  }
  const weekKey = currentWeekKey();
  const userRef = db.collection("users").doc(uid);
  const rateRef = db.collection("scoreRateLimits").doc(uid);
  const weeklyRef = db
    .collection("weeklyScores")
    .doc(`${game}_${weekKey}_${uid}`);
  const alltimeRef = db.collection("alltimeScores").doc(`${game}_${uid}`);

  let saved = false;
  await db.runTransaction(async (transaction) => {
    const [userDoc, rateDoc, weeklyDoc, alltimeDoc] = await Promise.all([
      transaction.get(userRef),
      transaction.get(rateRef),
      transaction.get(weeklyRef),
      transaction.get(alltimeRef),
    ]);
    if (!userDoc.exists)
      throw new HttpsError(
        "failed-precondition",
        "Escolha um nome de jogador primeiro.",
      );
    const now = Date.now();
    const last = rateDoc.exists ? rateDoc.data().lastSubmitAt.toMillis() : 0;
    if (now - last < 3000)
      throw new HttpsError(
        "resource-exhausted",
        "Aguarde alguns segundos antes de enviar outra pontuação.",
      );
    const username = userDoc.data().username;
    const row = {
      uid,
      username,
      game,
      score,
      weekKey,
      updatedAt: Timestamp.now(),
    };
    if (!weeklyDoc.exists || score > weeklyDoc.data().score) {
      transaction.set(weeklyRef, row);
      saved = true;
    }
    if (!alltimeDoc.exists || score > alltimeDoc.data().score) {
      transaction.set(alltimeRef, row);
      saved = true;
    }
    transaction.set(rateRef, { lastSubmitAt: Timestamp.now() });
  });
  return { saved, weekKey };
});

// Exclui todos os dados da conta e exige uma autenticação recente.
exports.deleteOwnAccount = onCall({ region: REGION }, async (request) => {
  const uid = authenticatedUser(request);
  const authTime = Number(request.auth.token.auth_time || 0);
  if (!authTime || Date.now() / 1000 - authTime > 300) {
    throw new HttpsError(
      "failed-precondition",
      "Entre novamente na sua conta e tente excluir de novo.",
    );
  }

  const userRef = db.collection("users").doc(uid);
  const userDoc = await userRef.get();
  const usernameKey = userDoc.exists ? userDoc.data().usernameKey : null;
  const usernameRef = usernameKey
    ? db.collection("usernames").doc(usernameKey)
    : null;

  // Remove todas as pontuações e mensagens associadas a esta conta.
  for (const collectionName of ["weeklyScores", "alltimeScores", "feedbacks"]) {
    const records = await db
      .collection(collectionName)
      .where("uid", "==", uid)
      .get();
    for (let start = 0; start < records.docs.length; start += 450) {
      const batch = db.batch();
      records.docs.slice(start, start + 450).forEach((record) => batch.delete(record.ref));
      await batch.commit();
    }
  }

  const batch = db.batch();
  batch.delete(userRef);
  batch.delete(db.collection("scoreRateLimits").doc(uid));
  batch.delete(db.collection("feedbackRateLimits").doc(uid));
  if (usernameRef) {
    const usernameDoc = await usernameRef.get();
    if (usernameDoc.exists && usernameDoc.data().uid === uid) batch.delete(usernameRef);
  }
  await batch.commit();
  await adminAuth.deleteUser(uid);
  return { deleted: true };
});
