// Shared names, units and icons for map controls, recommendation bullets and calculations.
const compositeLabels={
  traffic:'Foot traffic',households:'Households',jobs:'Jobs',wealth:'Income context',
  destinations:'Schools & libraries',transit:'Transit stations',cafes:'Cafés',trend:'Income trend',rent:'Commercial rent'
};
const componentIcons={traffic:'🚶',households:'🏠',jobs:'💼',wealth:'💵',destinations:'🏫',transit:'🚇',cafes:'☕',trend:'📈',rent:'🏪'};
function componentName(key){
  return '<span aria-hidden="true">'+componentIcons[key]+'</span> '+esc(compositeLabels[key]);
}
