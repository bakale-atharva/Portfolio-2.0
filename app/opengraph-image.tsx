import { ImageResponse } from 'next/og';
import { getPortfolioContent } from '@/lib/portfolio';

export const runtime = 'edge';

export const alt = 'Portfolio';
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = 'image/png';

const GROUND = '#000000';
const INK = '#ffffff';
const RULE = '#333333';
const MUTED = '#a3a3a3';

export default async function Image() {
  const content = await getPortfolioContent();
  const profile = content?.profile ?? {
    monogram: 'AB',
    availability: 'Available',
    name: 'Portfolio',
    role: '',
    tagline: '',
    location: '',
  };

  return new ImageResponse(
    (
      <div
        style={{
          background: GROUND,
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px',
          fontFamily: 'sans-serif',
          color: INK,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: `1px solid ${RULE}`,
            paddingBottom: '20px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                background: INK,
                color: GROUND,
                padding: '6px 14px',
                fontSize: '22px',
                fontWeight: 600,
                letterSpacing: '0.04em',
              }}
            >
              {profile.monogram}
            </div>
            <div
              style={{
                fontSize: '16px',
                letterSpacing: '0.18em',
                color: MUTED,
              }}
            >
              PORTFOLIO / INDEX
            </div>
          </div>
          <div
            style={{
              fontSize: '16px',
              letterSpacing: '0.18em',
              color: MUTED,
            }}
          >
            {profile.availability.toUpperCase()}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div
            style={{
              fontSize: '96px',
              fontWeight: 600,
              lineHeight: 0.95,
              letterSpacing: '-0.04em',
            }}
          >
            {profile.name}
          </div>
          <div style={{ fontSize: '30px', fontWeight: 400, color: MUTED, maxWidth: '900px' }}>
            {profile.role}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: `1px solid ${RULE}`,
            paddingTop: '20px',
            fontSize: '16px',
            letterSpacing: '0.14em',
            color: MUTED,
          }}
        >
          <div>{profile.location.toUpperCase()}</div>
          <div
            style={{
              display: 'flex',
              border: `1px solid ${RULE}`,
              color: INK,
              padding: '6px 14px',
            }}
          >
            NEXT.JS • CONVEX • TYPESCRIPT
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
