import { memo, useState, useRef, useEffect } from 'react';

interface LazyImageProps {
  src: string;
  alt: string;
  className?: string;
  width?: number;
  height?: number;
  onError?: (e: React.SyntheticEvent<HTMLImageElement>) => void;
}

/**
 * 懒加载图片组件 - 性能优化
 *
 * 优化措施：
 * 1. 使用 Intersection Observer 检测可见性
 * 2. 只在进入视口时加载图片
 * 3. 添加模糊占位符
 * 4. 使用 referrerPolicy 避免 CORS 问题
 */
export const LazyImage = memo(function LazyImage({
  src,
  alt,
  className = '',
  width,
  height,
  onError,
}: LazyImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // 设置 Intersection Observer
  useEffect(() => {
    const imgElement = imgRef.current;
    if (!imgElement) return;

    // 创建 Intersection Observer
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsInView(true);
            // 停止观察
            observerRef.current?.unobserve(imgElement);
          }
        });
      },
      {
        // 图片进入视口 100px 前开始加载
        rootMargin: '100px',
        // 0.1 的可见度阈值
        threshold: 0.1,
      }
    );

    observerRef.current.observe(imgElement);

    return () => {
      observerRef.current?.disconnect();
    };
  }, []);

  // 图片加载完成处理
  const handleLoad = () => {
    setIsLoaded(true);
  };

  const handleError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    console.warn('图片加载失败:', src?.substring(0, 100));
    setIsLoaded(false);
    onError?.(e);
  };

  return (
    <div
      ref={imgRef}
      className={`lazy-image-container ${isLoaded ? 'loaded' : 'loading'} ${className}`}
      style={{
        width: width || '100%',
        height: height || '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: isLoaded ? 'transparent' : '#f5f5f5',
      }}
    >
      {isInView ? (
        <img
          src={src}
          alt={alt}
          className={`transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          referrerPolicy="no-referrer"
          crossOrigin="anonymous"
          onLoad={handleLoad}
          onError={handleError}
          loading="lazy"
        />
      ) : (
        // 占位符
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            color: '#999',
          }}
        >
          {isInView ? '加载中...' : '待加载'}
        </div>
      )}
    </div>
  );
});

LazyImage.displayName = 'LazyImage';
