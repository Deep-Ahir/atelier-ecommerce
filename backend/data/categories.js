const DEFAULT_CATEGORIES = [
  // Men Department
  {
    name: 'Shirts',
    parentDepartment: 'Men',
    group: 'Topwear',
    displayOrder: 1,
    imageUrl:
      'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=85',
    description: 'Tailored overshirts, Belgian linen shirts, and fine Pima staples.',
  },
  {
    name: 'Knitwear',
    parentDepartment: 'Men',
    group: 'Topwear',
    displayOrder: 2,
    imageUrl:
      'https://images.unsplash.com/photo-1581497396202-5645e76a3a8e?auto=format&fit=crop&w=900&q=85',
    description: 'Italian merino, cashmere crewnecks, and fine-gauge knit polos.',
  },
  {
    name: 'Outerwear',
    parentDepartment: 'Men',
    group: 'Bottomwear & Outerwear',
    displayOrder: 3,
    imageUrl:
      'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=85',
    description: 'Architectural coats, trenches, and tailored cold-weather layers.',
  },
  {
    name: 'Trousers',
    parentDepartment: 'Men',
    group: 'Bottomwear & Outerwear',
    displayOrder: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=85',
    description: 'Double-pleated virgin wool trousers, flannel slacks, and chinos.',
  },
  {
    name: 'Accessories',
    parentDepartment: 'Men',
    group: 'Accessories',
    displayOrder: 5,
    imageUrl:
      'https://images.unsplash.com/photo-1624222247344-550fb60583dc?auto=format&fit=crop&w=900&q=85',
    description: 'Bridle leather belts, architectural eyewear, and travel holdalls.',
  },
  // Women Department
  {
    name: 'Tops',
    parentDepartment: 'Women',
    group: 'Topwear',
    displayOrder: 1,
    imageUrl:
      'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&w=900&q=85',
    description: 'Minimalist draped tops, shirts, and sculpted foundation pieces.',
  },
  {
    name: 'Knitwear',
    parentDepartment: 'Women',
    group: 'Topwear',
    displayOrder: 2,
    imageUrl:
      'https://images.unsplash.com/photo-1574201635302-388dd92a4c3f?auto=format&fit=crop&w=900&q=85',
    description: 'Grade-A Mongolian cashmere, alpaca rollnecks, and fisherman knits.',
  },
  {
    name: 'Dresses',
    parentDepartment: 'Women',
    group: 'Topwear',
    displayOrder: 3,
    imageUrl:
      'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=85',
    description: 'Fluid bias-cut mulberry silk slip dresses and evening silhouettes.',
  },
  {
    name: 'Outerwear',
    parentDepartment: 'Women',
    group: 'Bottomwear & Outerwear',
    displayOrder: 4,
    imageUrl:
      'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=85',
    description: 'Double-faced virgin wool cocoon coats and belted silhouettes.',
  },
  {
    name: 'Trousers',
    parentDepartment: 'Women',
    group: 'Bottomwear & Outerwear',
    displayOrder: 5,
    imageUrl:
      'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=900&q=85',
    description: 'High-waisted wide-leg crepe, relaxed linen, and architectural twill pants.',
  },
  {
    name: 'Accessories',
    parentDepartment: 'Women',
    group: 'Accessories',
    displayOrder: 6,
    imageUrl:
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85',
    description: 'Structured calfskin totes, brushed cashmere wraps, and silk scarves.',
  },
];

module.exports = DEFAULT_CATEGORIES;
