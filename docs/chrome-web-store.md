# Publication de l'extension sur le Chrome Web Store

Dossier prêt à copier dans le [tableau de bord développeur](https://chrome.google.com/webstore/devconsole). Les visuels sont dans le dossier partagé du projet (`swaycall/extension/chrome-web-store/`). Ils sont produits en mode démonstration, sur une fausse page de visio, et le badge « Démo » reste visible.

## 1. Avant l'envoi

- Compte développeur Chrome Web Store : 5 $ une seule fois, validation en deux étapes obligatoire sur le compte Google, adresse de contact vérifiée.
- Archive : `pnpm --filter @swaycall/extension zip:store` produit `apps/extension/.output/swaycallextension-<version>-chrome.zip`, réglée sur `https://app.swaycall.fr`. Chaque nouvel envoi demande un numéro de version plus élevé (`version` dans `apps/extension/package.json`).
- **Compte de test pour les testeurs de Google** : l'app fonctionne sur invitation. Crée une adresse dédiée, invite-la (`pnpm invite ajouter <email>`), termine son onboarding, et donne ses identifiants dans le champ « Instructions de test ». Sans ce compte, Google refuse la publication.
- Visibilité conseillée pendant la bêta : **Non répertoriée**. Seules les personnes qui ont le lien l'installent, ce qui correspond à la liste d'attente.

## 2. Fiche

- **Nom** : SwayCall — Copilote commercial (repris du manifeste)
- **Résumé** (manifeste, 132 caractères max) : Ton copilote commercial pendant tes rendez-vous Google Meet : les bons mots, au bon moment.
- **Catégorie** : Productivité > Outils
- **Langue** : français
- **Site web** : https://swaycall.fr
- **Assistance** : teamswaycall@gmail.com
- **Politique de confidentialité** : https://app.swaycall.fr/confidentialite

**Description**

```
SwayCall t'accompagne pendant tes rendez-vous commerciaux sur Google Meet. Il écoute l'échange, seulement quand tu le démarres, et te propose au bon moment la phrase à dire : une question pour creuser un besoin, une réponse à une objection, une relance vers la prochaine étape.

Pendant l'appel
• Le prompteur : une barre discrète en haut de la réunion avec la réplique à dire, mots clés en évidence.
• La carte ou le panneau latéral : l'historique des suggestions, à épingler, et la transcription.
• Le bouton « Aide » : une suggestion à la demande, sans rien taper.
• Rien n'est visible pour ton interlocuteur, et aucun son n'est joué.

Avant et après
• Choisis ta préparation d'appel, ton profil de copilote et l'offre présentée, depuis ton espace SwayCall.
• Retrouve ensuite la transcription et les suggestions dans ton espace.

Tes données
• L'audio est capté après ton clic et l'écran d'information, puis envoyé à ElevenLabs pour être transcrit en direct. SwayCall ne conserve pas d'enregistrement audio. La politique de confidentialité décrit le traitement par ElevenLabs et OpenAI.
• L'extension ne fonctionne que sur Google Meet et sur app.swaycall.fr.
• Un mode démonstration, clairement signalé, permet d'essayer sans écoute réelle.

SwayCall est en bêta, sur invitation. Il faut un compte SwayCall (app.swaycall.fr) pour utiliser l'extension.
```

**Visuels**

| Fichier | Emplacement |
| --- | --- |
| `capture-1-prompteur.png` | Capture 1 (1280×800) |
| `capture-2-carte-suggestions.png` | Capture 2 |
| `capture-3-panneau-lateral.png` | Capture 3 |
| `capture-4-preparation.png` | Capture 4 |
| `vignette-440x280.png` | Petite vignette promotionnelle |
| `apps/extension/public/icon/128.png` | Icône (reprise de l'archive) |

## 3. Confidentialité (onglet « Pratiques de confidentialité »)

**Objectif unique** : aider l'utilisateur pendant ses rendez-vous commerciaux sur Google Meet, en affichant des suggestions en direct à partir de la transcription de l'appel qu'il a lui-même démarrée.

**Justification des autorisations**

| Autorisation | Justification |
| --- | --- |
| `storage` | Garder la session de connexion et les préférences d'affichage, ainsi qu'un instantané temporaire des extraits de transcription et des suggestions pour rétablir le copilote si l'extension redémarre. |
| `tabCapture` | Capter l'audio de l'onglet Google Meet, uniquement après un clic de l'utilisateur, pour transcrire ce que dit son interlocuteur. |
| `offscreen` | Traiter l'audio (micro et onglet) dans un document hors écran, car le service worker MV3 ne peut pas accéder aux API audio. |
| `sidePanel` | Afficher le copilote dans le panneau latéral de Chrome, au choix de l'utilisateur. |
| `activeTab` | Chrome n'autorise la capture d'un onglet qu'après un clic sur l'icône ou le raccourci de l'extension sur cet onglet. |
| `tabs` | Savoir si l'onglet actif est une réunion Google Meet (pour proposer le copilote) et arrêter l'écoute quand l'utilisateur quitte ou ferme la réunion. |
| Hôte `https://meet.google.com/*` | Afficher le copilote par-dessus la réunion. |
| Hôte `https://app.swaycall.fr/*` | Associer l'extension au compte de l'utilisateur et envoyer la transcription et les suggestions à son espace. |

**Code distant** : Non. Tout le code est dans l'archive. L'extension appelle seulement l'API de SwayCall et le service de transcription (ElevenLabs, ou OpenAI en secours), avec une clé temporaire à usage unique.

**Données collectées** (cocher) :

- Informations permettant d'identifier une personne : oui (adresse email et nom du compte, affichés dans l'extension).
- Informations d'authentification : oui (jetons de connexion à SwayCall).
- Communications personnelles : oui (audio de la réunion, transcrit en direct, et transcription enregistrée dans l'espace de l'utilisateur).
- Contenu de sites web : oui (audio de l'onglet Google Meet).
- Historique de navigation, activité, localisation, santé, finances : non.

Cocher les trois engagements : pas de vente ni de transfert à des tiers hors usages approuvés, pas d'usage sans lien avec l'objectif unique, pas d'usage pour évaluer la solvabilité. La politique de confidentialité les reprend (section « Extension Chrome »).

## 4. Instructions de test (pour Google)

```
1. Installe l'extension et ouvre https://app.swaycall.fr. Connecte-toi avec : <email du compte de test> / <mot de passe>.
2. Clique sur l'icône SwayCall puis « Connecter mon compte » et valide dans l'onglet qui s'ouvre.
3. Ouvre une réunion Google Meet (meet.google.com/new), clique sur « Ouvrir le copilote », choisis « Démonstration », puis « Continuer ». Une conversation simulée fait apparaître des suggestions sans aucune écoute réelle.
4. L'écoute réelle demande ton accord sur un écran d'information, puis l'accès au micro.
```

## 5. Après l'envoi

1. L'identifiant définitif apparaît dès le premier envoi (avant la validation) : `jecmdhemfjjginobfgdikffjabijakjh`, enregistré sur le Worker le 16/12 avec la copie de test `hiodgmddeakemmoeanfhlpoobodmgecd`. Mets-le dans `EXTENSION_ALLOWED_IDS`, de type **Secret** (une variable Text non déclarée dans `wrangler.jsonc` serait effacée au déploiement suivant) du Worker `swaycall-web` (Cloudflare > Paramètres > Variables et secrets). Ajoute aussi, séparé par une virgule, l'identifiant de ta copie de test si tu veux continuer à l'utiliser : sinon le serveur la refusera.
2. Une fois l'extension publiée, ajoute `NEXT_PUBLIC_EXTENSION_STORE_URL=https://chromewebstore.google.com/detail/<identifiant>` dans `.env.production` du dossier de déploiement, puis redéploie (`pnpm cf:deploy`). Le bouton « Installer depuis le Chrome Web Store » remplace alors les instructions de chargement manuel dans l'onboarding et la page Extension.
3. La validation prend en général de quelques jours à deux semaines pour une première publication avec `tabCapture`.

## 6. Installer sur un autre ordinateur sans passer par le Store

`pnpm --filter @swaycall/extension zip:copie` produit `swaycallextension-<version>-copie-manuelle.zip`, dont l'identifiant est le même partout : `gnjcgojmcaodbbjljjiiphefpkkgpnnp`. Il doit figurer dans `EXTENSION_ALLOWED_IDS`, sinon la connexion au compte est refusée. N'envoie pas cette archive au Store.
