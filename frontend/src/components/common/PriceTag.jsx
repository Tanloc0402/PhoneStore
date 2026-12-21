import { formatVnd } from '../../utils/format';

/** Hien thi gia ban thuc te + gia goc gach ngang khi co khuyen mai. */
export default function PriceTag({ price, finalPrice, discountPercent, size = 'md' }) {
  const onSale = discountPercent > 0 && Number(finalPrice) < Number(price);
  return (
    <div className={`ps-price ps-price-${size}`}>
      <span className="ps-price-final">{formatVnd(finalPrice ?? price)}</span>
      {onSale && (
        <>
          <span className="ps-price-old">{formatVnd(price)}</span>
          <span className="badge text-bg-danger ms-1">-{discountPercent}%</span>
        </>
      )}
    </div>
  );
}
