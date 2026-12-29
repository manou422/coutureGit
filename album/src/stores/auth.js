// ===================================================================
//  stores/auth.js — la mémoire partagée du site
// ===================================================================
//
//  Un « store » est un fichier de données communes : tout écran qui
//  l'importe voit les mêmes valeurs, et se redessine tout seul quand
//  elles changent. On y trouve ici :
//
//    - qui est connecté (`utilisateur`, `token`) et les fonctions pour
//      ouvrir/fermer une session ;
//    - `api()`, par laquelle passent TOUS les appels au serveur ;
//    - la liste des catégories, partagée entre le menu et les
//      formulaires ;
//    - le chargement des images, qui demande un détour (voir plus bas).
//
//  Deux outils de Vue sont utilisés :
//    ref(x)       une valeur « surveillée ». On la lit et on l'écrit
//                 avec .value ; l'affichage suit automatiquement.
//    computed(fn) une valeur calculée à partir d'autres refs, recalculée
//                 seule dès que l'une d'elles bouge.
import { ref, computed } from 'vue'


/* --- Où la session est rangée ------------------------------------- *
 *
 * `sessionStorage` et non `localStorage` : il appartient à l'onglet, et
 * le navigateur l'efface en le fermant. Fermer la page déconnecte donc,
 * sans qu'on ait rien à faire — c'est le navigateur qui s'en charge, et
 * lui seul sait quand on s'en va.
 *
 * Un rechargement (F5), lui, ne change rien : l'onglet est le même, la
 * session tient. C'est précisément pourquoi on ne guette pas le départ
 * de la page pour effacer à la main — l'événement part aussi bien quand
 * on recharge ou qu'on suit un lien, et déconnecterait à tort.
 *
 * Ce que cela coûte : chaque onglet a sa propre session. Ouvrir l'album
 * dans un second onglet demande de s'y connecter, même avec le premier
 * encore ouvert. Aucun rangement du navigateur ne sait faire les deux —
 * partager entre les onglets ET disparaître à la fermeture.
 */
const rangement = sessionStorage

// Les sessions de l'ancien rangement, qui survivaient à la fermeture du
// navigateur, sont effacées au passage : laisser un jeton dormir
// indéfiniment dans le localStorage est exactement ce qu'on veut éviter.
// Ces trois lignes pourront disparaître quand plus personne n'en aura.
try {
    localStorage.removeItem('connecte')
    localStorage.removeItem('utilisateur')
    localStorage.removeItem('token')
} catch {
    // Navigateur qui refuse le stockage : il n'y avait rien à effacer.
}


// Relit le profil rangé dans l'onglet au chargement de la page : sans
// cela, un simple F5 déconnecterait. Le try/catch protège du cas où la
// valeur stockée serait abîmée.
function lireLocal() {
    try {
        const brut = rangement.getItem('utilisateur')
        return brut ? JSON.parse(brut) : null
    } catch {
        return null
    }
}

export const utilisateur = ref(lireLocal())  // profil du connecté, ou null
export const token       = ref(rangement.getItem('token'))  // jeton à joindre aux appels
export const estAdmin    = computed(() => utilisateur.value?.type === 'admin')  // affichage seulement : le serveur revalide
export const estConnecte = computed(() => !!utilisateur.value && !!token.value)


// Enregistre une session. Appelée à la connexion (avec un jeton), mais
// aussi après une modification de profil (sans jeton : on ne fait alors
// que rafraîchir les informations affichées).
export function connecter(donnees, nouveauToken) {
    utilisateur.value = donnees
    rangement.setItem('connecte', 'true')
    rangement.setItem('utilisateur', JSON.stringify(donnees))
    if (nouveauToken) {
        token.value = nouveauToken
        rangement.setItem('token', nouveauToken)
    }
}


// Efface tout, en mémoire et dans l'onglet.
export function deconnecter() {
    utilisateur.value = null
    token.value       = null
    rangement.removeItem('connecte')
    rangement.removeItem('utilisateur')
    rangement.removeItem('token')
}

// Appel API authentifié. Une session expirée ou invalide (401) déconnecte
// proprement plutôt que de laisser l'interface dans un état incohérent.
export async function api(url, options = {}) {
    // On recopie les en-têtes demandés, puis on ajoute le jeton et, quand il
    // y a un corps à envoyer, le type JSON.
    const entetes = { ...(options.headers || {}) }
    if (token.value) entetes.Authorization = `Bearer ${token.value}`
    if (options.body && !entetes['Content-Type']) entetes['Content-Type'] = 'application/json'

    const res = await fetch(url, { ...options, headers: entetes })
    if (res.status === 401) {
        deconnecter()
        throw new Error('Session expirée')
    }
    return res
}

// Liste des catégories, partagée par la barre de navigation, la page
// « Toutes les catégories » et les deux formulaires (qui proposent les
// libellés déjà existants).
export const categories    = ref([])
export const sansCategorie = ref(0)


// Recharge la liste depuis le serveur. Appelée à chaque changement de
// page : une création ajoutée ou supprimée change les compteurs.
//
// L'appel part sans jeton comme avec : les catégories se regardent sans
// compte, le serveur taisant seulement les masquées. Il y avait ici un
// `if (!token.value) return` du temps où la route exigeait un compte —
// il évitait un refus assuré. Devenu faux quand l'album s'est ouvert,
// il laissait la liste vide pour les visiteurs, alors même que le menu
// était prêt à l'afficher.
export async function chargerCategories() {
    try {
        const res = await api('/api/categories')
        if (!res.ok) return
        const data = await res.json()
        categories.value    = data.categories
        sansCategorie.value = data.sansCategorie
    } catch {
        // Réseau indisponible : on garde la liste précédente.
    }
}

// Masque une catégorie aux membres, ou la remontre. Réservé à
// l'administratrice : le serveur refuse l'appel aux autres.
export async function basculerVisibilite(id, visible) {
    const res = await api(`/api/categories/${id}/visibilite`, {
        method: 'PATCH',
        body:   JSON.stringify({ visible })
    })
    if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.erreur || 'Changement de visibilité impossible')
    }
    await chargerCategories()
}


// Récupère une photo, désignée par son identifiant propre.
//
// Pourquoi un détour ? Une balise <img src="..."> ne sait pas joindre
// l'en-tête d'authentification. On télécharge donc l'image avec fetch
// (qui, lui, passe par api() et son jeton), puis on fabrique une adresse
// locale et temporaire — un « blob » — que <img> saura afficher.
//
// Les vignettes de la galerie passent aussi par ici, avec l'identifiant
// de couverture que leur donne la liste. Il a existé un raccourci par
// numéro de création, /api/photos/<création>/image : son adresse ne
// changeait jamais, et remplacer une photo laissait le navigateur
// resservir la précédente un jour durant. La route existe toujours côté
// serveur, mais le site ne s'en sert plus.
export async function urlPhoto(imageId) {
    return chargerBlob(`/api/images/${imageId}`)
}

// L'ancien raccourci, par numéro de création. Il ne sert plus qu'au cas
// où le serveur serait plus ancien que la page : les fichiers du site
// sont servis dès qu'ils sont déposés, alors que le serveur n'applique
// son nouveau code qu'au redémarrage. Entre les deux, la liste ne porte
// pas encore `photoCouverture` — mieux vaut une vignette un peu périmée
// qu'une vignette absente.
export async function urlImage(creationId) {
    return chargerBlob(`/api/photos/${creationId}/image`)
}


// Le détour lui-même. Renvoie null en cas d'échec : les écrans savent
// afficher un rectangle d'attente à la place.
//
// Important : chaque adresse créée ici occupe de la mémoire jusqu'à
// URL.revokeObjectURL(). Les composants qui appellent ces fonctions le
// font donc en quittant la page (onUnmounted).
async function chargerBlob(url) {
    try {
        const res = await api(url)
        if (!res.ok) return null
        return URL.createObjectURL(await res.blob())
    } catch {
        return null
    }
}

// Ce qui est rangé dans l'onglet n'est qu'un cache : le rôle fait
// autorité côté serveur.
let resynchronise = false  // la resynchro n'a lieu qu'une fois par chargement de page


// Redemande le profil au serveur et le range. Sert à deux choses : voir
// un rôle qui a changé, et vérifier que la session tient toujours.
export async function rafraichir() {
    const id = utilisateur.value?.id
    if (!id || !token.value) {
        deconnecter()
        return null
    }
    try {
        const res = await api(`/api/utilisateurs/${id}`)
        if (!res.ok) {
            deconnecter()
            return null
        }
        connecter(await res.json())
        return utilisateur.value
    } catch {
        // Session expirée (déjà déconnectée par api) ou serveur injoignable
        return utilisateur.value
    }
}


// Appelée par la garde du routeur avant chaque page protégée, mais ne
// travaille qu'au premier appel : sans ce verrou, chaque navigation
// déclencherait un aller-retour réseau inutile.
export async function assurerSynchro() {
    if (resynchronise) return utilisateur.value
    resynchronise = true
    return rafraichir()
}


// Réarme le verrou après une connexion : le nouveau profil doit être relu.
export function invaliderSynchro() {
    resynchronise = false
}
