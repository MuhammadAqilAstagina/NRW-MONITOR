import { memo } from 'react';

function AnnotationNode({ data, selected }) {
  const { width = 200, height = 100, color = '#FFE082', onClick } = data;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick?.(); }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      style={{
        width,
        height,
        background: `${color}40`,
        border: `2px ${selected ? 'solid #111' : 'dashed #999'}`,
        borderRadius: 6,
        cursor: 'default',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 10,
        color: '#666',
        transition: 'border-color 0.2s',
      }}
    >
      Anotasi
    </div>
  );
}

export default memo(AnnotationNode);
