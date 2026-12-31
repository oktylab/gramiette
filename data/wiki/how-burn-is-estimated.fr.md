---
title: Calcul de la dépense
summary: L’application apprend ta vraie dépense d’après ton journal et l’évolution de ton corps.
group: energy
icon: chartLine
order: 40
updated: 2026-12-28
---

## En bref

- Note tes repas et pèse-toi presque tous les matins. L’application n’a besoin de rien d’autre.
- Laisse-lui quatre semaines avant de te fier au chiffre.
- Une journée mal notée n’est pas grave. Signale-la, n’invente rien.
- Le chiffre est « la dépense telle que tu notes ». Si tu oublies l’huile chaque jour, l’objectif reste bon quand même.

## L’idée

Si tu manges 2 200 kcal par jour et que ton corps ne change pas, tu en dépenses 2 200. Si tu perds du tissu, tu dépenses plus que tu ne manges, exactement de l’énergie contenue dans ce que tu as perdu. En retournant le calcul, le journal et la balance donnent ta dépense. Les compléments qui apportent des calories, comme la protéine en poudre, comptent ici comme de la nourriture s’ils comptent dans ta journée.

La méthode est éprouvée. L’apport calculé d’après des pesées répétées tombait à moins de 40 kcal par jour de la moyenne mesurée sur deux ans. Pour la plupart des valeurs individuelles, l’erreur restait sous 132 kcal [@sanghvi2015].

C’est aussi plus sûr que de demander aux gens. Des personnes au régime disaient manger 500 à 600 kcal de moins toute l’année, alors que leur poids montrait un effort retombé à environ 100 [@guo2019].

## Pourquoi il faut des semaines

L’eau bouge plus vite que le tissu. Un kilo d’eau ressemble à des milliers de kcal si on le prend pour de la graisse. Avec une pesée par jour, il faut plus de 28 jours pour que l’erreur probable passe sous 300 kcal par jour [@hallchow2011]. Des méthodes qui s’accordent bien pour un groupe peuvent s’écarter de 580 kcal pour une personne [@hibbing2023].

Le chiffre est donc donné avec une marge. Une marge large veut dire « pas encore sûr », et c’est la réponse honnête des premières semaines.

## Ce qui l’améliore

| À faire | Pourquoi |
|---|---|
| Se peser presque tous les matins | plus de mesures, moins de bruit |
| Mesurer son tour de taille chaque semaine | il voit le tissu, pas l’eau |
| Signaler repas salés, voyages, règles | ces mesures comptent moins |
| Signaler les journées incomplètes | elles ne passent pas pour un jeûne |

## Quand il peut tromper

- **Oublis dans le journal.** La dépense paraît plus basse dans la même proportion. L’objectif reste bon tant que tu notes de la même façon : voir [le journal](wiki:logging-accuracy).
- **Une nouveauté**, comme la créatine ou un nouveau programme, peut retenir de l’eau pendant des semaines : voir [le poids de l’eau](wiki:water-weight).
- **Une grossesse, une maladie qui retient l’eau ou un nouveau médicament** faussent le raisonnement.

## Dans Gramiette

L’application part d’une formule, avec environ 18 % de doute : 13 % pour la formule, et autant parce qu’il manque un peu à la plupart des journaux (ce second chiffre est notre propre estimation). Tant qu’il n’y a pas 7 jours notés et 4 pesées, elle parle de première estimation. Chaque jour, elle compare ce que tu as mangé à ce que disent la balance et le mètre ruban, et ne déplace la dépense que dans la mesure où les données le permettent. Elle suit cinq choses à la fois : le tissu, la dépense, l’eau rapide, l’eau lente et ton tour de taille.

Au début d’un régime, elle s’attend à ce que de l’eau parte d’abord et à ce que ta dépense baisse un peu tout de suite. Pendant quatre semaines, elle reste prudente avant de changer tes calories, dans un sens comme dans l’autre. Ensuite, elle ne les change que si l’écart dépasse son doute.

Si la dépense apprise est très en dessous de ce qui est probable pour ta taille et ton âge, elle te dit que le journal oublie sans doute des aliments. La limite vient de 6 497 mesures précises de la dépense dans la vie courante. À cette aune, 27 % des relevés alimentaires de deux enquêtes n’étaient pas crédibles [@bajunaid2025].
