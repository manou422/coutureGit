<!-- ===================================================================
      HomeView.vue — la page d'accueil
     ===================================================================

      C'est la vitrine : la première chose que voit quelqu'un qui arrive
      par le lien, sans compte. Elle reprend la présentation du site
      vitrine — un bandeau avec le logo et le nom de l'atelier, puis les
      catégories en cartes.

      Les catégories viennent du serveur, comme dans le menu : elles
      portent déjà leur nombre de créations, et le même store les sert
      aux deux endroits. Une catégorie masquée n'arrive qu'à
      l'administratrice, qui la reconnaît à son étiquette. -->
<template>
    <div class="accueil">
        <section class="hero">
            <img class="logo" src="/photos/logo-manucrea.png" width="190" height="190"
                 alt="ManuCrea Couture — fait main avec passion" />
            <p class="surtitre">Atelier couture · fait main avec passion</p>
            <h1>ManuCrea Couture</h1>
            <div class="actions">
                <RouterLink to="/galerie" class="btn">Voir les créations</RouterLink>
                <RouterLink to="/categories" class="btn btn-ligne">Toutes les catégories</RouterLink>
            </div>
        </section>

        <!-- La section ne paraît que s'il y a de quoi la remplir : un
             titre suivi du vide ferait moins bonne impression que rien. -->
        <section v-if="categories.length || sansCategorie" class="section">
            <h2 class="titre-section">Les familles de créations</h2>
            <p class="sous-titre">Choisissez une catégorie pour découvrir les pièces.</p>

            <div class="familles">
                <RouterLink
                    v-for="c in categories"
                    :key="c.nom"
                    :to="{ path: '/galerie', query: { categorie: c.nom } }"
                    class="famille"
                >
                    <h3>
                        {{ c.nom }}
                        <!-- Rappel visible d'elle seule : les autres ne reçoivent
                             pas cette catégorie, elle ne paraît donc jamais ici. -->
                        <span v-if="!c.visible" class="masquee">Masquée</span>
                    </h3>
                    <span class="nombre">
                        {{ c.nombre }} création{{ c.nombre > 1 ? 's' : '' }} →
                    </span>
                </RouterLink>

                <!-- Les créations qu'aucune catégorie ne réclame, s'il en reste. -->
                <RouterLink
                    v-if="sansCategorie"
                    :to="{ path: '/galerie', query: { categorie: 'sans' } }"
                    class="famille"
                >
                    <h3>Non classées</h3>
                    <span class="nombre">
                        {{ sansCategorie }} création{{ sansCategorie > 1 ? 's' : '' }} →
                    </span>
                </RouterLink>
            </div>
        </section>
    </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { categories, sansCategorie, chargerCategories } from '../stores/auth.js'

// Le menu les demande déjà de son côté, et la liste est partagée : cet
// appel ne sert qu'à rendre la page autonome, si elle devait un jour
// s'afficher sans lui.
onMounted(chargerCategories)
</script>

<style scoped>
/* « scoped » : ces règles ne valent que pour ce fichier. Les polices et
   les teintes sont celles du site vitrine, dont cette page reprend la
   présentation — elles ne débordent donc pas sur le reste de l'album,
   resté à son habillage d'origine.

   Les couleurs sont écrites en clair plutôt qu'en variables : des
   variables définies ici ne vaudraient que pour ce fichier, et les
   déclarer sur `:root` les répandrait partout, ce qu'on ne veut pas. */
.accueil {
    font-family: "Nunito Sans", system-ui, sans-serif;
    color: #4d3a38;
    line-height: 1.6;
}

/* --- Le bandeau --- */
.hero {
    max-width: 800px;
    margin: 0 auto;
    padding: 4rem 1.25rem 2rem;
    text-align: center;
}
.logo {
    width: 190px;
    height: 190px;
    margin: 0 auto 1.5rem;
    border-radius: 50%;
    aspect-ratio: 1;
    object-fit: cover;
    box-shadow: 0 6px 20px rgba(77, 58, 56, 0.08);
}
.surtitre {
    text-transform: uppercase;
    letter-spacing: 0.15em;
    font-size: 0.8rem;
    color: #b06e64;
    font-weight: 700;
    margin: 0 0 0.5rem;
}
/* `clamp` fait suivre la taille à la largeur de l'écran, entre un
   plancher et un plafond : le nom tient ainsi sur une seule ligne du
   téléphone au grand écran, sans règle @media. */
h1 {
    font-family: "Fraunces", Georgia, serif;
    font-weight: 600;
    line-height: 1.2;
    margin: 0;
    font-size: clamp(1.8rem, 7.5vw, 3.4rem);
    white-space: nowrap;
}
.actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.8rem;
    justify-content: center;
    margin-top: 2.5rem;
}

/* --- Les deux boutons --- */
.btn {
    display: inline-block;
    background: #b06e64;
    color: #fff;
    border: 2px solid #b06e64;
    border-radius: 999px;
    padding: 0.75em 1.5em;
    font: 700 1rem "Nunito Sans", system-ui, sans-serif;
    text-decoration: none;
    cursor: pointer;
    transition: background 0.2s, transform 0.2s;
}
.btn:hover {
    background: #8c4f47;
    border-color: #8c4f47;
    transform: translateY(-1px);
}
/* Le second bouton se contente de son contour : deux pleins côte à côte
   se disputeraient l'attention, et le premier doit l'emporter. */
.btn-ligne { background: transparent; color: #8c4f47; }
.btn-ligne:hover { color: #fff; }

/* --- Les cartes de catégories --- */
.section {
    max-width: 1100px;
    margin: 0 auto;
    padding: 4rem 1.25rem;
}
.titre-section {
    font-family: "Fraunces", Georgia, serif;
    font-weight: 600;
    line-height: 1.2;
    margin: 0;
    font-size: clamp(1.8rem, 4vw, 2.4rem);
    text-align: center;
}
/* Un petit trait pointillé sous le titre, en guise de couture. */
.titre-section::after {
    content: "";
    display: block;
    width: 60px;
    margin: 0.7rem auto 0;
    border-top: 3px dashed #b06e64;
}
.sous-titre {
    text-align: center;
    color: #7f6662;
    margin: 0.8rem 0 2rem;
}
/* `auto-fill` avec `minmax` place autant de colonnes de 220 px minimum
   que la largeur le permet : le nombre s'ajuste seul. */
.familles {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 1.5rem;
}
.famille {
    background: #fbf7f4;
    border-radius: 14px;
    border-top: 4px solid #b06e64;
    box-shadow: 0 6px 20px rgba(77, 58, 56, 0.08);
    padding: 1rem 1.1rem 1.25rem;
    text-decoration: none;
    color: inherit;
    overflow: hidden;
    transition: transform 0.25s;
}
.famille:hover { transform: translateY(-4px); }
.famille h3 {
    font-family: "Fraunces", Georgia, serif;
    font-weight: 600;
    line-height: 1.2;
    margin: 0 0 0.6rem;
    font-size: 1.3rem;
}
.nombre {
    color: #8c4f47;
    font-weight: 700;
    font-size: 0.9rem;
}
.masquee {
    display: inline-block;
    vertical-align: middle;
    margin-left: 6px;
    padding: 2px 8px;
    border-radius: 12px;
    background: #f0e6fb;
    color: #6b3fa0;
    font-family: "Nunito Sans", system-ui, sans-serif;
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.02em;
    text-transform: uppercase;
}

/* Sur écran étroit, le bouton d'ouverture du menu flotte en haut à
   gauche. Cette page est la seule à commencer aussi haut : on lui dégage
   la place, sans quoi le bouton couvrirait le logo. Le seuil est celui
   de NavBar.vue, et doit le suivre. */
@media (max-width: 980px) {
    .hero { padding-top: 5rem; }
    .logo { width: 140px; height: 140px; margin-bottom: 1.25rem; }
    .familles { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 1rem; }
    .section { padding: 3rem 1.25rem; }
}
</style>
