// ===================================================================
//  navigation.cy.js — le menu et le passage d'un écran à l'autre
// ===================================================================
//
//  Tout ce fichier demande d'être connecté : les pages visées sont
//  protégées par la garde du routeur. Sans identifiants dans le .env,
//  il se saute entièrement.

describe('Menu et navigation', () => {

    beforeEach(function () {
        cy.identifiantsUtilisables().then((ok) => { if (!ok) this.skip() })
        cy.connexion()
        cy.visit('/')
    })

    it('montre le logo en tête du menu', () => {
        cy.get('nav .logo')
            .should('be.visible')
            .and('have.attr', 'src', '/photos/logo-manucrea.png')
        // Une image porteuse de sens doit avoir un texte de remplacement :
        // c'est ce que lit une personne qui n'y voit pas.
        cy.get('nav .logo').should('have.attr', 'alt').and('not.be.empty')
    })

    it('charge réellement le logo, sans erreur 404', () => {
        // `naturalWidth` vaut 0 quand le navigateur n'a pas pu charger
        // l'image : l'attribut src peut être juste et le fichier absent.
        cy.get('nav .logo').should(($img) => {
            expect($img[0].naturalWidth).to.be.greaterThan(0)
        })
    })

    it('déplie la liste des catégories sans quitter la page', () => {
        // « Galerie » n'est plus un lien : elle ouvre la liste, et rien
        // d'autre. Les créations se regardent par catégorie.
        cy.get('nav').contains('Galerie').click()
        cy.location('pathname').should('eq', '/')
        cy.get('.sous-menu').should('be.visible')
        cy.get('.lien-galerie').should('have.attr', 'aria-expanded', 'true')
    })

    it('déplie et replie la liste des catégories', () => {
        cy.get('nav').contains('Galerie').click()
        cy.get('.sous-menu').should('be.visible')
        cy.get('.chevron').click()
        cy.get('.sous-menu').should('not.exist')
    })

    it('referme la liste quand on suit un de ses liens', () => {
        // Depuis que la barre est en haut, le volet tombe PAR-DESSUS la
        // page : le laisser ouvert masquerait l'écran qu'on vient
        // justement de demander.
        cy.get('nav').contains('Galerie').click()
        cy.get('.sous-menu').should('be.visible')
        cy.get('.sous-menu').contains('Toutes les catégories').click()
        cy.location('pathname').should('eq', '/categories')
        cy.get('.sous-menu').should('not.exist')
    })

    it('donne accès au compte', () => {
        cy.get('nav').contains('Compte').click()
        cy.location('pathname').should('eq', '/compte')
    })
})


describe('Page d\'accueil', () => {

    beforeEach(function () {
        cy.identifiantsUtilisables().then((ok) => { if (!ok) this.skip() })
        cy.connexion()
        cy.visit('/')
    })

    it('affiche le logo du bandeau, sans erreur 404', () => {
        // `naturalWidth` vaut 0 quand le navigateur n'a pas pu charger
        // l'image : l'attribut src peut être juste et le fichier absent.
        cy.get('.hero .logo')
            .should('be.visible')
            .and('have.attr', 'src', '/photos/logo-manucrea.png')
            .and(($img) => {
                expect($img[0].naturalWidth).to.be.greaterThan(0)
            })
    })

    it('mène à la galerie par le bouton du bandeau', () => {
        cy.get('.hero').contains('Voir les créations').click()
        cy.location('pathname').should('eq', '/galerie')
    })

    it('montre une carte par catégorie, avec son compteur', () => {
        // Les cartes viennent du serveur, comme les entrées du menu :
        // leur nombre doit suivre celui de la liste dépliable.
        cy.get('.famille').should('have.length.at.least', 1)
        cy.get('.famille .nombre').first().should('contain', 'création')
    })
})
