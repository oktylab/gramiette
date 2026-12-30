---
title: Comment ton téléphone mesure un parcours
summary: Pourquoi la même marche n’a jamais deux fois la même longueur, et ce qui aide.
group: app
icon: crosshair
order: 30
updated: 2026-12-29
---

## En bref

- Compte sur une erreur de quelques pour cent, plus entre de hauts immeubles et sous les arbres.
- Garde le téléphone là où il voit le ciel : la main, le bras, le haut d’un sac.
- Compare un parcours avec lui-même de semaine en semaine, pas avec un panneau sur le chemin.
- La hauteur est moins sûre que la longueur. Un téléphone avec un capteur de pression fait bien mieux.

## D’où vient l’erreur

Une fois par seconde, le téléphone calcule sa position avec les satellites, et il se trompe toujours de quelques mètres. Une ligne qui passe par ces points zigzague autour du vrai chemin. Elle est donc trop longue, en moyenne, même si aucun point n’est loin. C’est vrai de tout appareil GPS qui note beaucoup de positions [@ranacher2016].

Deux choses l’adoucissent. Les erreurs de deux points qui se suivent se ressemblent souvent et s’annulent en partie [@ranacher2016]. Et à découvert, les positions sont tout simplement meilleures.

Une autre erreur va dans l’autre sens. Entre les immeubles et sous les arbres, des points manquent ou sont lissés, et les virages sont coupés.

## Sa taille

Huit montres de sport ont été essayées 36 fois en ville, en forêt et sur une piste, en marchant, en courant et à vélo. Elles se trompaient en moyenne de 3,2 à 6,1 %. En ville et en forêt, elles disaient surtout trop peu, jusqu’à 9 %. Sur la piste dégagée, six sur huit étaient bonnes. La course donnait plus d’erreurs que la marche et le vélo [@gilgenammann2020].

C’étaient des montres avec leurs propres réglages. Personne n’a testé ton téléphone dans ta rue : quelques pour cent restent une estimation raisonnable.

## La montée

Les satellites connaissent moins bien la hauteur que la position. Une marche à plat peut donc ressembler à une suite de petites bosses. Gramiette ne compte une montée que si elle dépasse le bruit : 2 mètres avec un capteur de pression, 6 mètres sans. Ces limites sont notre propre choix. Sans capteur, les petites bosses échappent, et la montée est plutôt trop faible.

La météo change aussi la pression de l’air. Sur une longue journée, cela peut ajouter ou retirer quelques mètres.

## À qui cela ne convient pas

Un tour de piste, un bateau près d’un haut mur ou une marche de quelques centaines de mètres : là, l’erreur est grande à côté du chemin. Dans un tunnel ou à l’intérieur, il n’y a aucune position. Prends alors le tapis de course.

## Dans Gramiette

Gramiette lit lui-même les satellites, une fois par seconde, et ne demande ta position à aucune autre entreprise. Un point que le téléphone dit incertain à plus de 30 mètres est écarté, comme un saut que personne ne pourrait faire. La ligne est lissée, et les petits pas ne comptent qu’une fois arrivés à 8 mètres. Ainsi, un téléphone posé sur une table ne marche pas.

Nous avons choisi ces limites avec des parcours inventés à travers une ville, dont la vraie longueur est connue. Lue telle quelle, une marche sortait 8 à 44 % trop longue. Avec les limites, elle était juste à environ 3 % près. Cet essai est le nôtre, sur ordinateur, et n’est pas une étude.

Quand tu t’arrêtes, le temps continue mais ne compte pas dans ton allure. Quand le signal manque plus d’une demi-minute, le trou est dessiné en pointillés et n’ajoute aucune distance.

La carte vient d’OpenStreetMap. Ton parcours est dessiné sur le téléphone et n’en sort jamais.
