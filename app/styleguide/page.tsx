import type { Metadata } from 'next';
import { StyleguideShowcase } from './StyleguideShowcase';

export const metadata: Metadata = { title: 'Styleguide', robots: { index: false } };

/** /styleguide — living spec: every design-system primitive, every variant/state, light & dark. */
export default function StyleguidePage() {
  return <StyleguideShowcase />;
}
