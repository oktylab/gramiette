////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const setup = {
  'setup.progress.aria': ['Setup, step {n} of {of}', 'Configuration, étape {n} sur {of}'],
  'setup.back': ['Back', 'Retour'],
  'setup.skip': ['Skip', 'Passer'],
  'setup.close': ['Close', 'Fermer'],
  'setup.start': ['Start', 'Commencer'],
  'setup.next': ['Continue', 'Continuer'],
  'setup.finish': ['Open my diary', 'Ouvrir mon journal'],
  'setup.save': ['Use these targets', 'Utiliser ces objectifs'],
  'setup.restore': ['I have an export', "J'ai un export"],

  'setup.language': ['Language', 'Langue'],

  'setup.hi': ['Know what you burn.', 'Sache ce que tu dépenses.'],
  'setup.ask.sex': ['What is your sex?', 'Quel est ton sexe ?'],
  'setup.ask.birth': ['When were you born?', 'Quelle est ton année de naissance ?'],
  'setup.ask.height': ['How tall are you?', 'Combien mesures-tu ?'],
  'setup.ask.weight': ['What do you weigh?', 'Combien pèses-tu ?'],
  'setup.ask.day': ['What is a normal day like?', 'À quoi ressemble ta journée ?'],
  'setup.ask.training': ['How many days a week do you train?', "Combien de jours par semaine t'entraînes-tu ?"],
  'setup.ask.goal': ['What do you want?', 'Que veux-tu faire ?'],
  'setup.ask.target': ['What weight do you want to reach?', 'Quel poids veux-\u2060tu atteindre ?'],
  'setup.sex.male': ['Male', 'Homme'],
  'setup.sex.female': ['Female', 'Femme'],
  'setup.sex.other': ['Other', 'Autre'],
  'setup.calcAs': ['Formula', 'Formule'],
  'setup.calcAs.avg': ['Average', 'Moyenne'],
  'setup.units': ['Units', 'Unités'],
  'setup.units.metric': ['cm, kg', 'cm, kg'],
  'setup.units.imperial': ['ft, lb', 'ft, lb'],
  'setup.range.error': ['Between {min} and {max}', 'Entre {min} et {max}'],

  'setup.goal.lose': ['Lose weight', 'Perdre du poids'],
  'setup.goal.maintain': ['Hold my weight', 'Garder mon poids'],
  'setup.goal.gain': ['Gain weight', 'Prendre du poids'],
  'setup.goal.recomp': ['Build muscle, lose fat', 'Du muscle, moins de gras'],
  'setup.block.minor.why': [
    'Losing weight is not offered under 18.',
    "Perdre du poids n'est pas proposé avant 18 ans.",
  ],
  'setup.block.pregnant.why': ['Not during pregnancy or breastfeeding', 'Pas pendant la grossesse ou l’allaitement'],
  'setup.block.underweight.why': [
    'Losing weight is not offered at this weight.',
    "Perdre du poids n'est pas proposé à ce poids.",
  ],

  'setup.result': ['Your day', 'Ta journée'],
  'setup.result.by': ['{v} around {date}', '{v} vers le {date}'],
  'setup.why': ['Why this number', 'Pourquoi ce chiffre'],
  'setup.why.info': [
    'You burn about {from} to {to} a day, {rest} of it at rest.',
    'Tu dépenses entre {from} et {to} par jour, dont {rest} au repos.',
  ],
  'setup.why.less.info': ['Going for {pace} a week takes {diff} off.', 'Viser {pace} par semaine enlève {diff}.'],
  'setup.why.more.info': ['Going for {pace} a week adds {diff}.', 'Viser {pace} par semaine ajoute {diff}.'],
} as const
