import { useLayoutEffect, useRef, useState } from 'react';
import type { WorkImage as ImageSource } from '~/lib/work';
import '~/components/react/work/image.css';

type Props = {
  image: ImageSource;
  alt?: string;
  sizes: string;
  priority?: boolean;
  load?: boolean;
};

export default function WorkImage({
  image,
  alt = '',
  sizes,
  priority = false,
  load = true,
}: Props) {
  const { width, height } = image;
  const ref = useRef<HTMLImageElement>(null);
  const [pending, setPending] = useState(!load);

  // A cached image can finish before hydration. Never cover it again.
  useLayoutEffect(() => {
    const img = ref.current;
    if (img) setPending(!img.complete || !img.naturalWidth);
  }, [load]);

  return (
    <span
      className="work-image"
      data-pending={pending}
      style={{
        backgroundImage: `url(${image.preview})`,
        aspectRatio: `${width} / ${height}`,
      }}
    >
      {/* Keep loaded posters visible during the outgoing film transition. */}
      {(load || !pending) && (
        <img
          ref={ref}
          srcSet={image.srcSet}
          sizes={sizes}
          src={image.src}
          alt={alt}
          width={width}
          height={height}
          draggable={false}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onLoad={() => setPending(false)}
          onError={() => setPending(true)}
        />
      )}
    </span>
  );
}
