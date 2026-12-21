import { FaStar, FaRegStar, FaStarHalfAlt } from 'react-icons/fa';

/** Hien thi so sao; neu co onChange thi cho phep chon sao. */
export default function StarRating({ value = 0, onChange, size = 16 }) {
  const stars = [1, 2, 3, 4, 5];
  if (onChange) {
    return (
      <div className="ps-stars ps-stars-input" role="radiogroup" aria-label="Chọn số sao">
        {stars.map((s) => (
          <button key={s} type="button" className="btn p-0 border-0 me-1" onClick={() => onChange(s)} aria-label={`${s} sao`}>
            {s <= value ? <FaStar size={size + 8} className="text-warning" /> : <FaRegStar size={size + 8} className="text-warning" />}
          </button>
        ))}
      </div>
    );
  }
  return (
    <span className="ps-stars text-warning" aria-label={`${value} trên 5 sao`}>
      {stars.map((s) => {
        if (value >= s) return <FaStar key={s} size={size} />;
        if (value >= s - 0.5) return <FaStarHalfAlt key={s} size={size} />;
        return <FaRegStar key={s} size={size} />;
      })}
    </span>
  );
}
