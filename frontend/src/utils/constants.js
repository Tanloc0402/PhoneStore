export const PRODUCT_SORTS = [
  { value: '', label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá tăng dần' },
  { value: 'price_desc', label: 'Giá giảm dần' },
  { value: 'name_asc', label: 'Tên A → Z' },
  { value: 'featured', label: 'Nổi bật' },
];

export const PRICE_RANGES = [
  { label: 'Dưới 5 triệu', min: '', max: 5000000 },
  { label: '5 - 10 triệu', min: 5000000, max: 10000000 },
  { label: '10 - 20 triệu', min: 10000000, max: 20000000 },
  { label: '20 - 30 triệu', min: 20000000, max: 30000000 },
  { label: 'Trên 30 triệu', min: 30000000, max: '' },
];

export const PASSWORD_HINT = 'Tối thiểu 8 ký tự, có cả chữ và số';
