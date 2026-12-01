// Identifica o app Web JPPPD no Firebase; esses valores não são credenciais administrativas.
export const firebaseConfig = {
  apiKey: 'AIzaSyDhEOzRBt98IZbFoFmcelBBvJP1E4FO77M',
  authDomain: 'jppd-21838.firebaseapp.com',
  projectId: 'jppd-21838',
  appId: '1:198311590064:web:9c2235cff04801793fa375',
};

// Confirma que todos os campos necessários para inicializar o app foram preenchidos.
export const firebaseConfigured = Object.values(firebaseConfig).every(value => typeof value === 'string' && value.trim());
