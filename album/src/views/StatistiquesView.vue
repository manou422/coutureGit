<!-- ===================================================================
      StatistiquesView.vue — la page « Fréquentation »
     ===================================================================

      Réservée à l'administratrice. Elle montre qui vient, et quand :
      trois chiffres en haut, puis les visites jour par jour, puis un
      récapitulatif par membre.

      Deux comptages coexistent, et la page prend soin de les distinguer.
      Les PERSONNES sont comptées à la journée : qui vient dix fois dans
      la même journée compte pour une. Les VISITES, elles, comptent chaque
      venue — toute consultation, et plus seulement les connexions. Deux
      passages espacés d'une demi-heure font deux visites. -->
<template>
    <div class="page">
        <h1>Fréquentation</h1>

        <!-- Les trois tuiles de résumé, affichées une fois les chiffres reçus. -->
        <div v-if="stats" class="resume">
            <div class="tuile">
                <span class="chiffre">{{ stats.nombreMembres }}</span>
                <span class="libelle">membre{{ stats.nombreMembres > 1 ? 's' : '' }} inscrit{{ stats.nombreMembres > 1 ? 's' : '' }}</span>
            </div>
            <div class="tuile">
                <span class="chiffre">{{ visiteursDistincts }}</span>
                <span class="libelle">{{ visiteursDistincts > 1 ? 'se sont' : "s'est" }} déjà connecté{{ visiteursDistincts > 1 ? 's' : '' }}</span>
            </div>
            <div class="tuile">
                <span class="chiffre">{{ stats.parJour.length }}</span>
                <span class="libelle">jour{{ stats.parJour.length > 1 ? 's' : '' }} avec au moins une visite</span>
            </div>
            <div class="tuile">
                <span class="chiffre">{{ stats.totalVisites }}</span>
                <span class="libelle">visite{{ stats.totalVisites > 1 ? 's' : '' }} de membres</span>
            </div>
            <div class="tuile">
                <span class="chiffre">{{ stats.totalAnonymes }}</span>
                <span class="libelle">passage{{ stats.totalAnonymes > 1 ? 's' : '' }} sans compte</span>
            </div>
        </div>

        <template v-if="stats">
            <h2>Visites par jour</h2>
            <p class="note">
                « Personnes » ne compte chacune qu'une fois par jour.
                « Visites » compte chaque venue d'un membre, et « Visiteurs »
                chaque venue de quelqu'un sans compte : revenir une
                demi-heure plus tard en fait une seconde. D'un visiteur on
                ne garde qu'une heure — ni nom, ni adresse.
            </p>

            <table v-if="stats.parJour.length">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th class="nb">Personnes</th>
                        <th class="nb">Visites</th>
                        <th class="nb">Visiteurs</th>
                        <th>Qui</th>
                    </tr>
                </thead>
                <tbody>
                    <!-- Une ligne par jour ayant eu au moins une visite, du plus récent au plus ancien. -->
                    <tr v-for="j in stats.parJour" :key="j.jour">
                        <td class="date">{{ formaterDate(j.jour) }}</td>
                        <td class="nb"><span class="pastille">{{ j.personnes }}</span></td>
                        <!-- Un tiret, et non un zéro, pour les journées antérieures
                             au détail des visites : rien n'y a été compté, ce qui
                             ne veut pas dire que personne n'est venu. -->
                        <td class="nb">
                            <span v-if="j.visites" class="pastille">{{ j.visites }}</span>
                            <span v-else class="absent">—</span>
                        </td>
                        <td class="nb">
                            <span v-if="j.visiteurs" class="pastille">{{ j.visiteurs }}</span>
                            <span v-else class="absent">—</span>
                        </td>
                        <!-- Une journée peut n'avoir été visitée que par des
                             inconnus : il n'y a alors personne à nommer. -->
                        <td class="qui">
                            <span v-if="j.qui">{{ j.qui }}</span>
                            <span v-else class="absent">visiteurs seulement</span>
                        </td>
                    </tr>
                </tbody>
            </table>
            <p v-else class="etat">Aucune visite enregistrée pour l'instant.</p>

            <h2>Par membre</h2>
            <table>
                <thead>
                    <tr>
                        <th>Membre</th>
                        <th class="nb">Visites</th>
                        <th class="nb">Jours de visite</th>
                        <th>Dernière visite</th>
                    </tr>
                </thead>
                <tbody>
                    <!-- Une ligne par membre inscrit, même ceux qui ne sont jamais venus. -->
                    <tr v-for="m in stats.membres" :key="m.id">
                        <td>
                            {{ m.prenom }} {{ m.nom }}
                            <span v-if="m.type === 'admin'" class="badge">admin</span>
                        </td>
                        <td class="nb">
                            <span v-if="m.visites" class="pastille">{{ m.visites }}</span>
                            <span v-else class="absent">—</span>
                        </td>
                        <td class="nb"><span class="pastille">{{ m.joursDeVisite }}</span></td>
                        <td class="date">{{ derniereVenue(m) }}</td>
                    </tr>
                </tbody>
            </table>
            <p class="note">
                Les jours de visite remontent à l'installation de cette page.
                Le détail des visites, lui, ne commence qu'à la mise en place de
                ce comptage : les colonnes marquées d'un tiret sont antérieures,
                et non vides.
            </p>
        </template>

        <p v-else-if="erreur" class="etat">{{ erreur }}</p>
        <p v-else class="etat">Chargement...</p>
    </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { api } from '../stores/auth.js'

const stats  = ref(null)
const erreur = ref('')

// Combien de membres se sont déjà connectés au moins une fois — à
// distinguer du nombre d'inscrits, qui compte aussi ceux qui ne sont
// jamais venus.
const visiteursDistincts = computed(() =>
    stats.value ? stats.value.membres.filter(m => m.joursDeVisite > 0).length : 0
)

// Un seul appel suffit : le serveur renvoie les trois blocs ensemble.
// Un refus signifie que le compte n'est pas administrateur.
onMounted(async () => {
    try {
        const res = await api('/api/statistiques')
        if (!res.ok) { erreur.value = 'Accès refusé'; return }
        stats.value = await res.json()
    } catch {
        erreur.value = 'Erreur de connexion au serveur'
    }
})

// La dernière venue d'un membre : son jour, et l'heure quand on la
// connaît. Les deux sources ne coïncident pas toujours — `derniereVisite`
// remonte au début du journal, `derniereHeure` seulement au début du
// comptage détaillé — d'où la comparaison des jours avant d'afficher une
// heure, qui sinon se rapporterait à une autre date que celle montrée.
function derniereVenue(membre) {
    if (!membre.derniereVisite) return '—'

    const jour = formaterDate(membre.derniereVisite)
    if (!membre.derniereHeure) return jour

    const [jourDetaille, heure] = membre.derniereHeure.split(' ')
    if (jourDetaille !== membre.derniereVisite) return jour

    return `${jour} à ${heure.replace(':', 'h')}`
}


// La date arrive en AAAA-MM-JJ. On la découpe plutôt que de passer par
// `new Date()`, qui interpréterait la chaîne en UTC et pourrait afficher
// la veille selon le fuseau.
function formaterDate(iso) {
    const [a, m, j] = iso.split('-').map(Number)
    return new Date(a, m - 1, j).toLocaleDateString('fr-FR', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    })
}
</script>

<style scoped>
/* « scoped » : ces règles ne valent que pour ce fichier. Vue ajoute
   discrètement un marqueur à chaque balise du composant et le reprend
   dans chaque sélecteur, ce qui évite qu'un `.page` défini ici déteigne
   sur une autre vue portant la même classe.
   */
.page {
    padding: 70px 20px 40px;
    min-height: 100vh;
    max-width: 860px;
    margin: 0 auto;
}
h1 { text-align: center; color: #333; margin-bottom: 28px; }
h2 {
    font-size: 1.15rem;
    color: #333;
    margin: 36px 0 6px;
}
.note { font-size: 0.85rem; color: #888; margin-bottom: 14px; line-height: 1.5; }

.resume {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 16px;
}
.tuile {
    background: white;
    border-radius: 10px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.09);
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: center;
    text-align: center;
}
.chiffre { font-size: 2rem; font-weight: 700; color: #8e5c56; line-height: 1; }
.libelle { font-size: 0.85rem; color: #666; }

table {
    width: 100%;
    border-collapse: collapse;
    background: white;
    border-radius: 10px;
    overflow: hidden;
    box-shadow: 0 2px 10px rgba(0,0,0,0.09);
}
th, td {
    padding: 11px 14px;
    text-align: left;
    font-size: 0.9rem;
    border-bottom: 1px solid #f0f0f0;
}
th {
    background: #fdf8f6;
    color: #555;
    font-size: 0.82rem;
    text-transform: uppercase;
    letter-spacing: 0.03em;
}
tbody tr:last-child td { border-bottom: none; }
td.date { color: #333; }
td.qui { color: #777; font-size: 0.85rem; }
.nb { text-align: center; width: 130px; }
/* Le tiret d'une valeur qu'on n'a pas : discret, pour qu'il ne se lise
   pas comme un zéro. */
.absent { color: #bbb; }
.pastille {
    display: inline-block;
    min-width: 26px;
    padding: 2px 9px;
    background: #f6eae7;
    color: #8e5c56;
    border-radius: 12px;
    font-weight: 600;
    font-size: 0.85rem;
}
.badge {
    display: inline-block;
    margin-left: 6px;
    padding: 1px 8px;
    background: #f6eae7;
    color: #8e5c56;
    border-radius: 10px;
    font-size: 0.72rem;
    font-weight: 600;
}
.etat { text-align: center; color: #888; margin-top: 40px; }

@media (max-width: 620px) {
    td.qui, th:last-child { display: none; }
}
</style>
