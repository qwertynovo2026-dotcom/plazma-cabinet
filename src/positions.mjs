const forms = new Intl.PluralRules('ru')
const endings = {
  nominative: { one: 'позиция', few: 'позиции', many: 'позиций' },
  accusative: { one: 'позицию', few: 'позиции', many: 'позиций' },
  dative: { one: 'позиции', few: 'позициям', many: 'позициям' },
}

export function positions(count, grammaticalCase = 'nominative') {
  return count + ' ' + endings[grammaticalCase][forms.select(count)]
}
