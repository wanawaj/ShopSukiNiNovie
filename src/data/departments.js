export const departments = [
  { name: "Food & pantry", pattern: /baking|beans|biscuits|bread|breakfast|cake|cand|canned|commodities|dairy|dried|grains|ice cream|nuts|pasta|salads|season|snacks/i },
  { name: "Fresh", pattern: /^(beef|chicken|frozen|frozen pork|pork|seafoods?|fruits|vegetables)$/i },
  { name: "Household", pattern: /appliances|bath|bedding|car care|electrical|electronics|house care|household|laundry|novelties|school|office|sports|toys|accessories|footwear|tobacco|value added/i },
  { name: "Health & beauty", pattern: /baby|beauty|cream|drugs|feminine|hair|health|infants|medical|oral care|over the counter|skin care/i },
  { name: "Drinks", pattern: /bottled water|breakfast drinks|juice|liquor|soft drinks/i },
];

export const menuGroups = [
  { name: "Food", pattern: /baking|beans|canned|commodities|bread|pasta|salads|seasonings/i },
  { name: "Fresh", pattern: /^(beef|chicken|frozen|frozen pork|pork|seafoods?|fruits|vegetables)$/i },
  { name: "Household", pattern: /house care|household|laundry|car care|electrical/i },
  { name: "Health & Beauty", pattern: /beauty|cream|drugs|feminine|hair|health|medical|oral care|over the counter|skin care/i },
  { name: "Beverages", pattern: /bottled water|breakfast drinks|juice|liquor|soft drinks/i },
  { name: "Rice, Oils & Sugars", pattern: /commodities|grains|rice|oil|sugar/i },
  { name: "Snacks & Sweets", pattern: /biscuits|cake|candies|impulse|nuts & preserves|snacks/i },
  { name: "Frozen", pattern: /frozen|ice cream/i },
  { name: "Dairy, Creams & Chilled", pattern: /dairy|cream|milk/i },
  { name: "Baby Care", pattern: /baby|infants/i },
  { name: "Home, Living, Sports & Lifestyle", pattern: /appliances|bath|bedding|electronics|footwear|household|novelties|accessories|school and office|sports|toys/i },
  { name: "Imported Goods", pattern: /\(lst\)|import/i },
  { name: "Pharmacy", pattern: /drugs|health care|medical supplies|over the counter/i },
  { name: "Halal Certified Products", pattern: /halal/i },
  { name: "Suki Savings", pattern: /.*/ },
];

export function departmentForCategory(category = "") {
  return departments.find((department) => department.pattern.test(category))?.name ?? "Food & pantry";
}

export function isCategoryInDepartment(category, department) {
  const primaryDepartment = departments.find((item) => item.name === department);
  if (primaryDepartment) return primaryDepartment.pattern.test(category);
  const menuGroup = menuGroups.find((item) => item.name === department && item.name !== "Suki Savings");
  if (menuGroup) return menuGroup.pattern.test(category);
  return departmentForCategory(category) === department;
}

export function isProductInDepartment(product, department) {
  if (department === "Suki Savings") return (product.variants ?? []).some((variant) => Number(variant.compareAtPrice) > Number(variant.price));
  return isCategoryInDepartment(product.category || "", department);
}
