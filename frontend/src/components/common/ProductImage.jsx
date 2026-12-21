import { useState } from 'react';
import noImage from '../../assets/no-image.svg';
import { resolveAssetUrl } from '../../services/api';

/** Anh co anh mac dinh khi URL rong hoac khong tai duoc. */
export default function ProductImage({ src, alt = '', className = '', style }) {
  const [failed, setFailed] = useState(false);
  const url = !src || failed ? noImage : resolveAssetUrl(src);
  return (
    <img
      src={url}
      alt={alt}
      className={className}
      style={style}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
