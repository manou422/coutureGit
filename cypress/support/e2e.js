// ===================================================================
//  cypress/support/e2e.js — chargé avant chaque fichier de test
// ===================================================================
//
//  C'est l'endroit prévu pour ce qui doit valoir partout : les
//  commandes maison, et les réglages communs à tous les tests.

import './commands.js'

// Le site range son jeton de session dans le sessionStorage. Cypress
// vide les cookies entre deux tests, mais pas les rangements du
// navigateur : sans ce nettoyage, un test partirait connecté parce que
// le précédent l'était, et passerait pour de mauvaises raisons.
//
// Le localStorage est vidé lui aussi, bien que le site n'y écrive plus :
// il a pu en rester d'anciennes sessions, et un test ne doit pas
// dépendre de ce qui traîne.
beforeEach(() => {
    cy.clearAllSessionStorage()
    cy.clearLocalStorage()
})
