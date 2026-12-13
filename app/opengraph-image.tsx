import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Default OG card for pages that don't set their own (e.g. the home page and static pages). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 24,
          background: 'rgb(11,110,110)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgb(255,122,89)' }} />
          <div style={{ fontSize: 64, fontWeight: 700 }}>TutorMatch</div>
        </div>
        <div style={{ fontSize: 30, opacity: 0.9 }}>Find. Verify. Learn.</div>
      </div>
    ),
    { ...size },
  );
}
