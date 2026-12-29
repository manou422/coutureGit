// ===================================================================
//  main.js — le démarrage du site (« le front »)
// ===================================================================
//
//  Ce fichier fait trois choses :
//    1. il déclare le plan du site : quelle adresse affiche quel écran ;
//    2. il pose les règles d'accès (page réservée aux connectés, ou à
//       l'administratrice) ;
//    3. il démarre l'application Vue.
//
//  Chaque écran est un fichier de views/ ; chaque fichier .vue contient
//  son affichage (template), son code (script) et son style.
//
//  Vue d'ensemble du projet : voir README.md à la racine.
import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import { assurerSynchro } from './stores/auth.js'
import HomeView from './views/HomeView.vue'
import GalerieView from './views/GalerieView.vue'
import CategoriesView from './views/CategoriesView.vue'
import ProjetsView from './views/ProjetsView.vue'
import SupportsView from './views/SupportsView.vue'
import StatistiquesView from './views/StatistiquesView.vue'
import DescriptionView from './views/DescriptionView.vue'
import AjouterView from './views/AjouterView.vue'
import ModifierView from './views/ModifierView.vue'
import LoginView from './views/LoginView.vue'
import InscriptionView from './views/InscriptionView.vue'
import CompteView from './views/CompteView.vue'
import MotDePasseOublieView from './views/MotDePasseOublieView.vue'
import ReinitialiserView from './views/ReinitialiserView.vue'


// Le routeur : la table de correspondance entre adresses et écrans.
//
// `createWebHistory` donne de vraies adresses (/galerie et non /#/galerie).
// C'est ce qui oblige le serveur à renvoyer index.html sur toute adresse
// inconnue — voir la dernière route de server.js.
//
// `meta` est un fourre-tout libre attaché à la route ; il est relu juste
// en dessous, dans beforeEach :
//   requiresAuth : il faut être connecté
//   adminOnly    : réservé à l'administratrice
// Les quatre premières routes en sont dépourvues : ce sont les seules
// pages accessibles sans compte.
const router = createRouter({
    history: createWebHistory(),
    routes: [
        { path: '/login',           component: LoginView },
        { path: '/inscription',        component: InscriptionView },
        { path: '/mot-de-passe-oublie', component: MotDePasseOublieView },
        { path: '/reinitialiser/:token', component: ReinitialiserView },
        // L'accueil est ouvert à tous : c'est la vitrine. Elle ne montre
        // qu'un titre et un dessin livré avec le site — aucune création,
        // rien qui vienne de la base. Qui arrive sans compte y est
        // accueilli, et le menu lui propose de se connecter.
        { path: '/',                component: HomeView },
        // La galerie et les catégories sont ouvertes : l'album se regarde
        // sans compte. Le serveur n'en montre pour autant que la partie
        // publiée — créations terminées, catégories visibles (voir
        // filtreVisibilite). Ajouter et modifier restent réservés.
        { path: '/galerie',         component: GalerieView },
        { path: '/categories',      component: CategoriesView },
        // Les projets en cours demandent un compte : la vitrine montre ce
        // qui est fini, ce qui se fabrique reste entre nous. Les
        // supports, eux, sont ouverts — savoir d'où viennent les
        // modèles n'apprend rien de privé.
        { path: '/projets',         component: ProjetsView,     meta: { requiresAuth: true } },
        { path: '/supports',        component: SupportsView },
        { path: '/statistiques',    component: StatistiquesView, meta: { requiresAuth: true, adminOnly: true } },
        { path: '/description/:id', component: DescriptionView },
        { path: '/ajouter',         component: AjouterView,     meta: { requiresAuth: true, adminOnly: true } },
        { path: '/modifier/:id',    component: ModifierView,    meta: { requiresAuth: true, adminOnly: true } },
        { path: '/compte',          component: CompteView,      meta: { requiresAuth: true } },
    ]
})


// « Garde de navigation » : cette fonction est appelée avant CHAQUE
// changement de page. Elle peut laisser passer (ne rien renvoyer) ou
// détourner vers une autre adresse (renvoyer un chemin).
//
// C'est un confort d'affichage, pas une sécurité : c'est le serveur qui
// refuse pour de bon (`authentifier` / `adminSeulement`). Ici, on évite
// simplement d'afficher une page vide à qui n'y a pas droit.
router.beforeEach(async (to) => {
    // Resynchronise le profil (donc le rôle) depuis le serveur au premier
    // chargement : ce que l'onglet a gardé peut être périmé. C'est fait même
    // pour une page ouverte, car c'est ce profil qui décide du menu —
    // le menu complet, ou le seul « Se connecter ». Sans jeton, l'appel
    // ne part pas : un visiteur n'attend rien.
    const utilisateur = await assurerSynchro()

    if (!to.meta.requiresAuth) return  // page ouverte : rien à vérifier

    if (!utilisateur) return '/login'

    // Connecté mais pas administratrice : on renvoie à l'accueil.
    if (to.meta.adminOnly && utilisateur.type !== 'admin') return '/'
})


// Crée l'application à partir de App.vue, lui branche le routeur, et
// l'installe dans le <div id="app"> de index.html.
createApp(App).use(router).mount('#app')
