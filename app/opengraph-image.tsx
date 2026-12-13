import { ImageResponse } from 'next/og';

export const alt =
  'Exam Mark Predictor — Expected Score & Target Planner';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#fafafa',
          padding: '48px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            backgroundColor: '#ffffff',
            border: '1px solid #e4e4e7',
            borderRadius: '28px',
            padding: '48px 54px',
          }}
        >
          {/* Top Brand Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '14px',
                  backgroundColor: '#047857',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  fontSize: '24px',
                  fontWeight: 700,
                }}
              >
                %
              </div>
              <span
                style={{
                  fontSize: '26px',
                  fontWeight: 700,
                  color: '#18181b',
                  letterSpacing: '-0.02em',
                }}
              >
                Exam Mark Predictor
              </span>
            </div>

            <span
              style={{
                fontSize: '18px',
                color: '#71717a',
                fontWeight: 500,
              }}
            >
              2026–2027 Admission Presets
            </span>
          </div>

          {/* Center Headline & Value Prop */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div
              style={{
                fontSize: '54px',
                fontWeight: 700,
                color: '#18181b',
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                maxWidth: '900px',
              }}
            >
              Estimate your expected score or plan your target mark
            </div>
            <div
              style={{
                fontSize: '23px',
                color: '#52525b',
                lineHeight: 1.45,
                maxWidth: '880px',
              }}
            >
              Calculate probability-weighted marks using negative marking and option elimination across 25 admission exam formats.
            </div>
          </div>

          {/* Bottom Metric Preview Strip */}
          <div
            style={{
              display: 'flex',
              gap: '18px',
              paddingTop: '24px',
              borderTop: '1px solid #f4f4f5',
            }}
          >
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#fafafa',
                border: '1px solid #e4e4e7',
                borderRadius: '16px',
                padding: '18px 22px',
              }}
            >
              <span style={{ fontSize: '16px', color: '#71717a' }}>
                Certain answers
              </span>
              <span
                style={{
                  marginTop: '6px',
                  fontSize: '28px',
                  fontWeight: 700,
                  color: '#065f46',
                }}
              >
                +1.00 / Q
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#fafafa',
                border: '1px solid #e4e4e7',
                borderRadius: '16px',
                padding: '18px 22px',
              }}
            >
              <span style={{ fontSize: '16px', color: '#71717a' }}>
                Eliminated two
              </span>
              <span
                style={{
                  marginTop: '6px',
                  fontSize: '28px',
                  fontWeight: 700,
                  color: '#065f46',
                }}
              >
                +0.38 / Q
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#fafafa',
                border: '1px solid #e4e4e7',
                borderRadius: '16px',
                padding: '18px 22px',
              }}
            >
              <span style={{ fontSize: '16px', color: '#71717a' }}>
                Eliminated one
              </span>
              <span
                style={{
                  marginTop: '6px',
                  fontSize: '28px',
                  fontWeight: 700,
                  color: '#18181b',
                }}
              >
                +0.17 / Q
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#fafafa',
                border: '1px solid #e4e4e7',
                borderRadius: '16px',
                padding: '18px 22px',
              }}
            >
              <span style={{ fontSize: '16px', color: '#71717a' }}>
                Reverse planner
              </span>
              <span
                style={{
                  marginTop: '6px',
                  fontSize: '28px',
                  fontWeight: 700,
                  color: '#18181b',
                }}
              >
                Target Mode
              </span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
