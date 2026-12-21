'use client'

/**
 * 手机端模拟预览页（开发/验收用途）
 * 用 iframe 嵌入 /zh 页面，外层套 iPhone 设备框架，模拟移动端视口。
 * 访问路径：http://localhost:3126/zh/mobile-preview
 */
export default function MobilePreview() {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#e8eaed',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '24px 12px 40px',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: 420,
          background: '#fff',
          border: '1px solid #dadce0',
          borderRadius: 12,
          padding: '12px 16px',
          marginBottom: 20,
          color: '#3c4043',
          fontSize: 13,
          lineHeight: 1.6,
        }}
      >
        <strong style={{ color: '#1a73e8' }}>手机端模拟预览</strong> · iPhone 14 视口 390×844（CSS 像素），iframe 内部页面按移动端断点渲染。
        <br />
        可在 iframe 内直接操作：切换快讯来源、展开全文、点字体按钮、上滑市场影响区。
      </div>
      <div
        style={{
          width: 390,
          height: 844,
          background: '#fff',
          border: '12px solid #202124',
          borderRadius: 48,
          boxShadow: '0 12px 40px rgba(0,0,0,0.28)',
          overflow: 'hidden',
          position: 'relative',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 150,
            height: 26,
            background: '#202124',
            borderBottomLeftRadius: 16,
            borderBottomRightRadius: 16,
            zIndex: 9999,
          }}
        />
        <iframe
          src="/zh"
          title="Perps News 手机端预览"
          style={{ width: '100%', height: '100%', border: 0, display: 'block' }}
        />
      </div>
    </div>
  )
}
