<!-- ===================================================================
      NavBar.vue — le menu, à gauche de toutes les pages
     ===================================================================

      Il contient le logo, les liens principaux, la liste dépliable des
      catégories, et le bouton de déconnexion. Trois liens ne sont montrés
      que si la personne connectée est l'administratrice. -->
<template>
    <!-- Sur téléphone, le menu est rangé hors de l'écran ; ce bouton l'amène
         et le renvoie. Sur grand écran il n'existe pas (display: none), le
         menu y étant affiché en permanence. -->
    <button
        type="button"
        class="burger"
        :class="{ actif: menuOuvert }"
        :aria-expanded="menuOuvert"
        aria-controls="menu-principal"
        :aria-label="menuOuvert ? 'Fermer le menu' : 'Ouvrir le menu'"
        @click="menuOuvert = !menuOuvert"
    >
        <!-- Trois barres qui se replient en croix quand le menu est ouvert :
             les deux extrêmes rejoignent le centre et pivotent, celle du
             milieu s'efface. Le bouton étant déjà nommé par aria-label,
             elles n'ont rien à annoncer de leur côté. -->
        <span class="barre" aria-hidden="true"></span>
        <span class="barre" aria-hidden="true"></span>
        <span class="barre" aria-hidden="true"></span>
    </button>

    <!-- Le voile assombrit la page derrière le menu ouvert, et le referme
         au toucher. Il n'est posé que sur téléphone, seul cas où le menu
         recouvre quelque chose. -->
    <div v-if="menuOuvert" class="voile" @click="menuOuvert = false"></div>

    <!-- La classe menu-ouvert n'a d'effet qu'en dessous de 620 px : plus
         haut, la règle @media affiche le menu quoi qu'elle vaille. -->
    <nav id="menu-principal" :class="{ 'menu-ouvert': menuOuvert }">
        <!-- Le logo ouvre le menu. Il n'est volontairement pas cliquable :
             le lien « Accueil » juste en dessous fait déjà ce travail, et
             deux chemins vers la même page se marchent dessus. -->
        <img class="logo" src="/photos/logo-manucrea.png"
             alt="ManuCrea Couture — fait main avec passion" />
        <div class="filet" aria-hidden="true"></div>

        <!-- `RouterLink` remplace `<a href>` : il change la page sans la
             recharger, et se marque tout seul comme actif quand on s'y trouve
             (classe router-link-active, stylée plus bas). -->
        <RouterLink to="/">Accueil</RouterLink>

        <div class="groupe-galerie">
            <!-- « Galerie » ne mène nulle part : elle déplie et replie la
                 liste des catégories, rien d'autre. On regarde donc les
                 créations par catégorie ; pour les voir toutes, la galerie
                 filtrée porte un lien « voir toutes les créations ».

                 C'est un bouton et non un lien, et `aria-expanded` dit aux
                 lecteurs d'écran ce qu'il commande. -->
            <button
                type="button"
                class="lien-galerie"
                :class="{ 'sous-menu-ouvert': ouvert }"
                :aria-expanded="ouvert"
                aria-controls="liste-categories"
                @click="ouvert = !ouvert"
            >
                <span>Galerie</span>
                <!-- Le chevron n'est plus qu'un dessin : c'est le bouton
                     entier qui réagit, et non ce seul coin. Un bouton dans un
                     bouton serait d'ailleurs du HTML invalide. -->
                <span class="chevron" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                         stroke-linecap="round" stroke-linejoin="round" :class="{ pivote: ouvert }">
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </span>
            </button>

            <!-- La liste des catégories, affichée seulement quand le menu est déplié. -->
            <div v-if="ouvert" id="liste-categories" class="sous-menu">
                <RouterLink to="/categories" class="categorie categorie-toutes">
                    <span class="nom">Toutes les catégories</span>
                </RouterLink>

                <!-- `v-for` répète cet élément pour chaque catégorie. `:key` donne à Vue
                     un repère stable pour suivre chaque ligne quand la liste change.
                     Le `:to` construit le lien /galerie?categorie=... , qui est lu par
                     GalerieView pour filtrer les créations affichées. -->
                <RouterLink
                    v-for="c in categories"
                    :key="c.nom"
                    :to="{ path: '/galerie', query: { categorie: c.nom } }"
                    class="categorie"
                    :class="{ actif: categorieActive === c.nom, masquee: !c.visible }"
                    :title="c.visible ? c.nom : `${c.nom} — masquée aux autres membres`"
                >
                    <span class="nom">
                        <!-- Œil barré : seule l'administratrice reçoit les
                             catégories masquées, l'icône lui rappelle
                             lesquelles ne sont pas publiques. -->
                        <svg v-if="!c.visible" class="oeil" viewBox="0 0 24 24" fill="none"
                             stroke="currentColor" stroke-width="2" stroke-linecap="round"
                             stroke-linejoin="round" aria-hidden="true">
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                            <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                        {{ c.nom }}
                    </span>
                    <span class="nombre">{{ c.nombre }}</span>
                </RouterLink>

                <!-- Entrée « Non classées », affichée seulement s'il en existe. -->
                <RouterLink
                    v-if="sansCategorie > 0"
                    :to="{ path: '/galerie', query: { categorie: 'sans' } }"
                    class="categorie"
                    :class="{ actif: categorieActive === 'sans' }"
                >
                    <span class="nom nom-sans">Non classées</span>
                    <span class="nombre">{{ sansCategorie }}</span>
                </RouterLink>

                <p v-if="!categories.length && !sansCategorie" class="vide">
                    Aucune catégorie
                </p>
            </div>
        </div>

        <!-- Sous les catégories, et hors du groupe « Galerie » : les projets
             en cours ne sont pas une catégorie de plus, mais l'autre versant
             de l'album — ce qui se fait, à côté de ce qui est fini.

             Réservé aux membres : le serveur ne les donne pas aux autres,
             et montrer l'entrée ne mènerait qu'à la page de connexion. -->
        <RouterLink v-if="estConnecte" to="/projets">Projets en cours</RouterLink>

        <!-- D'où viennent les modèles : livres, magazines, sites, et le
             nombre de projets tirés de chacun. -->
        <RouterLink to="/supports">Supports utilisés</RouterLink>

        <!-- Réservé à l'administratrice. Cacher un lien n'est qu'un confort :
             c'est le serveur qui refuse pour de bon (voir adminSeulement). -->
        <RouterLink v-if="estAdmin" to="/ajouter">Ajouter</RouterLink>
        <RouterLink v-if="estAdmin" to="/statistiques">Fréquentation</RouterLink>

        <!-- Seule entrée encore réservée : elle ne regarde que son
             titulaire, et n'aurait aucun sens sans compte. -->
        <RouterLink v-if="estConnecte" to="/compte">Compte</RouterLink>

        <!-- `margin-top: auto` pousse l'un ou l'autre en bas, quel que soit
             le nombre de liens au-dessus. Même dessin, même place : seule
             la flèche change de sens, et sort au lieu d'entrer. -->
        <button v-if="estConnecte" type="button" class="bas-du-menu" @click="seDeconnecter">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Déconnexion
        </button>
        <RouterLink v-else to="/login" class="bas-du-menu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
            </svg>
            Se connecter
        </RouterLink>
    </nav>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { estAdmin, estConnecte, deconnecter, categories, sansCategorie, chargerCategories } from '../stores/auth.js'

// `useRoute` donne la page courante (son chemin, ses paramètres) ;
// `useRouter` sert à en changer par le code.
const route  = useRoute()
const router = useRouter()

// La catégorie lue dans l'adresse, pour surligner la bonne ligne.
const categorieActive = computed(() => route.query.categorie || null)
// Déplié d'emblée si on arrive déjà sur une catégorie.
const ouvert = ref(!!route.query.categorie)

// Menu amené à l'écran ou non — sur téléphone uniquement. À ne pas
// confondre avec `ouvert` juste au-dessus, qui ne concerne que la liste
// des catégories, et vaut sur toutes les tailles d'écran.
const menuOuvert = ref(false)

// `onMounted` : à exécuter une fois que le composant est affiché.
// C'est le moment habituel pour aller chercher des données. Les
// catégories se demandent sans compte : le serveur répond à tous, en
// taisant seulement les masquées.
onMounted(chargerCategories)

// La liste change quand une création est ajoutée, modifiée ou supprimée.
// Se connecter la change aussi : l'administratrice y gagne les
// catégories masquées, que ce même appel va chercher.
watch(() => route.fullPath, chargerCategories)

// Toute navigation referme le menu : sur téléphone il couvre la page, et
// le laisser ouvert masquerait l'écran qu'on vient justement de demander.
watch(() => route.fullPath, () => { menuOuvert.value = false })

// Échap referme le menu, comme n'importe quelle fenêtre superposée.
function surTouche(evenement) {
    if (evenement.key === 'Escape') menuOuvert.value = false
}

// Repasser en grand écran remet la valeur à zéro. Sans cela, un menu
// laissé ouvert en portrait, puis basculé en paysage — où il redevient
// permanent — reviendrait ouvert au retour en portrait.
const grandEcran = window.matchMedia('(min-width: 621px)')
function surLargeur(evenement) {
    if (evenement.matches) menuOuvert.value = false
}

// Ces deux écouteurs sont posés sur la fenêtre, hors du composant : il
// faut donc les retirer quand il disparaît, sans quoi ils s'accumulent.
onMounted(() => {
    window.addEventListener('keydown', surTouche)
    grandEcran.addEventListener('change', surLargeur)
})
onUnmounted(() => {
    window.removeEventListener('keydown', surTouche)
    grandEcran.removeEventListener('change', surLargeur)
})

// Se déconnecter ramène à l'accueil, et non au formulaire de connexion.
// Tant que l'album était fermé, il n'y avait nulle part où aller ; il est
// ouvert désormais, et on continue de le regarder en visiteur. Proposer
// de se reconnecter aussitôt qu'on vient de partir avait quelque chose
// d'absurde — le menu garde « Se connecter » en bas pour qui le veut.
function seDeconnecter() {
    deconnecter()
    router.push('/')
}
</script>

<style scoped>
/* Le menu est une colonne fixée à gauche, sur toute la hauteur.
   `overflow-y: auto` lui permet de défiler seul quand les catégories
   sont nombreuses.

   La hauteur est donnée deux fois, et ce n'est pas une maladresse.
   `100vh` vaut, sur les navigateurs de téléphone, la hauteur de l'écran
   barres d'outils RÉTRACTÉES : le menu s'étend alors sous la barre de
   Safari, et ce qui se trouve tout en bas — « Se connecter », marqué
   `margin-top: auto` — tombe dans cette zone cachée. Le contenu étant
   plus court que le conteneur, rien ne défile, et le bouton devient
   inatteignable.

   `100dvh` suit la hauteur réellement visible, barres comprises. La
   première ligne reste pour les navigateurs qui l'ignorent, la seconde
   l'emporte partout ailleurs.

   Le dégradé, à peine perceptible, évite l'aplat un peu dur d'une
   couleur unie sur une bande aussi haute. Les deux tons sont ceux du
   logo, assombris pour que le texte blanc reste lisible par-dessus.
   */
nav {
    position: fixed;
    top: 0;
    left: 0;
    width: 190px;
    height: 100vh;
    height: 100dvh;
    background: linear-gradient(180deg, #7c5450 0%, #5e403d 100%);
    padding: 22px 14px 28px;
    z-index: 1000;
    display: flex;
    flex-direction: column;
    gap: 14px;
    overflow-y: auto;
    /* Barre de défilement discrète : la barre système, claire et large,
       trancherait sur le fond sombre. */
    scrollbar-width: thin;
    scrollbar-color: rgba(255,255,255,0.3) transparent;
}
nav::-webkit-scrollbar { width: 6px; }
nav::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.28); border-radius: 3px; }

/* Le logo est carré, sur fond crème : le `border-radius` le ramène au
   rond de son propre dessin, et ne rogne que les coins, restés vides.
   `flex-shrink: 0` l'empêche d'être écrasé quand les catégories sont
   assez nombreuses pour remplir la colonne. */
.logo {
    display: block;
    width: 128px;
    height: 128px;
    margin: 0 auto;
    border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.5);
    box-shadow: 0 6px 18px rgba(0,0,0,0.3);
    flex-shrink: 0;
}
/* Filet dégradé : il sépare le logo des liens sans poser un trait net
   d'un bord à l'autre, qui ferait lourd. */
.filet {
    height: 1px;
    margin: 2px 2px 4px;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
    flex-shrink: 0;
}

/* Le `>` ne vise que les liens directs du menu, pas ceux du sous-menu. */
nav > a {
    color: #f8efec;
    text-decoration: none;
    font-size: 0.95rem;
    letter-spacing: 0.01em;
    padding: 10px 12px;
    border-radius: 8px;
    transition: background 0.2s, box-shadow 0.2s;
}
nav > a:hover { background-color: rgba(255,255,255,0.14); }
/* Le liseré clair à gauche marque la page courante plus franchement que
   le seul fond, qui reste discret sur ce dégradé. */
nav > a.router-link-active {
    background-color: rgba(255,255,255,0.22);
    font-weight: 600;
    color: #fff;
    box-shadow: inset 3px 0 0 #e8c3bc;
}

.groupe-galerie { display: flex; flex-direction: column; gap: 4px; }
/* Un bouton, et non plus un lien : d'où les remises à zéro du fond, de
   la bordure et de la police, qu'un navigateur impose d'office aux
   boutons et qui le feraient jurer au milieu des autres entrées. */
.lien-galerie {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    width: 100%;
    background: none;
    border: none;
    color: #f8efec;
    font-family: inherit;
    font-size: 0.95rem;
    letter-spacing: 0.01em;
    text-align: left;
    cursor: pointer;
    padding: 10px 6px 10px 12px;
    border-radius: 8px;
    transition: background 0.2s, box-shadow 0.2s;
}
.lien-galerie:hover { background-color: rgba(255,255,255,0.14); }
/* Le fond reste marqué tant que la liste est dépliée : il rattache les
   catégories à l'entrée qui les commande. Cette classe remplace le
   surlignage de page courante, qui n'a plus de sens sur un bouton. */
.lien-galerie.sous-menu-ouvert { background-color: rgba(255,255,255,0.14); }

/* Simple boîte autour du chevron : il ne se clique plus tout seul. */
.chevron {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    flex-shrink: 0;
}
.chevron svg { width: 14px; height: 14px; transition: transform 0.2s; }
.chevron svg.pivote { transform: rotate(180deg); }

/* Le trait vertical clair à gauche rattache visuellement les catégories au lien Galerie. */
.sous-menu {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-left: 10px;
    border-left: 2px solid rgba(255,255,255,0.25);
    margin-left: 6px;
}
.categorie {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    color: rgba(255,255,255,0.88);
    text-decoration: none;
    font-size: 0.83rem;
    padding: 7px 8px;
    border-radius: 6px;
    transition: background 0.2s, color 0.2s;
}
.categorie:hover { background-color: rgba(255,255,255,0.14); color: white; }
.categorie.actif {
    background-color: rgba(255,255,255,0.22);
    color: white;
    font-weight: 600;
    box-shadow: inset 3px 0 0 #e8c3bc;
}
.nom { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.categorie.masquee .nom { opacity: 0.75; }
.oeil {
    width: 12px;
    height: 12px;
    vertical-align: -1px;
    margin-right: 3px;
    flex-shrink: 0;
}
/* Entrée d'en-tête : séparée des catégories elles-mêmes. */
.categorie-toutes {
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    padding-bottom: 8px;
    margin-bottom: 4px;
    border-bottom: 1px solid rgba(255,255,255,0.22);
    border-radius: 6px 6px 0 0;
}
.categorie-toutes .nom { white-space: normal; line-height: 1.3; }
.nom-sans { font-style: italic; opacity: 0.85; }
.nombre {
    font-size: 0.72rem;
    background: rgba(0,0,0,0.22);
    padding: 1px 6px;
    border-radius: 10px;
    flex-shrink: 0;
}
.vide {
    font-size: 0.78rem;
    color: rgba(255,255,255,0.65);
    font-style: italic;
    padding: 6px 8px;
}

/* `margin-top: auto` pousse cette entrée tout en bas de la colonne.
   Elle est un bouton quand on est connecté (« Déconnexion », qui agit
   sur place) et un lien sinon (« Se connecter », qui mène ailleurs) :
   d'où les remises à zéro qui valent pour les deux, et le
   `text-decoration` que réclame le lien. */
.bas-du-menu {
    margin-top: auto;
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 10px 12px;
    background: none;
    border: 1px solid rgba(255, 255, 255, 0.35);
    border-radius: 8px;
    color: white;
    font-family: inherit;
    font-size: 0.9rem;
    text-align: left;
    text-decoration: none;
    cursor: pointer;
    transition: background 0.2s, border-color 0.2s;
}
.bas-du-menu:hover {
    background-color: rgba(255, 255, 255, 0.15);
    border-color: rgba(255, 255, 255, 0.6);
}
.bas-du-menu svg { width: 17px; height: 17px; flex-shrink: 0; }


/* ===================================================================
   Téléphone : le menu devient amovible
   ===================================================================

   Une colonne fixe de 190 px prendrait la moitié d'un écran de
   téléphone. En dessous de 620 px — le seuil déjà employé par
   StatistiquesView — le menu se range donc hors cadre, à gauche, et le
   bouton ci-dessous le fait glisser.

   Le décalage du contenu disparaît de son côté dans App.vue, au même
   seuil : les deux règles vont ensemble et doivent changer ensemble. */

/* Le bouton d'ouverture. `display: none` par défaut : il n'apparaît que
   sur téléphone, dans la règle @media plus bas. Son z-index le place
   au-dessus du menu amené, car il sert alors à le refermer. Mêmes
   teintes que le bouton retour, dont il devient le voisin immédiat. */
.burger {
    display: none;
    position: fixed;
    top: 10px;
    left: 12px;
    z-index: 1100;
    width: 48px;
    height: 48px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 0;
    background: #8e5c56;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0,0,0,0.25);
}
.barre {
    width: 22px;
    height: 2.5px;
    border-radius: 2px;
    background: #fff;
    transition: transform 0.25s, opacity 0.2s;
}
/* La croix : 7,5 px = l'épaisseur d'une barre (2,5) plus l'écart (5),
   soit exactement ce qu'il faut aux deux barres extrêmes pour rejoindre
   celle du milieu avant de pivoter. */
.burger.actif .barre:nth-child(1) { transform: translateY(7.5px) rotate(45deg); }
.burger.actif .barre:nth-child(2) { opacity: 0; }
.burger.actif .barre:nth-child(3) { transform: translateY(-7.5px) rotate(-45deg); }

@media (max-width: 620px) {
    .burger { display: flex; }

    nav {
        /* 82 % de la largeur, sans dépasser 280 px : en laissant voir un
           bord de la page, le menu se montre posé par-dessus, et non
           comme un écran de plus dont il faudrait revenir. */
        width: 82vw;
        max-width: 280px;
        transform: translateX(-100%);
        box-shadow: 4px 0 24px rgba(0,0,0,0.35);
        /* `visibility` retire le menu fermé du parcours au clavier et des
           lecteurs d'écran : hors cadre, il resterait sinon atteignable.
           Le délai la laisse agir une fois le glissement terminé. */
        visibility: hidden;
        transition: transform 0.28s ease, visibility 0s linear 0.28s;
        /* Le défilement du menu ne se propage pas à la page derrière. */
        overscroll-behavior: contain;
        /* Au-dessus du voile, lui-même au-dessus du bouton retour (999). */
        z-index: 1060;
    }
    nav.menu-ouvert {
        transform: translateX(0);
        visibility: visible;
        transition: transform 0.28s ease, visibility 0s;
    }

    /* Sur un écran étroit, 128 px repousseraient les liens trop bas. */
    .logo { width: 96px; height: 96px; }

    .voile {
        position: fixed;
        inset: 0;
        background: rgba(40, 26, 24, 0.5);
        z-index: 1050;
        /* Empêche la page de défiler sous le doigt : sans cela le contenu
           glisserait derrière un menu pourtant ouvert. */
        touch-action: none;
    }
}

/* Réglage système « animations réduites » : le menu prend sa place sans
   glisser, et les barres passent en croix sans pivoter. */
@media (prefers-reduced-motion: reduce) {
    nav, .barre { transition: none; }
}
</style>
