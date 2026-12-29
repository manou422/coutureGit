<!-- ===================================================================
      AjouterView.vue — le formulaire d'ajout d'une création
     ===================================================================

      Réservé à l'administratrice (le routeur et le serveur le vérifient
      tous les deux). Les photos choisies sont réduites par le navigateur
      avant d'être envoyées, et prévisualisées en attendant. -->
<template>
    <div class="ajouter">
        <h1>Ajouter une création</h1>

        <!-- `@submit.prevent` : au moment de valider, exécute `soumettre` et
             `prevent` annule le comportement normal du navigateur, qui serait de
             recharger la page. -->
        <form @submit.prevent="soumettre" class="formulaire">
            <div class="champ">
                <label>Titre</label>
                <!-- `v-model` relie le champ à la variable : ce que la personne tape est
                     aussitôt dans `titre`, et l'inverse est vrai aussi. -->
                <input v-model="titre" type="text" placeholder="Nom de la création" required />
            </div>

            <div class="champ">
                <label>Catégorie <span class="optionnel">(facultatif)</span></label>
                <input v-model="categorie" type="text" list="categories-existantes"
                       placeholder="Pochons, Trousses, Sacs..." maxlength="100" />
                <!-- Une `datalist` propose les catégories déjà créées en suggestion, tout
                     en laissant la possibilité d'en taper une nouvelle. -->
                <datalist id="categories-existantes">
                    <option v-for="c in categories" :key="c.nom" :value="c.nom" />
                </datalist>
                <p v-if="categorieMasquee" class="avertissement">
                    Cette catégorie est masquée : la création ne sera visible que par vous,
                    jusqu'à ce que vous rendiez la catégorie visible.
                </p>
                <p class="poids">Choisissez une catégorie existante ou tapez-en une nouvelle.</p>
            </div>

            <!-- Cochée, la création part sur la page « Projets en cours » au
                 lieu de la galerie. Elle y reste jusqu'à ce que la case soit
                 décochée depuis « Modifier ». -->
            <div class="champ">
                <label class="case">
                    <input v-model="enCours" type="checkbox" />
                    Projet en cours — la création s'affichera sur la page
                    « Projets en cours », et non dans la galerie, jusqu'à ce
                    que vous la déclariez terminée.
                </label>
            </div>


            <!-- D'où vient le modèle : un livre, un magazine, un site. La
                 liste est celle de la page « Supports utilisés » ; elle
                 reste vide tant qu'aucun support n'y a été ajouté. -->
            <div class="champ">
                <label>Support utilisé <span class="optionnel">(facultatif)</span></label>
                <select v-model="supportId" class="champ-support">
                    <option :value="null">Aucun</option>
                    <option v-for="s in supports" :key="s.id" :value="s.id">
                        {{ s.nom }} — {{ libelleDuType(s.type) }}
                    </option>
                </select>
                <p v-if="!supports.length" class="poids">
                    Aucun support enregistré pour l'instant. Vous pouvez en ajouter
                    depuis la page « Supports utilisés ».
                </p>
            </div>

            <div class="champ">
                <label>Description</label>
                <textarea v-model="description" placeholder="Décrivez votre création..." rows="4"></textarea>
            </div>

            <div class="champ">
                <label>Photos
                    <span class="optionnel">
                        {{ enCours ? '(facultatives pour un projet en cours)'
                                   : '(plusieurs possibles, 12 au maximum)' }}
                    </span>
                </label>
                <!-- `multiple` autorise plusieurs fichiers d'un coup ; `accept` filtre sur les images. -->
                <input type="file" accept="image/*" multiple @change="chargerFichiers" />

                <p v-if="chargementPhotos" class="poids">Optimisation en cours...</p>

                <div v-if="photos.length" class="apercus">
                    <div v-for="(p, i) in photos" :key="i" class="apercu-item">
                        <img :src="p" alt="" />
                        <!-- La première photo de la liste sert de couverture en galerie. -->
                        <span v-if="i === 0" class="badge-couverture">Couverture</span>
                        <button type="button" class="retirer" :aria-label="`Retirer la photo ${i + 1}`"
                                @click="retirer(i)">×</button>
                    </div>
                </div>
                <p v-if="photos.length" class="poids">
                    {{ photos.length }} photo{{ photos.length > 1 ? 's' : '' }} — {{ poidsTotal }}.
                    La première sert de couverture en galerie.
                </p>
            </div>

            <!-- Un projet en cours s'enregistre sans photo ; une création
                 terminée en réclame une. Le serveur applique la même règle,
                 c'est lui qui tranche. -->
            <button type="submit" :disabled="(!photos.length && !enCours) || chargementPhotos">
                Ajouter
            </button>
            <p v-if="!photos.length && enCours" class="poids">
                Vous pourrez ajouter les photos plus tard, en modifiant le projet.
                Une photo sera demandée au moment de le déclarer terminé.
            </p>
            <p v-if="erreur" class="erreur">{{ erreur }}</p>
            <p v-if="succes" class="succes">Création ajoutée avec succès !</p>
        </form>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { categories, chargerCategories } from '../stores/auth.js'
import { supports, chargerSupports, libelleDuType } from '../stores/supports.js'
import { useRouter } from 'vue-router'
import { ajouterPhoto } from '../stores/photos.js'
import { redimensionner, poidsLisible } from '../utils/image.js'

const LIMITE = 12

const router      = useRouter()
const titre       = ref('')
const description = ref('')
const categorie   = ref('')
const supportId   = ref(null)
const enCours     = ref(false)
// L'état du formulaire. Chaque `ref` est une case mémoire surveillée :
// modifier sa `.value` redessine la partie de l'écran qui l'utilise.
// `photos` contient les images déjà réduites, prêtes à partir.
const photos      = ref([])
const succes      = ref(false)
const erreur      = ref('')
const chargementPhotos = ref(false)

// Poids cumulé des photos, affiché sous la liste des aperçus.
const poidsTotal = computed(() => poidsLisible(photos.value.join('')))

// Ranger une création dans une catégorie masquée la masque aussi : mieux
// vaut le dire au moment du choix qu'après coup.
const categorieMasquee = computed(() =>
    categories.value.some(c => c.nom === categorie.value.trim() && !c.visible))

onMounted(chargerCategories)
// La liste des supports alimente le menu déroulant ci-dessus.
onMounted(chargerSupports)


// Appelée quand des fichiers sont choisis. Chaque photo est réduite
// l'une après l'autre (`await`), sans dépasser la limite de 12.
async function chargerFichiers(e) {
    const fichiers = Array.from(e.target.files || [])
    if (!fichiers.length) return
    erreur.value = ''
    chargementPhotos.value = true
    try {
        for (const fichier of fichiers) {
            if (photos.value.length >= LIMITE) {
                erreur.value = `${LIMITE} photos au maximum par création`
                break
            }
            photos.value.push(await redimensionner(fichier))
        }
    } catch (err) {
        erreur.value = err.message
    } finally {
        chargementPhotos.value = false
        // On vide le champ fichier : sans cela, rechoisir exactement le même
        // fichier ne déclencherait aucun événement, le champ n'ayant pas changé.
        e.target.value = ''   // permet de resélectionner le même fichier
    }
}

function retirer(i) {
    photos.value.splice(i, 1)
}


// Envoie la création au serveur, puis, après un court message de
// confirmation, ramène à la galerie.
async function soumettre() {
    erreur.value = ''
    try {
        await ajouterPhoto({
            photos:      photos.value,
            titre:       titre.value,
            description: description.value,
            categorie:   categorie.value,
            supportId:   supportId.value,
            enCours:     enCours.value
        })
    } catch (e) {
        erreur.value = e.message
        return
    }
    succes.value = true
    // On ramene a la page ou la creation vient d'atterrir : la galerie ne
    // montre pas les projets en cours, et y renvoyer donnerait a croire
    // que l'ajout n'a rien fait.
    const destination = enCours.value ? '/projets' : '/galerie'
    setTimeout(() => router.push(destination), 1200)
}
</script>

<style scoped>
/* « scoped » : ces règles ne valent que pour ce fichier. Vue ajoute
   discrètement un marqueur à chaque balise du composant et le reprend
   dans chaque sélecteur, ce qui évite qu'un `.page` défini ici déteigne
   sur une autre vue portant la même classe.

   Le `padding-top` de 90 px dégage la place du bouton retour, fixé en
   haut de la fenêtre.
   */
.ajouter {
    padding: 90px 20px 40px;
    min-height: 100vh;
    font-family: Arial, sans-serif;
    background-color: #faf5f2;
    display: flex;
    flex-direction: column;
    align-items: center;
}
h1 {
    margin-bottom: 32px;
    color: #333;
    font-size: 1.6rem;
}
.formulaire {
    background: white;
    padding: 32px;
    border-radius: 12px;
    box-shadow: 0 2px 12px rgba(0,0,0,0.1);
    width: 100%;
    max-width: 500px;
    display: flex;
    flex-direction: column;
    gap: 20px;
}
.champ {
    display: flex;
    flex-direction: column;
    gap: 8px;
}
label {
    font-weight: 600;
    color: #444;
    font-size: 0.95rem;
}
input[type="text"], textarea {
    padding: 10px 14px;
    border: 2px solid #ddd;
    border-radius: 8px;
    font-size: 1rem;
    outline: none;
    transition: border-color 0.2s;
    font-family: Arial, sans-serif;
}
input[type="text"]:focus, textarea:focus { border-color: #8e5c56; }
/* Le menu déroulant des supports, aligné sur les autres champs : un
   navigateur impose d'office sa propre police et son propre cadre aux
   `select`, qui jureraient au milieu du formulaire. */
.champ-support {
    padding: 10px 14px;
    border: 2px solid #ddd;
    border-radius: 8px;
    font-size: 1rem;
    font-family: Arial, sans-serif;
    background: #fff;
    outline: none;
    transition: border-color 0.2s;
}
.champ-support:focus { border-color: #8e5c56; }
.apercu {
    margin-top: 10px;
    max-width: 100%;
    max-height: 220px;
    border-radius: 8px;
    object-fit: contain;
    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
button {
    padding: 12px;
    background-color: #8e5c56;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
}
button:hover:not(:disabled) { background-color: #74463f; }
button:disabled { background-color: #aaa; cursor: default; }
.succes {
    text-align: center;
    color: #38a169;
    font-weight: 600;
}
.erreur {
    text-align: center;
    color: #e53e3e;
    font-weight: 600;
}
.poids {
    font-size: 0.82rem;
    color: #777;
    margin-top: 6px;
    line-height: 1.4;
}
.optionnel {
    font-weight: 400;
    color: #999;
    font-size: 0.8rem;
}
/* La case a cocher et son explication, sur une seule ligne logique : le
   libelle entier est cliquable, l'etiquette entourant la case. */
.case {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-weight: 400;
    font-size: 0.85rem;
    color: #666;
    line-height: 1.45;
    cursor: pointer;
}
.case input { margin-top: 2px; flex-shrink: 0; cursor: pointer; }
.avertissement {
    font-size: 0.82rem;
    color: #6b3fa0;
    background: #f7f1fe;
    border-radius: 6px;
    padding: 8px 10px;
    margin-top: 6px;
    line-height: 1.4;
}
.apercus {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
    gap: 10px;
    margin-top: 12px;
}
.apercu-item {
    position: relative;
    aspect-ratio: 1;
    border-radius: 8px;
    overflow: hidden;
    background: #f0f0f0;
}
.apercu-item img {
    width: 100%;
    height: 100%;
    /* `contain` et non `cover` : l'aperçu montre la photo entière, dans
       sa vraie forme. Avec `cover`, un paysage arrivait rogné en carré —
       de quoi croire que le site n'en veut pas. */
    object-fit: contain;
    display: block;
}
.badge-couverture {
    position: absolute;
    left: 0;
    bottom: 0;
    right: 0;
    background: rgba(0, 0, 0, 0.62);
    color: white;
    font-size: 0.66rem;
    font-weight: 600;
    text-align: center;
    padding: 2px 0;
}
.retirer {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 22px;
    height: 22px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.62);
    color: white;
    font-size: 1rem;
    line-height: 1;
    cursor: pointer;
}
.retirer:hover { background: #e53e3e; }
</style>
