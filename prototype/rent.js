const rentUnits = {
  monthly: 'Monthly total',
  annual: 'Annual total',
  annualPerSqFt: '$ per sq ft per year'
};

function rentOptions(selected = 'monthly') {
  return Object.entries(rentUnits).map(([unit, label]) =>
    '<option value="' + unit + '"' + (unit === selected ? ' selected' : '') + '>' + label + '</option>'
  ).join('');
}

function rentQuote(value, unit, sf) {
  if (value == null || value === '') return {monthly: null, text: ''};
  const amount = Number(value);
  const perArea = unit === 'annualPerSqFt';
  if (perArea && !(sf > 0)) {
    return {monthly: null, text: 'Enter the indoor area in square feet to calculate monthly rent.'};
  }
  const annual = perArea ? amount * sf : amount;
  const monthly = unit === 'monthly' ? amount : annual / 12;
  if (!Number.isFinite(monthly) || monthly < 0) {
    return {monthly: null, text: 'Enter a valid rent amount.'};
  }
  const arithmetic = perArea ? money(amount) + '/sq ft/year × ' + sf + ' sq ft ÷ 12'
    : unit === 'annual' ? money(amount) + '/year ÷ 12' : money(amount) + ' monthly total';
  let text = arithmetic + ' = ' + money(monthly) + '/month base.';
  const rate = sf > 0 ? monthly / sf * 12 : null;
  if (rate === null ? monthly < 1000 || monthly > 25000 : rate < 20 || rate > 250) {
    text += ' Check the units on the listing. ' + (rate === null
      ? 'This monthly total is outside the pilot range.'
      : 'This works out to ' + money(rate) + ' per sq ft per year.');
  }
  return {monthly, text};
}
