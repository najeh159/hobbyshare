import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, FileText } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';
import { CONTACT_EMAIL } from '../lib/constants.js';
import { useSeo } from '../lib/seo.js';

const UPDATED = '14 décembre 2026';

const LEGAL_LINKS = [
  { to: '/terms', label: 'Conditions d’utilisation' },
  { to: '/privacy', label: 'Politique de confidentialité' },
  { to: '/cookies', label: 'Politique de cookies' },
];

const CONTENT = {
  '/terms': {
    eyebrow: 'Informations légales',
    title: 'Conditions d’utilisation',
    updated: UPDATED,
    intro:
      'Les présentes conditions encadrent votre utilisation de HobbyShare, une place de marché entre particuliers pour louer et mettre en location du matériel de loisirs. HobbyShare est un projet individuel exploité depuis Djerba, gouvernorat de Médenine, Tunisie, et n’est pas encore enregistré comme société. En créant un compte, en publiant une annonce ou en demandant une location, vous acceptez les présentes conditions. Si vous ne les acceptez pas, n’utilisez pas le site.',
    sections: [
      {
        heading: '1. Qui sommes-nous et comment nous contacter',
        paragraphs: [
          'HobbyShare (« HobbyShare », « nous », « notre ») est un projet individuel exploité depuis Djerba, gouvernorat de Médenine, Tunisie. Les présentes conditions s’appliquent à toute personne qui visite le site, crée un compte, publie une annonce ou demande une location.',
          `Vous pouvez nous écrire à ${CONTACT_EMAIL} pour toute question sur les conditions, réclamation, contestation d’une décision de modération ou notification juridique. L’adresse postale est disponible sur demande. Nous communiquons en arabe tunisien et en français ; la version française de ces conditions fait foi.`,
          'Si vous êtes consommateur, vous conservez tous les droits impératifs que vous accorde le droit tunisien. Si vous louez du matériel dans le cadre d’une activité commerciale, vous êtes un utilisateur professionnel et la section 15 s’applique également.',
        ],
      },
      {
        heading: '2. Ce qu’est HobbyShare — et ce qu’il n’est pas',
        paragraphs: [
          '« Le propriétaire » publie du matériel. « Le locataire » le demande. « Le membre » peut être propriétaire ou locataire.',
          'HobbyShare est une plateforme d’hébergement. Nous fournissons le site, les comptes, les annonces, la messagerie, les demandes de location, les avis et les notifications. Nous ne sommes ni propriétaire, ni locataire, ni vendeur, ni assureur, ni prestataire de paiement, ni transporteur, ni mandataire d’un membre. Nous ne prenons jamais le matériel en main, ne l’inspectons pas, ne fixons pas son prix et ne garantissons pas qu’il est disponible, sûr ou licite.',
          'Le contrat de location se forme directement entre le propriétaire et le locataire lorsque le propriétaire accepte la demande. HobbyShare n’est pas partie à ce contrat et n’intervient ni ne l’exécute.',
          'HobbyShare ne traite pas les paiements. Les prix affichés dans les annonces sont fixés par les propriétaires et donnés à titre indicatif. Le propriétaire et le locataire conviennent directement des modalités et du moment du paiement, de la caution et de la remise. Ne transmettez jamais de coordonnées bancaires, de données bancaires ni de codes à usage unique à quelqu’un via HobbyShare.',
        ],
      },
      {
        heading: '3. Éligibilité et compte',
        paragraphs: [
          'Vous devez avoir au moins 18 ans et être juridiquement capable de conclure des contrats pour utiliser HobbyShare.',
          'Vous êtes responsable des informations de votre compte et de leur mise à jour. Le compte est personnel : ne créez pas de compte pour autrui, ne vous faites pas passer pour quelqu’un d’autre et n’ouvrez pas de comptes supplémentaires pour contourner la modération.',
          'Gardez votre mot de passe confidentiel. Vous êtes responsable de l’activité effectuée sur votre compte jusqu’à ce que vous nous signaliez une compromission. Contactez-nous immédiatement si vous soupçonnez un accès non autorisé.',
          'Nous pouvons vous demander de vérifier votre adresse e-mail ou de fournir d’autres informations. Nous ne vérifions généralement pas l’identité, la propriété, l’assurance ni le casier judiciaire des membres ; faites vos propres vérifications avant la remise.',
          'Vous pouvez fermer votre compte à tout moment en nous contactant. Nous pouvons suspendre ou fermer un compte conformément à la section 16.',
        ],
      },
      {
        heading: '4. Annonces publiées par les propriétaires',
        paragraphs: [
          'Les propriétaires sont seuls responsables de leurs annonces. En publiant une annonce, vous certifiez que :',
        ],
        bullets: [
          'vous êtes propriétaire du matériel ou avez l’autorisation de son propriétaire de le louer ;',
          'la description, les photos, l’état, le lieu, le prix, la devise et la disponibilité sont exacts et à jour ;',
          'le matériel est sûr, propre, complet et dans l’état décrit ;',
          'vous respectez toutes les lois, licences, assurances, enregistrements, taxes et règles de sécurité applicables à la location ;',
          'vous honorez les réservations acceptées et mettez à jour votre calendrier de disponibilité.',
        ],
        paragraphsAfter: [
          'Vous ne pouvez pas publier de matériel interdit, volé, contrefait, défectueux ou dangereux. Cela inclut les armes, munitions, explosifs, drogues, substances dangereuses ou radioactives, animaux vivants et tout bien nécessitant une licence ou une assurance que vous ne détenez pas.',
          'Nous pouvons retirer ou masquer toute annonce qui enfreint les conditions, fait l’objet d’un signalement ou présente un risque pour la sécurité ou la légalité. Nous vous indiquerons pourquoi et comment contester conformément à la section 11. Le retrait d’une annonce ne donne droit à aucune indemnisation.',
        ],
      },
      {
        heading: '5. Demandes, réservations et contrat de location',
        paragraphs: [
          'Le locataire envoie une demande pour des dates précises. Le propriétaire peut accepter ou refuser. En cas d’acceptation, un contrat de location se forme directement entre le propriétaire et le locataire, selon ce qui a été convenu et les présentes conditions le cas échéant.',
          'Les jours de location sont comptés en jours calendaires : le jour de remise et le jour de retour sont tous deux comptés. Une réservation acceptée bloque ces dates. Une demande en conflit avec une réservation acceptée ne peut pas être acceptée, et les demandes en attente en conflit sont automatiquement refusées.',
          'Avant la remise, inspectez le matériel et l’identité de l’autre partie, convenez de l’état et des modalités de retour, et prenez des photos si utile. Gardez les échanges de réservation dans la messagerie de la plateforme pour conserver une trace pour les deux parties.',
          'Si un membre annule, détériore un bien, le rend en retard ou ne le rend pas, le droit de l’autre partie s’exerce contre ce membre, et non contre HobbyShare. Nous pouvons fournir des informations pour aider à résoudre un litige, mais nous n’y sommes pas tenus et nous ne tranchons pas qui a raison.',
        ],
      },
      {
        heading: '6. Remise, utilisation, retour, détérioration et perte',
        paragraphs: [
          'Le locataire doit utiliser le matériel avec soin, uniquement pour l’usage prévu, suivre les instructions du propriétaire, le conserver en sécurité et le rendre à l’heure et dans le même état, en tenant compte de l’usure normale.',
          'Le propriétaire doit remettre le matériel dans l’état convenu et fournir les consignes de sécurité et accessoires nécessaires. Si les parties souhaitent une caution ou une assurance, elles en conviennent directement. HobbyShare ne bloque pas de caution, ne fournit pas d’assurance et n’indemnise ni les détériorations, ni les vols, ni les pertes.',
          'En cas de détérioration, perte ou vol, informez immédiatement l’autre partie, prévenez la police si nécessaire et réglez l’indemnisation directement. Vous restez responsable de vos biens et de tout dommage résultant de votre utilisation du matériel.',
        ],
      },
      {
        heading: '7. Prix, paiement, argent et taxes',
        paragraphs: [
          'Les propriétaires fixent les prix en dinars tunisiens (TND) affichés dans l’annonce. Le prix contraignant est celui convenu entre les parties. La banque ou le prestataire de paiement peut appliquer ses propres taux de change et frais, notamment si vous êtes à l’étranger.',
          'HobbyShare ne prélève actuellement aucune commission, aucun frais de réservation ni aucun abonnement. Nous pourrons ajouter des frais à l’avenir moyennant un préavis d’au moins 30 jours. Les nouveaux frais ne s’appliquent pas aux réservations acceptées avant leur entrée en vigueur. Comme nous ne traitons pas les paiements, nous ne pouvons pas rembourser, annuler ni bloquer des fonds.',
          'Chaque membre est responsable de ses impôts, déclarations et de toute licence ou déclaration requise pour louer du matériel. Les propriétaires agissant dans un cadre commercial doivent afficher leurs prix et fournir les informations exigées par le droit de la consommation.',
        ],
      },
      {
        heading: '8. Annulation et non-présentation',
        paragraphs: [
          'Chaque partie peut annuler une réservation acceptée depuis son tableau de bord. L’autre partie en est informée automatiquement. Annulez le plus tôt possible pour laisser l’autre partie s’organiser.',
          'Si le propriétaire annule, les droits du locataire contre lui sont régis par le contrat et la loi. HobbyShare n’est pas redevable d’une indemnité pour une location annulée, un déplacement, une occasion manquée ou une location de remplacement. Les annulations répétées, les non-présentations et les retours tardifs peuvent entraîner des restrictions conformément à la section 16.',
          'Si vous êtes consommateur, le droit tunisien peut vous accorder des droits impératifs en matière de contrats de consommation à distance, selon la loi n° 92-117 relative à la protection du consommateur telle que modifiée. Ces droits concernent le contrat de location entre les membres. Les propriétaires agissant dans un cadre commercial doivent fournir les informations légales requises et respecter toute exception applicable. HobbyShare n’est pas le commerçant et ne reçoit pas les paiements.',
        ],
      },
      {
        heading: '9. Avis et contenus',
        paragraphs: [
          'Seul le locataire ayant terminé une location peut laisser un avis, une seule fois par location. Les avis doivent être sincères, fondés sur votre expérience, et ne contenir aucune donnée personnelle, menace, propos haineux, spam ou contenu illicite. N’offrez ni n’acceptez d’argent ou de contrepartie en échange d’un avis.',
          'Vous conservez la propriété du contenu que vous téléversez. Vous nous accordez une licence non exclusive, mondiale et gratuite pour stocker, copier, afficher, redimensionner et mettre à disposition ce contenu selon les besoins de fonctionnement de HobbyShare, y compris pour afficher les annonces et avis aux membres. La licence prend fin lorsque vous supprimez le contenu, sauf pour les sauvegardes et le contenu partagé par d’autres membres.',
          'Nous pouvons retirer tout contenu enfreignant les conditions ou la loi et vous indiquer pourquoi. Vous pouvez contester conformément à la section 11. Si vous nous envoyez des commentaires, nous pouvons les utiliser sans obligation ni rémunération.',
        ],
      },
      {
        heading: '10. Biens interdits et comportement',
        paragraphs: ['N’utilisez pas HobbyShare pour :'],
        bullets: [
          'publier ou louer des biens illicites, volés, contrefaits, défectueux ou dangereux ;',
          'publier des armes, munitions, explosifs, drogues, substances dangereuses ou radioactives, animaux vivants, ou tout bien nécessitant une licence ou une assurance que vous ne détenez pas ;',
          'publier des annonces fausses, trompeuses ou frauduleuses, ou usurper l’identité d’une personne ou d’une institution ;',
          'harceler, menacer, traquer, diffamer, discriminer ou publier des informations privées sur autrui ;',
          'envoyer du spam, des messages en chaîne, de la publicité non sollicitée ou des logiciels malveillants ;',
          'scraper, crawler, surcharger le serveur, sonder ou contourner la sécurité, ou utiliser des bots sans notre autorisation écrite ;',
          'manipuler les avis, réservations, signalements ou classements ;',
          'utiliser la plateforme pour des transactions visant à échapper à la sécurité ou à la modération, ou à toute fin illicite ;',
          'porter atteinte aux droits de propriété intellectuelle, à la vie privée ou à d’autres droits.',
        ],
        paragraphsAfter: [
          'Nous pouvons enquêter, retirer des contenus, restreindre des comptes et signaler aux autorités des infractions potentielles. Nous pouvons conserver et divulguer des données lorsque la loi l’exige.',
        ],
      },
      {
        heading: '11. Modération, signalements et contestations',
        paragraphs: [
          'Chaque annonce, profil et avis peut être signalé. Les signalements sont examinés par une personne dans un délai raisonnable, selon la gravité, l’urgence et nos obligations légales. Vous pouvez signaler tout contenu que vous estimez illicite ou contraire aux conditions.',
          'Lorsque nous masquons ou retirons un contenu, ou restreignons un compte, nous envoyons un exposé des motifs : ce que nous avons fait, pourquoi, quelle condition ou loi s’applique et comment contester. Pour contester, répondez à cet e-mail ou écrivez à l’adresse ci-dessus avec l’e-mail de votre compte, le lien du contenu et votre explication. Une personne réexamine la contestation ; nous visons une réponse sous 14 jours. Nous pouvons rétablir, confirmer ou modifier la décision.',
          `Notre point de contact pour les membres et les autorités est ${CONTACT_EMAIL}. Nous communiquons en arabe et en français et coopérons avec les organismes, tribunaux et autorités. Nous pouvons utiliser des filtres automatiques contre le spam et les logiciels malveillants, mais les décisions affectant significativement un membre sont examinées par une personne.`,
          'N’abusez pas du bouton de signalement. Les signalements mensongers ou malveillants peuvent entraîner des restrictions.',
        ],
      },
      {
        heading: '12. Propriété intellectuelle',
        paragraphs: [
          'Le nom HobbyShare, le logo, le site, les logiciels, le design et les contenus que nous créons sont notre propriété ou celle de nos concédants et sont protégés par le droit de la propriété intellectuelle. Vous ne pouvez utiliser le service que conformément aux présentes conditions. Vous ne pouvez pas copier, modifier, distribuer, vendre, procéder à l’ingénierie inverse ou créer des œuvres dérivées, sauf pour l’usage personnel non commercial des annonces ou lorsque la loi le permet expressément.',
          `Si vous estimez qu’un contenu porte atteinte à vos droits, envoyez un e-mail à ${CONTACT_EMAIL} avec les détails et les preuves. Nous pouvons retirer le contenu et informer le membre qui l’a téléversé.`,
        ],
      },
      {
        heading: '13. Disponibilité, modifications et publicité',
        paragraphs: [
          'HobbyShare est gratuit et fourni « en l’état ». Nous ne garantissons pas un service ininterrompu ou sans erreur, ni qu’une annonce sera disponible, ni qu’un membre répondra. La maintenance, les pannes de fournisseurs et les limites techniques peuvent interrompre le service.',
          'Certaines pages peuvent afficher de la publicité de tiers, notamment Google AdSense. La publicité est choisie et diffusée par le fournisseur, pas par nous, et nous ne cautionnons pas les produits ou services annoncés. La publicité n’influence ni le classement des annonces, ni les avis, ni les décisions de modération. Lorsque la publicité est activée, le message de consentement de Google vous permet d’accepter ou de refuser les cookies publicitaires, et vous pouvez modifier votre choix depuis « Paramètres de confidentialité » dans le pied de page.',
          'Nous pouvons modifier, suspendre ou supprimer des fonctionnalités et fixer des limites techniques raisonnables. Lorsque cela est utile, nous vous informons des changements importants affectant les réservations en cours.',
        ],
      },
      {
        heading: '14. Responsabilité',
        paragraphs: [
          'Aucune disposition des présentes conditions n’exclut ni ne limite notre responsabilité en cas de décès ou de dommage corporel causé par notre négligence, en cas de fraude, de faute intentionnelle, de négligence grave, ni toute responsabilité que la loi ne permet pas de limiter. Aucune disposition n’affecte vos droits impératifs de consommateur.',
          'Dans la mesure permise par la loi, HobbyShare n’est pas responsable : du comportement des membres ; de la qualité, de la sécurité, de la légalité, de l’état ou de la disponibilité du matériel ; des détériorations, vols, pertes, blessures ou accidents pendant la location ; des annulations, non-présentations ou retours tardifs ; des litiges de paiement ou de caution ; des contenus publiés par les membres ; ni des services et liens de tiers.',
          'Pour toute autre perte directe causée par notre manquement aux présentes conditions, notre responsabilité totale est limitée à 100 dinars tunisiens par membre sur toute période de 12 mois, ou au montant des frais que vous nous avez payés sur cette période s’il est supérieur. Nous ne sommes pas responsables des pertes indirectes ou consécutives, des profits manqués, des opportunités perdues, des atteintes à la réputation ou des pertes de données.',
          'Vous êtes responsable envers les autres membres de vos manquements, détériorations et pertes. Si vous êtes consommateur, la présente section ne s’applique que dans la mesure permise par le droit impératif.',
        ],
      },
      {
        heading: '15. Utilisateurs professionnels',
        paragraphs: [
          'Si vous louez ou utilisez HobbyShare dans le cadre d’une activité commerciale, vous certifiez être habilité à engager cette activité. Vous devez respecter toutes les règles applicables en matière d’activité, de consommation, de publicité, de fiscalité et de sécurité, fournir les informations précontractuelles exigées par la loi et maintenir une assurance adéquate.',
          'Les utilisateurs professionnels indemnisent HobbyShare contre les réclamations de tiers, pertes et frais juridiques raisonnables résultant de leurs annonces, contenus, locations ou manquements aux présentes conditions, sauf dans la mesure où ils résultent de notre négligence ou faute intentionnelle. Les membres consommateurs ne sont responsables que dans la mesure permise par la loi.',
        ],
      },
      {
        heading: '16. Suspension et fermeture de compte',
        paragraphs: [
          'Vous pouvez cesser d’utiliser HobbyShare à tout moment et nous demander de fermer votre compte. Nous pouvons suspendre ou fermer un compte, retirer des contenus ou annuler des demandes en attente si vous enfreignez gravement ou de manière répétée les présentes conditions, si la loi ou un tribunal nous l’impose, ou en cas de risque grave pour la sécurité, la fraude ou la compromission. Nous notifions et motivons, sauf si une intervention immédiate est nécessaire pour éviter un préjudice ou respecter la loi.',
          'Lors de la fermeture, les réservations acceptées peuvent être poursuivies ou annulées et l’autre partie en est informée. Le contenu peut être supprimé. Nous conservons les données conformément à la politique de confidentialité. Les clauses qui doivent par nature survivre, notamment la responsabilité, la propriété intellectuelle, les litiges et les dispositions générales, restent en vigueur.',
        ],
      },
      {
        heading: '17. Modifications des conditions',
        paragraphs: [
          'Nous pouvons modifier les présentes conditions pour refléter des évolutions légales, des fonctionnalités ou de notre service. Pour les changements importants, nous vous informons par e-mail ou dans l’application au moins 15 jours avant leur entrée en vigueur, sauf si la loi ou un impératif de sécurité exige un délai plus court. Si vous n’acceptez pas, cessez d’utiliser HobbyShare et fermez votre compte avant la date d’entrée en vigueur. La poursuite de l’utilisation après cette date vaut acceptation des conditions modifiées.',
          'Les modifications n’affectent pas les droits et obligations liés aux réservations acceptées avant la modification, sauf si la loi en dispose autrement. La date en haut de page indique la dernière mise à jour. Les versions antérieures sont disponibles sur demande.',
        ],
      },
      {
        heading: '18. Réclamations, droit applicable et tribunaux',
        paragraphs: [
          `En cas de réclamation, contactez-nous d’abord à ${CONTACT_EMAIL} avec les détails. Nous visons un accusé de réception sous 5 jours ouvrés et une résolution sous 30 jours. Beaucoup de problèmes se règlent rapidement ainsi.`,
          'Les présentes conditions sont régies par le droit tunisien. Si vous êtes consommateur, vous conservez la protection que vous accordent les règles impératives de votre pays de résidence et pouvez saisir les juridictions permises par la loi. À défaut, les litiges relèvent des tribunaux de Médenine, Tunisie.',
          'Nous ne sommes actuellement affiliés à aucun organisme alternatif de règlement des litiges. Le consommateur peut demander conseil aux organismes compétents ou à la direction régionale du commerce. Ces services peuvent aider mais ne tranchent pas votre affaire. Rien n’empêche de signaler une infraction au droit de la consommation à une autorité compétente.',
        ],
      },
      {
        heading: '19. Dispositions générales',
        paragraphs: ['Les dispositions générales suivantes s’appliquent aux conditions :'],
        bullets: [
          'Si une clause est nulle ou inapplicable, le reste demeure en vigueur et la clause nulle est remplacée par une clause valable proche de sa finalité.',
          'Le fait de ne pas appliquer une clause une fois ne vaut pas renonciation à notre droit de l’appliquer ultérieurement.',
          'Vous ne pouvez ni céder ni transférer vos droits et obligations sans notre accord écrit. Nous pouvons les céder à une société affiliée ou à un successeur moyennant préavis.',
          'Nous ne sommes pas responsables d’un retard ou d’un manquement causé par des événements échappant raisonnablement à notre contrôle, tels que catastrophes naturelles, pannes de réseau, grèves ou décisions gouvernementales.',
          'Les notifications à votre intention peuvent être envoyées par e-mail ou dans l’application. Les notifications à notre intention doivent être envoyées à l’adresse ci-dessus.',
          'Les présentes conditions, la politique de confidentialité, la politique de cookies et les détails de la réservation constituent l’intégralité de l’accord entre vous et nous.',
          'Les titres sont donnés à titre indicatif. « Y compris » signifie « y compris sans limitation ».',
          'La version française des présentes conditions fait foi. Toute traduction est fournie à titre informatif.',
        ],
      },
      {
        heading: '20. Contact',
        paragraphs: [
          `HobbyShare — e-mail ${CONTACT_EMAIL}. Pour les demandes relatives à la vie privée, voir la politique de confidentialité. Pour les contestations de modération, indiquez le numéro de référence de l’exposé des motifs afin que nous retrouvions rapidement votre dossier.`,
        ],
      },
    ],
  },
  '/privacy': {
    eyebrow: 'Informations légales',
    title: 'Politique de confidentialité',
    updated: UPDATED,
    intro:
      'La présente politique explique quelles données personnelles HobbyShare collecte, pourquoi nous les utilisons, avec qui nous les partageons, combien de temps nous les conservons et quels sont vos droits au titre de la loi organique n° 2004-63 relative à la protection des données à caractère personnel. Nous gardons le service simple, nous ne vendons pas vos données et nous n’affichons pas de publicité de tiers en dehors du cas où elle est activée et conformément à vos choix de consentement.',
    sections: [
      {
        heading: '1. Qui est responsable de vos données',
        paragraphs: [
          `HobbyShare, projet individuel exploité depuis Djerba, gouvernorat de Médenine, Tunisie, est responsable des données personnelles traitées via HobbyShare et les services associés. Vous pouvez nous joindre à ${CONTACT_EMAIL}. L’adresse postale est disponible sur demande.`,
          'Nous n’avons pas désigné de délégué à la protection des données, car nous n’effectuons ni surveillance systématique à grande échelle ni traitement à grande échelle de catégories particulières de données. Les questions et demandes relatives à la vie privée sont adressées à l’adresse ci-dessus.',
          'Cette politique s’applique aux visiteurs, membres, propriétaires et locataires. Elle ne couvre pas les sites ou services de tiers que nous ne contrôlons pas.',
        ],
      },
      {
        heading: '2. Quelles données nous collectons',
        paragraphs: ['Nous collectons les catégories de données suivantes :'],
        bullets: [
          'Compte et profil : nom, e-mail, mot de passe chiffré, numéro de téléphone facultatif, ville et pays, photo de profil, biographie, devise d’affichage préférée, paramètre de notifications par e-mail, rôle et permissions d’administration, dates du compte.',
          'Annonces : titre, description, catégorie, état, prix par jour et devise, photos, lieu, période de disponibilité et dates bloquées.',
          'Réservations et activité : dates de location (en jours calendaires), nombre de jours, prix total et devise, statut de la réservation, autre partie, messages associés, avis et favoris.',
          'Messages et notifications : contenu envoyé, expéditeur et destinataire, dates, statut de lecture et liens.',
          'Signalements et modération : annonce, profil ou avis signalé, motif et description fournis, éléments de preuve, notes de résolution et décision.',
          'Livraison des e-mails : adresse et nom du destinataire, objet, statut de livraison, fournisseur d’e-mail, identifiant du message fournisseur, détails de l’erreur et dates.',
          'Données techniques et de sécurité : adresse IP, informations sur le navigateur et l’agent utilisateur, pages demandées, dates, événements d’erreur et de sécurité dans les journaux du serveur.',
          'Données publicitaires (uniquement lorsque la publicité est activée et selon vos choix de consentement) : Google peut traiter votre adresse IP, les informations sur l’appareil et le navigateur, la localisation approximative, l’URL de la page et vos interactions avec la publicité. Voir la section 4 et la politique de cookies.',
          'Communications avec nous : e-mails, demandes d’assistance, réclamations et contestations, y compris toute pièce jointe envoyée.',
        ],
        paragraphsAfter: [
          'Nous ne collectons pas de numéros de carte de paiement, de coordonnées bancaires ni de détails de compte de paiement, car HobbyShare ne traite pas les paiements. Ne transmettez jamais ces détails via la plateforme.',
          'Ne publiez pas de pièces d’identité, de données de santé, d’adresse exacte de domicile ni d’autres informations sensibles dans les champs publics ou les messages. Si vous placez ces informations dans un contenu libre, vous le faites de votre propre initiative ; nous pouvons les retirer et ne les traitons que dans le cadre de ce contenu.',
        ],
      },
      {
        heading: '3. Pourquoi nous utilisons vos données et base légale',
        paragraphs: [
          'Nous utilisons les données personnelles uniquement lorsque nous disposons d’une base légale au sens du droit tunisien :',
        ],
        bullets: [
          'Pour créer et gérer votre compte, publier les annonces, traiter les demandes de location, activer la messagerie, les avis et les notifications — exécution du contrat avec vous.',
          'Pour envoyer des notifications transactionnelles par e-mail, que vous pouvez désactiver dans les paramètres de votre profil — exécution du contrat et notre intérêt légitime à tenir les membres informés.',
          'Pour exploiter, maintenir, améliorer et sécuriser le service, prévenir la fraude et les abus, appliquer les conditions et modérer les contenus — nos intérêts légitimes.',
          'Pour respecter nos obligations légales, répondre aux autorités et tribunaux et conserver les registres nécessaires — obligation légale.',
          'Pour constater, exercer ou défendre des droits en justice — nos intérêts légitimes.',
          'Pour comprendre l’utilisation agrégée et améliorer le service — nos intérêts légitimes, à partir d’informations agrégées et non de profils publicitaires internes.',
          'Pour afficher de la publicité de tiers sur les pages d’annonces lorsque la publicité est activée et selon vos choix de consentement — votre consentement, que vous pouvez retirer à tout moment.',
          'Pour fournir des fonctionnalités facultatives ou envoyer des communications marketing lorsque la loi exige un consentement — votre consentement, que vous pouvez retirer à tout moment.',
        ],
        paragraphsAfter: [
          'Nous ne vendons pas les données personnelles, nous ne construisons pas de profils publicitaires et nous ne prenons pas de décisions automatisées produisant des effets juridiques ou vous affectant de manière significative. La publicité de tiers est diffusée par Google uniquement selon vos choix de consentement ; nous ne transmettons pas votre nom, votre e-mail ni votre numéro de téléphone à Google à des fins publicitaires. Lorsque nous nous fondons sur des intérêts légitimes, nous mettons en balance ces intérêts et vos droits, et vous pouvez vous y opposer conformément à la section 8.',
          'Nous n’utilisons pas vos données à des fins non liées sans base légale. Si nous souhaitons utiliser des données pour une nouvelle finalité, nous vous informons au préalable et demandons votre consentement lorsque la loi l’exige.',
        ],
      },
      {
        heading: '4. Avec qui nous partageons les données',
        paragraphs: ['Nous ne partageons les données personnelles que lorsque cela est nécessaire :'],
        bullets: [
          'Autres membres : votre profil public affiche votre nom, photo, ville, pays, biographie, annonces, avis et date d’inscription. L’autre partie à une réservation voit votre nom, photo, ville, pays et les détails de la location. Nous ne publions ni votre e-mail ni votre numéro de téléphone ; la communication se fait via la messagerie de la plateforme.',
          'Administrateurs autorisés de HobbyShare : le propriétaire et les administrateurs dont le rôle l’exige peuvent accéder aux données de compte, d’annonce, de réservation, de message, de signalement et de livraison d’e-mails lorsque cela est nécessaire pour l’assistance, la modération, la sécurité ou la conformité légale. L’accès dépend du rôle et est journalisé dans nos systèmes le cas échéant.',
          'Hébergement : Render héberge le site et l’interface de programmation (API), traite les requêtes et conserve les journaux du serveur. Render est situé aux États-Unis et agit dans le cadre d’un accord de traitement des données avec des garanties appropriées.',
          'Base de données : MongoDB Atlas stocke les données de compte, d’annonce, de réservation et de message dans le cadre d’un accord de traitement des données, avec un accès limité aux administrateurs autorisés.',
          'Photos : Cloudinary héberge les photos des annonces et les photos de profil et les diffuse via son réseau de distribution. Cloudinary reçoit l’image téléversée, et lorsqu’elle est affichée, l’adresse IP et les informations d’agent utilisateur. Il agit dans le cadre d’un accord de traitement des données.',
          'Livraison des e-mails : l’API Gmail de Google envoie les e-mails de notification, de vérification d’e-mail et de réinitialisation de mot de passe et traite l’adresse du destinataire, son nom et le contenu du message conformément aux conditions de traitement des données de Google Cloud. Google peut traiter des données hors de Tunisie.',
          'Publicité : lorsque la publicité est activée, Google AdSense (Google Ireland Limited et Google LLC) diffuse de la publicité sur les pages d’annonces et peut traiter votre adresse IP, les informations sur l’appareil et le navigateur, la localisation approximative, l’URL de la page et vos interactions avec la publicité conformément aux conditions de Google. Pour les visiteurs de l’Espace économique européen et du Royaume-Uni, le message de consentement certifié de Google recueille votre consentement avant l’utilisation de cookies publicitaires. Nous ne transmettons pas votre nom, votre e-mail ni votre numéro de téléphone à Google à des fins publicitaires.',
          'Conseils professionnels, auditeurs et assureurs le cas échéant, sous obligation de confidentialité.',
          'Autorités, tribunaux et organismes lorsque la loi l’exige ou lorsqu’il est nécessaire de protéger nos droits, notre sécurité ou ceux d’autrui.',
          'Successeur en cas de fusion, d’acquisition ou de transfert du service, conformément à la présente politique et moyennant information préalable.',
        ],
        paragraphsAfter: [
          'Nous ne vendons ni ne louons les données personnelles et ne les partageons pas avec des courtiers en données. Le seul fournisseur publicitaire est Google AdSense, qui reçoit des données uniquement selon vos choix de consentement. Les autres fournisseurs agissent sur nos instructions et doivent protéger les données qu’ils traitent.',
          'Certaines pages chargent des images depuis Unsplash et des photos d’illustration depuis randomuser.me. Ces fournisseurs reçoivent votre adresse IP et des informations d’agent utilisateur et appliquent leurs propres politiques de confidentialité. Nous ne les contrôlons pas.',
          'Les photos des annonces et de profil sont stockées par Cloudinary. Les tuiles de carte proviennent des serveurs d’OpenStreetMap, avec Esri en solution de repli lorsqu’elles ne sont pas disponibles ; votre navigateur demande les tuiles directement à ces fournisseurs, qui reçoivent votre adresse IP et des informations d’agent utilisateur selon leurs politiques. Lorsque la ville d’une annonce n’est pas dans notre table locale, la ville et le pays sont envoyés au service Nominatim d’OpenStreetMap afin d’obtenir des coordonnées approximatives ; aucune donnée de compte n’est envoyée.',
        ],
      },
      {
        heading: '5. Transferts hors de Tunisie',
        paragraphs: [
          'Nous sommes en Tunisie. Certains de nos fournisseurs, notamment Render, Google, MongoDB et Cloudinary, peuvent traiter des données aux États-Unis ou dans d’autres pays hors de Tunisie.',
          'Le droit tunisien relatif à la protection des données personnelles encadre les transferts hors de Tunisie et exige une autorisation de l’Instance nationale de protection des données personnelles dans les cas qu’il prévoit. Nous nous engageons à demander l’autorisation requise avant tout transfert permanent et à fournir des garanties appropriées conformément à la loi. Vous pouvez nous demander des informations sur les garanties disponibles à l’adresse ci-dessus.',
        ],
      },
      {
        heading: '6. Durées de conservation',
        paragraphs: ['Nous conservons les données personnelles uniquement le temps nécessaire :'],
        bullets: [
          'Données de compte, de profil, d’annonce, de réservation, de message, d’avis, de favoris et de notifications : pendant que votre compte est actif. Après une demande de suppression vérifiée, nous les supprimons ou les anonymisons sous 30 jours, sauf si leur conservation est nécessaire pour une réclamation ou une obligation légale.',
          'Signalements et registres de modération : jusqu’à deux ans après la clôture du dossier, pour prévenir les récidives et défendre d’éventuelles réclamations.',
          'Journaux de livraison des e-mails : 90 jours.',
          'Jetons de vérification d’e-mail et de réinitialisation de mot de passe : nous ne stockons que leur hachage SHA-256 ; les jetons de vérification expirent après 24 heures et ceux de réinitialisation après une heure, et les deux sont supprimés après utilisation.',
          'Journaux du serveur et de sécurité : généralement jusqu’à 30 jours. L’hébergeur peut conserver ses propres journaux selon sa politique.',
          'Sauvegardes : jusqu’à 30 jours après la suppression.',
          'Registres dont la conservation est légalement obligatoire, tels que les registres fiscaux et comptables : pendant la durée prévue par la loi, pouvant atteindre 7 ans le cas échéant.',
          'Les informations agrégées ou anonymisées qui ne permettent plus de vous identifier : conservées sans limite pour les statistiques et l’amélioration du service.',
        ],
        paragraphsAfter: [
          'À l’expiration de la durée de conservation, nous supprimons ou anonymisons les données. La suppression dans les sauvegardes peut prendre un certain temps, et nous pouvons conserver des données en cas d’obligation légale ou de litige actif.',
          'Les données publicitaires traitées par Google sont conservées selon les politiques de Google. Votre choix de consentement publicitaire est géré par les outils de consentement de Google et peut être modifié à tout moment.',
        ],
      },
      {
        heading: '7. Comment nous protégeons vos données',
        paragraphs: [
          'Nous utilisons HTTPS/TLS pour les données en transit, bcrypt pour le chiffrement des mots de passe, un cookie de session httpOnly SameSite, des jetons de session signés, un contrôle d’accès selon le rôle, le moindre privilège pour les administrateurs, une limitation du débit des requêtes et les mesures de sécurité de nos hébergeurs et de notre base de données.',
          'Aucun système n’est sûr à 100 %. Utilisez un mot de passe fort et unique, gardez-le confidentiel, déconnectez-vous des appareils partagés et prévenez-nous immédiatement si vous soupçonnez un accès non autorisé à votre compte.',
          'En cas de violation de données personnelles susceptible d’engendrer un risque pour vos droits et libertés, nous notifions l’Instance nationale de protection des données personnelles dans les 72 heures lorsque la loi l’exige et informons les membres concernés sans retard injustifié, en expliquant ce qui s’est passé et ce que vous pouvez faire.',
        ],
      },
      {
        heading: '8. Vos droits',
        paragraphs: ['Conformément au droit tunisien, vous disposez du droit :'],
        bullets: [
          'd’accéder à vos données personnelles et d’obtenir des informations sur leur traitement ;',
          'de rectifier des données inexactes ou incomplètes ;',
          'd’effacer vos données, sous réserve des obligations et réclamations légales ;',
          'de limiter le traitement pendant l’examen d’une demande ;',
          'à la portabilité : obtenir une copie structurée et lisible par machine des données que vous avez fournies, ou demander leur transfert lorsque cela est techniquement possible ;',
          'de vous opposer au traitement fondé sur nos intérêts légitimes, y compris la prospection directe (nous n’envoyons pas d’e-mails marketing) ;',
          'de retirer votre consentement à tout moment, sans affecter la licéité du traitement antérieur ; lorsque la publicité est activée, vous pouvez retirer votre consentement publicitaire depuis « Paramètres de confidentialité » dans le pied de page ou le message de consentement de Google ;',
          'de ne pas faire l’objet d’une décision fondée exclusivement sur un traitement automatisé produisant des effets juridiques ou vous affectant de manière significative (nous ne prenons pas de telles décisions) ;',
          'd’introduire une réclamation auprès de l’Instance nationale de protection des données personnelles (INPDP).',
        ],
        paragraphsAfter: [
          `Pour exercer un droit, envoyez un e-mail à ${CONTACT_EMAIL} depuis l’adresse de votre compte en précisant le droit concerné et l’objet de votre demande. Nous pouvons demander une vérification de votre identité. Nous répondons sous un mois, et pouvons proroger ce délai de deux mois pour les demandes complexes moyennant information. L’exercice de vos droits est gratuit, sauf demande manifestement infondée ou excessive.`,
          'Vous pouvez adresser une réclamation à l’Instance nationale de protection des données personnelles (INPDP) et trouver ses coordonnées sur son site officiel. Nous préférons avoir l’occasion de résoudre le problème avec vous au préalable.',
        ],
      },
      {
        heading: '9. Mineurs',
        paragraphs: [
          'HobbyShare est destiné aux personnes de 18 ans et plus. Nous ne collectons pas sciemment de données personnelles concernant des mineurs. Si vous pensez qu’un mineur a créé un compte, écrivez-nous et nous supprimerons immédiatement le compte et ses données. Si vous avez moins de 18 ans, n’utilisez pas HobbyShare.',
        ],
      },
      {
        heading: '10. Cookies et stockage local',
        paragraphs: [
          'Nous utilisons un cookie strictement nécessaire pour rester connecté à votre compte et un stockage local dans le navigateur pour la devise d’affichage. Lorsque la publicité est activée, Google AdSense peut déposer des cookies publicitaires sur les pages d’annonces, selon les choix que vous effectuez dans le message de consentement de Google. La politique de cookies explique ce qui est stocké et comment modifier votre choix.',
        ],
      },
      {
        heading: '11. Modifications de la politique',
        paragraphs: [
          'Nous pouvons modifier la présente politique pour refléter des évolutions légales, des fournisseurs ou des fonctionnalités. Pour les changements importants, nous vous informons par e-mail ou dans l’application avant l’entrée en vigueur de la nouvelle politique. La date en haut de page indique la dernière mise à jour, et les versions antérieures sont disponibles sur demande.',
          'Lorsque la loi exige un consentement pour un nouvel usage de vos données, nous le demandons séparément et vous pouvez le refuser ou le retirer.',
        ],
      },
      {
        heading: '12. Contact',
        paragraphs: [
          `Questions et demandes relatives à la vie privée : ${CONTACT_EMAIL}. Nous visons une réponse sous un mois. Pour les questions de sécurité, utilisez la même adresse avec « Sécurité » en objet.`,
        ],
      },
    ],
  },
  '/cookies': {
    eyebrow: 'Informations légales',
    title: 'Politique de cookies',
    updated: UPDATED,
    intro:
      'HobbyShare limite les cookies au minimum. Nous utilisons un seul cookie strictement nécessaire pour rester connecté à votre compte et un stockage local pour la devise d’affichage. Lorsque la publicité est activée, Google AdSense peut déposer des cookies publicitaires sur les pages d’annonces, selon vos choix de consentement.',
    sections: [
      {
        heading: '1. Qu’est-ce qu’un cookie et le stockage local ?',
        paragraphs: [
          'Un cookie est un petit fichier qu’un site enregistre dans votre navigateur. Le stockage local est similaire, mais conserve les données dans le navigateur sans les envoyer à chaque requête. Nous utilisons les deux pour faire fonctionner HobbyShare et, lorsque la publicité est activée, pour afficher de la publicité selon vos choix de consentement.',
        ],
      },
      {
        heading: '2. Le cookie nécessaire que nous utilisons',
        paragraphs: ['HobbyShare dépose un cookie propriétaire unique :'],
        bullets: [
          'hs_token — jeton de session signé qui vous maintient connecté à votre compte. httpOnly (inaccessible à JavaScript), SameSite=Lax, Secure sur HTTPS, expirant après 7 jours ou à la déconnexion. Strictement nécessaire à la fourniture du service.',
        ],
        paragraphsAfter: [
          'Ce cookie étant strictement nécessaire, il est déposé sans demande de consentement. S’il est bloqué, vous ne pouvez ni vous connecter ni utiliser votre compte.',
        ],
      },
      {
        heading: '3. Stockage local',
        paragraphs: ['Nous enregistrons la préférence suivante sur votre appareil :'],
        bullets: [
          'hs_currency — la devise d’affichage que vous avez choisie. L’application la lit pour afficher les prix dans cette devise. Elle reste sur votre appareil jusqu’à ce que vous l’effaciez et n’est pas partagée avec des tiers.',
        ],
        paragraphsAfter: [
          'Cette préférence est enregistrée parce que vous avez choisi la devise d’affichage. Nous n’utilisons pas d’autres clés de stockage local.',
        ],
      },
      {
        heading: '4. Cookies publicitaires et consentement',
        paragraphs: [
          'Lorsque la publicité est activée, la bibliothèque Google AdSense est chargée sur le site et des encarts publicitaires sont affichés sur les pages de détail des annonces. Pour les visiteurs de l’Espace économique européen et du Royaume-Uni, Google affiche un message de consentement certifié avant d’utiliser des cookies publicitaires ou de la publicité personnalisée. Google peut traiter votre adresse IP, les informations sur l’appareil et le navigateur, la localisation approximative, l’URL de la page et vos interactions avec la publicité pour les diffuser et les mesurer. Nous ne contrôlons pas les cookies de Google.',
          'Vous pouvez accepter, refuser ou personnaliser les cookies publicitaires dans le message de consentement de Google. Votre choix est enregistré dans les outils de consentement de Google. Pour le modifier plus tard, utilisez « Paramètres de confidentialité » dans le pied de page lorsqu’il est disponible, ou le lien vers les paramètres de confidentialité dans le message de Google. En l’absence de consentement, Google n’utilisera pas de cookies publicitaires ni de publicité personnalisée pour vous ; la publicité peut être limitée ou ne pas s’afficher.',
          'Google et ses partenaires peuvent utiliser des cookies publicitaires pour afficher de la publicité fondée sur vos visites de ce site et d’autres sites. Vous pouvez également choisir de refuser la publicité personnalisée dans les paramètres des annonces Google sur adssettings.google.com, ou gérer les cookies dans votre navigateur. Ce choix peut rendre la publicité non personnalisée plutôt que la supprimer.',
          'Nous n’utilisons pas Google Analytics, de widgets sociaux, de traceurs d’affiliation ni de fingerprinting du navigateur.',
        ],
      },
      {
        heading: '5. Autres contenus de tiers',
        paragraphs: [
          'Certaines pages chargent des images depuis Unsplash, des photos d’illustration depuis randomuser.me et des tuiles de carte depuis OpenStreetMap ou, en repli, Esri. Ces requêtes sont envoyées aux serveurs des fournisseurs, qui reçoivent votre adresse IP et des informations d’agent utilisateur et peuvent déposer leurs propres cookies selon leurs politiques. Nous ne contrôlons pas ces cookies. Si vous le souhaitez, bloquez les images et tuiles de carte de tiers dans votre navigateur ; le reste du site continue de fonctionner.',
        ],
      },
      {
        heading: '6. Comment gérer les cookies et le stockage local',
        paragraphs: [
          'Vous pouvez consulter, supprimer et bloquer les cookies et effacer le stockage local dans les paramètres de votre navigateur. Supprimer hs_token vous déconnecte. Supprimer hs_currency rétablit la devise d’affichage par défaut, le dinar tunisien. Bloquer le cookie nécessaire empêche la connexion.',
          'Utilisez « Paramètres de confidentialité » dans le pied de page (affiché lorsque la publicité est activée) ou le lien vers les paramètres de confidentialité dans le message de Google pour modifier votre choix publicitaire à tout moment. Pour supprimer les cookies de Google qui auraient pu être déposés, effacez-les dans votre navigateur ou utilisez les paramètres des annonces Google.',
        ],
      },
      {
        heading: '7. Modifications et contact',
        paragraphs: [
          `Nous mettrons à jour la présente politique si notre utilisation des cookies change, vous informerons des changements importants et demanderons un nouveau consentement lorsque la loi l’exige. Questions sur les cookies ou la confidentialité : ${CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
};

export default function Legal() {
  const { pathname } = useLocation();
  const content = CONTENT[pathname] || CONTENT['/terms'];

  useEffect(() => {
    const root = document.documentElement;
    root.lang = 'fr';
    root.dir = 'ltr';
    return () => {
      root.lang = 'ar';
      root.dir = 'rtl';
    };
  }, [pathname]);

  useSeo({
    title: `${content.title} · HobbyShare`,
    description:
      pathname === '/terms'
        ? 'Conditions d’utilisation et règles de location sur HobbyShare.'
        : pathname === '/privacy'
          ? 'Comment HobbyShare collecte, utilise et protège vos données personnelles.'
          : 'Cookies et technologies similaires utilisés par HobbyShare.',
  });

  return (
    <div dir="ltr" lang="fr" className="container-page py-10 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-muted transition hover:text-ink"
        >
          <ArrowRight size={14} className="rotate-180" /> Retour à HobbyShare
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft">
            <FileText size={19} />
          </span>
          <div>
            <span className="eyebrow">{content.eyebrow}</span>
            <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              {content.title}
            </h1>
          </div>
        </div>

        <p className="mt-2 text-xs text-muted">Dernière mise à jour : {content.updated}</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {LEGAL_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`rounded-full px-3.5 py-2 text-xs font-medium transition ${
                pathname === item.to
                  ? 'bg-ink text-bone'
                  : 'border border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="mt-8 rounded-3xl border border-lime-dark/30 bg-lime-soft/60 px-5 py-4 text-sm leading-6 text-ink/80">
          {content.intro}
        </div>

        <div className="legal-prose mt-10">
          {content.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.bullets && (
                <ul>
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
              {section.paragraphsAfter?.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="text-xs leading-6 text-muted">
            Une question sur nos politiques ? Écrivez-nous à{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-ink underline underline-offset-2"
            >
              {CONTACT_EMAIL}
            </a>
            .
          </p>
          <Link to="/explore" className={buttonClass('dark', 'sm')}>
            Explorer le matériel
          </Link>
        </div>
      </div>
    </div>
  );
}
