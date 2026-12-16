'use client';

export default function PrintKit() {
  return (
    <button type="button" className="button button-light" onClick={() => window.print()}>
      Print media kit / Save PDF
    </button>
  );
}
